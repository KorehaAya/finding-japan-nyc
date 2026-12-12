"""Present review rows, transcribe explicit batch decisions and checkpoint validated results.

Review every displayed row. Submit batch: category letters followed by zero-based
positions, e.g. 1:g3,7 b28 ?t49. Unmarked positions in a submitted batch mean
reviewer-confirmed negatives. No output is created for unsubmitted batches.
"""

import hashlib
import json
import re
import sys
from urllib.parse import urlsplit

from area import D, progress, save
from prepare import write
from validate import CATEGORIES, read, validate

ORDER = read(D / "review_order.jsonl")
OUT = D / "judged"
OUT.mkdir(exist_ok=True)
RUBRIC = hashlib.sha256((D / "rubric.md").read_bytes()).hexdigest()
CODES = dict(zip("gsbahjctuo", CATEGORIES))
REASONS = {
    "g": (
        "Japanese market or food retailer",
        "Browse Japanese groceries and pantry specialties.",
    ),
    "s": (
        "Japanese stationery or craft specialty",
        "Explore Japanese paper goods and stationery.",
    ),
    "b": ("Japanese books or manga specialty", "Explore Japanese books and manga."),
    "a": (
        "Japanese character, anime or gaming focus",
        "Look for Japanese games, characters and collectibles.",
    ),
    "h": (
        "Japanese design or household goods focus",
        "Explore Japanese design and everyday goods.",
    ),
    "j": (
        "Public shop of a Japanese brand",
        "Visit a Japanese brand’s local retail space.",
    ),
    "c": (
        "Japanese bakery or sweets specialty",
        "Try Japanese-style baked goods or sweets.",
    ),
    "t": (
        "Japanese cafe, matcha or tea specialty",
        "Explore Japanese tea or cafe culture.",
    ),
    "u": (
        "Japanese cultural or artistic destination",
        "Explore Japanese art and culture in New York.",
    ),
    "o": (
        "Japanese specialty visitor destination",
        "Explore a Japanese specialty in New York.",
    ),
}
CAT = {
    "japanese_restaurant": "J",
    "sushi_restaurant": "S",
    "ramen_restaurant": "R",
    "restaurant": "r",
    "grocery_store": "g",
    "art_gallery": "A",
    "coffee_shop": "f",
    "cafe": "f",
    "bakery": "b",
    "convenience_store": "v",
    "home_goods_store": "h",
    "furniture_store": "H",
    "gift_shop": "G",
    "bubble_tea_shop": "T",
    "tea_room": "t",
    "ice_cream_shop": "i",
    "dessert_shop": "d",
    "chinese_restaurant": "C",
    "korean_restaurant": "K",
    "bookstore": "B",
    "nail_salon": "n",
    "beauty_salon": "l",
    "hair_salon": "l",
    "clothing_store": "w",
    "bar": "z",
    "flowers_and_gifts_store": "F",
    "seafood_market": "m",
    "food_and_beverage_store": "p",
    "asian_restaurant": "X",
    "donut_shop": "D",
    "candy_store": "c",
    "bagel_shop": "L",
}


def source():
    with (D / "pool.jsonl").open(encoding="utf8") as f:
        return {r["id"]: r for line in f if (r := json.loads(line))["to_judge"]}


def kind(r):
    return (r["taxonomy"] or {}).get("primary") or r["basic_category"] or "unknown"


def display(r):
    cat = kind(r)
    label = CAT.get(
        cat, cat.replace("_store", "").replace("_restaurant", "").replace("_", " ")[:13]
    )
    name = r["name"].replace("\n", " ")
    url = r["website"] or ""
    host = urlsplit(url if "://" in url else "//" + url).hostname or ""
    domain = host.removeprefix("www.").split(".")[0]
    norm = lambda s: re.sub(r"\W", "", s.casefold())
    extra = ""
    if (
        cat not in ("sushi_restaurant", "ramen_restaurant", "japanese_restaurant")
        and domain
        and norm(domain) not in norm(name)
        and (
            r["flags"]["domain_keyword"]
            or r["flags"]["jp_domain"]
            or (r["flags"]["category"] and norm(name) not in norm(domain))
        )
    ):
        extra += "@" + domain[:28]
    if r["flags"]["instagram_keyword"]:
        extra += "#" + r["instagram"]
    if r["flags"]["category"] and cat.endswith("restaurant"):
        extra += "+" + ",".join((r["taxonomy"] or {}).get("alternates") or [])
    if label in ("S", "J", "R"):
        name = re.sub(r"(?i)\bsushi\b", "§", name)
        name = re.sub(r"(?i)\bramen\b", "®", name)
    name = re.sub(r"(?i)washington", "W.", name)
    name = re.sub(r"(?i)espresso bar", "Esp", name)
    name = re.sub(r"(?i)restaurant", "rest", name)
    if label == "unknown":
        label = ""
    return name.replace("|", "/") + (" " + label if label else "") + extra


