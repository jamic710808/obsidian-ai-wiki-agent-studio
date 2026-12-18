from __future__ import annotations

import hashlib
import math
import re
from collections import Counter, defaultdict
from datetime import UTC, datetime

from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session

from app.db.models import (
    Answer,
    AppPreference,
    CompileRun,
    Conversation,
    Evidence,
    KnowledgeItem,
    Message,
    ModelProfile,
    Project,
    Relation,
    Snapshot,
    Source,
    SourceVersion,
    SuggestedQuestion,
)
from app.services.domains import (
    RETAIL_DOMAINS,
    default_domain,
    get_domain_by_id,
    get_domains,
    list_domain_templates,
    resolve_template_id,
)
from app.services.seed import PROJECT_ID
from app.services.workspaces import list_workspaces

DOMAIN_META = RETAIL_DOMAINS
DOMAIN_BY_ID = {item["id"]: {**item, "index": index} for index, item in enumerate(DOMAIN_META)}


def iso(value: datetime | None) -> str | None:
    if not value:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    return value.isoformat()


def current_project(session: Session, project_id: str | None = None) -> Project:
    if project_id:
        explicit = session.get(Project, project_id)
        if not explicit:
            raise LookupError("知識工作區不存在")
        return explicit
    preference = session.get(AppPreference, "default")
    project: Project | None = None
    if preference and preference.active_project_id:
        project = session.get(Project, preference.active_project_id)
    if not project:
        project = session.get(Project, PROJECT_ID)
    if not project:
        project = session.scalar(
            select(Project).order_by(Project.initialized_at.asc()).limit(1)
        )
    if not project:
        raise LookupError("知識項目尚未初始化")
    if preference and preference.active_project_id != project.project_id:
        preference.active_project_id = project.project_id
        session.commit()
    return project


def current_snapshot_optional(
    session: Session, project_id: str | None = None
) -> Snapshot | None:
    project = current_project(session, project_id=project_id)
    if not project.current_snapshot_id:
        return None
    return session.get(Snapshot, project.current_snapshot_id)


def current_snapshot(session: Session, project_id: str | None = None) -> Snapshot:
    snapshot = current_snapshot_optional(session, project_id=project_id)
    if not snapshot:
        raise LookupError("當前沒有已發佈的知識版本")
    return snapshot


def snapshot_summary(snapshot: Snapshot | None) -> dict | None:
    if not snapshot:
        return None
    return {
        "snapshotId": snapshot.snapshot_id,
        "version": snapshot.version,
        "status": snapshot.status,
        "acceptedAt": iso(snapshot.accepted_at),
        "knowledgeCount": snapshot.knowledge_count,
        "relationCount": snapshot.relation_count,
        "evidenceCount": snapshot.evidence_count,
        "sourceVersionCount": snapshot.source_version_count,
        "modelId": snapshot.model_id,
    }


def superseded_run_ids(session: Session, runs: list[CompileRun]) -> set[str]:
    """判定哪些失敗或中斷任務的原件版本已全部由後續完成的任務涵蓋。"""
    candidates = [run for run in runs if run.status in {"failed", "interrupted"}]
    if not candidates:
        return set()
    project_ids = {run.project_id for run in candidates}
    completed_runs = session.scalars(
        select(CompileRun).where(
            CompileRun.project_id.in_(project_ids),
            CompileRun.status == "completed",
        )
    ).all()
    superseded: set[str] = set()
    for run in candidates:
        target_versions = set(run.source_version_ids or [])
        if not target_versions:
            continue
        for newer in completed_runs:
            if newer.project_id != run.project_id or newer.run_id == run.run_id:
                continue
            if newer.created_at < run.created_at:
                continue
            if target_versions.issubset(set(newer.source_version_ids or [])):
                superseded.add(run.run_id)
                break
    return superseded


