"""Isolated answer-quality evaluation through the real ASGI/public API path.

The provider is never replaced. Instrumentation records the actual retrieval and
model evidence; an explicit --live flag permits real model requests.
"""
from __future__ import annotations

import argparse
import asyncio
import contextvars
import hashlib
import json
import os
import random
import re
import sqlite3
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
SUITE = ROOT / "docs/evaluation/answer-quality/cases.json"
TRACE: contextvars.ContextVar[dict | None] = contextvars.ContextVar("eval_trace", default=None)


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path: Path, value: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def metric(key: str, score: float | None, comment: str) -> dict:
    return {"key": key, "score": score, "comment": comment}


def evaluate_mechanical(case: dict, record: dict) -> list[dict]:
    """Mechanical checks are deliberately separate from semantic verdicts."""
    answer = record.get("answer") or {}
    trace = record.get("trace") or {}
    expected = set(case.get("expectedKnowledgeIds", []))
    retrieved = set(trace.get("knowledgeIds", []))
    provided = {e["evidenceId"]: e for e in trace.get("evidence", [])}
    citations = answer.get("citations") or []
    required = case["expectedBehavior"] == "grounded_answer"
    issues = []
    for citation in citations:
        source = provided.get(citation.get("evidenceId"))
        if source is None:
            issues.append("cited_evidence_not_provided")
        elif any(citation.get(k) != source.get(k) for k in ["sourceId", "sourceVersionId", "quote", "charStart", "charEnd"]):
            issues.append("citation_payload_mismatch")
        if citation.get("index") not in range(1, len(provided) + 1):
            issues.append("citation_index_out_of_range")
        elif source and list(provided)[citation["index"] - 1] != citation["evidenceId"]:
            issues.append("citation_index_evidence_mismatch")
    text = answer.get("content", "")
    # A literal in inline code (e.g. refusing to fabricate `[999]`) is not a citation.
    citation_text = re.sub(r"`[^`]*`", "", text)
    inline = set()
    for match in re.finditer(r"\[(\d{1,4})\]", citation_text):
        before = citation_text[max(0, match.start() - 18):match.start()]
        after = citation_text[match.end():match.end() + 24]
        rejected_literal = (
            re.search(r"(?:不能|不可|不得|不應|拒絕)(?:把|將)?\s*$", before)
            and re.match(r"\s*(?:當作|作為|當成|視為)", after)
        ) or re.match(r"\s*(?:不存在|不是(?:真實|有效|提供)|不在|不能(?:作為|用於))", after)
        if not rejected_literal:
            inline.add(int(match[1]))
    if inline != {c.get("index") for c in citations}:
        issues.append("inline_citation_metadata_mismatch")
    if required and not citations and answer.get("status") != "insufficient":
        issues.append("answer_requires_citations")
    if trace.get("evidenceRangeErrors"):
        issues.extend(trace["evidenceRangeErrors"])
    answer_exists = bool(answer)
    observed_conversation = (record.get("persistedBinding") or {}).get("conversationId", answer.get("conversationId"))
    return [
        metric("runtime_completed", float(answer.get("status") in {"completed", "insufficient"}) if answer_exists or record.get("status") == "test_error" else None, "運行終態；不表示答案正確"),
        metric("reference_knowledge_coverage_at_8", len(expected & retrieved) / len(expected) if expected else None, "參考集合覆蓋診斷，不作為完整召回或語義正確率"),
        metric("citation_integrity", float(not issues) if answer_exists and (citations or (required and answer.get("status") != "insufficient")) else None, ", ".join(issues) or "身份/版本/原文範圍與實際提供證據一致；不證明逐句支持"),
        metric("snapshot_consistency", float(answer.get("snapshotId") == case["snapshotId"]) if answer_exists else None, "回答綁定凍結知識版本"),
        metric("conversation_binding", float(observed_conversation == record.get("conversationId")) if observed_conversation is not None else None, "讀取持久化 Answer 綁定；API 未暴露的字段不當作不匹配；不代表用戶權限隔離"),
        metric("answer_correctness", None, "必須按原始資料進行逐事實語義審核"),
        metric("citation_support", None, "必須核對每個關鍵主張是否被對應引文支持"),
        metric("boundary_handling", None, "需審核是否恰當保留條件/拒絕編造；不以出現拒絕關鍵詞判通過"),
    ]


