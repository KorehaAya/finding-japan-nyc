"""Proportional random audit of the two excluded strata, separate from the queue."""

import random
import sys
from collections import Counter

from review import RUBRIC, D, kind, progress, read, save, transcribe, validate, write

SEED = 20261214
SIZE = 200
SAMPLE = D / "miss_sample.jsonl"
RESULTS = D / "miss_results.jsonl"


def sample():
    pool = read(D / "pool.jsonl")
    rest = read(D / "tier3_rest.jsonl")
    no_tier = [r for r in pool if r["tier"] is None]
    assert rest == [r for r in pool if r["tier"] == 3 and not r["to_judge"]]
    assert len(rest) == progress["tier3_rest"] and len(no_tier) == progress["no_tier"]
    assert all(not r["to_judge"] for r in no_tier)
    rng = random.Random(SEED)
    n = round(SIZE * len(rest) / (len(rest) + len(no_tier)))
    selected = []
    for rows, count in [(rest, n), (no_tier, SIZE - n)]:
        selected.extend(rng.sample(sorted(rows, key=lambda r: r["id"]), count))
    assert len({r["id"] for r in selected}) == SIZE
    return selected


def audit():
    assert progress["rubric"] == RUBRIC and progress["judged"] == progress["to_judge"]
    if sys.argv[1] == "sample":
        rows = sample()
        if SAMPLE.exists():
            assert read(SAMPLE) == rows
            if "miss_sample" in progress["finished"]:
                return
        write(SAMPLE, rows)
        save(
            "miss_sample",
            miss_seed=SEED,
            miss_split=breakdown(rows),
            next_step="Review both halves of miss_sample.jsonl",
        )
        return
    rows = read(SAMPLE)
    if sys.argv[1] == "show":
        for i, r in enumerate(rows):
            print(
                i // 100 + 1,
                i % 100,
                r["tier"] or "-",
                r["name"],
                kind(r),
                (r["address"] or {}).get("freeform"),
                r["website"] or "",
                r["instagram"] or "",
                sep=" | ",
            )
        return
    if sys.argv[1] == "submit":
        assert not RESULTS.exists() and len(sys.argv) == 4
        results = []
        for offset, marks in [(0, sys.argv[2]), (100, sys.argv[3])]:
            results.extend(
                transcribe(rows[offset : offset + 100], "" if marks == "-" else marks)
            )
        assert not any(0.5 <= d["confidence"] <= 0.8 for d in results), (
            "Resolve borderline listings before submitting"
        )
        write(RESULTS, results)
    else:
        assert sys.argv[1] == "verify"
    assert rows == sample()
    results = read(RESULTS)
    validate([r["id"] for r in rows], results)
    hits = {d["id"] for d in results if d["is_japanese_attraction"]}
    found = [r for r in rows if r["id"] in hits]
    for r in found:
        print(r["name"], r["tier"], r["flags"], r["categories"])
    print(len(hits), "in scope out of", SIZE)
    if "miss_audit" in progress["finished"]:
        assert (
            len(hits) == progress["miss_hits"]
            and breakdown(found) == progress["miss_by_stratum"]
        )
    else:
        save(
            "miss_audit",
            miss_size=SIZE,
            miss_hits=len(hits),
            miss_by_stratum=breakdown(found),
            next_step="Validate handoff and report both audits",
        )


def breakdown(rows):
    counts = Counter(r["tier"] for r in rows)
    return {"tier3_rest": counts[3], "no_tier": counts[None]}


if __name__ == "__main__":
    audit()
