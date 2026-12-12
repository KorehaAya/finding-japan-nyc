import json
import math
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

import duckdb
from area import D, progress, save
from brand_names import BrandIndex
from tiers import BATCH, CLUSTERS, COFFEE, JAPANESE, LIMIT, STOP, order

assert "brands" in progress["finished"]
brands = BrandIndex.load()
words = Path(__file__).with_name("keywords.txt").read_text(encoding="utf8").splitlines()
keyword = re.compile(
    "|".join(re.escape(s.replace(" ", "")) for s in words if s), re.IGNORECASE
)
script = re.compile(r"[ぁ-ヿ㐀-鿿豈-﫿ｦ-ﾟ]")
category = re.compile(
    r"(^|_)(grocery_store|market|convenience_store|stationery(_store)?|bookstore|"
    r"comic_books_store|books_music_and_video_store|toy_store|games?_store|arcade|"
    r"hobby_shop|home_goods_store|home_decor_store|furniture_store|kitchen_supply_store|"
    r"gifts?_store|gift_shop|bakery|bagel_shop|dessert_shop|cupcake_shop|patisserie_cake_shop|"
    r"donut_shop|sweets_shop|candy_store|ice_cream_shop|frozen_yogurt_shop|gelato_shop|"
    r"tea_shop|tea_room|coffee_shop|coffee_roastery|coffee_and_tea_supplies|cafe|"
    r"botanical_garden|community_garden|museum|art_gallery|cultural_center)$|^garden$"
)
# Retain former cluster-only rows for audit. These circles never qualify or rank a place.
legacy_clusters = {
    "St Marks": (40.7287, -73.9867, 340),
    "Midtown East": (40.7520, -73.9765, 400),
    "Bryant Park": (40.7535, -73.9840, 260),
    "SoHo": (40.7230, -73.9980, 240),
    "Flushing": (40.7590, -73.8300, 240),
}


def norm(s):
    return re.sub(r"[\W_]", "", unicodedata.normalize("NFKC", s or "").casefold())


def distance(a, b, x, y):
    # Haversine in meters
    u = math.sin(math.radians(a - x) / 2) ** 2
    v = (
        math.cos(math.radians(a))
        * math.cos(math.radians(x))
        * math.sin(math.radians(b - y) / 2) ** 2
    )
    return 12742000 * math.asin(math.sqrt(u + v))


def signals(row):
    names = row["names"] or {}
    name = names.get("primary") or ""
    variants = [
        name,
        *(names.get("common") or {}).values(),
        *((r.get("value") or "") for r in names.get("rules") or []),
    ]
    brand = row["brand"] or {}
    brand_name = (brand.get("names") or {}).get("primary")
    tax = row["taxonomy"] or {}
    cats = [
        tax.get("primary"),
        row["basic_category"],
        *(tax.get("alternates") or []),
        *(tax.get("hierarchy") or []),
    ]
    cats = sorted(set(filter(None, cats)))
    domains, handles = [], []
    for field in ("websites", "socials"):
        for link in row[field] or []:
            try:
                url = urlsplit(link if "://" in link else "//" + link)
                host = (url.hostname or "").rstrip(".")
            except ValueError:
                continue
            if field == "websites":
                domains.append(host)
            if host == "instagram.com" or host.endswith(".instagram.com"):
                handles.append(url.path.strip("/").split("/")[0])
    areas = [
        k
        for k, (x, y, r) in CLUSTERS.items()
        if abs(row["lat"] - x) < 0.005 and distance(row["lat"], row["lng"], x, y) <= r
    ]
    legacy = any(
        abs(row["lat"] - x) < 0.005 and distance(row["lat"], row["lng"], x, y) <= r
        for x, y, r in legacy_clusters.values()
    )
    flags = {
        "category": any(category.search(c) for c in cats),
        "cluster": bool(areas),
        "name": any(keyword.search(norm(n)) for n in variants),
        "script": any(script.search(n or "") for n in variants),
        "brand": brand.get("wikidata") in brands.ids,
        "brand_keyword": bool(keyword.search(norm(brand_name))),
        "jp_domain": any(h.endswith(".jp") for h in domains),
        "domain_keyword": any(keyword.search(norm(h)) for h in domains),
        "instagram_keyword": any(keyword.search(norm(h)) for h in handles),
    }
    # Preserve the previous canonical IDs when newly eligible records merge.
    row["_legacy_priority"] = sum(flags.values()) - int(bool(areas)) + int(legacy)
    street = ((row["addresses"] or [None])[0] or {}).get("freeform")
    if matches := brands.match(name, street):
        row["brand_name_ids"] = matches
        flags["brand"] = True
    flags["japanese_category"] = any(
        c.startswith("japanese_") or c in JAPANESE for c in cats
    )
    flags["coffee"] = any(c in COFFEE or c.endswith("_cafe") for c in cats)
    flags["noncoffee_category"] = any(
        category.search(c) and c not in COFFEE and not c.endswith("_cafe") for c in cats
    )
    if not legacy and not any(flags.values()):
        return
    refreshed = row["date_refreshed"]
    stale = bool(
        refreshed and (date.today() - date.fromisoformat(refreshed)).days > 730
    )
    flags.update(
        restaurant=any("restaurant" in c for c in cats),
        closed_flag=bool(
            row["date_closed"] or row["operating_status"] == "permanently_closed"
        ),
        stale_flag=stale,
    )
    row.update(
        name=name,
        categories=cats,
        clusters=areas,
        flags=flags,
        source="Overture Maps",
        source_ids=[row["id"]],
        address=(row["addresses"] or [None])[0],
        website=(row["websites"] or [None])[0],
        instagram=next(iter(handles), None),
    )
    return row


