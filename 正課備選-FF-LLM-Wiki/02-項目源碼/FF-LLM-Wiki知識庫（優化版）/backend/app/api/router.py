from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Header, Query, Request, Response, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.contracts.schemas import (
    AISettingsUpdate,
    AnswerDistillRequest,
    AppearanceUpdate,
    CodexPollRequest,
    ContradictionCheckRequest,
    ConversationCreate,
    DeepSeekSettingsUpdate,
    LogoutProviderRequest,
    OAuthCancelRequest,
    OAuthReplyRequest,
    OAuthStartRequest,
    QuestionCreate,
    UrlImportRequest,
    WorkspaceCreate,
    WorkspaceDeleteRequest,
    WorkspaceUpdate,
)
from app.db.models import Answer, AnswerEvent, CompileEvent, CompileRun
from app.db.session import get_db, session_factory
from app.mcp import protocol as mcp_protocol
from app.services import (
    compilation,
    governance,
    knowledge,
    obsidian_export,
    qa,
    settings,
    workspaces,
)

router = APIRouter()


@router.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "FF - LLM Wiki知識庫"}


@router.get("/bootstrap")
def bootstrap(session: Session = Depends(get_db)) -> dict:
    return knowledge.bootstrap_view(session)


@router.get("/workspaces")
def get_workspaces(session: Session = Depends(get_db)) -> dict:
    return workspaces.list_workspaces_payload(session)


@router.post("/workspaces", status_code=201)
def create_workspace(
    payload: WorkspaceCreate,
    session: Session = Depends(get_db),
) -> dict:
    return workspaces.create_workspace(
        session,
        name=payload.name,
        description=payload.description,
        domain_template=payload.domainTemplate,
        activate=payload.activate,
    )


@router.patch("/workspaces/{project_id}")
def update_workspace(
    project_id: str,
    payload: WorkspaceUpdate,
    session: Session = Depends(get_db),
) -> dict:
    return workspaces.update_workspace(
        session,
        project_id,
        name=payload.name,
        description=payload.description,
    )


@router.post("/workspaces/{project_id}/activate")
def activate_workspace(
    project_id: str,
    session: Session = Depends(get_db),
) -> dict:
    return workspaces.activate_workspace(session, project_id)


@router.delete("/workspaces/{project_id}")
def delete_workspace(
    project_id: str,
    payload: WorkspaceDeleteRequest,
    session: Session = Depends(get_db),
) -> dict:
    return workspaces.delete_workspace(
        session,
        project_id,
        confirm_name=payload.confirmName,
    )


@router.get("/workspaces/{project_id}/export/obsidian.zip")
def export_workspace_obsidian(
    project_id: str,
    include_raw: bool = Query(default=True, alias="includeRaw"),
    session: Session = Depends(get_db),
) -> Response:
    filename, zip_bytes = obsidian_export.export_workspace_obsidian_zip(
        session,
        project_id,
        include_raw=include_raw,
    )
    encoded = quote(filename)
    return Response(
        content=zip_bytes,
        media_type="application/zip",
        headers={
            "Content-Disposition": f"attachment; filename=\"obsidian-vault.zip\"; filename*=UTF-8''{encoded}",
            "Cache-Control": "no-store",
        },
    )


@router.get("/mcp/info")
def get_mcp_info(
    request: Request,
    session: Session = Depends(get_db),
) -> dict:
    base_url = str(request.base_url).rstrip("/")
    return mcp_protocol.mcp_info_payload(session, base_url=base_url)


@router.post("/mcp")
async def mcp_http_endpoint(
    request: Request,
    session: Session = Depends(get_db),
) -> Response:
    try:
        payload = await request.json()
    except Exception:
        return JSONResponse(
            status_code=400,
            content={
                "jsonrpc": "2.0",
                "id": None,
                "error": {"code": -32700, "message": "無法解析 JSON 請求"},
            },
        )
    result = mcp_protocol.handle_jsonrpc(session, payload)
    if result is None:
        return Response(status_code=202)
    return JSONResponse(content=result)


