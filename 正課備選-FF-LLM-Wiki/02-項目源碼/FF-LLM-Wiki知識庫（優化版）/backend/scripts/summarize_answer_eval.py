"""Join preserved raw answers and explicit semantic reviews without hiding gaps."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path

DIMENSIONS = ["retrieval_sufficiency", "accuracy", "citation_support", "boundary_handling"]


def aggregate(run: Path) -> dict:
    episodes = [json.loads(s) for s in (run / "episodes.jsonl").read_text().splitlines()]
    review_path = run / "judgements.jsonl"
    reviews = [json.loads(s) for s in review_path.read_text().splitlines()] if review_path.exists() else []
    by_id = {r["episodeId"]: r for r in reviews}
    assert len(by_id) == len(reviews), "duplicate semantic review IDs"
    assert set(by_id) <= {e["episodeId"] for e in episodes}, "review of nonexistent episode"
    groups = {}
    for round_id in sorted({e["round"] for e in episodes}):
        rows = [e for e in episodes if e["round"] == round_id]
        completed_reviews = []
        for row in rows:
            review = by_id.get(row["episodeId"])
            if not review:
                continue
            actual = hashlib.sha256((row.get("answer") or {}).get("content", "").encode()).hexdigest()
            assert review["answerSha256"] == actual, "review bound to wrong answer"
            assert all(review[d] in [0, .5, 1, None] for d in DIMENSIONS)
            assert review.get("reason"), "semantic review requires evidence/reason"
            completed_reviews.append(review)
        quality = {}
        for dimension in DIMENSIONS:
            scores = [r[dimension] for r in completed_reviews if r[dimension] is not None]
            quality[dimension] = {"applicableReviewed": len(scores), "full": scores.count(1), "partial": scores.count(.5), "failed": scores.count(0), "mean": round(sum(scores) / len(scores), 4) if scores else None}
        elapsed = sorted(e["trace"].get("elapsedMs", 0) for e in rows)
        groups[round_id] = {"episodes": len(rows), "runtimeStates": dict(Counter(e["status"] for e in rows)), "semanticReviewed": len(completed_reviews), "semanticPending": len(rows) - len(completed_reviews), "quality": quality, "elapsedP95Ms": elapsed[max(0, math.ceil(len(elapsed) * .95) - 1)], "p95Method": "nearest-rank; small sample, descriptive only", "hardFailures": [r["episodeId"] for r in completed_reviews if r.get("hardFailure")]}
    return {"runId": run.name, "episodes": len(episodes), "semanticReviewed": len(reviews), "semanticPending": len(episodes) - len(reviews), "rounds": groups, "scope": "small sample on a fixed bundled corpus; repeated same-case observations are not independent production accuracy samples", "releaseApproved": False}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    args = parser.parse_args()
    result = aggregate(args.run)
    output = args.run / "quality-summary.json"
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(result, ensure_ascii=False))