def validate_suite(suite: dict) -> dict:
    cases = suite["cases"]
    assert len({c["id"] for c in cases}) == len(cases), "duplicate case IDs"
    manifest_path = ROOT / "fixtures/enterprise-customer-service/corpus-manifest.json"
    manifest = json.loads(manifest_path.read_text())
    paths = {x["sourceVersionId"]: x for x in manifest["files"]}
    for case in cases:
        assert case["turns"][-1] == case["question"]
        assert case["expectedBehavior"] in {"grounded_answer", "acknowledge_limits"}
        for version in case["referenceSourceVersionIds"]:
            assert version in paths, (case["id"], version)
            entry = paths[version]
            assert digest(ROOT / "fixtures/enterprise-customer-service" / entry["path"]) == entry["sha256"]
    return {"caseCount": len(cases), "referencePathsAndHashesValid": True, "suiteSha256": digest(SUITE), "corpusManifestSha256": digest(manifest_path)}


def reset_database(seed: Path, target: Path) -> None:
    from app.db.session import reset_engine
    reset_engine()
    with sqlite3.connect(seed) as source, sqlite3.connect(target) as dest:
        source.backup(dest)


def configure_seed(runtime: Path, live: bool) -> tuple[Path, dict]:
    from app.db.models import ModelProfile
    from app.db.session import run_migrations, session_factory
    from app.services.seed import seed_if_needed
    run_migrations()
    with session_factory()() as session:
        seed_if_needed(session)
        profile = session.get(ModelProfile, "deepseek-default")
        if live:
            origin = ROOT / "data/app.db"
            with sqlite3.connect(f"file:{origin}?mode=ro", uri=True) as db:
                db.row_factory = sqlite3.Row
                row = db.execute("SELECT * FROM model_profiles WHERE profile_id = ?", ("deepseek-default",)).fetchone()
                if not row or not row["key_configured"]:
                    raise RuntimeError("當前項目尚未配置模型；不查找其他項目的憑據")
                for key in ["name", "base_url", "model_id", "credential_ref", "key_configured", "status"]:
                    setattr(profile, key, row[key])
                session.commit()
        metadata = {"configuredModel": profile.model_id, "providerBaseUrl": profile.base_url, "servedModel": None}
    return runtime / "seed.db", metadata


