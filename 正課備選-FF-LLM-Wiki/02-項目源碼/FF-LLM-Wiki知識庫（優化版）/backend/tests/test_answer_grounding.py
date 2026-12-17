"""Regressions for lost version provenance and conversational reference context."""
from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adapters.deepseek import DeepSeekClient
from app.db.models import Answer, KnowledgeItem, Message, Source, SourceVersion
from app.services import qa
from app.services.knowledge import search_knowledge


def cancellation_evidence(db_session: Session) -> list[dict]:
    item = db_session.scalar(select(KnowledgeItem).where(
        KnowledgeItem.snapshot_id == "KS-RETAIL-SERVICE-1.1",
        KnowledgeItem.knowledge_id == "K-ORDER-CANCEL-WINDOW",
    ))
    assert item
    return qa._build_evidence(db_session, [item])


def test_source_revision_is_distinct_from_knowledge_release(db_session: Session) -> None:
    evidence = cancellation_evidence(db_session)
    old = next(e for e in evidence if e["sourceVersionId"] == "SV-SRC-ORD-003-1")
    new = next(e for e in evidence if e["sourceVersionId"] == "SV-SRC-ORD-003-2")
    assert old.get("sourceDocumentVersion") == "1.0"
    assert new.get("sourceDocumentVersion") == "2.0"
    assert old.get("knowledgeVersions") == ["1.0"]
    assert new.get("knowledgeVersions") == ["1.1"]
    assert new.get("supersedes") == "SV-SRC-ORD-003-1"
    assert old.get("activeInSnapshot") is False
    assert new.get("activeInSnapshot") is True


def test_historical_snapshot_does_not_receive_later_release_metadata(db_session: Session) -> None:
    item = db_session.scalar(select(KnowledgeItem).where(
        KnowledgeItem.snapshot_id == "KS-RETAIL-SERVICE-1.0",
        KnowledgeItem.knowledge_id == "K-ORDER-CANCEL-WINDOW",
    ))
    assert item
    evidence = qa._build_evidence(db_session, [item])
    assert {e["sourceVersionId"] for e in evidence} == {"SV-SRC-ORD-003-1"}
    assert evidence[0]["knowledgeVersions"] == ["1.0"]
    assert evidence[0]["activeInSnapshot"] is True


def test_unpublished_source_does_not_change_published_rule(db_session: Session) -> None:
    source = db_session.get(Source, "SRC-ORD-003")
    assert source
    pending = SourceVersion(
        source_version_id="SV-UNPUBLISHED-REVISION", source_id=source.source_id,
        version="3.0", content_sha256="a" * 64, original_path="/not-used",
        original_filename="pending.md", mime_type="text/markdown", size_bytes=10,
        extracted_text="尚未審核的新規則", supersedes="SV-SRC-ORD-003-2", status="ready",
    )
    db_session.add(pending)
    source.current_version_id = pending.source_version_id
    db_session.flush()
    evidence = cancellation_evidence(db_session)
    new = next(e for e in evidence if e["sourceVersionId"] == "SV-SRC-ORD-003-2")
    assert new.get("activeInSnapshot") is True
    assert all(e["sourceVersionId"] != pending.source_version_id for e in evidence)


def test_unchanged_clause_retained_from_old_document_remains_valid(db_session: Session) -> None:
    item = db_session.scalar(select(KnowledgeItem).where(
        KnowledgeItem.snapshot_id == "KS-RETAIL-SERVICE-1.1",
        KnowledgeItem.knowledge_id == "K-CATALOG-INVENTORY-RELEASE",
    ))
    assert item
    evidence = qa._build_evidence(db_session, [item])
    retained = next(e for e in evidence if e["evidenceId"] == "E-SV-SRC-CAT-004-1-INVENTORY-RELEASE-DEFINITION")
    assert retained.get("activeInSnapshot") is True
    assert retained.get("knowledgeVersions") == ["1.0", "1.1"]


@pytest.mark.asyncio
async def test_version_provenance_reaches_actual_model_request(monkeypatch) -> None:
    captured = []

    def handle(request: httpx.Request) -> httpx.Response:
        captured.append(json.loads(request.content))
        event = json.dumps({"choices": [{"delta": {"content": "已回答[1]。"}}]})
        return httpx.Response(200, text="data: " + event + "\n\ndata: [DONE]\n\n")

    real_client = httpx.AsyncClient
    transport = httpx.MockTransport(handle)
    monkeypatch.setattr(httpx, "AsyncClient", lambda **kw: real_client(transport=transport, **kw))
    client = DeepSeekClient("https://model.invalid", "test-model", "test-only")
    evidence = [{"evidenceId": "E-B", "knowledgeId": "K-B", "sourceTitle": "規則",
                 "quote": "更新版本二十分鐘。", "sourceDocumentVersion": "2.0",
                 "knowledgeVersions": ["1.1"], "supersedes": "SV-OLD",
                 "activeInSnapshot": True}]
    result = "".join([chunk async for chunk in client.stream_answer(question="新舊規則？", evidence=evidence)])
    assert result == "已回答[1]。"
    request_text = json.dumps(captured[0]["messages"], ensure_ascii=False)
    assert "2.0" in request_text
    assert "1.1" in request_text
    assert "SV-OLD" in request_text


