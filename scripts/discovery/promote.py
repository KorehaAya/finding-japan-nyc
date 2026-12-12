"""Apply the name index once to a completed review, preserving every submitted ID."""

import hashlib
import json
from collections import Counter, defaultdict
from shutil import copyfile

import duckdb
from pool import D, brands, merge, norm, order, signals, store_pool
from prepare import write
from review import OUT, RUBRIC, progress, read, save, validate
from tiers import BATCH, LIMIT

BASE = D / "before_brands"


def original(name):
    """Use the same inputs on interruption, even after the main files change."""
    path = BASE / name
    if not path.exists():
        tmp = path.with_suffix(".tmp")
        copyfile(D / name, tmp)
        tmp.replace(path)
    return path


def find_matches(db):
    found = {}
    result = db.execute("""
        SELECT id, names.primary, addresses[1].freeform
        FROM 'data/discovery/area.parquet'
    """)
    while chunk := result.fetchmany(4096):
        for key, name, street in chunk:
            if ids := brands.match(name, street):
                found[key] = ids
    return found


def promote():
    if "brand_delta" in progress["finished"]:
        print("Already applied", progress["promoted"], "promotions")
        return
    assert (
        progress["rubric"] == RUBRIC
        and progress["calibration_correct"] >= 0.9 * progress["calibration_size"]
    )
    assert "report" in progress["finished"] and progress["tier3_limit"] == LIMIT
    BASE.mkdir(exist_ok=True)
    previous = read(original("pool.jsonl"))
    batches = read(original("review_order.jsonl"))
    original(progress["candidate_file"])
    already = {k for b in batches for k in b["ids"]}
    assert len(already) == progress["judged"] == sum(len(b["ids"]) for b in batches)
    assert already == {r["id"] for r in previous if r["to_judge"]}
    digest = hashlib.sha256()
    for n, batch in enumerate(batches, 1):
        path = OUT / f"batch_{n:04}.jsonl"
        validate(batch["ids"], read(path))
        digest.update(path.read_bytes())

    db = duckdb.connect()
    matches = find_matches(db)
    groups = defaultdict(list)
    old_tiers = {r["id"]: r["tier"] for r in previous}
    for r in previous:
        groups[norm(r["name"]) or r["id"]].append(r)
        ids = {q for k in r["source_ids"] for q in matches.pop(k, [])}
        if ids:
            r["brand_name_ids"] = sorted(ids)
            r["flags"]["brand"] = True

    # Evaluate other flags only for name matches that never entered the pool.
    extras = (
        [
            signals(json.loads(raw))
            for (raw,) in db.execute(
                """
            SELECT to_json(p) FROM 'data/discovery/area.parquet' p
            WHERE id IN (SELECT unnest(?))
        """,
                [list(matches)],
            ).fetchall()
        ]
        if matches
        else []
    )
    assert len(extras) == len(matches) and all(
        r and r["flags"]["brand"] for r in extras
    )
    pool = merge(groups, extras)
    order(pool)
    promoted = [r for r in pool if r["tier"] == 1 and old_tiers.get(r["id"]) != 1]
    added = [r["id"] for r in promoted if r["id"] not in already]
    # Never silently backfill Tier 3 or change previously approved coverage.
    assert {r["id"] for r in pool if r["to_judge"]} == already | set(added)
    assert len(added) == len(promoted), "Inspect promotions already in a reviewed batch"
    assert old_tiers.keys() <= {r["id"] for r in pool}
    assert all(r["flags"]["brand"] and r["brand_name_ids"] for r in promoted)
    prior_batches = len(batches)
    for i in range(0, len(added), BATCH):
        batches.append({"mode": "full", "ids": added[i : i + BATCH]})
    write(
        D / "promotions.jsonl",
        [
            {
                "id": r["id"],
                "prior": old_tiers.get(r["id"], "outside"),
                "brand_name_ids": r["brand_name_ids"],
            }
            for r in promoted
        ],
    )
    stats = store_pool(pool)
    write(D / "review_order.jsonl", batches)
    save(
        "brand_delta",
        **stats,
        before_dedupe=sum(len(r["source_ids"]) for r in pool),
        promoted=len(promoted),
        promoted_from=dict(Counter(str(old_tiers.get(k, "outside")) for k in added)),
        prior_batches=prior_batches,
        prior_judgment_sha256=digest.hexdigest(),
        batch_counts=dict(Counter(b["mode"] for b in batches)),
        queue_counts=dict(Counter(b["mode"] for b in batches for k in b["ids"])),
        batches_needed=len(batches),
        stage="judging",
        next_step=f"Review brand additions starting at batch {prior_batches + 1}"
        if added
        else "Sample excluded rows",
    )


if __name__ == "__main__":
    promote()
