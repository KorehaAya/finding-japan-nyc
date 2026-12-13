"""Apply only annotated amendments. Sample negatives after homepage review."""

import json
import random

from review import (
    ORDER,
    OUT,
    RUBRIC,
    D,
    answer,
    display,
    progress,
    read,
    save,
    source,
    validate,
    write,
)

SEED = 20261212


def load():
    result = {}
    for n, batch in enumerate(ORDER, 1):
        rows = read(OUT / f"batch_{n:04}.jsonl")
        validate(batch["ids"], rows)
        for row in rows:
            assert row["id"] not in result
            result[row["id"]] = row
    assert len(result) == progress["judged"] == progress["to_judge"]
    return result


def revise(data, changes):
    for n, b in enumerate(ORDER, 1):
        if not changes.keys() & set(b["ids"]):
            continue
        path = OUT / f"batch_{n:04}.jsonl"
        rows = read(path)
        for i, old in enumerate(rows):
            key = old["id"]
            if key in changes:
                code, reason = changes[key]
                new = answer(data[key], code if code != "-" else "")
                new["reason"] = reason
                rows[i] = new
        validate(b["ids"], rows)
        write(path, rows)
        validate(b["ids"], read(path))


def amendments():
    changes = {}
    for line in (D / "amendments.txt").read_text(encoding="utf8").splitlines():
        positions, code, reason = line.split(" ", 2)
        for position in positions.split(","):
            n, i = map(int, position.split("."))
            key = ORDER[n - 1]["ids"][i]
            assert key not in changes, position
            changes[key] = code, reason
    return changes


def recheck():
    assert progress["rubric"] == RUBRIC
    decisions = load()
    data = source()
    assert decisions.keys() == data.keys()
    cache = json.loads((D / "homepage_cache.json").read_text(encoding="utf8"))
    changes = amendments()
    todo = {k for k, d in decisions.items() if 0.5 <= d["confidence"] <= 0.8}
    if progress.get("prior_batches"):
        # Apply corrections to the appended batch only. Keep the original audit intact.
        added = {
            k for batch in ORDER[progress["prior_batches"] :] for k in batch["ids"]
        }
        changes = {k: v for k, v in changes.items() if k in added}
        assert (todo | (cache.keys() & added)) <= changes.keys()
        revise(data, changes)
        assert all(not 0.5 <= d["confidence"] <= 0.8 for d in load().values())
        save(
            "brand_recheck",
            homepage_attempts=len({v["host"] for v in cache.values()}),
            homepage_200=sum(v["status"] == 200 for v in cache.values()),
            stage="export",
            next_step="Verify excluded sample and export candidates",
        )
        return
    assert (todo | cache.keys()) <= changes.keys(), [
        data[k]["name"] for k in todo - changes.keys()
    ]
    revise(data, changes)
    final = load()
    assert all(not 0.5 <= d["confidence"] <= 0.8 for d in final.values())
    save(
        "homepages",
        stage="negative_audit",
        homepage_attempts=len({v["host"] for v in cache.values()}),
        homepage_200=sum(v["status"] == 200 for v in cache.values()),
        next_step="Review audit_sample.jsonl and record flips before handoff",
    )
    negatives = [k for k, d in final.items() if not d["is_japanese_attraction"]]
    sample = random.Random(SEED).sample(sorted(negatives), 200)
    write(D / "audit_sample.jsonl", [data[k] for k in sample])
    for i in range(0, 200, 10):
        print(i, "|".join(display(data[k]) for k in sample[i : i + 10]))


if __name__ == "__main__":
    recheck()
