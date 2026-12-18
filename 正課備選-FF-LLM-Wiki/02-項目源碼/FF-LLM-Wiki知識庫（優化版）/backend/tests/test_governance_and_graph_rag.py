from __future__ import annotations

import io
import json
import zipfile
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.models import (
    Answer,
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
from app.services import governance, ingestion
from app.services.knowledge import search_knowledge_with_graph
from app.services.seed import rebuild_search_index


def _build_minimal_docx(paragraphs: list[str], table_rows: list[list[str]] | None = None) -> bytes:
    """純標準庫建立最小合法 .docx 二進位內容，供離線單元與整合測試使用。"""
    w_ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    body_parts = [
        f"<w:p><w:r><w:t>{text}</w:t></w:r></w:p>" for text in paragraphs
    ]
    if table_rows:
        rows_xml = []
        for row in table_rows:
            cells_xml = "".join(
                f"<w:tc><w:p><w:r><w:t>{cell}</w:t></w:r></w:p></w:tc>" for cell in row
            )
            rows_xml.append(f"<w:tr>{cells_xml}</w:tr>")
        body_parts.append(f"<w:tbl>{''.join(rows_xml)}</w:tbl>")
    document_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{w_ns}"><w:body>{"".join(body_parts)}</w:body></w:document>'
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("word/document.xml", document_xml.encode("utf-8"))
    return buf.getvalue()


@pytest.fixture
def isolated_workspace(client: TestClient, db_session: Session):
    """建立獨立測試工作區，測試結束後切回內置工作區並保持乾淨。"""
    import uuid

    initial = client.get("/api/v1/bootstrap").json()
    original_project_id = initial["project"]["projectId"]
    ws_name = f"治理與多跳測試-{uuid.uuid4().hex[:6]}"

    res = client.post(
        "/api/v1/workspaces",
        json={
            "name": ws_name,
            "description": "第三階段自動化測試專用",
            "domainTemplate": "general",
            "activate": True,
        },
    )
    assert res.status_code == 201
    ws = res.json()
    project_id = ws["projectId"]
    yield project_id

    # 切回原工作區並刪除測試工作區
    client.post(f"/api/v1/workspaces/{original_project_id}/activate")
    client.request(
        "DELETE",
        f"/api/v1/workspaces/{project_id}",
        json={"confirmName": ws["name"]},
    )
    db_session.expire_all()


def _seed_graph_and_governance_fixture(db_session: Session, project_id: str) -> dict:
    """在指定測試工作區建立原件、證據、快照 v1、知識條目與多跳關係鏈。"""
    now = datetime.now(UTC)
    src_a = Source(
        source_id=f"SRC-{project_id}-A",
        project_id=project_id,
        title="核心架構白皮書",
        filename="arch.md",
        domain="architecture",
        document_type="markdown",
        current_version_id=f"SV-{project_id}-A-2",
        status="ready",
        knowledge_count=3,
    )
    src_uncompiled = Source(
        source_id=f"SRC-{project_id}-UNCOMPILED",
        project_id=project_id,
        title="尚未編譯的草稿文件",
        filename="draft.md",
        domain="concepts",
        document_type="markdown",
        current_version_id=f"SV-{project_id}-U-1",
        status="queued",
        knowledge_count=0,
    )
    sv_a1 = SourceVersion(
        source_version_id=f"SV-{project_id}-A-1",
        source_id=src_a.source_id,
        version="v1",
        content_sha256="a" * 64,
        original_path="sources/arch_v1.md",
        original_filename="arch.md",
        mime_type="text/markdown",
        size_bytes=120,
        extracted_text="# 核心架構白皮書 v1\n量化快取機制用於加速向量查詢。",
        status="ready",
    )
    sv_a2 = SourceVersion(
        source_version_id=f"SV-{project_id}-A-2",
        source_id=src_a.source_id,
        version="v2",
        content_sha256="b" * 64,
        original_path="sources/arch_v2.md",
        original_filename="arch.md",
        mime_type="text/markdown",
        size_bytes=140,
        extracted_text="# 核心架構白皮書 v2\n更新後的量化快取機制規範。",
        supersedes=sv_a1.source_version_id,
        status="ready",
    )
    sv_u1 = SourceVersion(
        source_version_id=f"SV-{project_id}-U-1",
        source_id=src_uncompiled.source_id,
        version="v1",
        content_sha256="c" * 64,
        original_path="sources/draft.md",
        original_filename="draft.md",
        mime_type="text/markdown",
        size_bytes=60,
        extracted_text="未納編內容",
        status="queued",
    )
    ev1 = Evidence(
        evidence_id=f"EV-{project_id}-1",
        source_id=src_a.source_id,
        source_version_id=sv_a1.source_version_id,
        kind="knowledge",
        path=sv_a1.original_path,
        char_start=0,
        char_end=30,
        quote="量化快取機制用於加速向量查詢，並支援多跳索引。",
    )
    ev2 = Evidence(
        evidence_id=f"EV-{project_id}-2",
        source_id=src_a.source_id,
        source_version_id=sv_a2.source_version_id,
        kind="knowledge",
        path=sv_a2.original_path,
        char_start=0,
        char_end=30,
        quote="記憶體分頁回收器負責清理冷資料頁面。",
    )

    snap_v1 = Snapshot(
        snapshot_id=f"KS-{project_id}-V1",
        project_id=project_id,
        version="1.0.0",
        status="accepted",
        compiled_by={"provider": "test"},
        model_id="test-model",
        source_version_count=2,
        knowledge_count=5,
        relation_count=3,
        evidence_count=2,
        accepted_at=now,
    )
    db_session.add_all([src_a, src_uncompiled])
    db_session.flush()
    db_session.add_all([sv_a1, sv_a2, sv_u1])
    db_session.flush()
    db_session.add_all([ev1, ev2, snap_v1])
    db_session.flush()

    # K1（命中種子，引用舊版 sv_a1 觸發 stale_source_version）-> K2（1-hop）-> K3（2-hop）
    # K4（孤兒節點＋近似重複標題）
    # K5（缺失證據）
    items = [
        KnowledgeItem(
            snapshot_id=snap_v1.snapshot_id,
            knowledge_id="K-CHAIN-1",
            slug="chain-1",
            title="量子檢索快取架構",
            type="concept",
            domain="architecture",
            summary="介紹量子檢索快取的核心運作方式。",
            markdown="# 量子檢索快取架構\n此條目聚焦量子檢索快取與查詢加速。",
            source_ids=[src_a.source_id],
            source_version_ids=[sv_a1.source_version_id],
            evidence_ids=[ev1.evidence_id],
        ),
        KnowledgeItem(
            snapshot_id=snap_v1.snapshot_id,
            knowledge_id="K-CHAIN-2",
            slug="chain-2",
            title="記憶體分頁回收策略",
            type="workflow",
            domain="architecture",
            summary="定義冷資料頁面的淘汰與寫回流程。",
            markdown="# 記憶體分頁回收策略\n與上游模組連動，定期回收閒置槽位。",
            source_ids=[src_a.source_id],
            source_version_ids=[sv_a2.source_version_id],
            evidence_ids=[ev2.evidence_id],
        ),
        KnowledgeItem(
            snapshot_id=snap_v1.snapshot_id,
            knowledge_id="K-CHAIN-3",
            slug="chain-3",
            title="磁碟冷備份壓縮格式",
            type="standard",
            domain="architecture",
            summary="規範歸檔層壓縮比率與校驗碼。",
            markdown="# 磁碟冷備份壓縮格式\n承接淘汰頁面的持久化儲存規格。",
            source_ids=[src_a.source_id],
            source_version_ids=[sv_a2.source_version_id],
            evidence_ids=[ev2.evidence_id],
        ),
        KnowledgeItem(
            snapshot_id=snap_v1.snapshot_id,
            knowledge_id="K-ORPHAN-DUP",
            slug="orphan-dup",
            title="量子檢索快取架構規範",
            type="concept",
            domain="architecture",
            summary="重複討論快取規則且沒有連邊的孤島。",
            markdown="# 量子檢索快取架構規範\n無連邊的獨立條目。",
            source_ids=[src_a.source_id],
            source_version_ids=[sv_a2.source_version_id],
            evidence_ids=[ev2.evidence_id],
        ),
        KnowledgeItem(
            snapshot_id=snap_v1.snapshot_id,
            knowledge_id="K-NO-EV",
            slug="no-ev",
            title="待補證據條目",
            type="reference",
            domain="concepts",
            summary="測試無證據檢出。",
            markdown="# 待補證據條目\n尚未綁定證據。",
            source_ids=[],
            source_version_ids=[],
            evidence_ids=[],
        ),
    ]
    relations = [
        Relation(
            snapshot_id=snap_v1.snapshot_id,
            relation_id="R-1-2",
            source_knowledge_id="K-CHAIN-1",
            target_knowledge_id="K-CHAIN-2",
            type="depends_on",
            directed=True,
            weight=1.0,
            evidence_ids=[ev1.evidence_id],
        ),
        Relation(
            snapshot_id=snap_v1.snapshot_id,
            relation_id="R-2-3",
            source_knowledge_id="K-CHAIN-2",
            target_knowledge_id="K-CHAIN-3",
            type="triggers",
            directed=True,
            weight=0.9,
            evidence_ids=[ev2.evidence_id],
        ),
        # 故意放一條指向不存在節點的斷鏈關係
        Relation(
            snapshot_id=snap_v1.snapshot_id,
            relation_id="R-BROKEN",
            source_knowledge_id="K-CHAIN-1",
            target_knowledge_id="K-GHOST-999",
            type="relates_to",
            directed=True,
            weight=0.5,
            evidence_ids=[ev1.evidence_id],
        ),
    ]
    db_session.add_all(items)
    db_session.add_all(relations)

    project = db_session.get(Project, project_id)
    assert project is not None
    project.current_snapshot_id = snap_v1.snapshot_id
    db_session.flush()
    rebuild_search_index(db_session, snap_v1.snapshot_id, commit=False)
    db_session.commit()
    return {
        "snapshot_v1_id": snap_v1.snapshot_id,
        "evidence_id": ev1.evidence_id,
        "source_id": src_a.source_id,
    }


def test_graph_multihop_search_and_mcp(
    client: TestClient, db_session: Session, isolated_workspace: str
):
    seeded = _seed_graph_and_governance_fixture(db_session, isolated_workspace)
    snap_id = seeded["snapshot_v1_id"]

    # 直接呼叫服務層驗證 1-hop 與 2-hop 擴展
    items, meta = search_knowledge_with_graph(
        db_session,
        snap_id,
        "量子檢索快取",
        limit=6,
        max_hops=2,
        expand_slots=3,
    )
    ids = [item.knowledge_id for item in items]
    assert "K-CHAIN-1" in ids
    assert "K-CHAIN-2" in ids
    assert "K-CHAIN-3" in ids
    assert meta["hopByKnowledgeId"]["K-CHAIN-1"] == 0
    assert meta["hopByKnowledgeId"]["K-CHAIN-2"] == 1
    assert meta["hopByKnowledgeId"]["K-CHAIN-3"] == 2
    assert meta["expandedCount"] >= 2

    # 驗證 MCP search_knowledge 在 graphExpand=True vs False 的行為差異
    mcp_on = client.post(
        "/api/v1/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 101,
            "method": "tools/call",
            "params": {
                "name": "search_knowledge",
                "arguments": {
                    "query": "量子檢索快取",
                    "projectId": isolated_workspace,
                    "limit": 6,
                    "graphExpand": True,
                },
            },
        },
    )
    assert mcp_on.status_code == 200
    payload_on = json.loads(mcp_on.json()["result"]["content"][0]["text"])
    assert payload_on["graphExpandedCount"] >= 2
    by_id_on = {row["knowledgeId"]: row["matchedBy"] for row in payload_on["items"]}
    assert by_id_on.get("K-CHAIN-2") == "graph_1hop"
    assert by_id_on.get("K-CHAIN-3") == "graph_2hop"

    mcp_off = client.post(
        "/api/v1/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 102,
            "method": "tools/call",
            "params": {
                "name": "search_knowledge",
                "arguments": {
                    "query": "量子檢索快取",
                    "projectId": isolated_workspace,
                    "limit": 6,
                    "graphExpand": False,
                },
            },
        },
    )
    assert mcp_off.status_code == 200
    payload_off = json.loads(mcp_off.json()["result"]["content"][0]["text"])
    assert payload_off["graphExpandedCount"] == 0
    ids_off = [row["knowledgeId"] for row in payload_off["items"]]
    assert "K-CHAIN-1" in ids_off
    assert "K-CHAIN-3" not in ids_off


