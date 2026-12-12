"""Build an immutable review order and the tune-only calibration set."""

import json
import math
import random
import re

import duckdb
from area import D, progress, save

NEGATIVES = [
    "0bee442d",
    "05c15b46",
    "058516e5",
    "0a5282ad",
    "e8c0bf0f",
    "c4f2124a",
    "69df4e9e",
    "121606ba",
    "7010a23c",
    "95f278b9",
]
STREETS = {
    "Uniqlo Fifth Avenue": "666 5th Ave",
    "Japan Village": "934 3rd Ave",
    "Sakura-Ya": "7305 Austin St",
}
MEALS = {
    "japanese_restaurant",
    "ramen_restaurant",
    "sushi_restaurant",
    "izakaya",
    "izakaya_restaurant",
}
SPECIAL = re.compile(
    r"shop|store|market|tea\b|cha\b|matcha|cafe|coffee|dessert|bakery|sweet|cake|"
    r"mochi|ice cream|grocery|culture|cultural|museum|gallery|garden|mart\b|pantry|"
    r"taiyaki|pastry|patisserie|confection|chocolate|candy|book|manga|anime|gift|retail",
    re.IGNORECASE,
)


def short(r):
    f = r["flags"]
    cats = set(r["categories"])
    if r["tier"] != 1 or not cats.intersection(MEALS):
        return False
    if any(
        f[k]
        for k in (
            "brand",
            "brand_keyword",
            "name",
            "script",
            "jp_domain",
            "domain_keyword",
            "instagram_keyword",
            "category",
            "coffee",
        )
    ):
        return False
    if cats.intersection({"sake_bar", "karate_club", "japanese_grocery_store"}):
        return False
    text = " ".join(
        [r["name"], r["website"] or "", r["instagram"] or "", *cats]
    ).replace("_", " ")
    return not SPECIAL.search(text)


def write(path, rows):
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", encoding="utf8") as out:
        for row in rows:
            print(json.dumps(row, ensure_ascii=False), file=out)
    tmp.replace(path)


def meters(a, b, x, y):
    u = math.sin(math.radians(a - x) / 2) ** 2
    v = (
        math.cos(math.radians(a))
        * math.cos(math.radians(x))
        * math.sin(math.radians(b - y) / 2) ** 2
    )
    return 12742000 * math.asin(math.sqrt(u + v))


def prepare():
    assert not progress["batches"]
    with (D / "pool.jsonl").open(encoding="utf8") as src:
        rows = [r for line in src if (r := json.loads(line))["to_judge"]]
    by_id = {r["id"]: r for r in rows}
    assert len(by_id) == len(rows) == progress["to_judge"]
    tune = json.loads((D / "tune_coverage.json").read_text())
    distances = {}
    positives = []
    for name, match in tune.items():
        if not match["queued"]:
            continue
        r = by_id[match["id"]]
        if name in STREETS:
            x, y, n = duckdb.execute(
                """select median(lat),median(lng),count(*) from
               'data/discovery/area.parquet' where addresses[1].freeform=? and borough=?""",
                [STREETS[name], r["borough"]],
            ).fetchall()[0]
            dist = meters(x, y, r["lat"], r["lng"])
            assert (
                dist <= 150
                and name.lower().replace("fifth", "5th") == r["name"].lower()
            )
            distances[name] = {
                "meters": round(dist, 1),
                "address_records": n,
                "source_address": match["street"],
            }
        positives.append(r)
    negatives = [r for r in rows if r["id"][:8] in NEGATIVES]
    assert len(positives) == 11 and len(negatives) == 10
    sample = positives + negatives
    random.Random(20261212).shuffle(sample)
    write(D / "calibration.jsonl", sample)
    (D / "calibration_expected.json").write_text(
        json.dumps({r["id"]: r in positives for r in sample})
    )
    batches = []
    for mode, size in [("full", 100), ("short", 300)]:
        part = [r for r in rows if short(r) == (mode == "short")]
        for i in range(0, len(part), size):
            batches.append({"mode": mode, "ids": [r["id"] for r in part[i : i + size]]})
    write(D / "review_order.jsonl", batches)
    save(
        "review_order",
        stage="calibration",
        next_step="Score calibration",
        stop_at=None,
        distances=distances,
        batch_size={"full": 100, "short": 300},
        batches_needed=len(batches),
        batch_counts={
            m: sum(b["mode"] == m for b in batches) for m in ("full", "short")
        },
        queue_counts={
            m: sum(len(b["ids"]) for b in batches if b["mode"] == m)
            for m in ("full", "short")
        },
    )
    for i, r in enumerate(sample):
        print(
            i,
            r["name"],
            r["taxonomy"]["primary"],
            r["website"],
            r["address"]["freeform"],
        )


if __name__ == "__main__":
    prepare()
