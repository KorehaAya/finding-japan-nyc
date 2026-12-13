"""Turn reviewed selections into dated, evidence-backed records. See README.md."""

import json
from collections import Counter
from datetime import datetime

from common import STATE, D, checkpoint, load, site, write

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
UNRELATED = {
    "tachigallery.com",
    "taiyonyc.com",
    "tokyobikenyc.com",
    "tokyorebel.com",
    "osakanabk.com",
    "iseny.org",
    "pimpmynintendo.com",
    "hanamizukiny.com",
    "liverumi.us",
}


def visible(page):
    return " ".join(page.get("text", "").split())


def read_lines(path):
    return [json.loads(line) for line in path.read_text(encoding="utf8").splitlines()]


def schedule(spec):
    if spec == "?":
        return None

    def clock(raw):
        if len(raw) <= 2:
            raw = raw.zfill(2) + "00"
        return datetime.strptime(raw, "%H%M").strftime("%H:%M")

    week = []
    for group in spec.split():
        repeat, span = group.split("*")
        periods = (
            []
            if span == "-"
            else [[clock(t) for t in pair.split("-")] for pair in span.split(",")]
        )
        week.extend([periods] * int(repeat))
    if len(week) != 7:
        raise ValueError(spec)
    return dict(zip(DAYS, week))


def paths(day=None):
    stamp = (day or load(STATE)["date"]).replace("-", "")
    return [D / (name + "_" + stamp + ".jsonl") for name in ("hours", "events")]


def unavailable(cache):
    if cache.get("excluded"):
        return "No eligible official site at the supplied URL."
    reasons = sorted(set(cache["skips"].values()))
    results = sorted(
        {
            p["result"]
            for p in cache["pages"]
            if p["result"] not in ("301", "302", "303", "307", "308")
        }
    )
    return (
        "No readable official page ("
        + ", ".join(reasons + results or ["redirect or unsupported URL"])
        + ")."
    )


def extract(row, cache, choice, day):
    domain = site(row["website"])
    pages = cache["pages"]
    readable = [p for p in pages if p["result"] == "ok" and visible(p)]
    record = {
        "source": "overture",
        "source_id": row["id"],
        "website": row["website"],
        "status": "fetch_failed",
        "hours_text": None,
        "weekly": None,
        "notes": "",
        "source_url": None,
        "checked_at": day,
        "confidence": 0.0,
    }
    if domain in UNRELATED:
        record["notes"] = "This domain serves unrelated content or a placeholder."
    elif not readable:
        record["notes"] = unavailable(cache)
    else:
        page = readable[0]
        record.update(
            status="not_listed",
            source_url=page["url"],
            checked_at=page["date"],
            notes="No matching hours on the official pages checked.",
        )
        if choice:
            idx, start, end, spec, confidence, note = choice
            page = pages[int(idx)]
            if page not in readable:
                raise ValueError(page["url"])
            record.update(source_url=page["url"], checked_at=page["date"], notes=note)
            if start:
                text = visible(page)
                anchor, _, start = start.rpartition(" >> ")
                start_at = text.index(start, text.index(anchor))
                stop = (
                    text.index(end, start_at + len(start))
                    if end
                    else start_at + len(start)
                )
                quote = text[start_at:stop].strip()
                if spec == "closed":
                    record.update(
                        status="closed_notice", notes=f"“{quote}” {note}".strip()
                    )
                else:
                    record.update(
                        status="found", hours_text=quote, weekly=schedule(spec)
                    )
                record["confidence"] = float(confidence)
    return record


def export():
    state = load(STATE)
    rows = load(D / "input.json")
    caches = {
        d: load(D / "sites" / (d + ".json")) for d in {site(r["website"]) for r in rows}
    }
    choices = {}
    for line in (D / "review.txt").read_text(encoding="utf-8-sig").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        key, *fields = line.split("|")
        idx = int(key)
        if idx in choices or idx not in range(len(rows)) or len(fields) != 6:
            raise ValueError(line)
        choices[idx] = fields
    out = []
    errors = []
    for i, r in enumerate(rows):
        try:
            rec = extract(r, caches[site(r["website"])], choices.get(i), state["date"])
            if len(rec["hours_text"] or "") > 300:
                raise ValueError("quote too long")
            out.append(rec)
        except ValueError as exc:
            errors.append((i, str(exc), choices.get(i)))
    if errors:
        raise ValueError(errors)
    hpath, _epath = paths()
    write(hpath, out, lines=True)
    counts = dict(Counter(r["status"] for r in out))
    checkpoint(
        stage="review",
        hours=counts,
        review_file="data/enrich/review.txt",
        next_step="Review remaining evidence and events, then run validate.py --audit and report.py",
    )
    print(len(out), counts)


def save_events(events):
    # Events are individually transcribed. Keep the checked JSONL as the review ledger.
    events = sorted(events, key=lambda item: (item["starts_at"], item["title"]))
    write(paths()[1], events, lines=True)
    checkpoint(
        stage="events",
        events=len(events),
        next_step="Run validate.py --audit and report.py",
    )
    print(len(events), Counter(site(e["url"]) for e in events))


if __name__ == "__main__":
    export()
