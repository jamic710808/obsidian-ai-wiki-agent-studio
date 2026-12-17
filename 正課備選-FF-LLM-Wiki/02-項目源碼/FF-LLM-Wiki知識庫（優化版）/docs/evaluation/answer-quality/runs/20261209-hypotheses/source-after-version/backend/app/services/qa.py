from __future__ import annotations

import asyncio
import re
import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.adapters.deepseek import DeepSeekError
from app.db.models import (
    Answer,
    AnswerEvent,
    Conversation,
    Evidence,
    KnowledgeItem,
    Message,
    Snapshot,
    Source,
    SourceVersion,
)
from app.db.session import session_factory
from app.services.knowledge import (
    answer_view,
    conversation_detail,
    conversation_view,
    current_project,
    current_snapshot,
    search_knowledge,
)
from app.services.settings import get_client

_answer_tasks: set[asyncio.Task] = set()


def list_conversations(session: Session) -> list[dict]:
    conversations = session.scalars(
        select(Conversation).order_by(Conversation.updated_at.desc()).limit(40)
    ).all()
    return [conversation_view(item) for item in conversations]


def create_conversation(session: Session, context_knowledge_ids: list[str] | None = None) -> dict:
    project = current_project(session)
    conversation = Conversation(
        conversation_id=f"CONV-{uuid.uuid4().hex.upper()}",
        project_id=project.project_id,
        title="新對話",
        context_knowledge_ids=list(dict.fromkeys(context_knowledge_ids or [])),
    )
    session.add(conversation)
    session.commit()
    return conversation_view(conversation)


def submit_question(session: Session, conversation_id: str, question: str) -> dict:
    conversation = session.get(Conversation, conversation_id)
    if not conversation:
        raise LookupError("對話不存在")
    normalized = question.strip()
    if not normalized:
        raise ValueError("問題不能為空")
    if len(normalized) > 4000:
        raise ValueError("問題內容過長")
    snapshot = current_snapshot(session)
    question_message = Message(
        message_id=f"MSG-{uuid.uuid4().hex.upper()}",
        conversation_id=conversation_id,
        role="user",
        content=normalized,
    )
    answer = Answer(
        answer_id=f"ANS-{uuid.uuid4().hex.upper()}",
        conversation_id=conversation_id,
        question_message_id=question_message.message_id,
        snapshot_id=snapshot.snapshot_id,
        status="received",
    )
    session.add(question_message)
    session.flush()
    session.add(answer)
    if conversation.title == "新對話":
        conversation.title = normalized[:32]
    conversation.updated_at = datetime.now(UTC)
    session.commit()
    _schedule_answer(answer.answer_id)
    return {
        "answerId": answer.answer_id,
        "conversationId": conversation_id,
        "snapshotId": snapshot.snapshot_id,
        "status": "received",
    }


def _schedule_answer(answer_id: str) -> None:
    task = asyncio.create_task(generate_answer(answer_id), name=f"answer:{answer_id}")
    _answer_tasks.add(task)
    task.add_done_callback(_answer_tasks.discard)


def _record_answer_event(session: Session, answer: Answer, event_type: str, payload: dict) -> None:
    last_sequence = (
        session.scalar(
            select(func.max(AnswerEvent.sequence)).where(AnswerEvent.answer_id == answer.answer_id)
        )
        or 0
    )
    session.add(
        AnswerEvent(
            answer_id=answer.answer_id,
            sequence=last_sequence + 1,
            event_type=event_type,
            payload=payload,
        )
    )
    session.commit()