def test_docx_csv_and_url_ssrf_ingestion(
    client: TestClient,
    isolated_workspace: str,
    monkeypatch: pytest.MonkeyPatch,
):
    del isolated_workspace
    # 1. 單元驗證 DOCX 與 CSV 解析
    docx_bytes = _build_minimal_docx(
        ["第一段標題說明", "這是 DOCX 內文段落。"],
        table_rows=[["欄位", "數值"], ["延遲", "12ms"]],
    )
    extracted_docx = ingestion.extract_docx(docx_bytes)
    assert "第一段標題說明" in extracted_docx
    assert "| 延遲 | 12ms |" in extracted_docx

    csv_bytes = "\ufeff名稱,類別,說明\nFastAPI,後端,高效能框架\nSQLite,資料庫,零配置嵌入式\n".encode(
        "utf-8"
    )
    extracted_csv = ingestion.extract_csv(csv_bytes)
    assert "| 名稱 | 類別 | 說明 |" in extracted_csv
    assert "| FastAPI | 後端 | 高效能框架 |" in extracted_csv

    # 2. 透過真實 API 上傳 .docx 與 .csv（停用背景排程避免真實外部 AI 呼叫）
    monkeypatch.setattr("app.workers.runner.schedule_compile", lambda run_id: None)
    upload_res = client.post(
        "/api/v1/sources/import",
        files=[
            (
                "files",
                (
                    "spec.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ),
            ),
            ("files", ("metrics.csv", csv_bytes, "text/csv")),
        ],
    )
    assert upload_res.status_code == 202
    body = upload_res.json()
    assert body["acceptedCount"] == 2
    assert body["failedCount"] == 0
    assert len(body["items"]) == 2
    assert body["runId"]

    sources_list = client.get("/api/v1/sources").json()["items"]
    doc_types = {entry["documentType"] for entry in sources_list}
    assert {"docx", "csv"}.issubset(doc_types)

    # 3. SSRF 防護驗證（阻擋非 http/https、localhost、回環、內網、link-local）
    for blocked_url in [
        "file:///etc/passwd",
        "http://127.0.0.1:8765/api/v1/health",
        "http://localhost/admin",
        "http://192.168.1.10/secret",
        "http://169.254.169.254/latest/meta-data/",
    ]:
        with pytest.raises(ValueError):
            ingestion.validate_public_url(blocked_url)

    ssrf_res = client.post(
        "/api/v1/sources/import-url",
        json={"url": "http://127.0.0.1:8765/api/v1/health"},
    )
    assert ssrf_res.status_code == 400

    # 4. 公開網頁 URL 擷取轉 Markdown（mock 網路抓頁）
    async def fake_fetch_url(url: str, *, title_override: str | None = None):
        md = (
            f"---\ntitle: {title_override or '公開技術文章'}\nsource_url: {url}\n---\n\n"
            f"# {title_override or '公開技術文章'}\n\n這是一段從網頁擷取的測試內文。"
        )
        return ("example-guide.md", md, md.encode("utf-8"))

    monkeypatch.setattr("app.services.compilation.fetch_url_as_markdown", fake_fetch_url)
    url_res = client.post(
        "/api/v1/sources/import-url",
        json={"url": "https://example.com/guide", "title": "範例技術手冊"},
    )
    assert url_res.status_code == 202
    url_data = url_res.json()
    assert url_data["acceptedCount"] == 1
    assert url_data["runId"]
    sources_after_url = client.get("/api/v1/sources").json()["items"]
    web_source = next(s for s in sources_after_url if s["title"] == "範例技術手冊")
    assert web_source["documentType"] == "web"


def test_lint_and_ai_contradictions(
    client: TestClient,
    db_session: Session,
    isolated_workspace: str,
    monkeypatch: pytest.MonkeyPatch,
):
    _seed_graph_and_governance_fixture(db_session, isolated_workspace)

    # 1. 規則式 Lint 必須涵蓋 6 大類別
    lint_res = client.get("/api/v1/governance/lint")
    assert lint_res.status_code == 200
    lint = lint_res.json()
    assert lint["projectId"] == isolated_workspace
    assert 0 <= lint["healthScore"] < 100
    categories = set(lint["stats"]["byCategory"].keys())
    assert {
        "missing_evidence",
        "broken_relation",
        "orphan_knowledge",
        "stale_source_version",
        "near_duplicate_title",
        "uncompiled_source",
    }.issubset(categories)

    # 2. AI 跨頁矛盾掃描（mock get_client）
    class FakeClient:
        async def complete_text(self, *, system_prompt: str, user_prompt: str, max_tokens: int = 2400):
            del system_prompt, user_prompt, max_tokens
            return json.dumps(
                {
                    "contradictions": [
                        {
                            "knowledgeIdA": "K-CHAIN-1",
                            "knowledgeIdB": "K-CHAIN-2",
                            "severity": "error",
                            "reason": "快取生命週期上限在兩條知識中記載不一致。",
                            "suggestion": "請依白皮書 v2 統一調整快取回收閾值。",
                        }
                    ]
                },
                ensure_ascii=False,
            )

    monkeypatch.setattr(
        governance,
        "get_client",
        lambda session, require_available=True: (
            SimpleNamespace(model_id="mock-audit-model"),
            FakeClient(),
        ),
    )
    ai_res = client.post("/api/v1/governance/lint/contradictions", json={"maxPairs": 5})
    assert ai_res.status_code == 200
    ai_body = ai_res.json()
    assert ai_body["modelId"] == "mock-audit-model"
    assert ai_body["checkedPairs"] >= 1
    assert len(ai_body["contradictions"]) == 1
    assert ai_body["contradictions"][0]["knowledgeIdA"] == "K-CHAIN-1"


def test_distill_snapshot_diff_and_rollback(
    client: TestClient, db_session: Session, isolated_workspace: str
):
    seeded = _seed_graph_and_governance_fixture(db_session, isolated_workspace)
    snap_v1_id = seeded["snapshot_v1_id"]
    evidence_id = seeded["evidence_id"]

    # 建立一組對話、無引用回答與有引用回答
    conv = Conversation(
        conversation_id=f"CONV-{isolated_workspace}",
        project_id=isolated_workspace,
        title="快取與回收機制對話",
        context_knowledge_ids=["K-CHAIN-1"],
    )
    q_msg = Message(
        message_id=f"MSG-Q-{isolated_workspace}",
        conversation_id=conv.conversation_id,
        role="user",
        content="量子檢索快取如何與記憶體分頁回收協同運作？",
    )
    ans_no_cite = Answer(
        answer_id=f"ANS-NOCITE-{isolated_workspace}",
        conversation_id=conv.conversation_id,
        question_message_id=q_msg.message_id,
        snapshot_id=snap_v1_id,
        status="completed",
        content="沒有引用的回答。",
        citations=[],
        related_knowledge_ids=[],
        evidence_status="none",
    )
    ans_grounded = Answer(
        answer_id=f"ANS-OK-{isolated_workspace}",
        conversation_id=conv.conversation_id,
        question_message_id=q_msg.message_id,
        snapshot_id=snap_v1_id,
        status="completed",
        content="量子檢索快取在熱層命中查詢，冷資料頁面由記憶體分頁回收器定時淘汰並壓縮寫入磁碟。",
        citations=[{"evidenceId": evidence_id, "quote": "量化快取機制用於加速向量查詢"}],
        related_knowledge_ids=["K-CHAIN-1", "K-CHAIN-2"],
        evidence_status="grounded",
        model_id="test-qa-model",
    )
    db_session.add(conv)
    db_session.flush()
    db_session.add(q_msg)
    db_session.flush()
    db_session.add_all([ans_no_cite, ans_grounded])
    db_session.commit()

    # 1. 無引用回答必須拒絕沉澱（400）
    bad_distill = client.post(f"/api/v1/answers/{ans_no_cite.answer_id}/distill", json={})
    assert bad_distill.status_code == 400

    # 2. 帶真實引用回答一鍵沉澱並立即發佈新快照
    distill_res = client.post(
        f"/api/v1/answers/{ans_grounded.answer_id}/distill",
        json={
            "title": "快取與分頁回收協同指南",
            "domain": "architecture",
            "publishImmediately": True,
        },
    )
    assert distill_res.status_code == 201
    distill_body = distill_res.json()
    new_kid = distill_body["knowledgeId"]
    snap_v2_id = distill_body["snapshotId"]
    assert distill_body["published"] is True
    assert snap_v2_id and snap_v2_id != snap_v1_id
    assert distill_body["evidenceCount"] == 1
    assert distill_body["relationCount"] == 2

    # 驗證新知識已出現在 /knowledge 與 /graph
    k_list = client.get("/api/v1/knowledge", params={"query": "協同指南"}).json()
    assert any(item["knowledgeId"] == new_kid for item in k_list["items"])
    graph_data = client.get("/api/v1/graph").json()
    assert any(node["id"] == new_kid for node in graph_data["nodes"])

    # 3. 檢視快照清單與 v1 -> v2 Diff
    snaps = client.get("/api/v1/governance/snapshots").json()
    assert snaps["currentSnapshotId"] == snap_v2_id
    assert len(snaps["items"]) == 2

    diff = client.get(
        "/api/v1/governance/snapshots/diff",
        params={"from": snap_v1_id, "to": snap_v2_id},
    ).json()
    assert diff["counts"]["added"] == 1
    assert diff["counts"]["removed"] == 0
    assert diff["counts"]["relationsAdded"] == 2
    assert diff["added"][0]["knowledgeId"] == new_kid

    # 4. 一鍵回滾至 v1，驗證新知識從檢索中消失且 snapshot 切回 v1
    rb = client.post(f"/api/v1/governance/snapshots/{snap_v1_id}/rollback")
    assert rb.status_code == 200
    assert rb.json()["currentSnapshotId"] == snap_v1_id
    k_after_rb = client.get("/api/v1/knowledge", params={"query": "協同指南"}).json()
    assert not any(item["knowledgeId"] == new_kid for item in k_after_rb["items"])

    # 5. 再無損切回 v2 驗證歷史快照完全保留
    rb_forward = client.post(f"/api/v1/governance/snapshots/{snap_v2_id}/rollback")
    assert rb_forward.status_code == 200
    assert rb_forward.json()["currentSnapshotId"] == snap_v2_id