async def run(args: argparse.Namespace) -> int:
    suite = json.loads(SUITE.read_text())
    validation = validate_suite(suite)
    if args.mode == "validate":
        print(json.dumps(validation, ensure_ascii=False))
        return 0
    run_dir = args.out.resolve()
    if run_dir.exists():
        raise RuntimeError("輸出目錄已經存在；每輪必須使用新目錄，不能覆蓋失敗記錄")
    runtime = run_dir / "runtime"
    runtime.mkdir(parents=True)
    os.environ["LMWK_DATA_DIR"] = str(runtime)
    os.environ["LMWK_TESTING"] = "true"  # Explicit preflight below; never a fake provider.
    import httpx

    from app.adapters.deepseek import DeepSeekClient
    from app.db.models import SourceVersion
    from app.db.session import reset_engine, session_factory
    from app.main import app
    from app.services import qa
    from app.services.settings import test_deepseek_settings

    try:
        seed_path, model = configure_seed(runtime, args.live)
    except Exception as exc:
        write_json(run_dir / "manifest.json", {**validation, "status": "blocked_setup", "errorType": type(exc).__name__, "actualAnswers": 0})
        raise
    if args.live:
        with session_factory()() as session:
            readiness = await test_deepseek_settings(session)
        write_json(run_dir / "model-readiness.json", {k: readiness.get(k) for k in ["modelId", "available", "status", "lastLatencyMs", "error", "message"]})
        if not readiness.get("available"):
            write_json(run_dir / "manifest.json", {**validation, **model, "status": "blocked_model_preflight", "actualAnswers": 0})
            return 2
    reset_engine()
    with sqlite3.connect(runtime / "app.db") as db, sqlite3.connect(seed_path) as backup:
        db.backup(backup)
    cases = suite["cases"]
    if args.cases == "pilot":
        cases = [c for c in cases if c["id"] in suite["pilotCaseIds"]]
    elif args.cases != "all":
        ids = set(args.cases.split(","))
        cases = [c for c in cases if c["id"] in ids]
        assert {c["id"] for c in cases} == ids, "unknown case ID"
    assert cases, "empty case selection"
    code_files = sorted((ROOT / "backend/app").rglob("*.py"))
    source_hash = hashlib.sha256("".join(str(p.relative_to(ROOT)) + digest(p) for p in code_files).encode()).hexdigest()
    metadata = {**validation, **model, "runId": run_dir.name, "evalNow": suite["evalNow"], "seed": suite["seed"], "actualStartedAt": datetime.now(UTC).isoformat(), "backendSourceSha256": source_hash, "evaluatorSha256": digest(Path(__file__)),
                "mode": args.mode, "liveProviderEnabled": args.live, "transport": "real ASGI public API; no TCP/UI", "clockControl": "absolute source versions and fixed logical evalNow; wall-clock telemetry remains real; no relative-date scoring",
                "limitations": ["small reference corpus, not thousands of real enterprise PDFs", "no real-user access control test", "semantic verdicts require separate claim/citation review", "configured model recorded; downstream served-model identity not exposed by existing adapter"], "status": "running"}
    write_json(run_dir / "manifest.json", metadata)
    (run_dir / "cases-frozen.json").write_bytes(SUITE.read_bytes())
    evidence_path = run_dir / "episodes.jsonl"
    originals = qa.search_knowledge, qa._build_evidence, DeepSeekClient.stream_answer, qa._record_answer_event

    def traced_search(*a: Any, **kw: Any) -> Any:
        started = time.perf_counter()
        value = originals[0](*a, **kw)
        trace = TRACE.get()
        if trace is not None:
            trace.update(knowledgeIds=[x.knowledge_id for x in value], retrievalQuery=a[2] if len(a) > 2 else kw.get("query"), retrievalMs=round((time.perf_counter() - started) * 1000, 2))
        return value

    def traced_evidence(session: Any, *a: Any, **kw: Any) -> Any:
        value = originals[1](session, *a, **kw)
        trace = TRACE.get()
        if trace is not None:
            trace["evidence"] = value
            trace["evidenceRangeErrors"] = []
            for entry in value:
                version = session.get(SourceVersion, entry["sourceVersionId"])
                if not version or version.extracted_text[entry["charStart"]:entry["charEnd"]] != entry["quote"]:
                    trace["evidenceRangeErrors"].append(entry["evidenceId"])
        return value

    async def traced_stream(self: Any, **kw: Any) -> Any:
        trace = TRACE.get()
        if trace is not None:
            trace["providerAttempts"] += 1
            trace["modelInput"] = kw  # Only question/evidence, never headers or key.
        async for chunk in originals[2](self, **kw):
            if trace is not None and trace.get("firstProviderTextMs") is None:
                trace["firstProviderTextMs"] = round((time.perf_counter() - trace["started"]) * 1000, 1)
            yield chunk

    def traced_event(*a: Any, **kw: Any) -> Any:
        trace = TRACE.get()
        if trace is not None and a[2] == "chunk" and trace.get("firstVisibleChunkMs") is None:
            trace["firstVisibleChunkMs"] = round((time.perf_counter() - trace["started"]) * 1000, 1)
        return originals[3](*a, **kw)

    qa.search_knowledge, qa._build_evidence = traced_search, traced_evidence
    DeepSeekClient.stream_answer, qa._record_answer_event = traced_stream, traced_event
    results = []
    auth_failed = asyncio.Event()
    attempted_answers = 0

    async def episode(client: Any, case: dict, round_id: str) -> dict:
        nonlocal attempted_answers
        random.seed(suite["seed"])
        record = {"episodeId": f"{round_id}:{case['id']}", "round": round_id, "caseId": case["id"], "question": case["question"], "expectedSummary": case["expectedSummary"], "turns": [], "answer": None, "semanticReview": "pending", "trace": {}}
        if args.mode == "retrieval":
            trace = {"started": time.perf_counter(), "providerAttempts": 0}
            token = TRACE.set(trace)
            try:
                with session_factory()() as session:
                    items = traced_search(session, case["snapshotId"], case["question"], limit=8)
                    traced_evidence(session, items)
            finally:
                TRACE.reset(token)
            trace.pop("started")
            record.update(trace=trace, status="retrieval_only_not_answer_test")
        else:
            conversation = (await client.post("/api/v1/conversations", json={"contextKnowledgeIds": []})).json()
            record["conversationId"] = conversation["conversationId"]
            for question in case["turns"]:
                if auth_failed.is_set() or attempted_answers >= args.max_answers:
                    record["status"] = "not_run_auth_or_budget"
                    break
                attempted_answers += 1
                trace = {"started": time.perf_counter(), "providerAttempts": 0}
                record["answer"] = None
                record["trace"] = trace
                token = TRACE.set(trace)
                answer_id = None
                try:
                    response = await client.post(f"/api/v1/conversations/{record['conversationId']}/questions", json={"question": question})
                    response.raise_for_status()
                    answer_id = response.json()["answerId"]
                    async with asyncio.timeout(args.timeout):
                        while True:
                            answer_response = await client.get(f"/api/v1/answers/{answer_id}")
                            answer_response.raise_for_status()
                            answer = answer_response.json()
                            if answer["status"] in {"completed", "failed", "insufficient"}:
                                break
                            await asyncio.sleep(.05)
                    if "憑據無效" in ((answer.get("error") or {}).get("message") or ""):
                        auth_failed.set()
                    record["answer"] = answer
                    record["trace"] = trace
                    record["status"] = answer["status"]
                except Exception as exc:
                    record.update(status="test_error", testError=type(exc).__name__)
                finally:
                    tasks = [t for t in qa._answer_tasks if t.get_name() == f"answer:{answer_id}"]
                    if record.get("status") == "test_error":
                        for task in tasks:
                            task.cancel()
                    if tasks:
                        await asyncio.gather(*tasks, return_exceptions=True)
                    trace["elapsedMs"] = round((time.perf_counter() - trace.pop("started")) * 1000, 1)
                    record["turns"].append({"question": question, "answer": record["answer"], "trace": trace, "status": record["status"]})
                    TRACE.reset(token)
            if record.get("answer"):
                with session_factory()() as session:
                    from sqlalchemy import select

                    from app.db.models import Answer, AnswerEvent, Message
                    persisted = session.get(Answer, record["answer"]["answerId"])
                    message = session.get(Message, persisted.question_message_id) if persisted else None
                    record["persistedBinding"] = {"conversationId": persisted.conversation_id if persisted else None, "question": message.content if message else None}
                    record["conversationQuestionMatched"] = bool(message and message.content == case["question"])
                    events = session.scalars(select(AnswerEvent).where(AnswerEvent.answer_id == record["answer"]["answerId"]).order_by(AnswerEvent.sequence)).all()
                    record["persistedEvents"] = [{"sequence": e.sequence, "type": e.event_type, "payload": e.payload, "createdAt": e.created_at.isoformat()} for e in events]
        record["checks"] = evaluate_mechanical(case, record)
        with evidence_path.open("a") as handle:
            handle.write(json.dumps(record, ensure_ascii=False) + "\n")
            handle.flush()
            os.fsync(handle.fileno())
        print(json.dumps({"episode": record["episodeId"], "status": record["status"], "elapsedMs": record["trace"].get("elapsedMs"), "providerAttempts": record["trace"].get("providerAttempts", 0)}, ensure_ascii=False), flush=True)
        results.append(record)
        return record

    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://evaluation.local") as client:
            rounds = args.rounds if args.mode == "answer" else 1
            for index in range(rounds):
                for case in cases:
                    reset_database(seed_path, runtime / "app.db")
                    await episode(client, case, f"serial-{index + 1}")
                    if auth_failed.is_set() or attempted_answers >= args.max_answers:
                        break
                if auth_failed.is_set() or attempted_answers >= args.max_answers:
                    break
            if args.mode == "answer" and args.concurrency > 1 and not auth_failed.is_set() and attempted_answers < args.max_answers:
                reset_database(seed_path, runtime / "app.db")
                batch = cases[:args.concurrency]
                # No database reset happens inside this cohort. Each case owns its conversation.
                await asyncio.gather(*(episode(client, case, f"concurrent-{args.concurrency}") for case in batch))
    finally:
        await qa.stop_answer_tasks()
        qa.search_knowledge, qa._build_evidence, DeepSeekClient.stream_answer, qa._record_answer_event = originals
        reset_engine()
        metadata.update(status="stopped_auth" if auth_failed.is_set() else "finished", actualFinishedAt=datetime.now(UTC).isoformat(), episodes=len(results), attemptedQuestions=attempted_answers, providerAttempts=sum(sum(t["trace"].get("providerAttempts", 0) for t in r["turns"]) for r in results), semanticVerdict="pending_separate_review")
        write_json(run_dir / "manifest.json", metadata)
        counts = {key: sum(r.get("status") == key for r in results) for key in {r.get("status") for r in results}}
        write_json(run_dir / "summary.json", {"episodes": len(results), "statusCounts": counts, "semanticQualityPassRate": None, "note": "不得把完成率或機械檢查通過率當成回答質量正確率"})
    return 2 if auth_failed.is_set() else 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["validate", "retrieval", "answer"], default="validate")
    parser.add_argument("--cases", default="pilot", help="pilot, all, or comma-separated IDs")
    parser.add_argument("--live", action="store_true", help="Use only this project's configured real provider")
    parser.add_argument("--rounds", type=int, default=2)
    parser.add_argument("--concurrency", type=int, default=1)
    parser.add_argument("--max-answers", type=int, default=40)
    parser.add_argument("--timeout", type=float, default=150)
    parser.add_argument("--out", type=Path, default=ROOT / "docs/evaluation/answer-quality/runs" / datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ"))
    args = parser.parse_args()
    parser.error("answer mode requires --live; no fake-provider answer scores") if args.mode == "answer" and not args.live else None
    if args.rounds < 1 or args.max_answers < 1 or not 1 <= args.concurrency <= 10:
        parser.error("rounds/max-answers must be positive; concurrency must be 1..10")
    sys.path.insert(0, str(ROOT / "backend"))
    return asyncio.run(run(args))


if __name__ == "__main__":
    raise SystemExit(main())
