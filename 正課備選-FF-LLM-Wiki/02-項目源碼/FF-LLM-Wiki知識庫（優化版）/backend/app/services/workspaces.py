"""多知識庫工作區生命週期管理（建立、查詢、編輯、切換與安全級聯刪除）。"""

from __future__ import annotations

import shutil
import uuid
from datetime import UTC, datetime

from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.models import (
    Answer,
    AnswerEvent,
    AppPreference,
    CompileEvent,
    CompileRun,
    Conversation,
    Evidence,
    KnowledgeItem,
    Message,
    Project,
    Relation,
    Snapshot,
    Source,
    SourceVersion,
    SuggestedQuestion,
)
from app.services.domains import VALID_TEMPLATE_IDS, list_domain_templates, resolve_template_id
from app.services.seed import PROJECT_ID

ACTIVE_COMPILE_STATES = {"queued", "running", "publishing"}


def _iso(value: datetime | None) -> str | None:
    if not value:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    return value.isoformat()


def _ensure_preference(session: Session) -> AppPreference:
    preference = session.get(AppPreference, "default")
    if not preference:
        preference = AppPreference(
            preference_id="default",
            theme_preference="dark",
            reduce_motion=False,
            active_project_id=PROJECT_ID,
        )
        session.add(preference)
        session.flush()
    return preference


def workspace_summary(
    session: Session,
    project: Project,
    *,
    active_project_id: str | None,
) -> dict:
    snapshot = (
        session.get(Snapshot, project.current_snapshot_id)
        if project.current_snapshot_id
        else None
    )
    source_count = (
        session.scalar(
            select(func.count()).select_from(Source).where(Source.project_id == project.project_id)
        )
        or 0
    )
    return {
        "projectId": project.project_id,
        "name": project.name,
        "description": project.description or "",
        "domainTemplate": resolve_template_id(project.domain_template),
        "isBuiltin": project.project_id == PROJECT_ID,
        "isActive": project.project_id == active_project_id,
        "sourceCount": source_count,
        "knowledgeCount": snapshot.knowledge_count if snapshot else 0,
        "relationCount": snapshot.relation_count if snapshot else 0,
        "currentSnapshotId": project.current_snapshot_id,
        "initializedAt": _iso(project.initialized_at),
        "updatedAt": _iso(project.updated_at),
    }


def list_workspaces(session: Session) -> list[dict]:
    preference = session.get(AppPreference, "default")
    active_id = preference.active_project_id if preference else PROJECT_ID
    projects = session.scalars(
        select(Project).order_by(Project.initialized_at.asc(), Project.project_id.asc())
    ).all()
    if active_id not in {item.project_id for item in projects} and projects:
        active_id = (
            PROJECT_ID
            if any(item.project_id == PROJECT_ID for item in projects)
            else projects[0].project_id
        )
    return [
        workspace_summary(session, project, active_project_id=active_id) for project in projects
    ]


def list_workspaces_payload(session: Session) -> dict:
    return {
        "items": list_workspaces(session),
        "domainTemplates": list_domain_templates(),
    }


def create_workspace(
    session: Session,
    *,
    name: str,
    description: str = "",
    domain_template: str = "general",
    activate: bool = True,
) -> dict:
    clean_name = name.strip()
    if not clean_name:
        raise ValueError("工作區名稱不能為空")
    if len(clean_name) > 120:
        raise ValueError("工作區名稱不能超過 120 個字元")
    clean_desc = (description or "").strip()[:500]
    if domain_template not in VALID_TEMPLATE_IDS:
        raise ValueError("不支援的領域模板類型")

    existing = session.scalar(
        select(Project).where(func.lower(Project.name) == clean_name.lower()).limit(1)
    )
    if existing:
        raise ValueError("已存在相同名稱的工作區，請改用其他名稱")

    now = datetime.now(UTC)
    project_id = f"PROJECT-WS-{uuid.uuid4().hex[:12].upper()}"
    project = Project(
        project_id=project_id,
        name=clean_name,
        description=clean_desc,
        domain_template=domain_template,
        current_snapshot_id=None,
        seeded_version=None,
        initialized_at=now,
        updated_at=now,
    )
    session.add(project)
    session.flush()

    preference = _ensure_preference(session)
    if activate or not preference.active_project_id:
        preference.active_project_id = project_id
        preference.updated_at = now

    session.commit()
    return workspace_summary(
        session,
        project,
        active_project_id=preference.active_project_id,
    )


def update_workspace(
    session: Session,
    project_id: str,
    *,
    name: str,
    description: str = "",
) -> dict:
    project = session.get(Project, project_id)
    if not project:
        raise LookupError("工作區不存在")

    clean_name = name.strip()
    if not clean_name:
        raise ValueError("工作區名稱不能為空")
    if len(clean_name) > 120:
        raise ValueError("工作區名稱不能超過 120 個字元")

    duplicate = session.scalar(
        select(Project)
        .where(
            Project.project_id != project_id,
            func.lower(Project.name) == clean_name.lower(),
        )
        .limit(1)
    )
    if duplicate:
        raise ValueError("已存在相同名稱的工作區，請改用其他名稱")

    project.name = clean_name
    project.description = (description or "").strip()[:500]
    project.updated_at = datetime.now(UTC)
    session.commit()

    preference = session.get(AppPreference, "default")
    active_id = preference.active_project_id if preference else PROJECT_ID
    return workspace_summary(session, project, active_project_id=active_id)


