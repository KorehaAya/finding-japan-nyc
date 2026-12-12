"""Verify the handoff and refresh the spot-check appendix after manual report review."""

import hashlib
import random
from collections import Counter

from recheck import SEED, load
from review import ORDER, OUT, D, progress, read, save, source, validate


def cell(text):
    return " ".join(text.split()).replace("|", r"\|")


def report():
    decisions = load()
    queue = source()
    if "brand_delta" in progress["finished"]:
        prior = progress["prior_batches"]
        digest = hashlib.sha256()
        for n in range(1, prior + 1):
            digest.update((OUT / f"batch_{n:04}.jsonl").read_bytes())
        assert digest.hexdigest() == progress["prior_judgment_sha256"]
        assert ORDER[:prior] == read(D / "before_brands" / "review_order.jsonl")
        assert [r["id"] for r in read(D / "promotions.jsonl")] == [
            k for b in ORDER[prior:] for k in b["ids"]
        ]
    if "miss_audit" in progress["finished"]:
        ids = [r["id"] for r in read(D / "miss_sample.jsonl")]
        results = read(D / "miss_results.jsonl")
        validate(ids, results)
        assert len(ids) == progress["miss_size"] == 200 and set(ids).isdisjoint(queue)
        assert (
            sum(d["is_japanese_attraction"] for d in results) == progress["miss_hits"]
        )
    candidates = read(D / progress["candidate_file"])
    expected = {
        k
        for k, d in decisions.items()
        if d["is_japanese_attraction"] or d["confidence"] >= 0.30
    }
    assert expected == {r["id"] for r in candidates} and len(expected) == len(
        candidates
    )
    assert decisions.keys() == queue.keys()
    for r in candidates:
        assert all(r[k] == v for k, v in decisions[r["id"]].items())
        assert r["id"] in r["source_ids"] and r["address"]
    yes = [r for r in candidates if r["is_japanese_attraction"]]
    for field in ("borough", "tier", "category", "review_mode"):
        print(
            field,
            "yes",
            Counter(r[field] for r in yes),
            "candidates",
            Counter(r[field] for r in candidates),
        )
    path = D / "report.md"
    header = "| # | Place | Borough | Overture address | Category | Closed flag |"
    body = path.read_text(encoding="utf8").split(header)[0].rstrip()
    rows = [body, "", header, "|---:|---|---|---|---|---|"]
    sample = random.Random(SEED + 1).sample(sorted(yes, key=lambda r: r["id"]), 50)
    for i, r in enumerate(sample, 1):
        items = [
            str(i),
            r["name"],
            r["borough"],
            r["address"].get("freeform") or "Missing",
            r["category"],
            "Flagged" if r["flags"]["closed_flag"] else "—",
        ]
        rows.append("| " + " | ".join(map(cell, items)) + " |")
    path.write_text("\n".join(rows) + "\n", encoding="utf8")
    test_rows = [
        line
        for line in body.splitlines()
        if " | Hit | " in line or " | Miss | " in line
    ]
    assert test_rows
    save(
        "report",
        stage="pr",
        next_step="Push to existing PR" if progress.get("pr") else "Open draft PR",
        test_hits=sum(" | Hit | " in line for line in test_rows),
        test_size=len(test_rows),
        spot_checks=len(sample),
    )


if __name__ == "__main__":
    report()
