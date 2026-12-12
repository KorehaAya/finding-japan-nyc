"""Queue selection, independent of tune labels. A null tier is audit-only."""

import re
import unicodedata

LIMIT = 3000
BATCH = 100
STOP = 10000
# Radius in metres, centred on the St Marks/E 9th block, E 43rd, and Japan Village.
CLUSTERS = {
    "East Village": (40.7293, -73.9885, 300),
    "Midtown East": (40.7531, -73.9784, 300),
    "Industry City": (40.6561, -74.00643, 300),
}
JAPANESE = {"sushi_restaurant", "ramen_restaurant", "sake_bar", "karate_club"}
DIRECT = (
    "brand",
    "name",
    "script",
    "jp_domain",
    "domain_keyword",
    "instagram_keyword",
    "japanese_category",
)
COFFEE = {"coffee_shop", "coffee_roastery", "cafe", "coffee_and_tea_supplies"}

# Longest mora first. Small tsu can double a consonant, syllabic n can end a word.
MORA = re.compile(
    r"(?:[kgszntdbhpmr]y|sh|ch|j)[auo]|shi|chi|tsu|fu|"
    r"[kgsztdnhbpmr]?[aiueo]|y[auo]|w[ao]|n|([kstp])(?=\1)"
)
ENGLISH = {
    "a",
    "an",
    "and",
    "at",
    "by",
    "for",
    "in",
    "of",
    "on",
    "the",
    "to",
    "with",
    "from",
    "or",
    "new",
    "york",
    "ny",
    "nyc",
    "city",
    "brooklyn",
    "queens",
    "manhattan",
    "east",
    "west",
    "south",
    "north",
    "upper",
    "lower",
    "park",
    "village",
    "square",
    "street",
    "avenue",
    "central",
    "green",
    "red",
    "blue",
    "black",
    "white",
    "gold",
    "golden",
    "best",
    "big",
    "little",
    "good",
    "great",
    "happy",
    "love",
    "one",
    "two",
    "house",
    "home",
    "cafe",
    "shop",
    "boutique",
    "market",
    "mart",
    "supermarket",
    "center",
    "studio",
    "company",
    "co",
    "inc",
    "corp",
    "ltd",
    "llc",
    "store",
    "grocery",
    "food",
    "foods",
    "deli",
    "mini",
    "super",
    "fresh",
    "farm",
    "farmers",
    "fruit",
    "family",
    "organic",
    "natural",
    "kitchen",
    "bakery",
    "bake",
    "cakes",
    "cake",
    "candy",
    "sweet",
    "sweets",
    "cream",
    "ice",
    "coffee",
    "tea",
    "bubble",
    "bread",
    "bagel",
    "bagels",
    "donut",
    "donuts",
    "juice",
    "bar",
    "pizza",
    "restaurant",
    "grill",
    "garden",
    "gardens",
    "art",
    "gallery",
    "fine",
    "museum",
    "gifts",
    "gift",
    "books",
    "book",
    "toys",
    "games",
    "design",
    "furniture",
    "supply",
    "flower",
    "flowers",
    "beauty",
    "fashion",
    "music",
    "world",
    "club",
    "international",
    "usa",
    "american",
    "king",
    "queen",
    "go",
    "day",
}


def romaji_score(name):
    """Score the strongest distinctive word, penalizing common English context."""
    text = unicodedata.normalize("NFKD", name.casefold())
    words = re.findall(
        "[a-z]+", "".join(c for c in text if not unicodedata.combining(c))
    )
    best = 0
    for word in words:
        if word in ENGLISH or len(word) < 3:
            continue
        chunks = list(MORA.finditer(word))
        if not chunks:
            continue
        gaps = len(word) - sum(len(m[0]) for m in chunks)
        vowels = len(re.findall("[aeiou]", word))
        score = 4 * min(5, vowels) - 9 * gaps
        if not gaps and vowels >= 2:
            score += 18
        score += 5 * sum(
            m[0]
            in {
                "ka",
                "ki",
                "shi",
                "tsu",
                "ya",
                "do",
                "ko",
                "mi",
                "ta",
                "na",
                "no",
                "ku",
            }
            for m in chunks
        )
        score += 6 * len(re.findall("shi|tsu|chi|kyo|ryu|ten", word))
        if word.endswith(("ya", "do", "an", "tei")):
            score += 12
        best = max(best, score)
    return best - 2 * sum(w in ENGLISH for w in words)


def assign(row):
    flags = row["flags"]
    direct = any(flags[k] for k in DIRECT)
    # A second relevant category (e.g. tea_room) qualifies independently.
    flags["category"] = flags["noncoffee_category"] or (
        flags["coffee"] and (direct or flags["cluster"])
    )
    if direct:
        tier = 1
    elif flags["category"]:
        tier = 2 if flags["cluster"] else 3
    else:
        tier = None
    row["tier"] = tier
    row["romaji_score"] = romaji_score(row["name"]) if tier == 3 else None
    row["priority"] = sum(
        flags[k] for k in (*DIRECT, "brand_keyword", "category", "cluster")
    )


def order(pool):
    for row in pool:
        assign(row)
    pool.sort(
        key=lambda r: (
            r["tier"] or 4,
            -(r["romaji_score"] or 0),
            -r["priority"],
            r["id"],
        )
    )
    position = 0
    for row in pool:
        tier = row["tier"]
        if tier == 3:
            position += 1
        row["tier3_rank"] = position if tier == 3 else None
        row["to_judge"] = tier in (1, 2) or (tier == 3 and position <= LIMIT)
