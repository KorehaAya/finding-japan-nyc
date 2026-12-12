"""Finish the reviewed negative sample and export only decisions passing the gate."""

import argparse
import json
import random
from collections import Counter

from drafts import polish
from recheck import SEED, load, revise
from review import ORDER, OUT, D, progress, read, save, source, validate, write


def export(stamp, flips):
    assert "homepages" in progress["finished"]
    data = source()
    all_rows = load()
    assert data.keys() == all_rows.keys()
    sample = read(D / "audit_sample.jsonl")
    assert len(sample) == len({r["id"] for r in sample}) == 200
    negative_ids = sorted(
        k for k, d in all_rows.items() if not d["is_japanese_attraction"]
    )
    if "audit" not in progress["finished"]:
        assert [r["id"] for r in sample] == random.Random(SEED).sample(
            negative_ids, 200
        )
        changes = {}
        for entry in flips:
            idx, code, reason = entry.split(":", 2)
            changes[sample[int(idx)]["id"]] = (code, reason)
        revise(data, changes)
        audited = load()
        write(
            D / "audit_results.jsonl",
            [
                {
                    "id": r["id"],
                    "original": False,
                    "rechecked": audited[r["id"]]["is_japanese_attraction"],
                }
                for r in sample
            ],
        )
        save(
            "audit",
            audit_size=200,
            audit_flips=sum(audited[r["id"]]["is_japanese_attraction"] for r in sample),
            stage="export",
            next_step="Export candidates and generate report",
        )
    for n, b in enumerate(ORDER, 1):
        if n <= progress.get("prior_batches", 0):
            continue
        path = OUT / f"batch_{n:04}.jsonl"
        rows = read(path)
        original = json.dumps(rows)
        for j in rows:
            polish(data[j["id"]], j)
        validate(b["ids"], rows)
        if original != json.dumps(rows):
            write(path, rows)
    decisions = load()
    modes = {k: b["mode"] for b in ORDER for k in b["ids"]}
    cache = json.loads((D / "homepage_cache.json").read_text(encoding="utf8"))
    candidates = []
    for key, j in decisions.items():
        if not j["is_japanese_attraction"] and j["confidence"] < 0.30:
            continue
        r = data[key]
        out = {
            k: r[k]
            for k in (
                "source",
                "source_ids",
                "sources",
                "name",
                "names",
                "address",
                "addresses",
                "borough",
                "lat",
                "lng",
                "website",
                "instagram",
                "websites",
                "socials",
                "phones",
                "categories",
                "brand",
                "operating_status",
                "flags",
                "date_closed",
                "date_refreshed",
                "tier",
                "priority",
                "tier3_rank",
            )
        }
        if r.get("brand_name_ids"):
            out["brand_name_ids"] = r["brand_name_ids"]
        out.update(
            j,
            source_confidence=r["confidence"],
            release=progress["release"],
            review_mode=modes[key],
            homepage_status=cache.get(key, {}).get("status"),
        )
        if key in cache and cache[key]["host"] == "www.tastekoku.com":
            # Homepage returned unrelated gambling content. Do not publish this link.
            out.update(website=None, websites=[], website_quarantined=True)
        candidates.append(out)
    candidates.sort(key=lambda r: (-r["confidence"], -r["priority"], r["id"]))
    path = D / f"candidates_{stamp}.jsonl"
    write(path, candidates)
    check = read(path)
    assert len(check) == len({r["id"] for r in check}) == len(candidates)
    assert all(
        r["source_ids"] and r["id"] in r["source_ids"] and r["id"] in data
        for r in check
    )
    save(
        "judging", validated=len(decisions), stage="report", next_step="Generate report"
    )
    save(
        "candidates",
        candidates=len(check),
        candidate_file=path.name,
        yes=sum(r["is_japanese_attraction"] for r in check),
        candidates_by_tier=dict(Counter(r["tier"] for r in check)),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("stamp")
    parser.add_argument("--audit-complete", action="store_true", required=True)
    parser.add_argument(
        "--flip", action="append", default=[], help="auditIndex:positiveCode:reason"
    )
    args = parser.parse_args()
    assert args.stamp.isdecimal() and len(args.stamp) == 8
    export(args.stamp, args.flip)
