from __future__ import annotations

import json

import httpx
import pytest

from app.adapters.ai_client import (
    BridgeAIClient,
    _extract_json_object,
    _normalize_compile_payload,
)
from app.adapters.deepseek import CompilePayload, DeepSeekError
from app.db.models import SourceVersion
from app.services.compilation import _sanitize_extracted_text, _split_evidence


def test_split_evidence_handles_large_documents_beyond_80_blocks() -> None:
    """放寬後的證據切分應能完整保留超過 80 段與 1200 字元以上的大型檔案內容。"""
    long_para = "RAG 檢索增強生成架構說明：" + ("知識庫分段測試內容。" * 180)
    body = "\n\n".join(
        [long_para] + [f"第 {i} 段知識補充說明，包含足夠長度以通過切分門檻測試。" for i in range(2, 125)]
    )
    sv = SourceVersion(
        source_version_id="SV-TEST-LARGE-1",
        source_id="SRC-TEST-LARGE",
        version="1.0",
        content_sha256="0" * 64,
        original_path="test.pdf",
        original_filename="test.pdf",
        mime_type="application/pdf",
        size_bytes=len(body.encode("utf-8")),
        extracted_text=body,
        status="imported",
    )
    fragments = _split_evidence(sv, "大型測試 PDF")
    assert len(fragments) == 124
    assert len(fragments[0]["quote"]) > 1200


def test_sanitize_extracted_text_strips_pdf_control_chars() -> None:
    """移除 pypdf 萃取時夾帶的不可見控制字元，並保留正常換行與定位元。"""
    raw = "大模型面試題\x01\x02\n第一節\tAgent\x07架構"
    assert _sanitize_extracted_text(raw) == "大模型面試題  \n第一節\tAgent 架構"


def test_extract_json_object_handles_fences_prose_and_control_chars() -> None:
    """支援前後說明文字、程式碼區塊包裹與原始控制字元。"""
    raw = (
        "以下是整理後的知識結果：\n"
        "```json\n"
        '{"knowledge_items": [{"title": "Agent\x01記憶", "summary": "描述多輪狀態記憶機制。"}], "relations": []}\n'
        "```\n"
        "如有需要可再補充。"
    )
    parsed = _extract_json_object(raw)
    assert isinstance(parsed, dict)
    assert parsed["knowledge_items"][0]["title"] == "Agent 記憶"


def test_normalize_compile_payload_tolerates_aliases_and_brackets() -> None:
    """將駝峰命名、非預設定義域與帶括號的證據 ID 標準化後通過驗證。"""
    allowed = {"E-SV-001-P001", "E-SV-001-P002"}
    raw = {
        "knowledgeItems": [
            {
                "title": "PEAS 框架",
                "type": "架構概念",
                "domain": "大模型與Agent",
                "summary": "定義智慧體之效能、環境、致動器與感測器。",
                "markdown": "# PEAS 框架\n\n說明效能、環境、致動器與感測器的四大要素，來自教材 P001。",
                "evidenceIds": ["[E-SV-001-P001]"],
                "relatedExistingKnowledgeIds": [],
            }
        ],
        "relations": [
            {
                "sourceTitle": "PEAS 框架",
                "targetTitle": "缺少證據的關係應忽略",
                "type": "related",
                "evidenceIds": [],
            },
            {
                "sourceTitle": "PEAS 框架",
                "targetKnowledgeId": "K-100",
                "type": "depends_on",
                "weight": 9.9,
                "evidenceIds": ["E-SV-001-P002"],
            },
        ],
    }
    normalized = _normalize_compile_payload(raw, allowed)
    validated = CompilePayload.model_validate(normalized)
    assert validated.knowledge_items[0].domain == "knowledge"
    assert validated.knowledge_items[0].evidence_ids == ["E-SV-001-P001"]
    assert len(validated.relations) == 1
    assert validated.relations[0].weight == 2.0


@pytest.mark.asyncio
async def test_compile_knowledge_reports_length_truncation(monkeypatch: pytest.MonkeyPatch) -> None:
    """當模型輸出因上限被截斷導致 JSON 不完整時，回報明確的截斷提示。"""

    async def fake_post(self: httpx.AsyncClient, url: str, **kwargs: object) -> httpx.Response:
        assert kwargs["json"]["maxTokens"] == 64000  # type: ignore[index]
        return httpx.Response(
            200,
            json={
                "text": '{"knowledge_items": [{"title": "截斷測試"',
                "stopReason": "length",
                "modelName": "gpt-6-luna",
            },
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    client = BridgeAIClient({"providerId": "openai", "modelId": "gpt-6-luna"})
    with pytest.raises(DeepSeekError) as exc_info:
        await client.compile_knowledge(
            evidence=[
                {
                    "evidenceId": "E-1",
                    "sourceTitle": "測試",
                    "quote": "一段足夠長度的 PDF 測試文本內容說明",
                }
            ],
            existing_knowledge=[],
        )
    assert exc_info.value.code == "invalid_compile_output"
    assert "長度上限" in exc_info.value.message


@pytest.mark.asyncio
async def test_compile_knowledge_still_rejects_fabricated_evidence(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """即使經過結構正規化，引用範圍外不存在的 evidence_id 仍必須拒絕。"""

    async def fake_post(self: httpx.AsyncClient, url: str, **kwargs: object) -> httpx.Response:
        payload = {
            "knowledge_items": [
                {
                    "title": "測試單元",
                    "domain": "knowledge",
                    "summary": "測試偽造證據是否仍會被系統攔截。",
                    "markdown": "# 測試單元\n\n這裡是一段超過二十個字元的完整 Markdown 內容。",
                    "evidence_ids": ["E-FAKE-999"],
                }
            ],
            "relations": [],
        }
        return httpx.Response(
            200,
            json={"text": json.dumps(payload), "stopReason": "stop"},
            request=httpx.Request("POST", url),
        )

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    client = BridgeAIClient({"providerId": "openai", "modelId": "gpt-6-luna"})
    with pytest.raises(DeepSeekError) as exc_info:
        await client.compile_knowledge(
            evidence=[
                {
                    "evidenceId": "E-1",
                    "sourceTitle": "測試",
                    "quote": "真實存在的測試片段內容",
                }
            ],
            existing_knowledge=[],
        )
    assert exc_info.value.code == "invalid_evidence_reference"
