from __future__ import annotations

import hashlib
import io
import re
import uuid
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from fastapi import UploadFile
from pypdf import PdfReader
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.adapters.deepseek import DeepSeekError
from app.core.config import get_settings
from app.db.models import (
    CompileEvent,
    CompileRun,
    Evidence,
    KnowledgeItem,
    Project,
    Relation,
    Snapshot,
    Source,
    SourceVersion,
    SuggestedQuestion,
)
from app.db.session import session_factory
from app.services.domains import default_domain, resolve_template_id
from app.services.ingestion import extract_csv, extract_docx, fetch_url_as_markdown
from app.services.knowledge import (
    compile_run_view,
    current_project,
    search_knowledge,
    superseded_run_ids,
)
from app.services.seed import rebuild_search_index
from app.services.settings import get_client

ALLOWED_EXTENSIONS = {".md", ".markdown", ".txt", ".pdf", ".docx", ".csv"}
TERMINAL_RUN_STATES = {"completed", "failed", "interrupted"}
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
_DOC_TYPE_BY_EXT = {
    ".pdf": "pdf",
    ".docx": "docx",
    ".csv": "csv",
}
_MIME_BY_EXT = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".csv": "text/csv",
}


def _sanitize_extracted_text(text: str) -> str:
    return _CONTROL_CHARS_RE.sub(" ", text)


def _safe_filename(filename: str) -> str:
    clean = Path(filename).name.strip().replace("\x00", "")
    return clean[:240] or "untitled.md"


def _frontmatter_value(content: str, key: str) -> str | None:
    if not content.startswith("---"):
        return None
    match = re.search(rf"^{re.escape(key)}:\s*[\"']?(.+?)[\"']?\s*$", content, re.MULTILINE)
    return match.group(1).strip() if match else None


def _extract_pdf(data: bytes) -> str:
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            raise ValueError("PDF 已加密，當前無法讀取")
        text_content = "\n\n".join(
            _sanitize_extracted_text((page.extract_text() or "").strip())
            for page in reader.pages
        ).strip()
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("PDF 文件損壞或無法讀取") from exc
    if len(text_content) < 40:
        raise ValueError("PDF 沒有可提取文本，當前版本不支持掃描件 OCR")
    return text_content


def _decode_text(data: bytes) -> str:
    try:
        content = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError("文本文件必須使用 UTF-8 編碼") from exc
    if not content.strip():
        raise ValueError("文件中沒有可處理內容")
    return content


