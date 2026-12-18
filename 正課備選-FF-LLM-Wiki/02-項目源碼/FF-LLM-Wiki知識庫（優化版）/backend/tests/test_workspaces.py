from __future__ import annotations

from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.adapters.deepseek import CompiledKnowledge, CompiledRelation, CompilePayload
from app.core.config import get_settings
from app.db.models import CompileRun, KnowledgeItem, Project, Snapshot, Source
from app.services import compilation
from app.services.seed import PROJECT_ID


def test_workspaces_list_and_builtin_protection(client: TestClient) -> None:
    resp = client.get("/api/v1/workspaces")
    assert resp.status_code == 200
    payload = resp.json()
    assert len(payload["items"]) >= 1
    builtin = next(item for item in payload["items"] if item["projectId"] == PROJECT_ID)
    assert builtin["isBuiltin"] is True
    assert builtin["domainTemplate"] == "retail"
    assert builtin["sourceCount"] >= 66
    assert builtin["knowledgeCount"] >= 150
    template_ids = {t["id"] for t in payload["domainTemplates"]}
    assert template_ids == {"general", "retail"}

    # 內置工作區不得被刪除
    del_resp = client.request(
        "DELETE",
        f"/api/v1/workspaces/{PROJECT_ID}",
        json={"confirmName": builtin["name"]},
    )
    assert del_resp.status_code == 400
    assert "受系統保護" in del_resp.json()["error"]["message"]


def test_create_switch_rename_and_empty_workspace_reads(client: TestClient) -> None:
    baseline_boot = client.get("/api/v1/bootstrap").json()
    baseline_sources = baseline_boot["project"]["sourceCount"]
    baseline_knowledge = baseline_boot["snapshot"]["knowledgeCount"]

    created = client.post(
        "/api/v1/workspaces",
        json={
            "name": "AI 架構研究筆記",
            "description": "收集 Agent 設計模式與記憶架構論文。",
            "domainTemplate": "general",
            "activate": True,
        },
    )
    assert created.status_code == 201
    ws = created.json()
    ws_id = ws["projectId"]
    assert ws["isActive"] is True
    assert ws["isBuiltin"] is False
    assert ws["domainTemplate"] == "general"
    assert ws["knowledgeCount"] == 0

    try:
        # 空工作區各讀取端點均應正常回應，不得 404
        boot = client.get("/api/v1/bootstrap").json()
        assert boot["project"]["projectId"] == ws_id
        assert boot["project"]["sourceCount"] == 0
        assert boot["snapshot"] is None
        assert boot["recentConversations"] == []

        sources = client.get("/api/v1/sources").json()
        assert sources["items"] == []
        assert sources["total"] == 0

        knowledge = client.get("/api/v1/knowledge").json()
        assert knowledge["snapshotId"] is None
        assert knowledge["items"] == []
        assert knowledge["domains"][0]["id"] == "concept"

        graph = client.get("/api/v1/graph").json()
        assert graph["snapshotId"] is None
        assert graph["nodes"] == []
        assert graph["edges"] == []
        assert graph["counts"] == {"nodes": 0, "edges": 0}
        assert graph["domains"][0]["id"] == "concept"

        suggested = client.get("/api/v1/suggested-questions").json()
        assert suggested["snapshotId"] is None
        assert suggested["items"] == []

        # 在空工作區提問應給予友善引導錯誤
        conv = client.post("/api/v1/conversations", json={"contextKnowledgeIds": []}).json()
        ask = client.post(
            f"/api/v1/conversations/{conv['conversationId']}/questions",
            json={"question": "這個工作區有哪些內容？"},
        )
        assert ask.status_code == 400
        assert "資料管理" in ask.json()["error"]["message"]

        # 編輯名稱與簡介
        renamed = client.patch(
            f"/api/v1/workspaces/{ws_id}",
            json={"name": "Agent 記憶與架構研究", "description": "已更新簡介"},
        )
        assert renamed.status_code == 200
        assert renamed.json()["name"] == "Agent 記憶與架構研究"
        assert renamed.json()["description"] == "已更新簡介"

        # 切回內置工作區後，內置資料與對話完全不受影響
        activated = client.post(f"/api/v1/workspaces/{PROJECT_ID}/activate")
        assert activated.status_code == 200
        assert activated.json()["project"]["projectId"] == PROJECT_ID
        assert activated.json()["project"]["sourceCount"] == baseline_sources
        assert activated.json()["snapshot"]["knowledgeCount"] == baseline_knowledge
        convs_in_builtin = client.get("/api/v1/conversations").json()["items"]
        assert all(c["conversationId"] != conv["conversationId"] for c in convs_in_builtin)
    finally:
        # 清理測試建立的工作區
        client.post(f"/api/v1/workspaces/{PROJECT_ID}/activate")
        latest = next(
            (w for w in client.get("/api/v1/workspaces").json()["items"] if w["projectId"] == ws_id),
            None,
        )
        if latest:
            client.request(
                "DELETE",
                f"/api/v1/workspaces/{ws_id}",
                json={"confirmName": latest["name"]},
            )