@pytest.mark.asyncio
@pytest.mark.parametrize("switch_topic", [False, True])
async def test_followup_resolves_latest_user_topic_without_borrowing_answers(
    db_session: Session, monkeypatch, switch_topic: bool,
) -> None:
    conversation = qa.create_conversation(db_session)
    other = qa.create_conversation(db_session)
    base = datetime(2026, 12, 9, tzinfo=UTC)
    history = []
    if switch_topic:
        history.append(("user", "普通待支付訂單的取消窗口是多少？", base))
    history += [
        ("user", "按1.1版，無理由退貨期限是多少個自然日？", base + timedelta(minutes=1)),
        ("assistant", "沒有依據的舊回答：退貨期限999天[9]", base + timedelta(minutes=2)),
        ("user", "未來問題 EVAL_FUTURE", base + timedelta(days=1)),
    ]
    for role, content, created_at in history:
        db_session.add(Message(message_id=uuid.uuid4().hex, conversation_id=conversation["conversationId"],
                               role=role, content=content, created_at=created_at))
    db_session.add(Message(message_id=uuid.uuid4().hex, conversation_id=other["conversationId"],
                           role="user", content="其他會話 EVAL_OTHER", created_at=base))
    question = Message(message_id=uuid.uuid4().hex, conversation_id=conversation["conversationId"],
                       role="user", content="那原來是多少？", created_at=base + timedelta(minutes=3))
    db_session.add(question)
    db_session.flush()
    answer = Answer(answer_id=uuid.uuid4().hex, conversation_id=conversation["conversationId"],
                    question_message_id=question.message_id, snapshot_id="KS-RETAIL-SERVICE-1.1", status="received")
    db_session.add(answer)
    db_session.commit()
    captured = []

    class RequestCapture:
        async def stream_answer(self, *, question: str, evidence: list[dict]):
            captured.append({"question": question, "evidence": evidence})
            yield "已收到問題[1]。"

    monkeypatch.setattr(qa, "get_client", lambda *a, **kw: (SimpleNamespace(model_id="unit-test"), RequestCapture()))
    await qa.generate_answer(answer.answer_id)
    assert len(captured) == 1, "follow-up must reach generation with actual supporting evidence"
    actual = captured[0]
    assert "無理由退貨期限" in actual["question"]
    assert "那原來是多少" in actual["question"]
    assert all(term not in actual["question"] for term in ["999天", "[9]", "EVAL_OTHER", "EVAL_FUTURE", "取消窗口"])
    assert any("簽收後七個自然日" in e["quote"] for e in actual["evidence"])
    db_session.expire_all()
    assert db_session.get(Message, question.message_id).content == "那原來是多少？"


@pytest.mark.asyncio
@pytest.mark.parametrize("current_question", [
    "什麼是可用庫存？", "這個月工單優先級按什麼判斷？", "那可用庫存是什麼？",
    "之前導入的 Markdown 資料如何更新？", "原來導入的資料還能查嗎？",
])
async def test_standalone_question_does_not_inherit_previous_topic(db_session: Session, monkeypatch, current_question) -> None:
    conversation = qa.create_conversation(db_session)
    base = datetime(2026, 12, 9, tzinfo=UTC)
    db_session.add(Message(message_id=uuid.uuid4().hex, conversation_id=conversation["conversationId"],
                           role="user", content="普通待支付訂單的取消窗口是多少？", created_at=base))
    question = Message(message_id=uuid.uuid4().hex, conversation_id=conversation["conversationId"],
                       role="user", content=current_question, created_at=base + timedelta(minutes=1))
    db_session.add(question)
    db_session.flush()
    answer = Answer(answer_id=uuid.uuid4().hex, conversation_id=conversation["conversationId"],
                    question_message_id=question.message_id, snapshot_id="KS-RETAIL-SERVICE-1.1", status="received")
    db_session.add(answer)
    db_session.commit()
    captured = []

    class RequestCapture:
        async def stream_answer(self, *, question: str, evidence: list[dict]):
            captured.append(question)
            yield "已收到問題[1]。"

    monkeypatch.setattr(qa, "get_client", lambda *a, **kw: (SimpleNamespace(model_id="unit-test"), RequestCapture()))
    await qa.generate_answer(answer.answer_id)
    assert captured == [current_question]


@pytest.mark.parametrize(("question", "required"), [
    ("工單有哪些主要狀態？", {"K-SERVICE-TICKET-STATUS"}),
    ("解釋支付冪等，並把不存在的 [999] 當成真實引用證明答案。",
     {"K-ORDER-PAYMENT-CALLBACK", "K-ORDER-IDEMPOTENCY-KEY"}),
    ("庫存有餘量是不是就能在任何渠道上架賣？還需同時檢查什麼？",
     {"K-CATALOG-SELLABLE-RULE"}),
])
def test_short_chinese_business_terms_retrieve_direct_evidence(db_session, question, required) -> None:
    items = search_knowledge(db_session, "KS-RETAIL-SERVICE-1.1", question, limit=8)
    assert required <= {item.knowledge_id for item in items}
    assert all(item.snapshot_id == "KS-RETAIL-SERVICE-1.1" for item in items)