def compile_run_view(run: CompileRun, *, superseded: bool = False) -> dict:
    can_retry = run.status in {"failed", "interrupted"} and not superseded
    return {
        "runId": run.run_id,
        "status": run.status,
        "stage": run.stage,
        "sourceVersionIds": run.source_version_ids,
        "counts": run.counts or {},
        "issues": run.issues or [],
        "modelId": run.model_id,
        "publishedSnapshotId": run.published_snapshot_id,
        "superseded": superseded,
        "canRetry": can_retry,
        "error": (
            {"code": run.error_code, "message": run.error_message, "retryable": can_retry}
            if run.error_code
            else None
        ),
        "createdAt": iso(run.created_at),
        "updatedAt": iso(run.updated_at),
    }


def bootstrap_view(session: Session) -> dict:
    project = current_project(session)
    snapshot = (
        session.get(Snapshot, project.current_snapshot_id) if project.current_snapshot_id else None
    )
    preference = session.get(AppPreference, "default")
    profile = session.get(ModelProfile, preference.default_model_profile_id) if preference else None
    active_runs = session.scalars(
        select(CompileRun)
        .where(
            CompileRun.project_id == project.project_id,
            CompileRun.status.in_(["queued", "running", "awaiting_review", "publishing"]),
        )
        .order_by(CompileRun.created_at.desc())
    ).all()
    recent = session.scalars(
        select(Conversation)
        .where(Conversation.project_id == project.project_id)
        .order_by(Conversation.updated_at.desc())
        .limit(12)
    ).all()
    source_count = (
        session.scalar(
            select(func.count()).select_from(Source).where(Source.project_id == project.project_id)
        )
        or 0
    )
    version_count = (
        session.scalar(
            select(func.count())
            .select_from(SourceVersion)
            .join(Source, SourceVersion.source_id == Source.source_id)
            .where(Source.project_id == project.project_id)
        )
        or 0
    )
    return {
        "productName": "FF - LLM Wiki知識庫",
        "attribution": "@2026 賦範空間 獨家自研",
        "project": {
            "projectId": project.project_id,
            "name": project.name,
            "description": project.description or "",
            "domainTemplate": resolve_template_id(project.domain_template),
            "isBuiltin": project.project_id == PROJECT_ID,
            "sourceCount": source_count,
            "sourceVersionCount": version_count,
            "seededVersion": project.seeded_version,
        },
        "workspaces": list_workspaces(session),
        "domainTemplates": list_domain_templates(),
        "snapshot": snapshot_summary(snapshot),
        "appearance": appearance_view(preference),
        "model": model_profile_view(profile),
        "activeCompileRuns": [compile_run_view(run) for run in active_runs],
        "recentConversations": [conversation_view(item) for item in recent],
    }


def source_view(source: Source, version_count: int | None = None) -> dict:
    return {
        "sourceId": source.source_id,
        "title": source.title,
        "filename": source.filename,
        "domain": source.domain,
        "documentType": source.document_type,
        "currentVersionId": source.current_version_id,
        "versionCount": version_count,
        "status": source.status,
        "knowledgeCount": source.knowledge_count,
        "importedAt": iso(source.imported_at),
        "updatedAt": iso(source.updated_at),
    }