def answer(r, code):
    decision = code[-1] if code else None
    if decision:
        cat = CODES[decision]
        why, draft = REASONS[decision]
        level = code[:-1]
        confidence = {"": 0.93, "?": 0.42, "~": 0.65, "+": 0.86}[level]
        yes = level in ("", "+")
        if not yes:
            why = "Possible " + why.lower() + ". Confirm focus and public access."
            draft = None
    else:
        cat, confidence, yes, draft = "other", 0.05, False, None
        k = kind(r).replace("_", " ")
        if k.endswith("restaurant") or k in ("ramen", "izakaya", "sushi"):
            why = f"{k.capitalize()} listing. No separate retail, sweets, tea or cultural attraction evident."
        else:
            why = f"{k.capitalize()} listing lacks evidence of a visitor-facing Japanese specialty."
    return {
        "id": r["id"],
        "is_japanese_attraction": yes,
        "category": cat,
        "confidence": confidence,
        "reason": why,
        "why_go_draft": draft,
    }


def transcribe(rows, marks):
    selected = {}
    for tag in marks.split():
        code, nums = re.fullmatch(r"([?~+]?[gsbahjctuo])([0-9,]+)", tag).groups()
        for token in nums.split(","):
            i = int(token)
            assert i < len(rows) and i not in selected, (i, marks)
            selected[i] = code
    results = [answer(r, selected.get(i, "")) for i, r in enumerate(rows)]
    validate([r["id"] for r in rows], results)
    return results


def calibrate(marks):
    if progress["batches"] and progress.get("rubric") != RUBRIC:
        raise ValueError("The rubric differs from the reviewed batches")
    previous = progress["stage"]
    rows = read(D / "calibration.jsonl")
    results = transcribe(rows, marks)
    truth = json.loads((D / "calibration_expected.json").read_text())
    score = sum(truth[r["id"]] == r["is_japanese_attraction"] for r in results)
    write(D / "calibration_results.jsonl", results)
    ok = score / len(rows) >= 0.9
    save(
        "calibration" if ok else None,
        rubric=RUBRIC,
        calibration_correct=score,
        calibration_size=len(rows),
        stage=(
            previous
            if previous not in ("calibration", "failed_calibration")
            else "judging"
        )
        if ok
        else "failed_calibration",
        next_step="Review next batch" if ok else "Stop",
    )
    assert ok


def submit(n, marks, by_id):
    assert progress["rubric"] == RUBRIC and progress["stage"] == "judging"
    assert n == len(progress["batches"]) + 1
    batch = ORDER[n - 1]
    results = transcribe([by_id[k] for k in batch["ids"]], marks)
    path = OUT / f"batch_{n:04}.jsonl"
    write(path, results)
    validate(batch["ids"], read(path))
    progress["batches"].append(n)
    save(
        judged=progress.get("judged", 0) + len(results),
        last_validated=n,
        next_step="Homepage checks" if n == len(ORDER) else f"Review batch {n + 1}",
    )


if __name__ == "__main__":
    if sys.argv[1] == "cal":
        calibrate(sys.argv[2])
    else:
        data = source()
        if sys.argv[1] == "submit":
            for entry in sys.argv[2].split(";"):
                number, marks = entry.split(":")
                submit(int(number), marks, data)
        elif sys.argv[1] == "detail":
            for position in sys.argv[2:]:
                n, i = map(int, position.split("."))
                print(json.dumps(data[ORDER[n - 1]["ids"][i]], ensure_ascii=False))
        elif sys.argv[1] == "show":
            for n in range(int(sys.argv[2]), int(sys.argv[3]) + 1):
                print("Batch", n)
                items = [display(data[k]) for k in ORDER[n - 1]["ids"]]
                for i in range(0, len(items), 10):
                    print(i, "|".join(items[i : i + 10]))