@pytest.mark.asyncio
async def test_workspace_isolation_first_compile_publish_and_cascade_delete(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    ws_a = client.post(
        "/api/v1/workspaces",
        json={"name": "研發知識庫 A", "domainTemplate": "general", "activate": True},
    ).json()
    ws_b = client.post(
        "/api/v1/workspaces",
        json={"name": "研發知識庫 B", "domainTemplate": "general", "activate": False},
    ).json()
    ws_a_id = ws_a["projectId"]
    ws_b_id = ws_b["projectId"]

    sample_md = (
        "# 編譯式知識庫原則\n\n"
        "所有原始文件皆須存放於不可變原件目錄，並透過編譯管線產出結構化主題頁與關聯邊。\n\n"
        "系統架構採用雙進程隔離，確保憑證金鑰絕不暴露於前端瀏覽器與明文日誌之中。"
    ).encode()

    # 攔截背景自動排程，改由測試內同步驅動 execute_compile_run 確保決定性
    scheduled_runs: list[str] = []
    monkeypatch.setattr("app.workers.runner.schedule_compile", scheduled_runs.append)

    captured_templates: list[str] = []

    class FakeAIClient:
        async def compile_knowledge(
            self,
            *,
            evidence: list[dict],
            existing_knowledge: list[dict],
            domain_template: str = "retail",
        ) -> CompilePayload:
            captured_templates.append(domain_template)
            first_ev = evidence[0]["evidenceId"]
            second_ev = evidence[-1]["evidenceId"]
            return CompilePayload(
                knowledge_items=[
                    CompiledKnowledge(
                        title="不可變原件原則",
                        type="concept",
                        domain="concept",
                        summary="所有原始資料皆以不可變版本保存並可供字元級回溯。",
                        markdown="# 不可變原件原則\n\n所有原始資料皆以不可變版本保存並可供字元級回溯。",
                        evidence_ids=[first_ev],
                    ),
                    CompiledKnowledge(
                        title="雙進程憑證隔離架構",
                        type="architecture",
                        domain="architecture",
                        summary="透過前後端與 AI Sidecar 分離保護金鑰不外洩。",
                        markdown="# 雙進程憑證隔離架構\n\n透過前後端與 AI Sidecar 分離保護金鑰不外洩。",
                        evidence_ids=[second_ev],
                    ),
                ],
                relations=[
                    CompiledRelation(
                        source_title="雙進程憑證隔離架構",
                        target_title="不可變原件原則",
                        type="complements",
                        directed=True,
                        weight=1.0,
                        evidence_ids=[second_ev],
                    )
                ],
            )

    monkeypatch.setattr(
        compilation,
        "get_client",
        lambda session, require_available=True: (
            SimpleNamespace(profile_id="fake-profile", model_id="fake-model"),
            FakeAIClient(),
        ),
    )

    try:
        # 1. 在工作區 A 上傳檔案並進行空工作區首次編譯與發佈
        imp_a = client.post(
            "/api/v1/sources/import",
            files=[("files", ("architecture.md", sample_md, "text/markdown"))],
        )
        assert imp_a.status_code == 202
        imp_a_body = imp_a.json()
        assert imp_a_body["acceptedCount"] == 1
        source_a_id = imp_a_body["items"][0]["sourceId"]
        run_a_id = imp_a_body["runId"]
        assert run_a_id in scheduled_runs

        await compilation.execute_compile_run(run_a_id)
        assert captured_templates == ["general"]

        accept_resp = client.post(f"/api/v1/compile-runs/{run_a_id}/accept")
        assert accept_resp.status_code == 200
        snap_a_id = accept_resp.json()["snapshotId"]
        assert snap_a_id

        # 驗證工作區 A 的知識、圖譜、推薦問題與磁碟原件皆就位
        k_a = client.get("/api/v1/knowledge").json()
        assert k_a["total"] == 2
        assert {item["domain"] for item in k_a["items"]} == {"concept", "architecture"}

        g_a = client.get("/api/v1/graph").json()
        assert g_a["counts"] == {"nodes": 2, "edges": 1}

        sq_a = client.get("/api/v1/suggested-questions").json()
        assert len(sq_a["items"]) == 2

        source_dir_a = Path(get_settings().data_dir) / "sources" / source_a_id
        assert source_dir_a.is_dir()

        # 2. 驗證去重隔離：切換到工作區 B 上傳完全相同內容，必須允許入庫而非誤判重複
        client.post(f"/api/v1/workspaces/{ws_b_id}/activate")
        imp_b = client.post(
            "/api/v1/sources/import",
            files=[("files", ("architecture.md", sample_md, "text/markdown"))],
        )
        assert imp_b.status_code == 202
        assert imp_b.json()["acceptedCount"] == 1
        assert imp_b.json()["items"][0]["status"] == "imported"

        # 3. 驗證內置工作區原件的 knowledge_count 沒有被工作區 A 的發佈歸零
        client.post(f"/api/v1/workspaces/{PROJECT_ID}/activate")
        builtin_sources = client.get("/api/v1/sources?pageSize=100").json()["items"]
        assert any(item["knowledgeCount"] > 0 for item in builtin_sources)

        # 4. 驗證工作區 A 刪除二次確認與級聯清理（DB + FTS5 + 磁碟原件）
        client.post(f"/api/v1/workspaces/{ws_a_id}/activate")
        bad_del = client.request(
            "DELETE",
            f"/api/v1/workspaces/{ws_a_id}",
            json={"confirmName": "錯誤名稱"},
        )
        assert bad_del.status_code == 400

        ok_del = client.request(
            "DELETE",
            f"/api/v1/workspaces/{ws_a_id}",
            json={"confirmName": "研發知識庫 A"},
        )
        assert ok_del.status_code == 200
        assert ok_del.json()["deletedProjectId"] == ws_a_id
        # 刪除目前啟用工作區後應自動回退至內置工作區
        assert ok_del.json()["bootstrap"]["project"]["projectId"] == PROJECT_ID

        db_session.expire_all()
        assert db_session.get(Project, ws_a_id) is None
        assert db_session.get(Snapshot, snap_a_id) is None
        assert db_session.get(Source, source_a_id) is None
        assert (
            db_session.scalar(
                select(KnowledgeItem).where(KnowledgeItem.snapshot_id == snap_a_id).limit(1)
            )
            is None
        )
        fts_left = db_session.execute(
            text("SELECT COUNT(*) FROM knowledge_search WHERE snapshot_id = :sid"),
            {"sid": snap_a_id},
        ).scalar()
        assert fts_left == 0
        assert not source_dir_a.exists()
    finally:
        client.post(f"/api/v1/workspaces/{PROJECT_ID}/activate")
        for pid, pname in [(ws_a_id, "研發知識庫 A"), (ws_b_id, "研發知識庫 B")]:
            exists = any(
                w["projectId"] == pid for w in client.get("/api/v1/workspaces").json()["items"]
            )
            if exists:
                client.request("DELETE", f"/api/v1/workspaces/{pid}", json={"confirmName": pname})


def test_superseded_failed_compile_run_blocks_duplicate_retry(
    client: TestClient,
    db_session: Session,
) -> None:
    """同一批原件版本若已有較新的已完成編譯任務，舊失敗任務應標記為 superseded 且禁止重複重試。"""
    ws = client.post(
        "/api/v1/workspaces",
        json={"name": "重試防護測試區", "domainTemplate": "general", "activate": True},
    ).json()
    ws_id = ws["projectId"]
    now = datetime.now(UTC)
    old_failed = CompileRun(
        run_id="RUN-TEST-FAILED-OLD",
        project_id=ws_id,
        status="failed",
        stage="failed",
        source_version_ids=["SV-DUMMY-1"],
        counts={"evidenceFragments": 80, "failures": 1},
        error_code="invalid_compile_output",
        error_message="舊版格式錯誤",
        created_at=now - timedelta(minutes=10),
        updated_at=now - timedelta(minutes=10),
    )
    newer_done = CompileRun(
        run_id="RUN-TEST-DONE-NEW",
        project_id=ws_id,
        status="completed",
        stage="completed",
        source_version_ids=["SV-DUMMY-1"],
        counts={"evidenceFragments": 185, "knowledgeAdded": 18},
        created_at=now,
        updated_at=now,
    )
    db_session.add_all([old_failed, newer_done])
    db_session.commit()

    try:
        runs = client.get("/api/v1/compile-runs").json()["items"]
        by_id = {item["runId"]: item for item in runs}
        assert by_id["RUN-TEST-FAILED-OLD"]["superseded"] is True
        assert by_id["RUN-TEST-FAILED-OLD"]["canRetry"] is False
        assert by_id["RUN-TEST-DONE-NEW"]["superseded"] is False

        retry_resp = client.post("/api/v1/compile-runs/RUN-TEST-FAILED-OLD/retry")
        assert retry_resp.status_code == 400
        assert "已由後續任務處理完成" in retry_resp.json()["error"]["message"]
    finally:
        client.post(f"/api/v1/workspaces/{PROJECT_ID}/activate")
        client.request("DELETE", f"/api/v1/workspaces/{ws_id}", json={"confirmName": "重試防護測試區"})
