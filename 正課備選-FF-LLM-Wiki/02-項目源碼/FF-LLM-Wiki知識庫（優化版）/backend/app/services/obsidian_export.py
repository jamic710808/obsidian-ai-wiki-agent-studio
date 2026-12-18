"""將指定知識工作區匯出為符合公開課規範之標準 Obsidian Vault（ZIP 壓縮包）。"""

from __future__ import annotations

import io
import json
import re
import zipfile
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import (
    CompileRun,
    Evidence,
    KnowledgeItem,
    Relation,
    Snapshot,
    Source,
    SourceVersion,
)
from app.services import knowledge
from app.services.domains import get_domain_by_id, get_domains

_ILLEGAL_CHARS_RE = re.compile(r'[<>:"/\\|?*\x00-\x1f]+')
_SPACE_RE = re.compile(r"\s+")
_BODY_WIKILINK_RE = re.compile(r"\[\[([^\]|]+)(\|[^\]]+)?\]\]")


def _safe_segment(value: str, *, fallback: str = "untitled", max_len: int = 72) -> str:
    cleaned = _ILLEGAL_CHARS_RE.sub("-", (value or "").strip())
    cleaned = _SPACE_RE.sub(" ", cleaned).strip(" .-_")
    if not cleaned:
        return fallback
    return cleaned[:max_len].rstrip(" .-_") or fallback


