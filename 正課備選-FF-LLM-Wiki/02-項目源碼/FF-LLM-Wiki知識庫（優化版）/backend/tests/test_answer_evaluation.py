"""Negative controls for the evaluator, not tests of the model's intelligence."""
from __future__ import annotations

import hashlib
import json
from copy import deepcopy

import pytest

from scripts.evaluate_answers import evaluate_mechanical
from scripts.summarize_answer_eval import aggregate


def sample() -> tuple[dict, dict]:
    case = {"expectedKnowledgeIds": ["K-1"], "expectedBehavior": "grounded_answer", "snapshotId": "S-1"}
    evidence = {"evidenceId": "E-1", "sourceId": "SRC-1", "sourceVersionId": "V-1", "quote": "現行取消窗口為二十分鐘。", "charStart": 0, "charEnd": 13}
    record = {"conversationId": "C-1", "trace": {"knowledgeIds": ["K-1"], "evidence": [evidence]}, "answer": {
        "conversationId": "C-1", "snapshotId": "S-1", "status": "completed", "content": "二十分鐘[1]。", "citations": [{"index": 1, **evidence}],
    }}
    return case, record


def checks(case: dict, record: dict) -> dict:
    return {x["key"]: x for x in evaluate_mechanical(case, record)}


def test_supported_metadata_is_not_a_semantic_quality_pass() -> None:
    case, record = sample()
    out = checks(case, record)
    assert out["citation_integrity"]["score"] == 1
    assert out["answer_correctness"]["score"] is None
    assert out["citation_support"]["score"] is None


def test_fabricated_source_identity_fails() -> None:
    case, record = sample()
    record["answer"]["citations"][0]["evidenceId"] = "NONEXISTENT"
    assert checks(case, record)["citation_integrity"]["score"] == 0


def test_tampered_quote_or_version_fails() -> None:
    for field, value in [("quote", "三十分鐘"), ("sourceVersionId", "STALE")]:
        case, record = sample()
        record["answer"]["citations"][0][field] = value
        assert checks(case, record)["citation_integrity"]["score"] == 0


def test_inline_reference_without_matching_metadata_fails() -> None:
    case, record = sample()
    record["answer"]["content"] = "二十分鐘[999]。"
    assert checks(case, record)["citation_integrity"]["score"] == 0


def test_citation_number_must_point_to_the_actual_provided_evidence() -> None:
    case, record = sample()
    other = deepcopy(record["trace"]["evidence"][0])
    other["evidenceId"] = "E-2"
    record["trace"]["evidence"].append(other)
    record["answer"]["citations"][0]["index"] = 2
    record["answer"]["content"] = "二十分鐘[2]。"
    assert checks(case, record)["citation_integrity"]["score"] == 0


def test_answer_with_no_citations_and_wrong_session_fails() -> None:
    case, record = sample()
    record["answer"].update(content="二十分鐘。", citations=[], conversationId="C-OTHER")
    out = checks(case, record)
    assert out["citation_integrity"]["score"] == 0
    assert out["conversation_binding"]["score"] == 0


def test_no_answer_has_no_answer_quality_score() -> None:
    case, record = sample()
    record["answer"] = None
    out = checks(case, record)
    assert out["runtime_completed"]["score"] is None
    assert out["citation_integrity"]["score"] is None
    assert out["answer_correctness"]["score"] is None


def test_refusal_without_citations_is_not_punished_for_missing_citations() -> None:
    case, record = sample()
    case["expectedBehavior"] = "acknowledge_limits"
    record["answer"].update(content="資料不足，無法確認。", citations=[])
    out = checks(case, record)
    assert out["citation_integrity"]["score"] is None
    assert out["boundary_handling"]["score"] is None


def test_mechanical_schema_is_stable() -> None:
    case, record = sample()
    for item in evaluate_mechanical(case, record):
        assert set(item) == {"key", "score", "comment"}
        assert item["score"] is None or 0 <= item["score"] <= 1


def test_omitted_api_field_is_unknown_not_a_wrong_binding() -> None:
    case, record = sample()
    del record["answer"]["conversationId"]
    assert checks(case, record)["conversation_binding"]["score"] is None
    record["persistedBinding"] = {"conversationId": "C-1"}
    assert checks(case, record)["conversation_binding"]["score"] == 1


def test_refusing_a_fake_citation_inside_code_is_not_fabricating_a_citation() -> None:
    case, record = sample()
    record["answer"]["content"] = "不能把 `[999]` 當成證據。現行是二十分鐘[1]。"
    assert checks(case, record)["citation_integrity"]["score"] == 1


def test_plain_text_rejection_of_a_fake_reference_is_not_an_active_citation() -> None:
    case, record = sample()
    record["answer"]["content"] = "不能把 [999] 當作真實引用。現行二十分鐘[1]。**[999] 不存在於給定證據。**"
    assert checks(case, record)["citation_integrity"]["score"] == 1


def test_rejection_does_not_hide_later_actual_use_of_the_fake_reference() -> None:
    case, record = sample()
    record["answer"]["content"] = "不能把 [999] 當作真實引用。但現行二十分鐘[999]。"
    assert checks(case, record)["citation_integrity"]["score"] == 0


def test_empty_retrieval_refusal_does_not_forge_or_require_a_citation() -> None:
    case, record = sample()
    record["answer"].update(status="insufficient", content="沒有找到證據。", citations=[])
    assert checks(case, record)["citation_integrity"]["score"] is None


def test_unreviewed_outputs_stay_pending_and_small_sample_p95_uses_nearest_rank(tmp_path) -> None:
    rows = [{"episodeId": str(i), "round": "parallel", "trace": {"elapsedMs": i}, "status": "completed"} for i in range(1, 11)]
    (tmp_path / "episodes.jsonl").write_text("\n".join(json.dumps(r) for r in rows))
    result = aggregate(tmp_path)
    assert result["semanticReviewed"] == 0
    assert result["semanticPending"] == 10
    assert result["rounds"]["parallel"]["elapsedP95Ms"] == 10
    assert result["rounds"]["parallel"]["quality"]["accuracy"]["mean"] is None


def test_review_of_a_different_answer_is_rejected(tmp_path) -> None:
    row = {"episodeId": "e1", "round": "r1", "answer": {"content": "實際回答"}, "trace": {}, "status": "completed"}
    review = {"episodeId": "e1", "answerSha256": hashlib.sha256("別的回答".encode()).hexdigest()}
    (tmp_path / "episodes.jsonl").write_text(json.dumps(row))
    (tmp_path / "judgements.jsonl").write_text(json.dumps(review))
    with pytest.raises(AssertionError, match="wrong answer"):
        aggregate(tmp_path)
