"""Validate one submitted batch against the immutable review order."""

import json
import math
import sys

from area import D

CATEGORIES = [
    "grocery",
    "stationery",
    "books_manga",
    "anime_games",
    "home_goods",
    "japanese_brand",
    "bakery_sweets",
    "cafe_tea",
    "culture_spot",
    "other",
]
KEYS = {
    "id",
    "is_japanese_attraction",
    "category",
    "confidence",
    "reason",
    "why_go_draft",
}


def read(path):
    with path.open(encoding="utf8") as f:
        return [json.loads(line) for line in f]


def validate(ids, rows):
    assert len(rows) == len(ids) == len(set(ids))
    assert set(ids) == {r["id"] for r in rows}
    for r in rows:
        assert set(r) == KEYS and type(r["is_japanese_attraction"]) is bool, r
        assert r["category"] in CATEGORIES and type(r["confidence"]) in (float, int), r
        assert math.isfinite(r["confidence"]) and 0 <= r["confidence"] <= 1, r
        assert isinstance(r["reason"], str) and 0 < len(r["reason"].split()) <= 20, r
        why = r["why_go_draft"]
        assert why is None or (isinstance(why, str) and 0 < len(why.split()) <= 15), r


if __name__ == "__main__":
    n = int(sys.argv[1])
    ids = read(D / "review_order.jsonl")[n - 1]["ids"]
    validate(ids, read(D / "judged" / f"batch_{n:04}.jsonl"))
    print(n, len(ids), "OK")
