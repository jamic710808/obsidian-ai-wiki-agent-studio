from __future__ import annotations

import json
from pathlib import Path

import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.adapters.ai_client import BridgeAIClient
from app.adapters.deepseek import DeepSeekError
from app.db.models import AppPreference, Base, ModelProfile
from app.services import settings as settings_service


@pytest.fixture
def isolated_session(tmp_path: Path):
    db_path = tmp_path / "ai_settings_test.db"
    engine = create_engine(f"sqlite:///{db_path}")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine, expire_on_commit=False)
    with Session() as session:
        session.add(
            ModelProfile(
                profile_id="deepseek-default",
                name="DeepSeek 線上服務",
                auth_type="api_key",
                provider_id="deepseek",
                base_url="https://api.deepseek.com",
                model_id="deepseek-flash",
                protocol="openai-completions",
                reasoning_effort="medium",
                key_configured=False,
                status="incomplete",
            )
        )
        session.add(
            AppPreference(
                preference_id="default",
                theme_preference="dark",
                reduce_motion=False,
                default_model_profile_id="deepseek-default",
            )
        )
        session.commit()
        yield session


@pytest.mark.asyncio
async def test_update_and_test_ai_settings_via_bridge(isolated_session, monkeypatch) -> None:
    saved_payloads: list[dict] = []

    async def fake_post(path: str, body: dict) -> dict:
        saved_payloads.append({"path": path, "body": body})
        if path == "/save":
            return {
                "saved": True,
                "normalizedBaseUrl": body["config"]["baseUrl"],
                "catalog": {
                    "providers": [
                        {
                            "id": "openai-codex",
                            "name": "ChatGPT Plus／Pro · Codex 訂閱",
                            "apiKey": False,
                            "oauth": True,
                            "subscription": True,
                            "loginLabel": "帳號登入",
                            "configured": True,
                            "credentialType": "oauth",
                            "models": [{"id": "gpt-5.5", "name": "GPT-5.5", "reasoning": True}],
                        }
                    ],
                    "customConfigured": False,
                    "allowLocalCustom": True,
                    "pendingCodex": None,
                    "libraryVersion": "0.99.2",
                },
            }
        if path == "/logout":
            return {
                "ok": True,
                "catalog": {"providers": [], "customConfigured": False, "allowLocalCustom": True},
            }
        raise AssertionError(f"unexpected bridge call: {path}")

    monkeypatch.setattr(settings_service, "_bridge_post", fake_post)
    monkeypatch.setattr(settings_service, "bridge_available_locally", lambda: True)

    updated = await settings_service.update_ai_settings(
        isolated_session,
        {
            "authType": "oauth",
            "providerId": "openai-codex",
            "modelId": "gpt-5.5",
            "reasoning": "high",
        },
    )
    assert updated["profile"]["authType"] == "oauth"
    assert updated["profile"]["providerId"] == "openai-codex"
    assert updated["profile"]["modelId"] == "gpt-5.5"
    assert updated["profile"]["reasoning"] == "high"
    assert updated["profile"]["keyConfigured"] is True
    assert updated["profile"]["status"] == "untested"

    class MockTestClient:
        def __init__(self, _cfg: dict) -> None:
            pass

        async def test_connection(self) -> dict:
            return {"available": True, "latencyMs": 142, "message": "連線可用：AI 連線成功"}

    monkeypatch.setattr(settings_service, "BridgeAIClient", MockTestClient)
    tested = await settings_service.test_ai_settings(isolated_session)
    assert tested["available"] is True
    assert tested["status"] == "available"
    assert tested["lastLatencyMs"] == 142

    logged_out = await settings_service.logout_ai_provider(isolated_session, "openai-codex")
    assert logged_out["profile"]["keyConfigured"] is False
    assert logged_out["profile"]["status"] == "incomplete"


@pytest.mark.asyncio
async def test_bridge_ai_client_compile_and_stream_validation(monkeypatch) -> None:
    def handle(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/compile":
            payload = {
                "knowledge_items": [
                    {
                        "title": "測試知識單元",
                        "type": "rule",
                        "domain": "quality",
                        "summary": "驗證編譯輸出可通過 Pydantic 與證據邊界校驗。",
                        "markdown": "# 測試知識單元\n\n驗證編譯輸出內容與來源依據完全綁定。",
                        "evidence_ids": ["E-1"],
                        "related_existing_knowledge_ids": [],
                    }
                ],
                "relations": [],
            }
            return httpx.Response(200, json={"text": "```json\n" + json.dumps(payload, ensure_ascii=False) + "\n```"})
        if request.url.path == "/chat":
            lines = [
                json.dumps({"type": "delta", "text": "可用庫存"}),
                json.dumps({"type": "delta", "text": "為扣除鎖定後數量[1]。"}),
                json.dumps({"type": "done", "modelName": "GPT-5.5"}),
            ]
            return httpx.Response(200, text="\n".join(lines) + "\n")
        return httpx.Response(404)

    real_client = httpx.AsyncClient
    transport = httpx.MockTransport(handle)
    monkeypatch.setattr(httpx, "AsyncClient", lambda **kw: real_client(transport=transport, **kw))

    client = BridgeAIClient({"authType": "oauth", "providerId": "openai-codex", "modelId": "gpt-5.5"})
    compiled = await client.compile_knowledge(
        evidence=[{"evidenceId": "E-1", "sourceTitle": "規則", "quote": "可用庫存為扣除鎖定後數量。"}],
        existing_knowledge=[],
    )
    assert compiled.knowledge_items[0].title == "測試知識單元"

    chunks = [chunk async for chunk in client.stream_answer(question="什麼是可用庫存？", evidence=[
        {"evidenceId": "E-1", "knowledgeId": "K-1", "sourceTitle": "規則", "quote": "可用庫存為扣除鎖定後數量。"}
    ])]
    assert "".join(chunks) == "可用庫存為扣除鎖定後數量[1]。"


@pytest.mark.asyncio
async def test_bridge_ai_client_rejects_out_of_scope_evidence(monkeypatch) -> None:
    def handle(_request: httpx.Request) -> httpx.Response:
        payload = {
            "knowledge_items": [
                {
                    "title": "偽造來源單元",
                    "type": "rule",
                    "domain": "quality",
                    "summary": "測試引用了範圍外證據編號時應被拒絕。",
                    "markdown": "# 偽造來源單元\n\n不合法的證據引用應觸發驗證錯誤。",
                    "evidence_ids": ["E-FORGED"],
                    "related_existing_knowledge_ids": [],
                }
            ],
            "relations": [],
        }
        return httpx.Response(200, json={"text": json.dumps(payload, ensure_ascii=False)})

    real_client = httpx.AsyncClient
    transport = httpx.MockTransport(handle)
    monkeypatch.setattr(httpx, "AsyncClient", lambda **kw: real_client(transport=transport, **kw))

    client = BridgeAIClient({"authType": "api_key", "providerId": "custom", "modelId": "qwen3"})
    with pytest.raises(DeepSeekError, match="範圍外的證據"):
        await client.compile_knowledge(
            evidence=[{"evidenceId": "E-1", "sourceTitle": "規則", "quote": "真實證據內容。"}],
            existing_knowledge=[],
        )