def _build_evidence(session: Session, items: list[KnowledgeItem], *, limit: int = 12) -> list[dict]:
    payload: list[dict] = []
    seen: set[str] = set()
    for item in items:
        for evidence_id in item.evidence_ids or []:
            if evidence_id in seen:
                continue
            evidence = session.get(Evidence, evidence_id)
            if not evidence:
                continue
            source = session.get(Source, evidence.source_id)
            payload.append(
                {
                    "evidenceId": evidence.evidence_id,
                    "knowledgeId": item.knowledge_id,
                    "knowledgeTitle": item.title,
                    "sourceId": evidence.source_id,
                    "sourceVersionId": evidence.source_version_id,
                    "sourceTitle": source.title if source else evidence.source_id,
                    "quote": evidence.quote,
                    "charStart": evidence.char_start,
                    "charEnd": evidence.char_end,
                }
            )
            seen.add(evidence_id)
            if len(payload) >= limit:
                break
        if len(payload) >= limit:
            break
    if not payload:
        return payload

    snapshot = session.get(Snapshot, items[0].snapshot_id)
    if not snapshot:
        return payload
    # Source revision numbers and knowledge release versions are different namespaces.
    # Use accepted membership, never Source.current_version_id (it may be unpublished).
    memberships = session.execute(
        select(Snapshot.version, KnowledgeItem.source_version_ids)
        .join(KnowledgeItem, KnowledgeItem.snapshot_id == Snapshot.snapshot_id)
        .where(
            Snapshot.project_id == snapshot.project_id,
            Snapshot.status == "accepted",
            Snapshot.accepted_at <= snapshot.accepted_at,
            KnowledgeItem.knowledge_id.in_([item.knowledge_id for item in items]),
        )
        .order_by(Snapshot.accepted_at, Snapshot.snapshot_id)
    ).all()
    active_versions = {vid for item in items for vid in item.source_version_ids or []}
    provided_versions = {entry["sourceVersionId"] for entry in payload}
    versions = session.scalars(
        select(SourceVersion).where(
            SourceVersion.source_version_id.in_(active_versions | provided_versions)
        )
    ).all()
    by_version = {version.source_version_id: version for version in versions}
    superseded = {
        version.supersedes for version in versions
        if version.supersedes and version.source_version_id in active_versions
    }
    for entry in payload:
        version = by_version.get(entry["sourceVersionId"])
        if not version:
            continue
        entry.update(
            sourceDocumentVersion=version.version,
            supersedes=version.supersedes,
            knowledgeVersions=list(dict.fromkeys(
                label for label, ids in memberships if version.source_version_id in (ids or [])
            )),
            activeInSnapshot=(
                version.source_version_id in active_versions
                and version.source_version_id not in superseded
            ),
        )
    return payload