def rows():
    db = duckdb.connect()
    result = db.execute("""select to_json(p) from 'data/discovery/area.parquet' p""")
    while chunk := result.fetchmany(4096):
        for (raw,) in chunk:
            if row := signals(json.loads(raw)):
                yield row


def merge(groups, rows_to_add):
    for row in sorted(
        rows_to_add,
        key=lambda r: (-r["_legacy_priority"], -(r["confidence"] or 0), r["id"]),
    ):
        del row["_legacy_priority"]
        group = groups[norm(row["name"]) or row["id"]]
        for prev in group:
            if distance(prev["lat"], prev["lng"], row["lat"], row["lng"]) <= 50:
                prev["source_ids"].append(row["id"])
                prev["sources"] = (prev["sources"] or []) + (row["sources"] or [])
                for k, v in row["flags"].items():
                    prev["flags"][k] |= v
                if row.get("brand_name_ids"):
                    prev["brand_name_ids"] = sorted(
                        set(prev.get("brand_name_ids", [])) | set(row["brand_name_ids"])
                    )
                for k in ("website", "instagram", "address", "brand"):
                    prev[k] = prev[k] or row[k]
                for k in ("clusters", "categories", "websites", "socials", "phones"):
                    prev[k] = sorted(set((prev[k] or []) + (row[k] or [])))
                break
        else:
            group.append(row)

    return [r for group in groups.values() for r in group]


def store_pool(pool):
    counts = Counter(r["tier"] for r in pool)
    queue = sum(r["to_judge"] for r in pool)
    rest = max(0, counts[3] - LIMIT)
    assert queue + rest + counts[None] == len(pool)
    with (
        (D / "pool.tmp").open("w", encoding="utf8") as out,
        (D / "tier3_rest.tmp").open("w", encoding="utf8") as deferred,
    ):
        for row in pool:
            line = json.dumps(row, ensure_ascii=False)
            print(line, file=out)
            if row["tier"] == 3 and not row["to_judge"]:
                print(line, file=deferred)
    for filename in ("pool", "tier3_rest"):
        (D / f"{filename}.tmp").replace(D / f"{filename}.jsonl")

    return {
        "pool": len(pool),
        "pool_boroughs": dict(Counter(r["borough"] for r in pool)),
        "flags": dict(Counter(k for r in pool for k, v in r["flags"].items() if v)),
        "tiers": {str(t): counts[t] for t in (1, 2, 3)},
        "no_tier": counts[None],
        "tier3_limit": LIMIT,
        "tier3_rest": rest,
        "to_judge": queue,
    }


if __name__ == "__main__":
    if progress.get("batches"):
        raise RuntimeError("Use promote.py to extend a judged queue")
    save(stage="rebuilding_tiers")
    raw = list(rows())
    save("signals", before_dedupe=len(raw))
    pool = merge(defaultdict(list), raw)
    order(pool)
    stats = store_pool(pool)
    save(
        "pool",
        **stats,
        batch_size=BATCH,
        batches_needed=math.ceil(stats["to_judge"] / BATCH),
        stop_at=STOP,
        stage="tune_check",
    )
