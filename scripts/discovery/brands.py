"""Cache Wikidata Japan IDs and names, including retailers with no local brand ID."""

import json
import re
import time
from collections import defaultdict

import duckdb
import requests
from area import D, fetch, progress, save

CACHE = D / "jp_brands.json"
# Same country test for both the local IDs and the wider brand directory.
JAPAN = """
    OPTIONAL { ?brand wdt:P159 ?hq . ?hq wdt:P17 ?country . }
    OPTIONAL { ?brand wdt:P495 ?origin . }
    FILTER(?country = wd:Q17 || ?origin = wd:Q17)
"""
# Direct brand, clothing brand, retail, bookstore, convenience, supermarket,
# department store and restaurant chain classes, plus the retail industry.
RETAIL = """
    { VALUES ?type { wd:Q431289 wd:Q133459332 wd:Q507619 wd:Q42414514
                     wd:Q76213979 wd:Q18043413 wd:Q2549179 wd:Q18534542 }
      ?brand wdt:P31 ?type }
    UNION { ?brand wdt:P452 wd:Q126793 }
"""


def query(sparql):
    for retry in range(2):
        try:
            response = fetch(
                "https://query.wikidata.org/sparql",
                params={"format": "json", "query": sparql},
                headers={
                    "User-Agent": "FindingJapanNYC/1.0 (https://github.com/KorehaAya/finding-japan-nyc)"
                },
            )
            return response.json()["results"]["bindings"]
        except requests.RequestException as error:
            print(type(error).__name__, "attempt", retry + 1, flush=True)
            if retry == 1:
                raise
            time.sleep(5 * (retry + 1))


def persist(data):
    tmp = CACHE.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, sort_keys=True), encoding="utf8")
    tmp.replace(CACHE)


def values(ids):
    return "VALUES ?brand { " + " ".join("wd:" + q for q in ids) + " }"


def enrich():
    assert "area" in progress["finished"]
    ids = sorted(
        q
        for (q,) in duckdb.execute(
            "select distinct brand.wikidata from 'data/discovery/area.parquet'"
        ).fetchall()
        if q and re.fullmatch("Q[0-9]+", q)
    )
    cache = json.loads(CACHE.read_text(encoding="utf8")) if CACHE.exists() else {}
    # Migrate the original QID -> bool cache without repeating its queries.
    checked = cache.get("checked", cache)
    pending = [q for q in ids if q not in checked]
    if not pending and "brands" in cache:
        print(len(cache["brands"]), "cached Japanese brands")
        return

    def japan_ids(selector):
        results = query(
            "SELECT DISTINCT ?brand WHERE { { SELECT DISTINCT ?brand WHERE { "
            + selector
            + " } } "
            + JAPAN
            + " }"
        )
        # Some entities give the country itself as headquarters.
        direct = query(
            "SELECT DISTINCT ?brand WHERE { { "
            + selector
            + " } ?brand wdt:P159 wd:Q17 }"
        )
        return {r["brand"]["value"].split("/")[-1] for r in results + direct}

    for i in range(0, len(pending), 80):
        group = pending[i : i + 80]
        matches = japan_ids(values(group))
        checked.update({q: q in matches for q in group})
        persist({"checked": checked})
        save(checked=len(checked), brand_total=len(ids))
        time.sleep(1)

    local = [q for q in ids if checked[q]]
    assert all(re.fullmatch("Q[0-9]+", q) for q in local)
    directory = sorted(japan_ids(RETAIL) | set(local))
    print(len(directory), "Japanese brand IDs", flush=True)
    names = defaultdict(lambda: {"labels": set(), "aliases": set()})
    for i in range(0, len(directory), 80):
        group = directory[i : i + 80]
        results = query(
            """
          SELECT DISTINCT ?brand ?predicate ?name WHERE { """
            + values(group)
            + """
            VALUES ?predicate { rdfs:label skos:altLabel }
            ?brand ?predicate ?name .
            FILTER(LANG(?name) IN ("en","ja"))
          }"""
        )
        print(i + len(group), "checked", len(results), "names", flush=True)
        for binding in results:
            qid = binding["brand"]["value"].split("/")[-1]
            key = (
                "aliases"
                if binding["predicate"]["value"].endswith("altLabel")
                else "labels"
            )
            names[qid][key].add(binding["name"]["value"])
        time.sleep(1)
    assert names and all(checked.get(q, True) for q in names)
    brands = {
        q: {k: sorted(v) for k, v in record.items()} for q, record in names.items()
    }
    persist({"checked": checked, "brands": brands})
    save(
        "brands",
        checked=len(checked),
        brand_total=len(ids),
        japanese_brands=len(brands.keys() | set(local)),
        local_japanese_ids=len(local),
        brand_names=sum(len(v) for b in brands.values() for v in b.values()),
        stage="brand_delta" if progress.get("batches") else "pool",
        next_step="Match cached brand names and IDs",
    )


if __name__ == "__main__":
    enrich()