async def generate_answer(answer_id: str) -> None:
    with session_factory()() as session:
        answer = session.get(Answer, answer_id)
        if not answer or answer.status in {"completed", "failed", "insufficient"}:
            return
        question_message = session.get(Message, answer.question_message_id)
        if not question_message:
            return
        try:
            answer.status = "retrieving"
            _record_answer_event(
                session,
                answer,
                "stage",
                {"stage": "retrieving", "message": "正在檢索當前知識版本"},
            )
            items = search_knowledge(session, answer.snapshot_id, question_message.content, limit=8)
            evidence = _build_evidence(session, items)
            answer.related_knowledge_ids = [item.knowledge_id for item in items]
            answer.retrieved_source_count = len({item["sourceId"] for item in evidence})
            if not evidence:
                answer.status = "insufficient"
                answer.evidence_status = "insufficient"
                answer.content = (
                    "當前知識中無法確認這個問題。已檢索當前知識版本，但沒有找到能夠支持確定結論的來源證據。"
                    "你可以換一種問法，或在資料管理中補充相關資料後重新生成知識。"
                )
                answer.completed_at = datetime.now(UTC)
                message = Message(
                    message_id=f"MSG-{uuid.uuid4().hex.upper()}",
                    conversation_id=answer.conversation_id,
                    role="assistant",
                    content=answer.content,
                )
                session.add(message)
                session.flush()
                answer.answer_message_id = message.message_id
                session.commit()
                _record_answer_event(session, answer, "final", answer_view(answer))
                return

            answer.status = "organizing"
            _record_answer_event(
                session,
                answer,
                "stage",
                {
                    "stage": "organizing",
                    "message": "正在整理可引用證據",
                    "knowledgeCount": len(items),
                    "sourceCount": answer.retrieved_source_count,
                },
            )
            profile, client = get_client(session, require_available=True)
            answer.model_id = profile.model_id
            answer.status = "generating"
            _record_answer_event(
                session,
                answer,
                "stage",
                {"stage": "generating", "message": "正在生成帶引用的回答"},
            )
            full_content = ""
            pending_chunk = ""
            async for chunk in client.stream_answer(
                question=question_message.content, evidence=evidence
            ):
                full_content += chunk
                pending_chunk += chunk
                if len(pending_chunk) >= 12 or pending_chunk.endswith(("。", "！", "？", "；", "\n")):
                    _record_answer_event(session, answer, "chunk", {"text": pending_chunk})
                    pending_chunk = ""
            if pending_chunk:
                _record_answer_event(session, answer, "chunk", {"text": pending_chunk})
            if not full_content.strip():
                raise DeepSeekError("empty_answer", "DeepSeek 沒有返回可用回答")

            used_indexes = {
                int(match)
                for match in re.findall(r"\[(\d{1,2})\]", full_content)
                if 1 <= int(match) <= len(evidence)
            }
            citations = [{"index": index, **evidence[index - 1]} for index in sorted(used_indexes)]
            answer.content = full_content.strip()
            answer.citations = citations
            answer.used_source_count = len({item["sourceId"] for item in citations})
            answer.evidence_status = "sufficient" if citations else "limited"
            answer.status = "completed"
            answer.completed_at = datetime.now(UTC)
            message = Message(
                message_id=f"MSG-{uuid.uuid4().hex.upper()}",
                conversation_id=answer.conversation_id,
                role="assistant",
                content=answer.content,
            )
            session.add(message)
            session.flush()
            answer.answer_message_id = message.message_id
            conversation = session.get(Conversation, answer.conversation_id)
            if conversation:
                conversation.updated_at = datetime.now(UTC)
            session.commit()
            _record_answer_event(session, answer, "final", answer_view(answer))
        except DeepSeekError as exc:
            answer = session.get(Answer, answer_id)
            if not answer:
                return
            answer.status = "failed"
            answer.error_code = exc.code
            answer.error_message = exc.message
            answer.completed_at = datetime.now(UTC)
            session.commit()
            _record_answer_event(session, answer, "error", answer_view(answer))
        except Exception:
            answer = session.get(Answer, answer_id)
            if not answer:
                return
            answer.status = "failed"
            answer.error_code = "answer_internal_error"
            answer.error_message = "回答未完成，可以重試當前問題"
            answer.completed_at = datetime.now(UTC)
            session.commit()
            _record_answer_event(session, answer, "error", answer_view(answer))


def get_answer(session: Session, answer_id: str) -> dict:
    answer = session.get(Answer, answer_id)
    if not answer:
        raise LookupError("回答不存在")
    return answer_view(answer)


def get_conversation(session: Session, conversation_id: str) -> dict:
    return conversation_detail(session, conversation_id)


def retry_answer(session: Session, answer_id: str) -> dict:
    previous = session.get(Answer, answer_id)
    if not previous:
        raise LookupError("回答不存在")
    if previous.status != "failed":
        raise ValueError("只有失敗的回答可以重試")
    question = session.get(Message, previous.question_message_id)
    if not question:
        raise LookupError("原問題不存在")
    return submit_question(session, previous.conversation_id, question.content)


async def stop_answer_tasks() -> None:
    for task in tuple(_answer_tasks):
        task.cancel()
    if _answer_tasks:
        await asyncio.gather(*tuple(_answer_tasks), return_exceptions=True)
