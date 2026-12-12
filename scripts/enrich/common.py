"""Run from the repository root. All checkpoints and evidence stay in data/enrich."""

import hashlib
import json
import os
import subprocess
import sys
import threading
import time
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

D = Path("data/enrich")
D.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str((D / "vendor").resolve()))
NY = ZoneInfo("America/New_York")
INPUT = "data/discovery/candidates_20261212.jsonl"
REV = "5a3d2b092c8b9ec26004bbfefaeb8d9046477d1f"
AGENT = "FindingJapanNYC"
UA = AGENT + "/1.0 (+https://github.com/KorehaAya/finding-japan-nyc)"
STATE = D / "progress.json"
LOCK = threading.RLock()


def load(path):
    return json.loads(path.read_text(encoding="utf8"))


def write(path, data, lines=False):
    tmp = path.with_suffix(path.suffix + ".tmp")
    text = (
        "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in data)
        if lines
        else json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    )
    tmp.write_text(text, encoding="utf8")
    for i in range(6):
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            if i == 5:
                raise
            time.sleep(0.2)


def host(url):
    return (
        (urlsplit(url if "://" in url else "//" + url).hostname or "")
        .lower()
        .rstrip(".")
    )


def site(url):
    name = host(url)
    parts = name.split(".")
    n = 3 if name.endswith((".co.jp", ".go.jp", ".nyu.edu")) else 2
    return ".".join(parts[-n:])


def inputs():
    path = Path(INPUT)
    raw = (
        path.read_bytes()
        if path.exists()
        else subprocess.check_output(["git", "show", REV + ":" + INPUT])
    )
    raw = raw.replace(b"\r\n", b"\n")
    digest = hashlib.sha256(raw).hexdigest()
    places = [json.loads(line) for line in raw.splitlines()]
    rows = [
        {
            k: r[k]
            for k in (
                "id",
                "name",
                "website",
                "address",
                "borough",
                "category",
                "flags",
            )
        }
        for r in places
        if r.get("website")
    ]
    if len(rows) != len({r["id"] for r in rows}):
        raise ValueError("Duplicate candidate ID")
    return rows, len(places), digest, REV if not path.exists() else "local"


def initialize():
    rows, count, digest, revision = inputs()
    if STATE.exists():
        if load(STATE)["input_sha256"] != digest or load(D / "input.json") != rows:
            raise ValueError(
                "The input changed. Archive this run before starting another."
            )
        return
    write(D / "input.json", rows)
    now = datetime.now(NY)
    write(
        STATE,
        {
            "stage": "crawl",
            "started": now.isoformat(),
            "date": now.date().isoformat(),
            "input_file": INPUT,
            "input_revision": revision,
            "input_sha256": digest,
            "total": count,
            "websites": len(rows),
            "sites": len({site(r["website"]) for r in rows}),
            "completed": {},
            "next_step": "Run crawl.py",
        },
    )
    print(count, "candidates,", len(rows), "websites")


def checkpoint(**fields):
    with LOCK:
        data = load(STATE)
        data.update(fields)
        data["updated"] = datetime.now(NY).isoformat()
        write(STATE, data)


if __name__ == "__main__":
    initialize()