@router.get("/sources")
def sources(
    query: str | None = None,
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, alias="pageSize", ge=1, le=100),
    session: Session = Depends(get_db),
) -> dict:
    return knowledge.list_sources(
        session,
        query=query,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/sources/import", status_code=202)
async def import_sources(
    files: list[UploadFile] = File(...),
    session: Session = Depends(get_db),
) -> dict:
    return await compilation.import_files(session, files)


@router.post("/sources/import-url", status_code=202)
async def import_source_url(
    payload: UrlImportRequest,
    session: Session = Depends(get_db),
) -> dict:
    return await compilation.import_url(session, payload.url, title=payload.title)


@router.get("/compile-runs")
def list_compile_runs(
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, alias="pageSize", ge=1, le=100),
    session: Session = Depends(get_db),
) -> dict:
    project = knowledge.current_project(session)
    statement = select(CompileRun).where(CompileRun.project_id == project.project_id)
    if status:
        statement = statement.where(CompileRun.status == status)
    runs = session.scalars(
        statement.order_by(CompileRun.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    superseded = knowledge.superseded_run_ids(session, list(runs))
    return {
        "items": [
            knowledge.compile_run_view(run, superseded=run.run_id in superseded) for run in runs
        ]
    }


@router.get("/sources/{source_id}")
def get_source(source_id: str, session: Session = Depends(get_db)) -> dict:
    return knowledge.source_detail(session, source_id)


@router.get("/source-versions/{source_version_id}/content")
def get_source_content(source_version_id: str, session: Session = Depends(get_db)) -> dict:
    return knowledge.source_version_content(session, source_version_id)


@router.get("/compile-runs/{run_id}")
def get_compile_run(run_id: str, session: Session = Depends(get_db)) -> dict:
    run = session.get(CompileRun, run_id)
    if not run:
        raise LookupError("處理任務不存在")
    superseded = run.run_id in knowledge.superseded_run_ids(session, [run])
    return knowledge.compile_run_view(run, superseded=superseded)


@router.get("/compile-runs/{run_id}/review")
def get_compile_review(run_id: str, session: Session = Depends(get_db)) -> dict:
    return compilation.review_view(session, run_id)


@router.post("/compile-runs/{run_id}/accept")
def accept_compile_run(run_id: str, session: Session = Depends(get_db)) -> dict:
    return compilation.accept_run(session, run_id)


@router.post("/compile-runs/{run_id}/retry", status_code=202)
async def retry_compile_run(run_id: str, session: Session = Depends(get_db)) -> dict:
    return compilation.retry_run(session, run_id)


@router.get("/compile-runs/{run_id}/events")
async def compile_events(
    run_id: str,
    last_event_id_header: str | None = Header(default=None, alias="Last-Event-ID"),
    last_event_id_query: int = Query(default=0, alias="lastEventId", ge=0),
) -> StreamingResponse:
    last_event_id = int(last_event_id_header or last_event_id_query or 0)
    return StreamingResponse(
        _compile_event_stream(run_id, last_event_id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


async def _compile_event_stream(run_id: str, last_event_id: int) -> AsyncIterator[str]:
    cursor = last_event_id
    idle_ticks = 0
    while True:
        with session_factory()() as session:
            run = session.get(CompileRun, run_id)
            if not run:
                payload = {"code": "compile_run_not_found", "message": "處理任務不存在"}
                yield f"event: error\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
                return
            events = session.scalars(
                select(CompileEvent)
                .where(CompileEvent.run_id == run_id, CompileEvent.sequence > cursor)
                .order_by(CompileEvent.sequence)
            ).all()
            for event in events:
                cursor = event.sequence
                payload = {
                    "runId": run_id,
                    "status": run.status,
                    "stage": event.stage,
                    "message": event.message,
                    "counts": event.counts,
                    "objectId": event.object_id,
                    "createdAt": event.created_at.isoformat(),
                }
                yield (
                    f"id: {event.sequence}\nevent: compile\n"
                    f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"
                )
            terminal = (
                run.status in compilation.TERMINAL_RUN_STATES or run.status == "awaiting_review"
            )
        if terminal and not events:
            return
        idle_ticks += 1
        if idle_ticks % 40 == 0:
            yield ": keep-alive\n\n"
        await asyncio.sleep(0.25)


@router.get("/governance/lint")
def get_governance_lint(
    project_id: str | None = Query(default=None, alias="projectId"),
    session: Session = Depends(get_db),
) -> dict:
    return governance.lint_workspace(session, project_id=project_id)


@router.post("/governance/lint/contradictions")
async def post_governance_contradictions(
    payload: ContradictionCheckRequest,
    project_id: str | None = Query(default=None, alias="projectId"),
    session: Session = Depends(get_db),
) -> dict:
    return await governance.detect_contradictions_with_ai(
        session,
        project_id=project_id,
        max_pairs=payload.maxPairs,
    )


@router.get("/governance/snapshots")
def get_governance_snapshots(
    project_id: str | None = Query(default=None, alias="projectId"),
    session: Session = Depends(get_db),
) -> dict:
    return governance.list_snapshots(session, project_id=project_id)


@router.get("/governance/snapshots/diff")
def get_governance_snapshots_diff(
    from_snapshot_id: str = Query(..., alias="from", min_length=1),
    to_snapshot_id: str = Query(..., alias="to", min_length=1),
    project_id: str | None = Query(default=None, alias="projectId"),
    session: Session = Depends(get_db),
) -> dict:
    return governance.diff_snapshots(
        session,
        from_snapshot_id,
        to_snapshot_id,
        project_id=project_id,
    )


@router.post("/governance/snapshots/{snapshot_id}/rollback")
def post_governance_snapshot_rollback(
    snapshot_id: str,
    project_id: str | None = Query(default=None, alias="projectId"),
    session: Session = Depends(get_db),
) -> dict:
    return governance.rollback_snapshot(session, snapshot_id, project_id=project_id)


@router.get("/knowledge")
def list_knowledge(
    query: str | None = None,
    domain: str | None = None,
    knowledge_type: str | None = Query(default=None, alias="type"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=36, alias="pageSize", ge=1, le=100),
    session: Session = Depends(get_db),
) -> dict:
    return knowledge.list_knowledge(
        session,
        query=query,
        domain=domain,
        knowledge_type=knowledge_type,
        page=page,
        page_size=page_size,
    )


@router.get("/knowledge/{knowledge_id}")
def get_knowledge(knowledge_id: str, session: Session = Depends(get_db)) -> dict:
    return knowledge.knowledge_detail(session, knowledge_id)


@router.get("/evidence/{evidence_id}")
def get_evidence(evidence_id: str, session: Session = Depends(get_db)) -> dict:
    return knowledge.evidence_detail(session, evidence_id)


@router.get("/relations/{relation_id}")
def get_relation(relation_id: str, session: Session = Depends(get_db)) -> dict:
    return knowledge.relation_detail(session, relation_id)


@router.get("/graph")
def graph(session: Session = Depends(get_db)) -> dict:
    return knowledge.graph_projection(session)


@router.get("/suggested-questions")
def get_suggested_questions(session: Session = Depends(get_db)) -> dict:
    return knowledge.suggested_questions(session)


@router.get("/conversations")
def get_conversations(session: Session = Depends(get_db)) -> dict:
    return {"items": qa.list_conversations(session)}


@router.post("/conversations", status_code=201)
def create_conversation(
    payload: ConversationCreate,
    session: Session = Depends(get_db),
) -> dict:
    return qa.create_conversation(session, payload.contextKnowledgeIds)


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: str, session: Session = Depends(get_db)) -> dict:
    return qa.get_conversation(session, conversation_id)


@router.post("/conversations/{conversation_id}/questions", status_code=202)
async def create_question(
    conversation_id: str,
    payload: QuestionCreate,
    session: Session = Depends(get_db),
) -> dict:
    return qa.submit_question(session, conversation_id, payload.question)


@router.get("/answers/{answer_id}")
def get_answer(answer_id: str, session: Session = Depends(get_db)) -> dict:
    return qa.get_answer(session, answer_id)


@router.post("/answers/{answer_id}/retry", status_code=202)
async def retry_answer(answer_id: str, session: Session = Depends(get_db)) -> dict:
    return qa.retry_answer(session, answer_id)


@router.post("/answers/{answer_id}/distill", status_code=201)
def distill_answer(
    answer_id: str,
    payload: AnswerDistillRequest,
    session: Session = Depends(get_db),
) -> dict:
    return governance.distill_answer_to_knowledge(
        session,
        answer_id,
        title=payload.title,
        domain=payload.domain,
        summary=payload.summary,
        markdown=payload.markdown,
        publish_immediately=payload.publishImmediately,
    )


@router.get("/answers/{answer_id}/events")
async def answer_events(
    answer_id: str,
    last_event_id_header: str | None = Header(default=None, alias="Last-Event-ID"),
    last_event_id_query: int = Query(default=0, alias="lastEventId", ge=0),
) -> StreamingResponse:
    last_event_id = int(last_event_id_header or last_event_id_query or 0)
    return StreamingResponse(
        _answer_event_stream(answer_id, last_event_id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


async def _answer_event_stream(answer_id: str, last_event_id: int) -> AsyncIterator[str]:
    cursor = last_event_id
    idle_ticks = 0
    while True:
        with session_factory()() as session:
            answer = session.get(Answer, answer_id)
            if not answer:
                payload = {"code": "answer_not_found", "message": "回答不存在"}
                yield f"event: error\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
                return
            events = session.scalars(
                select(AnswerEvent)
                .where(AnswerEvent.answer_id == answer_id, AnswerEvent.sequence > cursor)
                .order_by(AnswerEvent.sequence)
            ).all()
            for event in events:
                cursor = event.sequence
                yield (
                    f"id: {event.sequence}\nevent: {event.event_type}\n"
                    f"data: {json.dumps(event.payload, ensure_ascii=False)}\n\n"
                )
            terminal = answer.status in {"completed", "failed", "insufficient"}
        if terminal and not events:
            return
        idle_ticks += 1
        if idle_ticks % 40 == 0:
            yield ": keep-alive\n\n"
        await asyncio.sleep(0.1)


@router.get("/settings/deepseek")
def get_deepseek(session: Session = Depends(get_db)) -> dict:
    return settings.get_deepseek_settings(session)


@router.put("/settings/deepseek")
def put_deepseek(
    payload: DeepSeekSettingsUpdate,
    session: Session = Depends(get_db),
) -> dict:
    return settings.update_deepseek_settings(session, payload.model_dump())


@router.post("/settings/deepseek/test")
async def test_deepseek(session: Session = Depends(get_db)) -> dict:
    return await settings.test_deepseek_settings(session)


@router.get("/settings/ai")
async def get_ai(session: Session = Depends(get_db)) -> dict:
    return await settings.get_ai_settings(session)


@router.put("/settings/ai")
async def put_ai(
    payload: AISettingsUpdate,
    session: Session = Depends(get_db),
) -> dict:
    return await settings.update_ai_settings(session, payload.model_dump())


@router.post("/settings/ai/test")
async def test_ai(session: Session = Depends(get_db)) -> dict:
    return await settings.test_ai_settings(session)


@router.post("/settings/ai/logout")
async def logout_ai(
    payload: LogoutProviderRequest,
    session: Session = Depends(get_db),
) -> dict:
    return await settings.logout_ai_provider(session, payload.providerId)


@router.post("/settings/ai/codex/start")
async def start_codex() -> dict:
    return await settings.codex_start()


@router.post("/settings/ai/codex/poll")
async def poll_codex(
    payload: CodexPollRequest,
    session: Session = Depends(get_db),
) -> dict:
    return await settings.codex_poll(session, payload.flowId)


@router.post("/settings/ai/codex/cancel")
async def cancel_codex(payload: CodexPollRequest) -> dict:
    return await settings.codex_cancel(payload.flowId)


@router.post("/settings/ai/oauth/start")
async def start_oauth(payload: OAuthStartRequest) -> dict:
    return await settings.oauth_start(payload.providerId, payload.returnUrl)


@router.get("/settings/ai/oauth/status")
async def status_oauth(
    id: str = Query(..., min_length=1, max_length=128),
    session: Session = Depends(get_db),
) -> dict:
    return await settings.oauth_status(session, id)


@router.post("/settings/ai/oauth/reply")
async def reply_oauth(payload: OAuthReplyRequest) -> dict:
    return await settings.oauth_reply(payload.id, payload.promptId, payload.value)


@router.post("/settings/ai/oauth/cancel")
async def cancel_oauth(payload: OAuthCancelRequest) -> dict:
    return await settings.oauth_cancel(payload.id)


@router.get("/settings/appearance")
def get_appearance(session: Session = Depends(get_db)) -> dict:
    return settings.get_appearance(session)


@router.put("/settings/appearance")
def put_appearance(
    payload: AppearanceUpdate,
    session: Session = Depends(get_db),
) -> dict:
    return settings.update_appearance(session, payload.model_dump())
