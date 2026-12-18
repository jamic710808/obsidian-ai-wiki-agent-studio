from __future__ import annotations

import hashlib
import json
import re
import uuid
from collections import Counter, defaultdict
from datetime import UTC, datetime
from difflib import SequenceMatcher

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adapters.deepseek import DeepSeekError
from app.db.models import (
    Answer,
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
)
from app.services import compilation
from app.services.domains import default_domain, get_domain_by_id, resolve_template_id
from app.services.knowledge import (
    bootstrap_view,
    compile_run_view,
    current_project,
    current_snapshot_optional,
    iso,
    snapshot_summary,
)
from app.services.seed import rebuild_search_index
from app.services.settings import get_client

# 治理巡檢嚴重度與扣分權重
SEVERITY_PENALTY = {
    "error": 12,
    "warning": 4,
    "info": 1,
}

# 過濾掉非語意符號以比對近似重複標題
TITLE_NORM_RE = re.compile(r"[\s\-_/\\·•.,，。：:;；()（）【】\[\]「」『』《》]+")

CONTRADICTION_SYSTEM_PROMPT = """你是一位嚴謹的企業知識庫稽核員。
你會收到多組可能相關的知識條目配對（每組包含 A 與 B 的標題、摘要與節錄內容）。
請僅在 A 與 B 針對同一主體或規則出現明確數值衝突、互斥條件、版本前後不一致或彼此否定的說法時，才回報矛盾；若只是互補、不同視角或無關，請忽略。
請嚴格輸出合法 JSON 物件，不要加任何額外說明或程式碼框，格式如下：
{
  "contradictions": [
    {
      "knowledgeIdA": "K-...",
      "knowledgeIdB": "K-...",
      "severity": "error 或 warning",
      "reason": "繁體中文說明具體衝突點（40~120 字）",
      "suggestion": "繁體中文給出建議修訂方向（20~80 字）"
    }
  ]
}
若沒有發現明確矛盾，請回傳 {"contradictions": []}。"""


def _normalize_title(title: str) -> str:
    return TITLE_NORM_RE.sub("", title or "").casefold()