def activate_workspace(session: Session, project_id: str) -> dict:
    project = session.get(Project, project_id)
    if not project:
        raise LookupError("工作區不存在")
    preference = _ensure_preference(session)
    preference.active_project_id = project.project_id
    preference.updated_at = datetime.now(UTC)
    session.commit()

    from app.services.knowledge import bootstrap_view

    return bootstrap_view(session)


def _safe_remove_source_dirs(source_ids: list[str]) -> None:
    if not source_ids:
        return
    sources_root = (get_settings().data_dir / "sources").resolve()
    for source_id in source_ids:
        if not source_id or "/" in source_id or "\\" in source_id or ".." in source_id:
            continue
        candidate = (sources_root / source_id).resolve()
        if candidate.parent != sources_root:
            continue
        if candidate.is_dir():
            shutil.rmtree(candidate, ignore_errors=True)


def delete_workspace(session: Session, project_id: str, *, confirm_name: str) -> dict:
    project = session.get(Project, project_id)
    if not project:
        raise LookupError("工作區不存在")
    if project.project_id == PROJECT_ID:
        raise ValueError("內置知識工作區受系統保護，無法刪除")

    total_projects = session.scalar(select(func.count()).select_from(Project)) or 0
    if total_projects <= 1:
        raise ValueError("系統至少必須保留一個知識工作區")

    if confirm_name.strip() != project.name.strip():
        raise ValueError("輸入的確認名稱與工作區名稱不一致，已取消刪除")

    running_compile = session.scalar(
        select(CompileRun)
        .where(
            CompileRun.project_id == project_id,
            CompileRun.status.in_(ACTIVE_COMPILE_STATES),
        )
        .limit(1)
    )
    if running_compile:
        raise ValueError("該工作區仍有執行中的資料處理任務，請等待完成後再刪除")

    conversation_ids = list(
        session.scalars(
            select(Conversation.conversation_id).where(Conversation.project_id == project_id)
        ).all()
    )
    answer_ids = (
        list(
            session.scalars(
                select(Answer.answer_id).where(Answer.conversation_id.in_(conversation_ids))
            ).all()
        )
        if conversation_ids
        else []
    )
    run_ids = list(
        session.scalars(
            select(CompileRun.run_id).where(CompileRun.project_id == project_id)
        ).all()
    )
    snapshot_ids = list(
        session.scalars(
            select(Snapshot.snapshot_id).where(Snapshot.project_id == project_id)
        ).all()
    )
    source_ids = list(
        session.scalars(select(Source.source_id).where(Source.project_id == project_id)).all()
    )

    # 嚴格依外鍵依賴順序由子表向父表清除，並同步移除 FTS5 索引
    if answer_ids:
        session.execute(delete(AnswerEvent).where(AnswerEvent.answer_id.in_(answer_ids)))
    if conversation_ids:
        session.execute(delete(Answer).where(Answer.conversation_id.in_(conversation_ids)))
        session.execute(delete(Message).where(Message.conversation_id.in_(conversation_ids)))
        session.execute(delete(Conversation).where(Conversation.project_id == project_id))

    if run_ids:
        session.execute(delete(CompileEvent).where(CompileEvent.run_id.in_(run_ids)))
        session.execute(delete(CompileRun).where(CompileRun.project_id == project_id))

    if snapshot_ids:
        session.execute(
            delete(SuggestedQuestion).where(SuggestedQuestion.snapshot_id.in_(snapshot_ids))
        )
        session.execute(delete(Relation).where(Relation.snapshot_id.in_(snapshot_ids)))
        session.execute(delete(KnowledgeItem).where(KnowledgeItem.snapshot_id.in_(snapshot_ids)))
        for snap_id in snapshot_ids:
            session.execute(
                text("DELETE FROM knowledge_search WHERE snapshot_id = :snapshot_id"),
                {"snapshot_id": snap_id},
            )

    if source_ids:
        session.execute(delete(Evidence).where(Evidence.source_id.in_(source_ids)))
        session.execute(delete(SourceVersion).where(SourceVersion.source_id.in_(source_ids)))
        session.execute(delete(Source).where(Source.project_id == project_id))

    if snapshot_ids:
        session.execute(delete(Snapshot).where(Snapshot.project_id == project_id))

    session.execute(delete(Project).where(Project.project_id == project_id))

    preference = _ensure_preference(session)
    if preference.active_project_id == project_id:
        fallback = session.get(Project, PROJECT_ID) or session.scalar(
            select(Project).order_by(Project.initialized_at.asc()).limit(1)
        )
        preference.active_project_id = fallback.project_id if fallback else None
        preference.updated_at = datetime.now(UTC)

    session.commit()
    _safe_remove_source_dirs(source_ids)

    from app.services.knowledge import bootstrap_view

    return {
        "deletedProjectId": project_id,
        "bootstrap": bootstrap_view(session),
    }
