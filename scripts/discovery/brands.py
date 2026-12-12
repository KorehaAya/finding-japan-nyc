import json
import re
import time

import duckdb
from area import D, fetch, progress, save

assert "area" in progress["finished"]
ids = sorted(
    q
    for (q,) in duckdb.execute("""
    select distinct brand.wikidata from 'data/discovery/area.parquet'
""").fetchall()
    if q and re.fullmatch("Q[0-9]+", q)
)
cache = D / "jp_brands.json"
checked = json.loads(cache.read_text()) if cache.exists() else {}
pending = [q for q in ids if q not in checked]
for i in range(0, len(pending), 80):
    group = pending[i : i + 80]
    query = """SELECT DISTINCT ?brand WHERE {{
      VALUES ?brand {{ {} }}
      {{ ?brand wdt:P495 wd:Q17 }} UNION {{ ?brand wdt:P159/wdt:P17 wd:Q17 }}
      UNION {{ ?brand wdt:P159 wd:Q17 }}
    }}""".format(" ".join("wd:" + q for q in group))
    for retry in range(4):
        try:
            response = fetch(
                "https://query.wikidata.org/sparql",
                params={"format": "json", "query": query},
                headers={
                    "User-Agent": "FindingJapanNYC/1.0 (https://github.com/KorehaAya/finding-japan-nyc)"
                },
            )
            matches = {
                r["brand"]["value"].split("/")[-1]
                for r in response.json()["results"]["bindings"]
            }
            break
        except Exception:
            if retry == 3:
                raise
            time.sleep(5 * (retry + 1))
    checked.update({q: q in matches for q in group})
    tmp = cache.with_suffix(".tmp")
    tmp.write_text(json.dumps(checked, indent=2))
    tmp.replace(cache)
    save(checked=len(checked), brand_total=len(ids))
    time.sleep(1)
save("brands", japanese_brands=sum(checked[q] for q in ids), stage="pool")