def _extract_json_object(raw: str) -> dict:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[-1]
        if "```" in text:
            text = text.rsplit("```", 1)[0]
        text = text.strip()
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass
    start = text.find("{")
    end = text.rfind("}")
    if start >= 0 and end > start:
        try:
            parsed = json.loads(text[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass
    return {"contradictions": []}


def lint_workspace(session: Session, *, project_id: str | None = None) -> dict:
    """針對目前（或指定）工作區執行確定性規則式 Wiki 健康體檢。"""
    project = current_project(session, project_id=project_id)
    snapshot = current_snapshot_optional(session, project_id=project.project_id)
    sources = list(
        session.scalars(
            select(Source)
            .where(Source.project_id == project.project_id)
            .order_by(Source.updated_at.desc())
        ).all()
    )
    issues: list[dict] = []

    if not snapshot:
        for src in sources:
            issues.append(
                {
                    "issueId": f"uncompiled:{src.source_id}",
                    "category": "uncompiled_source",
                    "severity": "info",
                    "objectType": "source",
                    "objectId": src.source_id,
                    "title": src.title,
                    "message": "原件尚未完成知識編譯與發佈，無法在問答與圖譜中被檢索。",
                    "suggestion": "前往資料管理頁確認或重新執行編譯並發佈知識快照。",
                }
            )
        summary_counts = Counter(issue["category"] for issue in issues)
        severity_counts = Counter(issue["severity"] for issue in issues)
        score = max(0, 100 - sum(SEVERITY_PENALTY.get(i["severity"], 1) for i in issues))
        return {
            "projectId": project.project_id,
            "projectName": project.name,
            "snapshot": None,
            "checkedAt": iso(datetime.now(UTC)),
            "healthScore": score,
            "stats": {
                "knowledgeCount": 0,
                "relationCount": 0,
                "sourceCount": len(sources),
                "issueCount": len(issues),
                "bySeverity": {
                    "error": severity_counts.get("error", 0),
                    "warning": severity_counts.get("warning", 0),
                    "info": severity_counts.get("info", 0),
                },
                "byCategory": dict(summary_counts),
            },
            "issues": issues,
        }

    items = list(
        session.scalars(
            select(KnowledgeItem)
            .where(KnowledgeItem.snapshot_id == snapshot.snapshot_id)
            .order_by(KnowledgeItem.title.asc())
        ).all()
    )
    relations = list(
        session.scalars(
            select(Relation).where(Relation.snapshot_id == snapshot.snapshot_id)
        ).all()
    )

    item_by_id = {item.knowledge_id: item for item in items}
    source_by_id = {src.source_id: src for src in sources}

    # 預先查詢所有被引用的證據是否存在於資料庫
    referenced_evidence_ids = {
        eid for item in items for eid in (item.evidence_ids or [])
    }
    existing_evidence_ids: set[str] = set()
    if referenced_evidence_ids:
        existing_evidence_ids = set(
            session.scalars(
                select(Evidence.evidence_id).where(
                    Evidence.evidence_id.in_(referenced_evidence_ids)
                )
            ).all()
        )

    # 1. 缺失證據檢查 (missing_evidence)
    for item in items:
        eids = list(item.evidence_ids or [])
        missing = [eid for eid in eids if eid not in existing_evidence_ids]
        if not eids:
            issues.append(
                {
                    "issueId": f"missing_evidence:{item.knowledge_id}",
                    "category": "missing_evidence",
                    "severity": "error",
                    "objectType": "knowledge",
                    "objectId": item.knowledge_id,
                    "title": item.title,
                    "message": "此知識頁未關聯任何可溯源證據片段。",
                    "suggestion": "重新從原件編譯，或透過問答沉澱補充原件證據。",
                }
            )
        elif missing:
            issues.append(
                {
                    "issueId": f"missing_evidence:{item.knowledge_id}",
                    "category": "missing_evidence",
                    "severity": "error",
                    "objectType": "knowledge",
                    "objectId": item.knowledge_id,
                    "title": item.title,
                    "message": f"關聯的 {len(missing)} 筆證據片段已遺失（例如 {missing[0]}）。",
                    "suggestion": "建議回滾至健康快照或重新編譯來源原件。",
                }
            )

    # 2. 關係斷鏈檢查 (broken_relation) ＋ 計算節點連接度
    degree: Counter[str] = Counter()
    for rel in relations:
        src_ok = rel.source_knowledge_id in item_by_id
        tgt_ok = rel.target_knowledge_id in item_by_id
        if not src_ok or not tgt_ok:
            missing_endpoints = []
            if not src_ok:
                missing_endpoints.append(rel.source_knowledge_id)
            if not tgt_ok:
                missing_endpoints.append(rel.target_knowledge_id)
            issues.append(
                {
                    "issueId": f"broken_relation:{rel.relation_id}",
                    "category": "broken_relation",
                    "severity": "error",
                    "objectType": "relation",
                    "objectId": rel.relation_id,
                    "title": f"{rel.source_knowledge_id} → {rel.target_knowledge_id}",
                    "message": f"關聯邊端點不存在於目前快照（缺失：{', '.join(missing_endpoints)}）。",
                    "suggestion": "建議回滾快照或重新編譯相關原件以修復圖譜連貫性。",
                }
            )
        else:
            degree[rel.source_knowledge_id] += 1
            degree[rel.target_knowledge_id] += 1

    # 3. 孤兒知識頁檢查 (orphan_knowledge)
    if len(items) > 1:
        for item in items:
            if degree[item.knowledge_id] == 0:
                issues.append(
                    {
                        "issueId": f"orphan:{item.knowledge_id}",
                        "category": "orphan_knowledge",
                        "severity": "warning",
                        "objectType": "knowledge",
                        "objectId": item.knowledge_id,
                        "title": item.title,
                        "message": "此知識頁在知識圖譜中沒有任何連結關係，容易成為檢索孤島。",
                        "suggestion": "可在知識問答中結合關聯概念進行深度提問並沉澱，或補充交叉引用原件。",
                    }
                )

    # 4. 原件版本漂移檢查 (stale_source_version)
    version_to_source: dict[str, str] = {}
    if sources:
        all_versions = session.scalars(
            select(SourceVersion).where(
                SourceVersion.source_id.in_([src.source_id for src in sources])
            )
        ).all()
        for ver in all_versions:
            version_to_source[ver.source_version_id] = ver.source_id

    compiled_source_ids: set[str] = set()
    for item in items:
        for sid in item.source_ids or []:
            compiled_source_ids.add(sid)
        stale_sources: list[str] = []
        for svid in item.source_version_ids or []:
            sid = version_to_source.get(svid)
            if not sid:
                continue
            compiled_source_ids.add(sid)
            src = source_by_id.get(sid)
            if src and src.current_version_id and src.current_version_id != svid:
                stale_sources.append(src.title)
        if stale_sources:
            unique_stale = list(dict.fromkeys(stale_sources))
            issues.append(
                {
                    "issueId": f"stale:{item.knowledge_id}",
                    "category": "stale_source_version",
                    "severity": "warning",
                    "objectType": "knowledge",
                    "objectId": item.knowledge_id,
                    "title": item.title,
                    "message": f"所引用的來源「{'、'.join(unique_stale[:2])}」已有更新版本，但知識頁尚未同步。",
                    "suggestion": "前往資料管理頁確認最新版原件的編譯任務並發佈更新。",
                }
            )

    # 5. 近似重複標題檢查 (near_duplicate_title)
    normalized_items = [(item, _normalize_title(item.title)) for item in items]
    seen_pairs: set[tuple[str, str]] = set()
    for idx, (item_a, norm_a) in enumerate(normalized_items):
        if len(norm_a) < 3:
            continue
        for item_b, norm_b in normalized_items[idx + 1 :]:
            if len(norm_b) < 3:
                continue
            # 長度差距過大直接略過以保持 O(N^2) 快速執行
            if abs(len(norm_a) - len(norm_b)) > max(len(norm_a), len(norm_b)) * 0.4:
                continue
            ratio = SequenceMatcher(None, norm_a, norm_b).ratio()
            if ratio >= 0.86:
                pair = tuple(sorted((item_a.knowledge_id, item_b.knowledge_id)))
                if pair in seen_pairs:
                    continue
                seen_pairs.add(pair)
                issues.append(
                    {
                        "issueId": f"dup:{pair[0]}:{pair[1]}",
                        "category": "near_duplicate_title",
                        "severity": "warning",
                        "objectType": "knowledge",
                        "objectId": item_a.knowledge_id,
                        "relatedObjectId": item_b.knowledge_id,
                        "title": f"{item_a.title} ↔ {item_b.title}",
                        "message": f"兩篇知識標題相似度達 {int(ratio * 100)}%，可能存在重複定義或拆分過碎。",
                        "suggestion": "建議檢視兩篇內容，必要時合併條目或釐清各自邊界。",
                    }
                )

    # 6. 未納編原件檢查 (uncompiled_source)
    for src in sources:
        if src.source_id not in compiled_source_ids and src.knowledge_count == 0:
            issues.append(
                {
                    "issueId": f"uncompiled:{src.source_id}",
                    "category": "uncompiled_source",
                    "severity": "info",
                    "objectType": "source",
                    "objectId": src.source_id,
                    "title": src.title,
                    "message": "原件尚未產出任何知識條目，目前未進入目前發佈快照。",
                    "suggestion": "前往資料管理頁檢視該原件的編譯進度或重新執行編譯。",
                }
            )

    # 依嚴重度排序（error -> warning -> info）
    severity_rank = {"error": 0, "warning": 1, "info": 2}
    issues.sort(key=lambda entry: (severity_rank.get(entry["severity"], 9), entry["category"]))

    # 計算 0~100 健康分數（針對大量條目的大型知識庫以比例平滑，避免單靠大量 info 直接扣到 0）
    error_count = sum(1 for i in issues if i["severity"] == "error")
    warning_count = sum(1 for i in issues if i["severity"] == "warning")
    info_count = sum(1 for i in issues if i["severity"] == "info")
    denom = max(len(items), 1)
    warning_penalty = min(40, int(round((warning_count / denom) * 45)) + min(warning_count, 4) * 2)
    if warning_count == 0:
        warning_penalty = 0
    error_penalty = min(60, error_count * 12)
    info_penalty = min(15, info_count * 2)
    health_score = max(0, 100 - error_penalty - warning_penalty - info_penalty)

    category_counts = Counter(issue["category"] for issue in issues)
    return {
        "projectId": project.project_id,
        "projectName": project.name,
        "snapshot": snapshot_summary(snapshot),
        "checkedAt": iso(datetime.now(UTC)),
        "healthScore": health_score,
        "stats": {
            "knowledgeCount": len(items),
            "relationCount": len(relations),
            "sourceCount": len(sources),
            "issueCount": len(issues),
            "bySeverity": {
                "error": error_count,
                "warning": warning_count,
                "info": info_count,
            },
            "byCategory": dict(category_counts),
        },
        "issues": issues,
    }


def _select_candidate_pairs(
    items: list[KnowledgeItem],
    relations: list[Relation],
    *,
    max_pairs: int,
) -> list[tuple[KnowledgeItem, KnowledgeItem]]:
    """挑選最可能存在潛在語意衝突的知識對（優先取圖譜直接相鄰與同領域標題重疊高的配對）。"""
    item_by_id = {item.knowledge_id: item for item in items}
    scored_pairs: list[tuple[float, str, str]] = []
    seen: set[tuple[str, str]] = set()

    # 1. 圖譜直接關聯配對（權重最高）
    for rel in relations:
        a = item_by_id.get(rel.source_knowledge_id)
        b = item_by_id.get(rel.target_knowledge_id)
        if not a or not b or a.knowledge_id == b.knowledge_id:
            continue
        pair = tuple(sorted((a.knowledge_id, b.knowledge_id)))
        if pair in seen:
            continue
        seen.add(pair)
        bonus = 1.5 if a.domain == b.domain else 1.0
        scored_pairs.append((bonus + float(rel.weight or 1.0) * 0.2, pair[0], pair[1]))

    # 2. 同領域內標題高相似度配對
    by_domain: dict[str, list[KnowledgeItem]] = defaultdict(list)
    for item in items:
        by_domain[item.domain].append(item)
    for domain_items in by_domain.values():
        limited = domain_items[:40]
        for idx, item_a in enumerate(limited):
            norm_a = _normalize_title(item_a.title)
            for item_b in limited[idx + 1 :]:
                pair = tuple(sorted((item_a.knowledge_id, item_b.knowledge_id)))
                if pair in seen:
                    continue
                ratio = SequenceMatcher(None, norm_a, _normalize_title(item_b.title)).ratio()
                if ratio >= 0.45:
                    seen.add(pair)
                    scored_pairs.append((ratio * 2.0, pair[0], pair[1]))

    scored_pairs.sort(key=lambda entry: entry[0], reverse=True)
    return [(item_by_id[a_id], item_by_id[b_id]) for _, a_id, b_id in scored_pairs[:max_pairs]]


async def detect_contradictions_with_ai(
    session: Session,
    *,
    project_id: str | None = None,
    max_pairs: int = 10,
) -> dict:
    """手動觸發 AI 跨頁語意矛盾檢測，須存在已配置的可用模型。"""
    project = current_project(session, project_id=project_id)
    snapshot = current_snapshot_optional(session, project_id=project.project_id)
    if not snapshot:
        raise ValueError("目前工作區尚未發佈知識快照，無法執行 AI 矛盾檢測")

    items = list(
        session.scalars(
            select(KnowledgeItem).where(KnowledgeItem.snapshot_id == snapshot.snapshot_id)
        ).all()
    )
    relations = list(
        session.scalars(
            select(Relation).where(Relation.snapshot_id == snapshot.snapshot_id)
        ).all()
    )
    pairs = _select_candidate_pairs(items, relations, max_pairs=max_pairs)
    if not pairs:
        return {
            "projectId": project.project_id,
            "snapshotId": snapshot.snapshot_id,
            "checkedPairs": 0,
            "modelId": None,
            "checkedAt": iso(datetime.now(UTC)),
            "contradictions": [],
        }

    profile, client = get_client(session, require_available=True)
    blocks: list[str] = []
    for idx, (item_a, item_b) in enumerate(pairs, start=1):
        blocks.append(
            f"### 配對 {idx}\n"
            f"- A [{item_a.knowledge_id}] {item_a.title}\n"
            f"  摘要：{item_a.summary}\n"
            f"  節錄：{item_a.markdown[:500]}\n"
            f"- B [{item_b.knowledge_id}] {item_b.title}\n"
            f"  摘要：{item_b.summary}\n"
            f"  節錄：{item_b.markdown[:500]}"
        )
    user_prompt = (
        f"工作區：{project.name}\n"
        f"以下提供 {len(pairs)} 組相關知識條目，請檢查是否存在明確矛盾或規則衝突：\n\n"
        + "\n\n".join(blocks)
    )

    raw_text = await client.complete_text(
        system_prompt=CONTRADICTION_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        max_tokens=2400,
    )
    parsed = _extract_json_object(raw_text)
    raw_list = parsed.get("contradictions")
    if not isinstance(raw_list, list):
        raw_list = []

    item_by_id = {item.knowledge_id: item for item in items}
    contradictions: list[dict] = []
    for entry in raw_list:
        if not isinstance(entry, dict):
            continue
        id_a = str(entry.get("knowledgeIdA") or "").strip()
        id_b = str(entry.get("knowledgeIdB") or "").strip()
        if id_a not in item_by_id or id_b not in item_by_id or id_a == id_b:
            continue
        severity = entry.get("severity")
        if severity not in {"error", "warning"}:
            severity = "warning"
        contradictions.append(
            {
                "knowledgeIdA": id_a,
                "titleA": item_by_id[id_a].title,
                "knowledgeIdB": id_b,
                "titleB": item_by_id[id_b].title,
                "severity": severity,
                "reason": str(entry.get("reason") or "發現條目內容可能衝突"),
                "suggestion": str(entry.get("suggestion") or "請核對原始資料並統一條目定義"),
            }
        )

    return {
        "projectId": project.project_id,
        "snapshotId": snapshot.snapshot_id,
        "checkedPairs": len(pairs),
        "modelId": profile.model_id,
        "checkedAt": iso(datetime.now(UTC)),
        "contradictions": contradictions,
    }


def list_snapshots(session: Session, *, project_id: str | None = None) -> dict:
    """列出目前（或指定）工作區的所有歷史快照。"""
    project = current_project(session, project_id=project_id)
    snapshots = list(
        session.scalars(
            select(Snapshot)
            .where(Snapshot.project_id == project.project_id)
            .order_by(Snapshot.accepted_at.desc())
        ).all()
    )
    return {
        "projectId": project.project_id,
        "projectName": project.name,
        "currentSnapshotId": project.current_snapshot_id,
        "items": [
            {
                **snapshot_summary(snap),
                "modelId": snap.model_id,
                "isCurrent": snap.snapshot_id == project.current_snapshot_id,
            }
            for snap in snapshots
        ],
    }


def diff_snapshots(
    session: Session,
    from_snapshot_id: str,
    to_snapshot_id: str,
    *,
    project_id: str | None = None,
) -> dict:
    """比較同工作區兩個知識快照之間的條目與關係增刪改差異。"""
    project = current_project(session, project_id=project_id)
    from_snap = session.get(Snapshot, from_snapshot_id)
    to_snap = session.get(Snapshot, to_snapshot_id)
    if not from_snap or from_snap.project_id != project.project_id:
        raise LookupError("基準快照不存在或不屬於目前工作區")
    if not to_snap or to_snap.project_id != project.project_id:
        raise LookupError("對比快照不存在或不屬於目前工作區")

    from_items = {
        item.knowledge_id: item
        for item in session.scalars(
            select(KnowledgeItem).where(KnowledgeItem.snapshot_id == from_snap.snapshot_id)
        ).all()
    }
    to_items = {
        item.knowledge_id: item
        for item in session.scalars(
            select(KnowledgeItem).where(KnowledgeItem.snapshot_id == to_snap.snapshot_id)
        ).all()
    }

    added: list[dict] = []
    removed: list[dict] = []
    modified: list[dict] = []

    for kid, item in to_items.items():
        if kid not in from_items:
            added.append(
                {
                    "knowledgeId": kid,
                    "title": item.title,
                    "domain": item.domain,
                    "summary": item.summary,
                }
            )
        else:
            prev = from_items[kid]
            changed_fields: list[str] = []
            if prev.title != item.title:
                changed_fields.append("標題")
            if prev.domain != item.domain:
                changed_fields.append("領域")
            if prev.summary != item.summary:
                changed_fields.append("摘要")
            if prev.markdown != item.markdown:
                changed_fields.append("正文")
            if set(prev.evidence_ids or []) != set(item.evidence_ids or []):
                changed_fields.append("證據")
            if changed_fields:
                modified.append(
                    {
                        "knowledgeId": kid,
                        "title": item.title,
                        "previousTitle": prev.title,
                        "domain": item.domain,
                        "changedFields": changed_fields,
                        "previousSummary": prev.summary,
                        "currentSummary": item.summary,
                    }
                )

    for kid, item in from_items.items():
        if kid not in to_items:
            removed.append(
                {
                    "knowledgeId": kid,
                    "title": item.title,
                    "domain": item.domain,
                    "summary": item.summary,
                }
            )

    from_rels = {
        (r.source_knowledge_id, r.type, r.target_knowledge_id)
        for r in session.scalars(
            select(Relation).where(Relation.snapshot_id == from_snap.snapshot_id)
        ).all()
    }
    to_rels = {
        (r.source_knowledge_id, r.type, r.target_knowledge_id)
        for r in session.scalars(
            select(Relation).where(Relation.snapshot_id == to_snap.snapshot_id)
        ).all()
    }

    added.sort(key=lambda x: x["title"])
    removed.sort(key=lambda x: x["title"])
    modified.sort(key=lambda x: x["title"])

    return {
        "projectId": project.project_id,
        "fromSnapshot": snapshot_summary(from_snap),
        "toSnapshot": snapshot_summary(to_snap),
        "counts": {
            "added": len(added),
            "removed": len(removed),
            "modified": len(modified),
            "relationsAdded": len(to_rels - from_rels),
            "relationsRemoved": len(from_rels - to_rels),
        },
        "added": added,
        "removed": removed,
        "modified": modified,
    }


def rollback_snapshot(
    session: Session,
    snapshot_id: str,
    *,
    project_id: str | None = None,
) -> dict:
    """將工作區無損回滾（或切換）至指定的歷史快照，並同步重建 FTS5 與原件知識計數。"""
    project = current_project(session, project_id=project_id)
    target = session.get(Snapshot, snapshot_id)
    if not target or target.project_id != project.project_id:
        raise LookupError("目標快照不存在或不屬於目前工作區")

    previous_snapshot_id = project.current_snapshot_id
    project.current_snapshot_id = target.snapshot_id

    # 重新統計該工作區各原件在目標快照中的知識條目數
    items = list(
        session.scalars(
            select(KnowledgeItem).where(KnowledgeItem.snapshot_id == target.snapshot_id)
        ).all()
    )
    knowledge_counts: Counter[str] = Counter(
        source_id for item in items for source_id in (item.source_ids or [])
    )
    for src in session.scalars(
        select(Source).where(Source.project_id == project.project_id)
    ).all():
        src.knowledge_count = knowledge_counts[src.source_id]

    session.flush()
    rebuild_search_index(session, target.snapshot_id, commit=False)
    session.commit()

    return {
        "projectId": project.project_id,
        "previousSnapshotId": previous_snapshot_id,
        "currentSnapshotId": target.snapshot_id,
        "snapshot": snapshot_summary(target),
        "bootstrap": bootstrap_view(session),
    }


def distill_answer_to_knowledge(
    session: Session,
    answer_id: str,
    *,
    title: str | None = None,
    domain: str | None = None,
    summary: str | None = None,
    markdown: str | None = None,
    publish_immediately: bool = True,
) -> dict:
    """將已完成且具備真實引用的問答回答沉澱為知識條目，經由 CompileRun 留痕並選擇性立即發佈新快照。"""
    answer = session.get(Answer, answer_id)
    if not answer:
        raise LookupError("找不到指定的問答回答")
    if answer.status != "completed":
        raise ValueError("僅限已完成生成的回答才能沉澱為知識條目")

    citations = list(answer.citations or [])
    if not citations:
        raise ValueError("此回答缺乏可溯源的原件引用，無法沉澱為知識條目")

    conversation = session.get(Conversation, answer.conversation_id)
    if not conversation:
        raise LookupError("找不到所屬對話")
    project = session.get(Project, conversation.project_id)
    if not project:
        raise LookupError("找不到所屬知識工作區")

    # 檢索原問題文字作為預設標題來源
    question_msg = session.get(Message, answer.question_message_id)
    question_text = (question_msg.content if question_msg else "").strip()

    # 驗證並蒐集所有真實存在於資料庫的證據與來源版本
    raw_evidence_ids = list(
        dict.fromkeys(
            str(c.get("evidenceId") or "").strip()
            for c in citations
            if c.get("evidenceId")
        )
    )
    evidences = list(
        session.scalars(
            select(Evidence).where(Evidence.evidence_id.in_(raw_evidence_ids))
        ).all()
    )
    if not evidences:
        raise ValueError("回答所附引用證據在資料庫中不存在，無法建立可溯源知識條目")

    evidence_ids = [ev.evidence_id for ev in evidences]
    source_ids = list(dict.fromkeys(ev.source_id for ev in evidences))
    source_version_ids = list(dict.fromkeys(ev.source_version_id for ev in evidences))

    # 標題、領域、摘要、Markdown 預設值組裝
    clean_title = (title or question_text or "問答沉澱知識").strip().rstrip("？?").strip()
    if len(clean_title) > 120:
        clean_title = clean_title[:120].strip()
    if not clean_title:
        clean_title = "問答沉澱知識"

    template_id = resolve_template_id(project.domain_template)
    domain_map = get_domain_by_id(template_id)
    resolved_domain = (domain or "").strip()
    if not resolved_domain or resolved_domain not in domain_map:
        # 若未指定有效領域，嘗試沿用第一條相關知識的領域，否則落回模板預設領域
        inferred_domain = None
        if project.current_snapshot_id and answer.related_knowledge_ids:
            first_related = session.scalar(
                select(KnowledgeItem).where(
                    KnowledgeItem.snapshot_id == project.current_snapshot_id,
                    KnowledgeItem.knowledge_id == answer.related_knowledge_ids[0],
                )
            )
            if first_related and first_related.domain in domain_map:
                inferred_domain = first_related.domain
        resolved_domain = inferred_domain or default_domain(template_id)

    clean_markdown = (markdown or answer.content or "").strip()
    if not clean_markdown:
        raise ValueError("沉澱內容不可為空")
    if not clean_markdown.startswith("#"):
        clean_markdown = f"# {clean_title}\n\n{clean_markdown}"

    clean_summary = (summary or "").strip()
    if not clean_summary:
        # 從正文摘取前 180 字作為純文字摘要
        plain = re.sub(r"[#>*`\[\]]+", "", answer.content or clean_markdown)
        plain = re.sub(r"\s+", " ", plain).strip()
        clean_summary = plain[:180] + ("…" if len(plain) > 180 else "")

    # 檢查目前快照是否有同標題知識條目，若有則作為更新，否則產生新 ID
    current_items = (
        list(
            session.scalars(
                select(KnowledgeItem).where(
                    KnowledgeItem.snapshot_id == project.current_snapshot_id
                )
            ).all()
        )
        if project.current_snapshot_id
        else []
    )
    existing_by_title = {item.title.casefold(): item for item in current_items}
    existing_ids = {item.knowledge_id for item in current_items}
    existing_item = existing_by_title.get(clean_title.casefold())
    if existing_item:
        knowledge_id = existing_item.knowledge_id
        slug = existing_item.slug
        merged_source_ids = list(dict.fromkeys([*(existing_item.source_ids or []), *source_ids]))
        merged_source_version_ids = list(
            dict.fromkeys([*(existing_item.source_version_ids or []), *source_version_ids])
        )
        merged_evidence_ids = list(
            dict.fromkeys([*(existing_item.evidence_ids or []), *evidence_ids])
        )
        is_update = True
    else:
        digest = (
            hashlib.sha1(f"{clean_title}:{answer_id}".encode(), usedforsecurity=False)
            .hexdigest()[:14]
            .upper()
        )
        knowledge_id = f"K-QA-{digest}"
        slug = f"qa-{digest.lower()}"
        merged_source_ids = source_ids
        merged_source_version_ids = source_version_ids
        merged_evidence_ids = evidence_ids
        is_update = False

    # 依據原回答相關知識自動建立關聯邊，避免新沉澱條目成為圖譜孤島
    candidate_relations: list[dict] = []
    for target_id in dict.fromkeys(answer.related_knowledge_ids or []):
        if target_id == knowledge_id or target_id not in existing_ids:
            continue
        rel_digest = (
            hashlib.sha1(
                f"{knowledge_id}:relates_to:{target_id}".encode(), usedforsecurity=False
            )
            .hexdigest()[:14]
            .upper()
        )
        candidate_relations.append(
            {
                "relationId": f"R-QA-{rel_digest}",
                "sourceKnowledgeId": knowledge_id,
                "targetKnowledgeId": target_id,
                "type": "relates_to",
                "directed": True,
                "weight": 0.9,
                "evidenceIds": merged_evidence_ids[:3],
                "reviewStatus": "accepted",
            }
        )

    candidate_item = {
        "knowledgeId": knowledge_id,
        "slug": slug,
        "title": clean_title,
        "type": "synthesis",
        "domain": resolved_domain,
        "summary": clean_summary,
        "markdown": clean_markdown,
        "reviewStatus": "accepted",
        "sourceIds": merged_source_ids,
        "sourceVersionIds": merged_source_version_ids,
        "evidenceIds": merged_evidence_ids,
    }

    run_id = f"RUN-QA-{uuid.uuid4().hex[:10].upper()}"
    now = datetime.now(UTC)
    run = CompileRun(
        run_id=run_id,
        project_id=project.project_id,
        status="awaiting_review",
        stage="awaiting_review",
        source_version_ids=merged_source_version_ids,
        counts={
            "sourcesRead": len(merged_source_version_ids),
            "evidenceFragments": len(merged_evidence_ids),
            "knowledgeAdded": 0 if is_update else 1,
            "knowledgeUpdated": 1 if is_update else 0,
            "relationsCreated": len(candidate_relations),
            "warnings": 0,
            "failures": 0,
        },
        issues=[],
        candidate={
            "knowledgeItems": [candidate_item],
            "relations": candidate_relations,
            "sourceTitle": f"問答沉澱：{clean_title}",
            "originAnswerId": answer.answer_id,
        },
        model_id=answer.model_id or "qa-distill",
        created_at=now,
        updated_at=now,
    )
    session.add(run)
    session.flush()
    session.add(
        CompileEvent(
            run_id=run_id,
            sequence=1,
            stage="awaiting_review",
            message=f"已從問答沉澱知識草稿「{clean_title}」（繼承 {len(merged_evidence_ids)} 條證據與 {len(candidate_relations)} 條關聯）",
            counts=run.counts,
            object_id=knowledge_id,
            created_at=now,
        )
    )
    session.commit()

    published_snapshot_id: str | None = None
    if publish_immediately:
        accept_result = compilation.accept_run(session, run_id)
        published_snapshot_id = accept_result.get("snapshotId")
        run = session.get(CompileRun, run_id) or run

    return {
        "knowledgeId": knowledge_id,
        "title": clean_title,
        "domain": resolved_domain,
        "isUpdate": is_update,
        "evidenceCount": len(merged_evidence_ids),
        "relationCount": len(candidate_relations),
        "published": publish_immediately,
        "snapshotId": published_snapshot_id,
        "run": compile_run_view(run),
        "bootstrap": bootstrap_view(session),
    }


__all__ = [
    "DeepSeekError",
    "detect_contradictions_with_ai",
    "diff_snapshots",
    "distill_answer_to_knowledge",
    "lint_workspace",
    "list_snapshots",
    "rollback_snapshot",
]
