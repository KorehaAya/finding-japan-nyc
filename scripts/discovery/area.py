import json
import xml.etree.ElementTree as ET
from pathlib import Path

import duckdb
import requests

if not __debug__:
    raise RuntimeError("Run with Python assertions enabled for review validation")
D = Path("data/discovery")
state = D / "progress.json"
progress = (
    json.loads(state.read_text()) if state.exists() else {"finished": [], "batches": []}
)


def save(step=None, **info):
    progress.update(info)
    if step and step not in progress["finished"]:
        progress["finished"].append(step)
    tmp = state.with_suffix(".tmp")
    tmp.write_text(json.dumps(progress, indent=2))
    tmp.replace(state)
    print(step or "checkpoint", info, flush=True)


def fetch(url, **kw):
    r = requests.get(url, timeout=100, **kw)
    r.raise_for_status()
    return r


if __name__ == "__main__":
    bucket = "overturemaps-us-west-2"
    listing = ET.fromstring(
        fetch(
            f"https://{bucket}.s3.us-west-2.amazonaws.com/",
            params={"list-type": 2, "prefix": "release/", "delimiter": "/"},
        ).content
    )
    latest = max(
        p.text.split("/")[1] for p in listing.findall(".//{*}CommonPrefixes/{*}Prefix")
    )
    release = progress.get("release", latest)
    save(release=release, stage="area")
    geo = D / "boroughs.geojson"
    if not geo.exists():
        geo.write_bytes(
            fetch("https://data.cityofnewyork.us/resource/gthc-hcne.geojson").content
        )
    db = duckdb.connect()
    db.execute(
        "INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs; SET threads=10"
    )
    db.execute(f"""create temp table borders as select boroname borough,
        geom::GEOMETRY poly from ST_Read('{geo.as_posix()}')""")
    path = f"s3://{bucket}/release/{release}/theme=places/type=place/*.parquet"
    if not (D / "box.parquet").exists():
        db.execute(f"""copy (select id, names, brand, websites, socials, phones, addresses,
          sources, operating_status, confidence, basic_category, taxonomy,
          ST_X(geometry) lng, ST_Y(geometry) lat, NULL::date date_closed, NULL::date date_refreshed
          from read_parquet('{path}') where bbox.xmin between -74.06 and -73.69
          and bbox.ymin between 40.53 and 40.89)
          to 'data/discovery/box.tmp' (format parquet)""")
        (D / "box.tmp").replace(D / "box.parquet")
    save(
        "bbox",
        bbox=db.execute("select count(*) from 'data/discovery/box.parquet'").fetchall()[
            0
        ][0],
    )
    db.execute("""copy (select p.*, borough from 'data/discovery/box.parquet' p
        join borders on ST_Intersects(poly, ST_Point(lng, lat))
        where borough in ('Manhattan','Brooklyn','Queens'))
        to 'data/discovery/area.parquet' (format parquet)""")
    counts = dict(
        db.execute(
            "select borough,count(*) from 'data/discovery/area.parquet' group by 1"
        ).fetchall()
    )
    assert len(counts) == 3
    save("area", area=sum(counts.values()), boroughs=counts, stage="brands")