async def import_files(session: Session, files: list[UploadFile]) -> dict:
    settings = get_settings()
    project = current_project(session)
    imported: list[dict] = []
    valid_version_ids: list[str] = []

    for upload in files:
        filename = _safe_filename(upload.filename or "untitled")
        extension = Path(filename).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            imported.append(
                {
                    "filename": filename,
                    "status": "failed",
                    "message": "支援 Markdown、純文字、可擷取文字的 PDF、Word（.docx）與 CSV",
                }
            )
            continue
        data = await upload.read(settings.max_upload_bytes + 1)
        if len(data) > settings.max_upload_bytes:
            limit_mb = max(1, settings.max_upload_bytes // (1024 * 1024))
            imported.append(
                {
                    "filename": filename,
                    "status": "failed",
                    "message": f"文件超過 {limit_mb} MB 限制",
                }
            )
            continue
        digest = hashlib.sha256(data).hexdigest()
        duplicate = session.scalar(
            select(SourceVersion)
            .join(Source, SourceVersion.source_id == Source.source_id)
            .where(
                Source.project_id == project.project_id,
                SourceVersion.content_sha256 == digest,
            )
            .limit(1)
        )
        if duplicate:
            imported.append(
                {
                    "filename": filename,
                    "status": "duplicate",
                    "message": "相同內容已經入庫",
                    "sourceId": duplicate.source_id,
                    "sourceVersionId": duplicate.source_version_id,
                }
            )
            continue
        try:
            if extension == ".pdf":
                extracted = _extract_pdf(data)
            elif extension == ".docx":
                extracted = extract_docx(data)
            elif extension == ".csv":
                extracted = extract_csv(data, filename=filename)
            else:
                extracted = _decode_text(data)
        except ValueError as exc:
            imported.append({"filename": filename, "status": "failed", "message": str(exc)})
            continue

        source = session.scalar(
            select(Source)
            .where(
                Source.project_id == project.project_id,
                func.lower(Source.filename) == filename.lower(),
            )
            .limit(1)
        )
        if source:
            version_count = (
                session.scalar(
                    select(func.count())
                    .select_from(SourceVersion)
                    .where(SourceVersion.source_id == source.source_id)
                )
                or 0
            )
            version_number = version_count + 1
            source_version_id = f"SV-{source.source_id}-{version_number}"
            supersedes = source.current_version_id
        else:
            source_id = f"SRC-USER-{uuid.uuid4().hex[:12].upper()}"
            source = Source(
                source_id=source_id,
                project_id=project.project_id,
                title=_frontmatter_value(extracted, "title") or Path(filename).stem,
                filename=filename,
                domain=default_domain(project.domain_template),
                document_type=_DOC_TYPE_BY_EXT.get(extension, "markdown"),
                status="update_pending",
            )
            session.add(source)
            version_number = 1
            source_version_id = f"SV-{source_id}-1"
            supersedes = None

        source.status = "update_pending"
        source.filename = filename
        source.current_version_id = source_version_id
        source.updated_at = datetime.now(UTC)
        storage_dir = settings.data_dir / "sources" / source.source_id / source_version_id
        storage_dir.mkdir(parents=True, exist_ok=True)
        stored_path = storage_dir / f"original{extension}"
        stored_path.write_bytes(data)
        version = SourceVersion(
            source_version_id=source_version_id,
            source_id=source.source_id,
            version=f"{version_number}.0",
            content_sha256=digest,
            original_path=str(stored_path),
            original_filename=filename,
            mime_type=_MIME_BY_EXT.get(extension, "text/markdown"),
            size_bytes=len(data),
            extracted_text=extracted,
            supersedes=supersedes,
            status="imported",
        )
        session.add(version)
        valid_version_ids.append(source_version_id)
        imported.append(
            {
                "filename": filename,
                "status": "imported",
                "message": "資料已入庫，等待生成知識",
                "sourceId": source.source_id,
                "sourceVersionId": source_version_id,
            }
        )

    if not valid_version_ids:
        session.commit()
        return {"runId": None, "items": imported, "acceptedCount": 0, "failedCount": len(imported)}

    run = CompileRun(
        run_id=f"RUN-{uuid.uuid4().hex.upper()}",
        project_id=project.project_id,
        status="queued",
        stage="validating",
        source_version_ids=valid_version_ids,
        counts={
            "filesTotal": len(files),
            "filesAccepted": len(valid_version_ids),
            "filesFailed": sum(1 for item in imported if item["status"] == "failed"),
            "filesDuplicate": sum(1 for item in imported if item["status"] == "duplicate"),
            "sourcesRead": 0,
            "evidenceFragments": 0,
            "knowledgeCandidates": 0,
            "knowledgeAdded": 0,
            "knowledgeUpdated": 0,
            "relationCandidates": 0,
            "relationsValid": 0,
            "warnings": 0,
            "failures": 0,
        },
    )
    session.add(run)
    session.commit()
    from app.workers.runner import schedule_compile

    schedule_compile(run.run_id)
    return {
        "runId": run.run_id,
        "items": imported,
        "acceptedCount": len(valid_version_ids),
        "failedCount": sum(1 for item in imported if item["status"] == "failed"),
    }


async def import_url(session: Session, url: str, *, title: str | None = None) -> dict:
    """安全擷取公開網頁轉為不可變 Markdown 原件並啟動編譯任務。"""
    settings = get_settings()
    project = current_project(session)
    filename, extracted, data = await fetch_url_as_markdown(url, title_override=title)
    digest = hashlib.sha256(data).hexdigest()

    duplicate = session.scalar(
        select(SourceVersion)
        .join(Source, SourceVersion.source_id == Source.source_id)
        .where(
            Source.project_id == project.project_id,
            SourceVersion.content_sha256 == digest,
        )
        .limit(1)
    )
    if duplicate:
        return {
            "runId": None,
            "items": [
                {
                    "filename": filename,
                    "status": "duplicate",
                    "message": "相同網頁內容已經入庫",
                    "sourceId": duplicate.source_id,
                    "sourceVersionId": duplicate.source_version_id,
                }
            ],
            "acceptedCount": 0,
            "failedCount": 0,
        }

    source = session.scalar(
        select(Source)
        .where(
            Source.project_id == project.project_id,
            func.lower(Source.filename) == filename.lower(),
        )
        .limit(1)
    )
    if source:
        version_count = (
            session.scalar(
                select(func.count())
                .select_from(SourceVersion)
                .where(SourceVersion.source_id == source.source_id)
            )
            or 0
        )
        version_number = version_count + 1
        source_version_id = f"SV-{source.source_id}-{version_number}"
        supersedes = source.current_version_id
    else:
        source_id = f"SRC-WEB-{uuid.uuid4().hex[:12].upper()}"
        source = Source(
            source_id=source_id,
            project_id=project.project_id,
            title=_frontmatter_value(extracted, "title") or Path(filename).stem,
            filename=filename,
            domain=default_domain(project.domain_template),
            document_type="web",
            status="update_pending",
        )
        session.add(source)
        version_number = 1
        source_version_id = f"SV-{source_id}-1"
        supersedes = None

    source.status = "update_pending"
    source.filename = filename
    source.current_version_id = source_version_id
    source.updated_at = datetime.now(UTC)
    storage_dir = settings.data_dir / "sources" / source.source_id / source_version_id
    storage_dir.mkdir(parents=True, exist_ok=True)
    stored_path = storage_dir / "original.md"
    stored_path.write_bytes(data)

    session.add(
        SourceVersion(
            source_version_id=source_version_id,
            source_id=source.source_id,
            version=f"{version_number}.0",
            content_sha256=digest,
            original_path=str(stored_path),
            original_filename=filename,
            mime_type="text/markdown",
            size_bytes=len(data),
            extracted_text=extracted,
            supersedes=supersedes,
            status="imported",
        )
    )
    run = CompileRun(
        run_id=f"RUN-{uuid.uuid4().hex.upper()}",
        project_id=project.project_id,
        status="queued",
        stage="validating",
        source_version_ids=[source_version_id],
        counts={
            "filesTotal": 1,
            "filesAccepted": 1,
            "filesFailed": 0,
            "filesDuplicate": 0,
            "sourcesRead": 0,
            "evidenceFragments": 0,
            "knowledgeCandidates": 0,
            "knowledgeAdded": 0,
            "knowledgeUpdated": 0,
            "relationCandidates": 0,
            "relationsValid": 0,
            "warnings": 0,
            "failures": 0,
        },
    )
    session.add(run)
    session.commit()
    from app.workers.runner import schedule_compile

    schedule_compile(run.run_id)
    return {
        "runId": run.run_id,
        "items": [
            {
                "filename": filename,
                "status": "imported",
                "message": "網頁內容已擷取入庫，等待生成知識",
                "sourceId": source.source_id,
                "sourceVersionId": source_version_id,
            }
        ],
        "acceptedCount": 1,
        "failedCount": 0,
    }


def _append_event(
    session: Session,
    run: CompileRun,
    stage: str,
    message: str,
    *,
    object_id: str | None = None,
) -> None:
    last_sequence = (
        session.scalar(
            select(func.max(CompileEvent.sequence)).where(CompileEvent.run_id == run.run_id)
        )
        or 0
    )
    run.stage = stage
    run.updated_at = datetime.now(UTC)
    session.add(
        CompileEvent(
            run_id=run.run_id,
            sequence=last_sequence + 1,
            stage=stage,
            message=message,
            counts=dict(run.counts or {}),
            object_id=object_id,
        )
    )


def _record_event(
    session: Session,
    run: CompileRun,
    stage: str,
    message: str,
    *,
    object_id: str | None = None,
) -> None:
    _append_event(session, run, stage, message, object_id=object_id)
    session.commit()


def _split_evidence(version: SourceVersion, source_title: str) -> list[dict]:
    content = version.extracted_text
    body_start = 0
    if content.startswith("---"):
        marker = content.find("\n---\n", 4)
        if marker >= 0:
            body_start = marker + 5
    body = content[body_start:]
    blocks = [block.strip() for block in re.split(r"\n\s*\n", body) if len(block.strip()) >= 24]
    evidence: list[dict] = []
    cursor = body_start
    for index, block in enumerate(blocks[:1000], start=1):
        start = content.find(block, cursor)
        if start < 0:
            start = cursor
        end = min(len(content), start + len(block))
        cursor = end
        if end - start > 2400:
            end = start + 2400
            block = content[start:end]
        block = _sanitize_extracted_text(block)
        evidence.append(
            {
                "evidenceId": f"E-{version.source_version_id}-P{index:03d}",
                "sourceId": version.source_id,
                "sourceVersionId": version.source_version_id,
                "sourceTitle": source_title,
                "path": version.original_path,
                "charStart": start,
                "charEnd": end,
                "quote": block,
            }
        )
    return evidence


def _knowledge_identity(
    title: str, existing_by_title: dict[str, KnowledgeItem]
) -> tuple[str, str, bool]:
    existing = existing_by_title.get(title.casefold())
    if existing:
        return existing.knowledge_id, existing.slug, True
    digest = hashlib.sha1(title.encode("utf-8"), usedforsecurity=False).hexdigest()[:16].upper()
    return f"K-USER-{digest}", f"user-{digest.lower()}", False


async def execute_compile_run(run_id: str) -> None:
    with session_factory()() as session:
        run = session.get(CompileRun, run_id)
        if not run or run.status in TERMINAL_RUN_STATES or run.status == "completed":
            return
        try:
            run.status = "running"
            _record_event(session, run, "validating", "資料校驗完成")
            _record_event(session, run, "importing", "不可變資料版本已經寫入")

            versions = session.scalars(
                select(SourceVersion).where(
                    SourceVersion.source_version_id.in_(run.source_version_ids)
                )
            ).all()
            evidence_payload: list[dict] = []
            for version in versions:
                source = session.get(Source, version.source_id)
                fragments = _split_evidence(
                    version, source.title if source else version.original_filename
                )
                for fragment in fragments:
                    existing = session.get(Evidence, fragment["evidenceId"])
                    if not existing:
                        session.add(
                            Evidence(
                                evidence_id=fragment["evidenceId"],
                                source_id=fragment["sourceId"],
                                source_version_id=fragment["sourceVersionId"],
                                kind="knowledge",
                                path=fragment["path"],
                                char_start=fragment["charStart"],
                                char_end=fragment["charEnd"],
                                quote=fragment["quote"],
                            )
                        )
                    elif (
                        existing.char_start != fragment["charStart"]
                        or existing.char_end != fragment["charEnd"]
                        or existing.quote != fragment["quote"]
                    ):
                        existing.char_start = fragment["charStart"]
                        existing.char_end = fragment["charEnd"]
                        existing.quote = fragment["quote"]
                evidence_payload.extend(fragments)
                version.status = "extracted"
            counts = dict(run.counts or {})
            counts["sourcesRead"] = len(versions)
            counts["evidenceFragments"] = len(evidence_payload)
            run.counts = counts
            session.commit()
            _record_event(session, run, "extracting", "資料內容和可定位證據已經讀取")

            project = session.get(Project, run.project_id)
            if not project:
                raise DeepSeekError(
                    "project_missing", "所屬知識工作區不存在", retryable=False
                )
            domain_template = resolve_template_id(project.domain_template)
            query_text = " ".join(fragment["quote"][:160] for fragment in evidence_payload[:8])
            existing_items = (
                search_knowledge(session, project.current_snapshot_id, query_text, limit=20)
                if project.current_snapshot_id
                else []
            )
            existing_context = [
                {
                    "knowledgeId": item.knowledge_id,
                    "title": item.title,
                    "summary": item.summary,
                }
                for item in existing_items
            ]
            profile, client = get_client(session, require_available=True)
            run.model_profile_id = profile.profile_id
            run.model_id = profile.model_id
            session.commit()
            _record_event(session, run, "compiling", "正在根據資料證據生成知識")
            result = await client.compile_knowledge(
                evidence=evidence_payload,
                existing_knowledge=existing_context,
                domain_template=domain_template,
            )

            current_items = (
                session.scalars(
                    select(KnowledgeItem).where(
                        KnowledgeItem.snapshot_id == project.current_snapshot_id
                    )
                ).all()
                if project.current_snapshot_id
                else []
            )
            existing_by_title = {item.title.casefold(): item for item in current_items}
            candidate_items: list[dict] = []
            title_to_id: dict[str, str] = {}
            added = 0
            updated = 0
            for item in result.knowledge_items:
                knowledge_id, slug, is_update = _knowledge_identity(item.title, existing_by_title)
                existing_item = existing_by_title.get(item.title.casefold())
                title_to_id[item.title.casefold()] = knowledge_id
                new_source_version_ids = [
                    fragment["sourceVersionId"]
                    for fragment in evidence_payload
                    if fragment["evidenceId"] in item.evidence_ids
                ]
                new_source_ids = [
                    fragment["sourceId"]
                    for fragment in evidence_payload
                    if fragment["evidenceId"] in item.evidence_ids
                ]
                source_version_ids = list(
                    dict.fromkeys(
                        [
                            *(existing_item.source_version_ids if existing_item else []),
                            *new_source_version_ids,
                        ]
                    )
                )
                source_ids = list(
                    dict.fromkeys(
                        [*(existing_item.source_ids if existing_item else []), *new_source_ids]
                    )
                )
                evidence_ids = list(
                    dict.fromkeys(
                        [*(existing_item.evidence_ids if existing_item else []), *item.evidence_ids]
                    )
                )
                markdown = item.markdown.strip()
                if not markdown.startswith("#"):
                    markdown = f"# {item.title}\n\n{markdown}"
                candidate_items.append(
                    {
                        "knowledgeId": knowledge_id,
                        "slug": slug,
                        "title": item.title,
                        "type": item.type,
                        "domain": item.domain,
                        "summary": item.summary,
                        "markdown": markdown,
                        "reviewStatus": "accepted",
                        "sourceIds": source_ids,
                        "sourceVersionIds": source_version_ids,
                        "evidenceIds": evidence_ids,
                        "changeType": "updated" if is_update else "added",
                    }
                )
                updated += int(is_update)
                added += int(not is_update)

            warnings: list[dict] = []
            candidate_relations: list[dict] = []
            current_ids = {item.knowledge_id for item in current_items}
            for relation in result.relations:
                source_id = title_to_id.get(relation.source_title.casefold())
                target_id = relation.target_knowledge_id or (
                    title_to_id.get(relation.target_title.casefold())
                    if relation.target_title
                    else None
                )
                if (
                    not source_id
                    or not target_id
                    or target_id not in current_ids | set(title_to_id.values())
                ):
                    warnings.append(
                        {
                            "code": "relation_endpoint_unresolved",
                            "message": "一條關係的知識端點無法確認，已保留為待處理",
                            "object": relation.source_title,
                        }
                    )
                    continue
                if source_id == target_id:
                    continue
                signature = f"{source_id}|{relation.type}|{target_id}"
                relation_id = (
                    "REL-USER-"
                    + hashlib.sha1(signature.encode("utf-8"), usedforsecurity=False)
                    .hexdigest()[:16]
                    .upper()
                )
                candidate_relations.append(
                    {
                        "relationId": relation_id,
                        "sourceKnowledgeId": source_id,
                        "targetKnowledgeId": target_id,
                        "type": relation.type,
                        "directed": relation.directed,
                        "weight": relation.weight,
                        "evidenceIds": relation.evidence_ids,
                        "reviewStatus": "accepted",
                    }
                )

            counts = dict(run.counts or {})
            counts.update(
                {
                    "knowledgeCandidates": len(candidate_items),
                    "knowledgeAdded": added,
                    "knowledgeUpdated": updated,
                    "relationCandidates": len(result.relations),
                    "relationsValid": len(candidate_relations),
                    "warnings": len(warnings),
                }
            )
            run.counts = counts
            run.issues = warnings
            run.candidate = {"knowledgeItems": candidate_items, "relations": candidate_relations}
            session.commit()
            _record_event(session, run, "relating", "知識關係已經建立並綁定來源證據")
            _record_event(session, run, "validating_result", "知識身份、關係端點和來源引用校驗完成")
            run.status = "awaiting_review"
            _record_event(session, run, "awaiting_review", "知識結果可以確認發佈")
        except DeepSeekError as exc:
            run = session.get(CompileRun, run_id)
            if not run:
                return
            run.status = "failed"
            run.stage = "failed"
            run.error_code = exc.code
            run.error_message = exc.message
            counts = dict(run.counts or {})
            counts["failures"] = counts.get("failures", 0) + 1
            run.counts = counts
            _record_event(session, run, "failed", exc.message)
        except Exception:
            run = session.get(CompileRun, run_id)
            if not run:
                return
            run.status = "failed"
            run.stage = "failed"
            run.error_code = "compile_internal_error"
            run.error_message = "知識處理未完成，請從任務記錄重新處理"
            counts = dict(run.counts or {})
            counts["failures"] = counts.get("failures", 0) + 1
            run.counts = counts
            _record_event(session, run, "failed", run.error_message)


def review_view(session: Session, run_id: str) -> dict:
    run = session.get(CompileRun, run_id)
    if not run:
        raise LookupError("處理任務不存在")
    superseded = run.run_id in superseded_run_ids(session, [run])
    candidate = run.candidate or {"knowledgeItems": [], "relations": []}
    return {
        **compile_run_view(run, superseded=superseded),
        "knowledgeItems": candidate.get("knowledgeItems", []),
        "relations": candidate.get("relations", []),
        "summary": {
            "added": run.counts.get("knowledgeAdded", 0),
            "updated": run.counts.get("knowledgeUpdated", 0),
            "relations": run.counts.get("relationsValid", 0),
            "warnings": run.counts.get("warnings", 0),
            "failures": run.counts.get("failures", 0),
        },
    }


def accept_run(session: Session, run_id: str) -> dict:
    run = session.get(CompileRun, run_id)
    if not run:
        raise LookupError("處理任務不存在")
    if run.status == "completed" and run.published_snapshot_id:
        snapshot = session.get(Snapshot, run.published_snapshot_id)
        return {
            "run": compile_run_view(run),
            "snapshotId": snapshot.snapshot_id if snapshot else None,
        }
    if run.status != "awaiting_review" or not run.candidate:
        raise ValueError("當前處理結果尚不能發佈")
    project = session.get(Project, run.project_id)
    if not project:
        raise ValueError("所屬知識工作區不存在")
    previous_id = project.current_snapshot_id
    now = datetime.now(UTC)
    snapshot_id = f"KS-{now.strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:8].upper()}"
    snapshot = Snapshot(
        snapshot_id=snapshot_id,
        project_id=project.project_id,
        version=now.strftime("%Y.%m.%d.%H%M"),
        status="accepted",
        compiled_by={"provider": "AI", "modelId": run.model_id},
        model_id=run.model_id,
        accepted_at=now,
    )
    session.add(snapshot)
    session.flush()
    run.status = "publishing"
    _append_event(session, run, "publishing", "正在發佈新的知識版本")
    session.flush()

    current_items = (
        session.scalars(
            select(KnowledgeItem).where(KnowledgeItem.snapshot_id == previous_id)
        ).all()
        if previous_id
        else []
    )
    candidate_by_id = {
        item["knowledgeId"]: item for item in run.candidate.get("knowledgeItems", [])
    }
    merged_items: list[KnowledgeItem] = []
    for current in current_items:
        candidate = candidate_by_id.pop(current.knowledge_id, None)
        data = candidate or {
            "knowledgeId": current.knowledge_id,
            "slug": current.slug,
            "title": current.title,
            "type": current.type,
            "domain": current.domain,
            "summary": current.summary,
            "markdown": current.markdown,
            "reviewStatus": current.review_status,
            "sourceIds": current.source_ids,
            "sourceVersionIds": current.source_version_ids,
            "evidenceIds": current.evidence_ids,
        }
        merged_items.append(_knowledge_from_candidate(snapshot_id, data, now))
    for candidate in candidate_by_id.values():
        merged_items.append(_knowledge_from_candidate(snapshot_id, candidate, now))
    session.add_all(merged_items)

    current_relations = (
        session.scalars(
            select(Relation).where(Relation.snapshot_id == previous_id)
        ).all()
        if previous_id
        else []
    )
    relation_signatures: set[tuple[str, str, str]] = set()
    merged_relations: list[Relation] = []
    for relation in current_relations:
        signature = (relation.source_knowledge_id, relation.type, relation.target_knowledge_id)
        relation_signatures.add(signature)
        merged_relations.append(
            Relation(
                snapshot_id=snapshot_id,
                relation_id=relation.relation_id,
                source_knowledge_id=relation.source_knowledge_id,
                target_knowledge_id=relation.target_knowledge_id,
                type=relation.type,
                directed=relation.directed,
                weight=relation.weight,
                evidence_ids=relation.evidence_ids,
                review_status=relation.review_status,
            )
        )
    valid_ids = {item.knowledge_id for item in merged_items}
    for relation in run.candidate.get("relations", []):
        signature = (relation["sourceKnowledgeId"], relation["type"], relation["targetKnowledgeId"])
        if signature in relation_signatures:
            continue
        if (
            relation["sourceKnowledgeId"] not in valid_ids
            or relation["targetKnowledgeId"] not in valid_ids
        ):
            raise ValueError("發佈前發現關係端點不存在")
        relation_signatures.add(signature)
        merged_relations.append(
            Relation(
                snapshot_id=snapshot_id,
                relation_id=relation["relationId"],
                source_knowledge_id=relation["sourceKnowledgeId"],
                target_knowledge_id=relation["targetKnowledgeId"],
                type=relation["type"],
                directed=relation["directed"],
                weight=relation["weight"],
                evidence_ids=relation["evidenceIds"],
                review_status=relation["reviewStatus"],
            )
        )
    session.add_all(merged_relations)

    previous_questions = (
        session.scalars(
            select(SuggestedQuestion).where(SuggestedQuestion.snapshot_id == previous_id).limit(4)
        ).all()
        if previous_id
        else []
    )
    for index, question in enumerate(previous_questions, start=1):
        related = [item for item in question.related_knowledge_ids if item in valid_ids]
        session.add(
            SuggestedQuestion(
                question_id=f"SQ-{snapshot_id}-{index}",
                snapshot_id=snapshot_id,
                text=question.text,
                related_knowledge_ids=related,
                generated_at=now,
            )
        )
    candidate_items_list = run.candidate.get("knowledgeItems", [])
    if not previous_questions:
        for idx, item in enumerate(candidate_items_list[:4], start=1):
            session.add(
                SuggestedQuestion(
                    question_id=f"SQ-{snapshot_id}-INIT-{idx}",
                    snapshot_id=snapshot_id,
                    text=f"{item['title']}的核心重點是什麼？",
                    related_knowledge_ids=[item["knowledgeId"]],
                    generated_at=now,
                )
            )
    elif candidate_items_list:
        first = candidate_items_list[0]
        session.add(
            SuggestedQuestion(
                question_id=f"SQ-{snapshot_id}-NEW",
                snapshot_id=snapshot_id,
                text=f"{first['title']}的核心規則是什麼？",
                related_knowledge_ids=[first["knowledgeId"]],
                generated_at=now,
            )
        )

    source_version_ids = {
        source_version_id
        for item in merged_items
        for source_version_id in (item.source_version_ids or [])
    }
    evidence_ids = {
        evidence_id for item in merged_items for evidence_id in (item.evidence_ids or [])
    } | {
        evidence_id
        for relation in merged_relations
        for evidence_id in (relation.evidence_ids or [])
    }
    snapshot.source_version_count = len(source_version_ids)
    snapshot.knowledge_count = len(merged_items)
    snapshot.relation_count = len(merged_relations)
    snapshot.evidence_count = len(evidence_ids)
    project.current_snapshot_id = snapshot_id
    run.status = "completed"
    run.stage = "completed"
    run.published_snapshot_id = snapshot_id
    run.error_code = None
    run.error_message = None
    for version_id in run.source_version_ids:
        version = session.get(SourceVersion, version_id)
        if version:
            version.status = "ready"
            source = session.get(Source, version.source_id)
            if source:
                source.status = "ready"
    knowledge_counts: Counter[str] = Counter(
        source_id for item in merged_items for source_id in (item.source_ids or [])
    )
    for source in session.scalars(
        select(Source).where(Source.project_id == project.project_id)
    ).all():
        source.knowledge_count = knowledge_counts[source.source_id]
    session.flush()
    rebuild_search_index(session, snapshot_id, commit=False)
    _append_event(session, run, "completed", "新的知識版本已經發布")
    session.commit()
    return {"run": compile_run_view(run), "snapshotId": snapshot_id}


def _knowledge_from_candidate(snapshot_id: str, data: dict, updated_at: datetime) -> KnowledgeItem:
    return KnowledgeItem(
        snapshot_id=snapshot_id,
        knowledge_id=data["knowledgeId"],
        slug=data["slug"],
        title=data["title"],
        type=data["type"],
        domain=data["domain"],
        summary=data["summary"],
        markdown=data["markdown"],
        review_status=data.get("reviewStatus", "accepted"),
        source_ids=data.get("sourceIds", []),
        source_version_ids=data.get("sourceVersionIds", []),
        evidence_ids=data.get("evidenceIds", []),
        updated_at=updated_at,
    )


def retry_run(session: Session, run_id: str) -> dict:
    previous = session.get(CompileRun, run_id)
    if not previous:
        raise LookupError("處理任務不存在")
    if previous.status not in {"failed", "interrupted"}:
        raise ValueError("只有失敗或中斷的任務可以重新處理")
    if previous.run_id in superseded_run_ids(session, [previous]):
        raise ValueError("這批資料版本已由後續任務處理完成，無須重複執行")
    run = CompileRun(
        run_id=f"RUN-{uuid.uuid4().hex.upper()}",
        project_id=previous.project_id,
        status="queued",
        stage="validating",
        source_version_ids=previous.source_version_ids,
        counts={
            "filesTotal": len(previous.source_version_ids),
            "filesAccepted": len(previous.source_version_ids),
            "filesFailed": 0,
            "filesDuplicate": 0,
            "sourcesRead": 0,
            "evidenceFragments": 0,
            "knowledgeCandidates": 0,
            "knowledgeAdded": 0,
            "knowledgeUpdated": 0,
            "relationCandidates": 0,
            "relationsValid": 0,
            "warnings": 0,
            "failures": 0,
        },
    )
    session.add(run)
    session.commit()
    from app.workers.runner import schedule_compile

    schedule_compile(run.run_id)
    return compile_run_view(run)