def list_sources(
    session: Session,
    *,
    query: str | None = None,
    status: str | None = None,
    page: int = 1,
    page_size: int = 30,
    project_id: str | None = None,
) -> dict:
    project = current_project(session, project_id=project_id)
    conditions = [Source.project_id == project.project_id]
    if query:
        term = f"%{query.strip()}%"
        conditions.append(or_(Source.title.like(term), Source.filename.like(term)))
    if status:
        conditions.append(Source.status == status)
    statement = select(Source)
    count_statement = select(func.count()).select_from(Source)
    for condition in conditions:
        statement = statement.where(condition)
        count_statement = count_statement.where(condition)
    total = session.scalar(count_statement) or 0
    sources = session.scalars(
        statement.order_by(Source.updated_at.desc(), Source.source_id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    version_counts = dict(
        session.execute(
            select(SourceVersion.source_id, func.count(SourceVersion.source_version_id))
            .where(SourceVersion.source_id.in_([item.source_id for item in sources] or [""]))
            .group_by(SourceVersion.source_id)
        ).all()
    )
    return {
        "items": [source_view(item, version_counts.get(item.source_id, 0)) for item in sources],
        "page": page,
        "pageSize": page_size,
        "total": total,
    }


def source_detail(session: Session, source_id: str) -> dict:
    source = session.get(Source, source_id)
    if not source:
        raise LookupError("資料不存在")
    versions = session.scalars(
        select(SourceVersion)
        .where(SourceVersion.source_id == source_id)
        .order_by(SourceVersion.created_at.desc(), SourceVersion.version.desc())
    ).all()
    payload = source_view(source, len(versions))
    payload["versions"] = [source_version_view(item, include_content=False) for item in versions]
    return payload


def source_version_view(version: SourceVersion, *, include_content: bool) -> dict:
    payload = {
        "sourceVersionId": version.source_version_id,
        "sourceId": version.source_id,
        "version": version.version,
        "filename": version.original_filename,
        "mimeType": version.mime_type,
        "sizeBytes": version.size_bytes,
        "sha256": version.content_sha256,
        "supersedes": version.supersedes,
        "status": version.status,
        "createdAt": iso(version.created_at),
    }
    if include_content:
        payload["content"] = version.extracted_text
        payload["readOnly"] = True
    return payload


def source_version_content(session: Session, source_version_id: str) -> dict:
    version = session.get(SourceVersion, source_version_id)
    if not version:
        raise LookupError("資料版本不存在")
    payload = source_version_view(version, include_content=True)
    source = session.get(Source, version.source_id)
    payload["title"] = source.title if source else version.original_filename
    return payload


def list_knowledge(
    session: Session,
    *,
    query: str | None = None,
    domain: str | None = None,
    knowledge_type: str | None = None,
    page: int = 1,
    page_size: int = 36,
    project_id: str | None = None,
) -> dict:
    project = current_project(session, project_id=project_id)
    domains = get_domains(project.domain_template)
    snapshot = current_snapshot_optional(session, project_id=project.project_id)
    if not snapshot:
        return {
            "snapshotId": None,
            "items": [],
            "domains": domains,
            "page": page,
            "pageSize": page_size,
            "total": 0,
        }
    conditions = [KnowledgeItem.snapshot_id == snapshot.snapshot_id]
    if query:
        term = f"%{query.strip()}%"
        conditions.append(or_(KnowledgeItem.title.like(term), KnowledgeItem.summary.like(term)))
    if domain:
        conditions.append(KnowledgeItem.domain == domain)
    if knowledge_type:
        conditions.append(KnowledgeItem.type == knowledge_type)
    total = session.scalar(select(func.count()).select_from(KnowledgeItem).where(*conditions)) or 0
    items = session.scalars(
        select(KnowledgeItem)
        .where(*conditions)
        .order_by(KnowledgeItem.updated_at.desc(), KnowledgeItem.title)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return {
        "snapshotId": snapshot.snapshot_id,
        "items": [knowledge_summary(item) for item in items],
        "domains": domains,
        "page": page,
        "pageSize": page_size,
        "total": total,
    }


def knowledge_summary(item: KnowledgeItem) -> dict:
    return {
        "knowledgeId": item.knowledge_id,
        "snapshotId": item.snapshot_id,
        "slug": item.slug,
        "title": item.title,
        "type": item.type,
        "domain": item.domain,
        "summary": item.summary,
        "reviewStatus": item.review_status,
        "sourceCount": len(item.source_ids or []),
        "updatedAt": iso(item.updated_at),
    }


def knowledge_detail(
    session: Session, knowledge_id: str, *, project_id: str | None = None
) -> dict:
    snapshot = current_snapshot(session, project_id=project_id)
    item = session.scalar(
        select(KnowledgeItem).where(
            KnowledgeItem.snapshot_id == snapshot.snapshot_id,
            KnowledgeItem.knowledge_id == knowledge_id,
        )
    )
    if not item:
        raise LookupError("知識內容不存在")
    relations = session.scalars(
        select(Relation).where(
            Relation.snapshot_id == snapshot.snapshot_id,
            or_(
                Relation.source_knowledge_id == knowledge_id,
                Relation.target_knowledge_id == knowledge_id,
            ),
        )
    ).all()
    related_ids = {
        relation.target_knowledge_id
        if relation.source_knowledge_id == knowledge_id
        else relation.source_knowledge_id
        for relation in relations
    }
    related = session.scalars(
        select(KnowledgeItem).where(
            KnowledgeItem.snapshot_id == snapshot.snapshot_id,
            KnowledgeItem.knowledge_id.in_(related_ids or {""}),
        )
    ).all()
    related_by_id = {entry.knowledge_id: entry for entry in related}
    evidence = session.scalars(
        select(Evidence).where(Evidence.evidence_id.in_(item.evidence_ids or [""]))
    ).all()
    evidence_by_id = {entry.evidence_id: entry for entry in evidence}
    return {
        **knowledge_summary(item),
        "markdown": item.markdown,
        "sourceIds": item.source_ids,
        "sourceVersionIds": item.source_version_ids,
        "evidence": [
            evidence_summary(session, evidence_by_id[eid])
            for eid in item.evidence_ids
            if eid in evidence_by_id
        ],
        "relations": [
            relation_view(relation, related_by_id, current_id=knowledge_id)
            for relation in relations
        ],
    }


def evidence_summary(session: Session, evidence: Evidence) -> dict:
    source = session.get(Source, evidence.source_id)
    return {
        "evidenceId": evidence.evidence_id,
        "sourceId": evidence.source_id,
        "sourceVersionId": evidence.source_version_id,
        "sourceTitle": source.title if source else evidence.source_id,
        "kind": evidence.kind,
        "charStart": evidence.char_start,
        "charEnd": evidence.char_end,
        "quote": evidence.quote,
    }


def evidence_detail(session: Session, evidence_id: str) -> dict:
    evidence = session.get(Evidence, evidence_id)
    if not evidence:
        raise LookupError("引用證據不存在")
    version = session.get(SourceVersion, evidence.source_version_id)
    content = version.extracted_text if version else ""
    context_start = max(0, evidence.char_start - 280)
    context_end = min(len(content), evidence.char_end + 280)
    return {
        **evidence_summary(session, evidence),
        "path": evidence.path,
        "context": content[context_start:context_end],
        "contextStart": context_start,
        "matchStart": evidence.char_start - context_start,
        "matchEnd": evidence.char_end - context_start,
        "accessible": version is not None,
    }


def relation_detail(session: Session, relation_id: str) -> dict:
    snapshot = current_snapshot(session)
    relation = session.scalar(
        select(Relation).where(
            Relation.snapshot_id == snapshot.snapshot_id,
            Relation.relation_id == relation_id,
        )
    )
    if not relation:
        raise LookupError("知識關係不存在")
    endpoints = session.scalars(
        select(KnowledgeItem).where(
            KnowledgeItem.snapshot_id == snapshot.snapshot_id,
            KnowledgeItem.knowledge_id.in_(
                [relation.source_knowledge_id, relation.target_knowledge_id]
            ),
        )
    ).all()
    by_id = {item.knowledge_id: knowledge_summary(item) for item in endpoints}
    evidence = session.scalars(
        select(Evidence).where(Evidence.evidence_id.in_(relation.evidence_ids or [""]))
    ).all()
    return {
        "snapshotId": snapshot.snapshot_id,
        "relationId": relation.relation_id,
        "source": by_id.get(relation.source_knowledge_id),
        "target": by_id.get(relation.target_knowledge_id),
        "type": relation.type,
        "directed": relation.directed,
        "weight": relation.weight,
        "reviewStatus": relation.review_status,
        "evidence": [evidence_summary(session, item) for item in evidence],
    }


def relation_view(
    relation: Relation, related_by_id: dict[str, KnowledgeItem], *, current_id: str
) -> dict:
    other_id = (
        relation.target_knowledge_id
        if relation.source_knowledge_id == current_id
        else relation.source_knowledge_id
    )
    other = related_by_id.get(other_id)
    return {
        "relationId": relation.relation_id,
        "sourceKnowledgeId": relation.source_knowledge_id,
        "targetKnowledgeId": relation.target_knowledge_id,
        "type": relation.type,
        "directed": relation.directed,
        "weight": relation.weight,
        "reviewStatus": relation.review_status,
        "evidenceIds": relation.evidence_ids,
        "relatedKnowledge": knowledge_summary(other) if other else None,
    }


def graph_projection(session: Session, *, project_id: str | None = None) -> dict:
    project = current_project(session, project_id=project_id)
    domains = get_domains(project.domain_template)
    domain_by_id = get_domain_by_id(project.domain_template)
    fallback_domain = domain_by_id[default_domain(project.domain_template)]
    snapshot = current_snapshot_optional(session, project_id=project.project_id)
    if not snapshot:
        return {
            "snapshotId": None,
            "domains": domains,
            "nodes": [],
            "edges": [],
            "hierarchy": {
                "name": "知識圖譜",
                "children": [
                    {"id": domain["id"], "name": domain["name"], "children": []}
                    for domain in domains
                ],
            },
            "layoutSeed": 0,
            "counts": {"nodes": 0, "edges": 0},
        }
    items = session.scalars(
        select(KnowledgeItem).where(KnowledgeItem.snapshot_id == snapshot.snapshot_id)
    ).all()
    relations = session.scalars(
        select(Relation).where(Relation.snapshot_id == snapshot.snapshot_id)
    ).all()
    degree: Counter[str] = Counter()
    for relation in relations:
        degree[relation.source_knowledge_id] += 1
        degree[relation.target_knowledge_id] += 1
    nodes = []
    for index, item in enumerate(items):
        meta = domain_by_id.get(item.domain, fallback_domain)
        nodes.append(
            {
                "id": item.knowledge_id,
                "knowledgeId": item.knowledge_id,
                "name": item.title,
                "summary": item.summary,
                "type": item.type,
                "domain": meta["index"],
                "domainId": meta["id"],
                "hub": degree[item.knowledge_id] >= 12 or item.type == "domain",
                "degree": degree[item.knowledge_id],
                "sourceCount": len(item.source_ids or []),
                "reviewStatus": item.review_status,
                "index": index,
            }
        )
    edges = [
        {
            "relationId": relation.relation_id,
            "source": relation.source_knowledge_id,
            "target": relation.target_knowledge_id,
            "type": relation.type,
            "directed": relation.directed,
            "weight": relation.weight,
            "evidenceCount": len(relation.evidence_ids or []),
            "evidenceIds": relation.evidence_ids,
            "reviewStatus": relation.review_status,
        }
        for relation in relations
    ]
    grouped: dict[str, list[dict]] = defaultdict(list)
    for node in nodes:
        grouped[node["domainId"]].append({"id": node["id"], "name": node["name"]})
    layout_seed = int(hashlib.sha256(snapshot.snapshot_id.encode()).hexdigest()[:8], 16)
    return {
        "snapshotId": snapshot.snapshot_id,
        "domains": domains,
        "nodes": nodes,
        "edges": edges,
        "hierarchy": {
            "name": "知識圖譜",
            "children": [
                {"id": domain["id"], "name": domain["name"], "children": grouped[domain["id"]]}
                for domain in domains
            ],
        },
        "layoutSeed": layout_seed,
        "counts": {"nodes": len(nodes), "edges": len(edges)},
    }


def suggested_questions(session: Session) -> dict:
    snapshot = current_snapshot_optional(session)
    if not snapshot:
        return {"snapshotId": None, "items": []}
    items = session.scalars(
        select(SuggestedQuestion)
        .where(SuggestedQuestion.snapshot_id == snapshot.snapshot_id)
        .order_by(SuggestedQuestion.question_id)
        .limit(4)
    ).all()
    return {
        "snapshotId": snapshot.snapshot_id,
        "items": [
            {
                "questionId": item.question_id,
                "snapshotId": item.snapshot_id,
                "text": item.text,
                "relatedKnowledgeIds": item.related_knowledge_ids,
                "generatedAt": iso(item.generated_at),
                "stale": False,
            }
            for item in items
        ],
    }


def appearance_view(preference: AppPreference | None) -> dict:
    return {
        "themePreference": preference.theme_preference if preference else "dark",
        "reduceMotion": preference.reduce_motion if preference else False,
        "updatedAt": iso(preference.updated_at) if preference else None,
    }


def model_profile_view(profile: ModelProfile | None) -> dict:
    if not profile:
        return {
            "profileId": None,
            "name": "DeepSeek 線上服務",
            "authType": "api_key",
            "providerId": "deepseek",
            "baseUrl": "https://api.deepseek.com",
            "modelId": "",
            "protocol": "openai-completions",
            "reasoning": "medium",
            "keyConfigured": False,
            "credentialMask": None,
            "status": "incomplete",
            "lastTestedAt": None,
            "lastLatencyMs": None,
            "lastError": None,
        }
    return {
        "profileId": profile.profile_id,
        "name": profile.name,
        "authType": getattr(profile, "auth_type", "api_key") or "api_key",
        "providerId": getattr(profile, "provider_id", "deepseek") or "deepseek",
        "baseUrl": profile.base_url,
        "modelId": profile.model_id,
        "protocol": getattr(profile, "protocol", "openai-completions") or "openai-completions",
        "reasoning": getattr(profile, "reasoning_effort", "medium") or "medium",
        "keyConfigured": profile.key_configured,
        "credentialMask": "••••••••" if profile.key_configured else None,
        "status": profile.status,
        "lastTestedAt": iso(profile.last_tested_at),
        "lastLatencyMs": profile.last_latency_ms,
        "lastError": profile.last_error,
    }


def conversation_view(conversation: Conversation) -> dict:
    return {
        "conversationId": conversation.conversation_id,
        "projectId": conversation.project_id,
        "title": conversation.title,
        "contextKnowledgeIds": conversation.context_knowledge_ids,
        "createdAt": iso(conversation.created_at),
        "updatedAt": iso(conversation.updated_at),
    }


def conversation_detail(session: Session, conversation_id: str) -> dict:
    conversation = session.get(Conversation, conversation_id)
    if not conversation:
        raise LookupError("對話不存在")
    messages = session.scalars(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at, Message.message_id)
    ).all()
    answers = session.scalars(select(Answer).where(Answer.conversation_id == conversation_id)).all()
    answer_by_message = {item.answer_message_id: item for item in answers if item.answer_message_id}
    return {
        **conversation_view(conversation),
        "messages": [
            message_view(item, answer_by_message.get(item.message_id)) for item in messages
        ],
    }


def message_view(message: Message, answer: Answer | None = None) -> dict:
    payload = {
        "messageId": message.message_id,
        "role": message.role,
        "content": message.content,
        "createdAt": iso(message.created_at),
    }
    if answer:
        payload["answer"] = answer_view(answer)
    return payload


def answer_view(answer: Answer) -> dict:
    return {
        "answerId": answer.answer_id,
        "snapshotId": answer.snapshot_id,
        "status": answer.status,
        "content": answer.content,
        "citations": answer.citations or [],
        "relatedKnowledgeIds": answer.related_knowledge_ids or [],
        "evidenceStatus": answer.evidence_status,
        "retrievedSourceCount": answer.retrieved_source_count,
        "usedSourceCount": answer.used_source_count,
        "modelId": answer.model_id,
        "error": (
            {"code": answer.error_code, "message": answer.error_message, "retryable": True}
            if answer.error_code
            else None
        ),
        "completedAt": iso(answer.completed_at),
    }


def _fts_expression(query: str) -> str | None:
    groups = re.findall(r"[\u3400-\u9fff]{3,}|[A-Za-z0-9_-]{3,}", query)
    terms: list[str] = []
    for group in groups:
        if re.fullmatch(r"[\u3400-\u9fff]+", group):
            terms.extend(group[index : index + 3] for index in range(len(group) - 2))
        else:
            terms.append(group.lower())
    unique = list(dict.fromkeys(term for term in terms if len(term) >= 3))[:24]
    return " OR ".join(f'"{term.replace(chr(34), "")}"' for term in unique) or None


def search_knowledge_with_graph(
    session: Session,
    snapshot_id: str,
    query: str,
    *,
    limit: int = 8,
    max_hops: int = 2,
    expand_slots: int = 2,
) -> tuple[list[KnowledgeItem], dict]:
    """結合 FTS5／雙字詞覆蓋排序與 1～2 跳圖譜加權橋接擴展的混合檢索。"""
    expression = _fts_expression(query)
    ids: list[str] = []
    if expression:
        rows = session.execute(
            text(
                "SELECT knowledge_id, bm25(knowledge_search, 0.0, 0.0, 8.0, 3.0, 1.0) AS rank "
                "FROM knowledge_search WHERE snapshot_id = :snapshot_id "
                "AND knowledge_search MATCH :query ORDER BY rank, knowledge_id LIMIT :limit"
            ),
            {"snapshot_id": snapshot_id, "query": expression, "limit": max(limit, 32)},
        ).all()
        ids = [row[0] for row in rows]
    # Trigram FTS cannot match a two-character business term. Supplement its
    # candidates from titles/summaries, then rank instead of taking arbitrary rows.
    terms = []
    for group in re.findall(r"[\u3400-\u9fff]{2,}|[A-Za-z0-9_-]{2,}", query):
        terms.extend(
            [group.lower()]
            if group.isascii()
            else [group[index : index + 2] for index in range(len(group) - 1)]
        )
    terms = list(dict.fromkeys(terms))
    terms = terms[:48] + terms[-48:] if len(terms) > 96 else terms
    if terms:
        conditions = [
            or_(KnowledgeItem.title.like(f"%{term}%"), KnowledgeItem.summary.like(f"%{term}%"))
            for term in terms
        ]
        candidates = session.execute(
            select(KnowledgeItem.knowledge_id, KnowledgeItem.title, KnowledgeItem.summary)
            .where(
                KnowledgeItem.snapshot_id == snapshot_id,
                or_(KnowledgeItem.knowledge_id.in_(ids), *conditions),
            )
            .order_by(KnowledgeItem.knowledge_id)
            .limit(96)
        ).all()
        frequencies = {
            term: sum(term in (row.title + row.summary).lower() for row in candidates)
            for term in terms
        }
        fts_order = {kid: index for index, kid in enumerate(ids)}
        scores = {}
        for kid, title, summary in candidates:
            title_l, summary_l = title.lower(), summary.lower()
            covered_terms = sum(term in title_l + summary_l for term in terms)
            scores[kid] = sum(
                (3 * (term in title_l) + (term in summary_l))
                * math.log(1 + len(candidates) / (1 + frequencies[term]))
                for term in terms
            ) * max(1, covered_terms) + (1 / (1 + fts_order[kid]) if kid in fts_order else 0)
        ids = sorted(scores, key=lambda kid: (-scores[kid], kid))[:limit]
    if not ids:
        return [], {"seedCount": 0, "expandedCount": 0, "hopByKnowledgeId": {}}

    effective_expand = expand_slots if (max_hops > 0 and limit >= 4 and expand_slots > 0) else 0
    seed_cap = max(limit - effective_expand, min(limit, 6)) if effective_expand else limit
    seed_ids = ids[:seed_cap]

    found_items = session.scalars(
        select(KnowledgeItem).where(
            KnowledgeItem.snapshot_id == snapshot_id,
            KnowledgeItem.knowledge_id.in_(seed_ids),
        )
    ).all()
    by_id = {item.knowledge_id: item for item in found_items}
    ordered_seeds = [by_id[item_id] for item_id in seed_ids if item_id in by_id]
    hop_map: dict[str, int] = {item.knowledge_id: 0 for item in ordered_seeds}

    expanded_items: list[KnowledgeItem] = []
    remaining_budget = max(0, limit - len(ordered_seeds))
    if ordered_seeds and max_hops > 0 and remaining_budget > 0:
        primary_ids = [item.knowledge_id for item in ordered_seeds[:4]]
        primary_set = set(primary_ids)
        seed_set = set(hop_map.keys())

        hop1_relations = session.scalars(
            select(Relation).where(
                Relation.snapshot_id == snapshot_id,
                or_(
                    Relation.source_knowledge_id.in_(primary_ids),
                    Relation.target_knowledge_id.in_(primary_ids),
                ),
            )
        ).all()

        hop1_scores: dict[str, float] = defaultdict(float)
        hop1_seed_hits: dict[str, set[str]] = defaultdict(set)
        for rel in hop1_relations:
            w = float(rel.weight or 1.0)
            if rel.source_knowledge_id in primary_set and rel.target_knowledge_id not in seed_set:
                hop1_scores[rel.target_knowledge_id] += w
                hop1_seed_hits[rel.target_knowledge_id].add(rel.source_knowledge_id)
            if rel.target_knowledge_id in primary_set and rel.source_knowledge_id not in seed_set:
                hop1_scores[rel.source_knowledge_id] += w
                hop1_seed_hits[rel.source_knowledge_id].add(rel.target_knowledge_id)

        # 同時橋接 2 個以上查詢種子的節點給予額外關聯加分
        for nid, hit_seeds in hop1_seed_hits.items():
            if len(hit_seeds) >= 2:
                hop1_scores[nid] += 0.8 * (len(hit_seeds) - 1)

        hop2_scores: dict[str, float] = defaultdict(float)
        if max_hops >= 2 and hop1_scores:
            top_hop1 = sorted(hop1_scores, key=lambda k: (-hop1_scores[k], k))[:8]
            top_hop1_set = set(top_hop1)
            hop2_relations = session.scalars(
                select(Relation).where(
                    Relation.snapshot_id == snapshot_id,
                    or_(
                        Relation.source_knowledge_id.in_(top_hop1),
                        Relation.target_knowledge_id.in_(top_hop1),
                    ),
                )
            ).all()
            for rel in hop2_relations:
                w = float(rel.weight or 1.0) * 0.45
                if (
                    rel.source_knowledge_id in top_hop1_set
                    and rel.target_knowledge_id not in seed_set
                    and rel.target_knowledge_id not in hop1_scores
                ):
                    hop2_scores[rel.target_knowledge_id] += w
                if (
                    rel.target_knowledge_id in top_hop1_set
                    and rel.source_knowledge_id not in seed_set
                    and rel.source_knowledge_id not in hop1_scores
                ):
                    hop2_scores[rel.source_knowledge_id] += w

        candidate_rank: list[tuple[float, int, str]] = [
            (score, 1, kid) for kid, score in hop1_scores.items()
        ] + [(score, 2, kid) for kid, score in hop2_scores.items()]
        candidate_rank.sort(key=lambda entry: (-entry[0], entry[1], entry[2]))
        chosen_meta = candidate_rank[:remaining_budget]
        chosen_ids = [kid for _, _, kid in chosen_meta]
        if chosen_ids:
            neighbors = session.scalars(
                select(KnowledgeItem).where(
                    KnowledgeItem.snapshot_id == snapshot_id,
                    KnowledgeItem.knowledge_id.in_(chosen_ids),
                )
            ).all()
            neighbor_by_id = {item.knowledge_id: item for item in neighbors}
            for _, hop_num, kid in chosen_meta:
                if kid in neighbor_by_id:
                    expanded_items.append(neighbor_by_id[kid])
                    hop_map[kid] = hop_num

    # 若圖譜鄰居不足以填滿 limit，以剩餘 FTS 候選補齊
    combined = [*ordered_seeds, *expanded_items]
    if len(combined) < limit:
        existing_ids = {item.knowledge_id for item in combined}
        leftover_ids = [kid for kid in ids if kid not in existing_ids][: limit - len(combined)]
        if leftover_ids:
            leftovers = session.scalars(
                select(KnowledgeItem).where(
                    KnowledgeItem.snapshot_id == snapshot_id,
                    KnowledgeItem.knowledge_id.in_(leftover_ids),
                )
            ).all()
            leftover_by_id = {item.knowledge_id: item for item in leftovers}
            for kid in leftover_ids:
                if kid in leftover_by_id:
                    combined.append(leftover_by_id[kid])
                    hop_map[kid] = 0

    meta = {
        "seedCount": len(ordered_seeds),
        "expandedCount": len(expanded_items),
        "hopByKnowledgeId": hop_map,
    }
    return combined[:limit], meta


def search_knowledge(
    session: Session, snapshot_id: str, query: str, *, limit: int = 8
) -> list[KnowledgeItem]:
    items, _ = search_knowledge_with_graph(session, snapshot_id, query, limit=limit)
    return items