def _yaml_quote(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def _wiki_link(relative_md_path: str, alias: str) -> str:
    target = relative_md_path[:-3] if relative_md_path.endswith(".md") else relative_md_path
    safe_alias = alias.replace("|", "｜").replace("]", "）").replace("[", "（")
    return f"[[{target}|{safe_alias}]]"


def export_workspace_obsidian_zip(
    session: Session,
    project_id: str,
    *,
    include_raw: bool = True,
) -> tuple[str, bytes]:
    """打包指定工作區的現行知識快照與不可變原件為標準 Obsidian Vault ZIP。"""
    project = knowledge.current_project(session, project_id=project_id)
    snapshot = knowledge.current_snapshot_optional(session, project_id=project.project_id)
    if not snapshot:
        raise ValueError("目前工作區尚未發佈知識版本，請先匯入並確認資料後再匯出")

    domains = get_domains(project.domain_template)
    domain_by_id = get_domain_by_id(project.domain_template)

    items = session.scalars(
        select(KnowledgeItem)
        .where(KnowledgeItem.snapshot_id == snapshot.snapshot_id)
        .order_by(KnowledgeItem.domain, KnowledgeItem.title)
    ).all()
    relations = session.scalars(
        select(Relation).where(Relation.snapshot_id == snapshot.snapshot_id)
    ).all()
    sources = session.scalars(
        select(Source)
        .where(Source.project_id == project.project_id)
        .order_by(Source.title, Source.source_id)
    ).all()
    source_by_id = {src.source_id: src for src in sources}

    current_version_ids = [src.current_version_id for src in sources if src.current_version_id]
    versions = (
        session.scalars(
            select(SourceVersion).where(SourceVersion.source_version_id.in_(current_version_ids))
        ).all()
        if current_version_ids
        else []
    )
    version_by_id = {ver.source_version_id: ver for ver in versions}

    all_ev_ids = {eid for item in items for eid in (item.evidence_ids or [])}
    evidences = (
        session.scalars(select(Evidence).where(Evidence.evidence_id.in_(all_ev_ids))).all()
        if all_ev_ids
        else []
    )
    evidence_by_id = {ev.evidence_id: ev for ev in evidences}

    snapshots = session.scalars(
        select(Snapshot)
        .where(Snapshot.project_id == project.project_id)
        .order_by(Snapshot.accepted_at.desc())
        .limit(20)
    ).all()
    runs = session.scalars(
        select(CompileRun)
        .where(CompileRun.project_id == project.project_id)
        .order_by(CompileRun.created_at.desc())
        .limit(20)
    ).all()

    now = datetime.now(UTC)
    date_tag = now.strftime("%Y%m%d")
    vault_root = f"{_safe_segment(project.name, fallback='ff-llm-wiki', max_len=48)}-Obsidian-Vault"
    zip_filename = f"{vault_root}-{date_tag}.zip"

    # 1. 預先計算所有知識頁與原件在 Vault 內的唯一相對路徑，確保所有 [[雙向連結]] 100% 可定位
    used_wiki_paths: set[str] = set()
    wiki_path_by_kid: dict[str, str] = {}
    item_by_kid: dict[str, KnowledgeItem] = {item.knowledge_id: item for item in items}

    for item in items:
        dmeta = domain_by_id.get(item.domain)
        folder_name = _safe_segment(dmeta["name"] if dmeta else item.domain, fallback="其他", max_len=32)
        base_name = _safe_segment(item.title, fallback=item.knowledge_id, max_len=64)
        candidate = f"wiki/{folder_name}/{base_name}.md"
        if candidate.lower() in used_wiki_paths:
            suffix = item.knowledge_id[-6:]
            candidate = f"wiki/{folder_name}/{base_name}-{suffix}.md"
        used_wiki_paths.add(candidate.lower())
        wiki_path_by_kid[item.knowledge_id] = candidate

    used_raw_paths: set[str] = set()
    raw_path_by_sid: dict[str, str] = {}
    for src in sources:
        stem = _safe_segment(Path(src.filename).stem or src.title, fallback=src.source_id, max_len=64)
        candidate = f"raw/{stem}.md"
        if candidate.lower() in used_raw_paths:
            candidate = f"raw/{stem}-{src.source_id[-6:]}.md"
        used_raw_paths.add(candidate.lower())
        raw_path_by_sid[src.source_id] = candidate

    # 依知識節點索引所有關聯邊
    relations_by_kid: dict[str, list[tuple[Relation, str]]] = defaultdict(list)
    for rel in relations:
        if rel.source_knowledge_id in item_by_kid and rel.target_knowledge_id in item_by_kid:
            relations_by_kid[rel.source_knowledge_id].append((rel, rel.target_knowledge_id))
            relations_by_kid[rel.target_knowledge_id].append((rel, rel.source_knowledge_id))

    # 建立 domain/slug 與 slug 到實際匯出 wiki 路徑的對照表，自動修復正文內既有雙向連結
    slug_to_wiki_target: dict[str, str] = {}
    for item in items:
        target = wiki_path_by_kid[item.knowledge_id]
        target_no_ext = target[:-3] if target.endswith(".md") else target
        slug_to_wiki_target[f"{item.domain}/{item.slug}".lower()] = target_no_ext
        slug_to_wiki_target[item.slug.lower()] = target_no_ext
        slug_to_wiki_target[item.knowledge_id.lower()] = target_no_ext

    def _rewrite_body_links(markdown: str) -> str:
        def _replace(match: re.Match[str]) -> str:
            raw_target = match.group(1).strip()
            alias_part = match.group(2) or ""
            resolved = slug_to_wiki_target.get(raw_target.lower())
            if resolved:
                return f"[[{resolved}{alias_part}]]"
            return match.group(0)

        return _BODY_WIKILINK_RE.sub(_replace, markdown)

    # 2. 構建 Agent.md（嚴格對齊本專案公開課約定）
    domain_lines = "\n".join(
        f"- `{dom['id']}`｜**{dom['name']}**" for dom in domains
    )
    agent_md = (
        f"# Agent.md｜{project.name} 協作規則\n\n"
        f"> 本 Vault 由 **FF - LLM Wiki知識庫**（`@2026 賦範空間 獨家自研`）匯出，遵循公開課「LLM Wiki 編譯式知識庫」與 Agent 上下文複用規範。\n\n"
        f"## 1. 工作區定位\n\n"
        f"- **工作區名稱**：{project.name}\n"
        f"- **工作區識別碼**：`{project.project_id}`\n"
        f"- **匯出知識快照**：`{snapshot.snapshot_id}`（版本 `{snapshot.version}`）\n"
        f"- **知識規模**：{len(items)} 條知識頁 · {len(relations)} 條關聯邊 · {len(sources)} 份原始資料\n"
        f"- **簡介**：{project.description or '本機優先可追溯知識工作區。'}\n\n"
        f"## 2. 讀寫邊界鐵律\n\n"
        f"1. **`raw/` 絕對唯讀**：`raw/` 內為不可變原件文本副本，任何 Agent 嚴禁改寫、覆蓋或刪除原始內容。\n"
        f"2. **索引優先、實讀正文、回源核對**：回答任務時先讀 `index.md` 鎖定主題，再實際打開對應 `wiki/` 正文閱讀，需要精確引用時回查 `raw/` 原文。**圖譜有線，不等於 Agent 已經讀過正文。**\n"
        f"3. **嚴格區分四類陳述**：輸出結論時清楚分開「已有事實（附出處）」「推斷」「建議」與「未知」，查無依據時明確保留未知，絕不補造引用。\n"
        f"4. **最小保存清單沉澱**：新增或更新 `wiki/` 內容前，須先列出待修改檔案清單、來源依據與需同步更新的 `index.md` / `log.md`，經人工確認後才寫入。\n\n"
        f"## 3. 目錄結構與領域分類\n\n"
        f"- `index.md`：全庫主題導覽與雙向連結總表\n"
        f"- `log.md`：快照版本與匯出變更稽核日誌\n"
        f"- `wiki/`：已編譯之主題知識頁（含 YAML frontmatter、雙向連結與來源證據）\n"
        f"- `raw/`：不可變原件唯讀區（{'已隨本次匯出納入' if include_raw else '本次匯出選擇僅含 Wiki，未打包原件'}）\n\n"
        f"### 本工作區領域分類（模板：`{project.domain_template}`）\n\n"
        f"{domain_lines}\n"
    )

    # 3. 構建 index.md
    items_by_domain: dict[str, list[KnowledgeItem]] = defaultdict(list)
    for item in items:
        items_by_domain[item.domain].append(item)

    index_lines = [
        f"# {project.name}｜知識總索引（index.md）",
        "",
        f"> 匯出快照：`{snapshot.snapshot_id}` ｜ 知識總數：**{len(items)}** ｜ 關聯總數：**{len(relations)}** ｜ 原件數：**{len(sources)}**",
        "> 建議閱讀路徑：由本頁挑選主題 → 進入 `wiki/` 閱讀結構化正文 → 透過文末 `raw/` 來源連結核對原文依據。",
        "",
    ]
    for dom in domains:
        dom_items = items_by_domain.get(dom["id"], [])
        if not dom_items:
            continue
        index_lines.append(f"## {dom['name']}（{len(dom_items)}）")
        index_lines.append("")
        for item in dom_items:
            link = _wiki_link(wiki_path_by_kid[item.knowledge_id], item.title)
            short_sum = item.summary.replace("\n", " ").strip()
            index_lines.append(
                f"- {link}（`{item.knowledge_id}` · {len(item.source_ids or [])} 份來源）— {short_sum}"
            )
        index_lines.append("")
    index_md = "\n".join(index_lines).strip() + "\n"

    # 4. 構建 log.md
    log_lines = [
        f"# {project.name}｜知識庫變更與匯出日誌（log.md）",
        "",
        f"## {now.strftime('%Y-%m-%d %H:%M UTC')}｜匯出 Obsidian Vault",
        "",
        f"- **來源工作區**：{project.name}（`{project.project_id}`）",
        f"- **快照版本**：`{snapshot.snapshot_id}`（`v{snapshot.version}`）",
        f"- **匯出統計**：{len(items)} 條知識頁、{len(relations)} 條關聯邊、{len(sources) if include_raw else 0} 份原件檔",
        "",
        "## 歷史快照發佈紀錄",
        "",
    ]
    for snap in snapshots:
        accepted_str = knowledge.iso(snap.accepted_at) or ""
        log_lines.append(
            f"- `{snap.snapshot_id}`（`v{snap.version}` · {accepted_str}）："
            f"{snap.knowledge_count} 條知識 · {snap.relation_count} 條關係 · {snap.source_version_count} 份資料版本"
        )
    if runs:
        log_lines.extend(["", "## 最近編譯任務紀錄", ""])
        for run in runs:
            created_str = knowledge.iso(run.created_at) or ""
            log_lines.append(
                f"- `{run.run_id}`（狀態：`{run.status}` · {created_str} · 模型：`{run.model_id or '內置編譯器'}`）"
            )
    log_md = "\n".join(log_lines).strip() + "\n"

    # 5. 寫入 ZIP 記憶體緩衝
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(f"{vault_root}/Agent.md", agent_md.encode("utf-8"))
        zf.writestr(f"{vault_root}/index.md", index_md.encode("utf-8"))
        zf.writestr(f"{vault_root}/log.md", log_md.encode("utf-8"))

        # 寫入每條知識頁
        for item in items:
            dmeta = domain_by_id.get(item.domain)
            domain_label = dmeta["name"] if dmeta else item.domain
            frontmatter = (
                "---\n"
                f"id: {_yaml_quote(item.knowledge_id)}\n"
                f"title: {_yaml_quote(item.title)}\n"
                f"domain: {_yaml_quote(domain_label)}\n"
                f"domain_id: {_yaml_quote(item.domain)}\n"
                f"type: {_yaml_quote(item.type)}\n"
                f"workspace: {_yaml_quote(project.name)}\n"
                f"snapshot: {_yaml_quote(snapshot.snapshot_id)}\n"
                f"sources: {len(item.source_ids or [])}\n"
                f"updated_at: {_yaml_quote(knowledge.iso(item.updated_at) or '')}\n"
                "tags:\n"
                "  - ff-llm-wiki\n"
                f"  - {item.domain}\n"
                "---\n\n"
            )

            parts = [frontmatter, _rewrite_body_links(item.markdown.strip()), ""]

            # 附加關聯知識 [[雙向連結]] 區塊
            rel_entries = relations_by_kid.get(item.knowledge_id, [])
            if rel_entries:
                parts.append("## 關聯知識（雙向連結）")
                parts.append("")
                seen_links: set[tuple[str, str]] = set()
                for rel, other_kid in rel_entries:
                    key = (other_kid, rel.type)
                    if key in seen_links:
                        continue
                    seen_links.add(key)
                    other_item = item_by_kid[other_kid]
                    link = _wiki_link(wiki_path_by_kid[other_kid], other_item.title)
                    direction = "→" if rel.source_knowledge_id == item.knowledge_id else "←"
                    parts.append(f"- {direction} **{rel.type}**：{link}")
                parts.append("")

            # 附加來源依據區塊（連往 raw/ 唯讀原件與字元區間）
            ev_list = [
                evidence_by_id[eid] for eid in (item.evidence_ids or []) if eid in evidence_by_id
            ]
            if ev_list:
                parts.append("## 來源依據與字元定位")
                parts.append("")
                for idx, ev in enumerate(ev_list, start=1):
                    src = source_by_id.get(ev.source_id)
                    src_title = src.title if src else ev.source_id
                    if include_raw and ev.source_id in raw_path_by_sid:
                        src_ref = _wiki_link(raw_path_by_sid[ev.source_id], src_title)
                    else:
                        src_ref = f"`{src_title}`"
                    excerpt = ev.quote.replace("\n", " ").strip()[:180]
                    parts.append(
                        f"- **[{idx}]** {src_ref}（`{ev.evidence_id}` · 字元 `{ev.char_start}–{ev.char_end}`）：{excerpt}"
                    )
                parts.append("")

            zf.writestr(
                f"{vault_root}/{wiki_path_by_kid[item.knowledge_id]}",
                ("\n".join(parts).strip() + "\n").encode("utf-8"),
            )

        # 寫入不可變原件副本（raw/）
        if include_raw:
            for src in sources:
                ver = version_by_id.get(src.current_version_id or "")
                if not ver:
                    continue
                raw_header = (
                    "---\n"
                    f"source_id: {_yaml_quote(src.source_id)}\n"
                    f"source_version_id: {_yaml_quote(ver.source_version_id)}\n"
                    f"title: {_yaml_quote(src.title)}\n"
                    f"original_filename: {_yaml_quote(ver.original_filename)}\n"
                    f"sha256: {_yaml_quote(ver.content_sha256)}\n"
                    "read_only: true\n"
                    "---\n\n"
                )
                body = ver.extracted_text or ""
                # 若原件本身已有 YAML frontmatter，保留原樣避免雙重 frontmatter 破壞語意
                content_to_write = body if body.lstrip().startswith("---") else raw_header + body
                zf.writestr(
                    f"{vault_root}/{raw_path_by_sid[src.source_id]}",
                    content_to_write.encode("utf-8"),
                )

    return zip_filename, buffer.getvalue()
