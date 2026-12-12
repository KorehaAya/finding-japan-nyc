"""Offline validation of the handoff. --audit adds local evidence and request checks."""

import argparse
import itertools
import math
import re
from collections import Counter
from datetime import date, datetime, timedelta
from urllib.parse import urlsplit

from common import NY, STATE, D, checkpoint, host, inputs, load, site
from review import DAYS, paths, read_lines, visible

HOURS = {
    "source",
    "source_id",
    "website",
    "status",
    "hours_text",
    "weekly",
    "notes",
    "source_url",
    "checked_at",
    "confidence",
}
EVENTS = {
    "title",
    "starts_at",
    "ends_at",
    "venue_name",
    "address",
    "source_id",
    "summary",
    "why_go_draft",
    "icon",
    "price",
    "url",
    "checked_at",
    "confidence",
}
CLOCK = re.compile(r"(?:[01]\d|2[0-3]):[0-5]\d")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def nonempty(text):
    return isinstance(text, str) and bool(text.strip())


def url_ok(text):
    if not nonempty(text) or re.search(r"\s", text):
        return False
    bits = urlsplit(text)
    return (
        bits.scheme == "https"
        and bool(bits.hostname)
        and not bits.username
        and not bits.password
    )


def common(record, keys, day):
    require(set(record) == keys, "wrong fields")
    checked = date.fromisoformat(record["checked_at"])
    require(
        checked.isoformat() == record["checked_at"] and checked <= day, "bad check date"
    )
    c = record["confidence"]
    require(type(c) in (float, int) and math.isfinite(c) and 0 <= c <= 1, "confidence")
    return checked


def check_week(week):
    if week is None:
        return
    require(
        isinstance(week, dict) and set(week) == set(DAYS),
        "complete Monday–Sunday schedule required",
    )
    for spans in week.values():
        require(isinstance(spans, list), "invalid weekday")
        last = ""
        for pair in spans:
            require(
                isinstance(pair, list)
                and len(pair) == 2
                and all(isinstance(x, str) and CLOCK.fullmatch(x) for x in pair),
                "invalid local time",
            )
            opens, closes = pair
            require(
                last <= opens and (opens < closes or closes == "00:00"),
                "overlap or reversed interval",
            )
            last = closes if closes != "00:00" else "24:00"


def check_hours(record, row, day):
    common(record, HOURS, day)
    require(
        record["source"] == "overture"
        and record["website"] == row["website"]
        and record["source_id"] == row["id"],
        "wrong place",
    )
    status = record["status"]
    require(
        status in {"not_listed", "fetch_failed", "closed_notice", "found"},
        "invalid status",
    )
    require(isinstance(record["notes"], str), "notes")
    url = record["source_url"]
    if status == "fetch_failed":
        require(url is None, "unreadable site has a source page")
    else:
        require(url_ok(url) and site(url) == site(row["website"]), "wrong source URL")
    if status == "found":
        require(
            nonempty(record["hours_text"]) and len(record["hours_text"]) <= 300,
            "invalid hours quote",
        )
        check_week(record["weekly"])
        if record["confidence"] >= 0.8:
            require(
                record["weekly"] is not None and any(record["weekly"].values()),
                "missing publishable schedule",
            )
    else:
        require(
            record["hours_text"] is None and record["weekly"] is None,
            "unexpected hours",
        )
        require(nonempty(record["notes"]), "missing reason")
        if status == "closed_notice":
            quote = re.search("“([^”]+)”", record["notes"])
            require(
                quote and len(quote[1].split()) <= 20, "missing or long closure quote"
            )
        else:
            require(record["confidence"] == 0, "unverified hours have confidence")


def local_time(text):
    require(
        nonempty(text)
        and re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?-0[45]:00", text),
        "expected ISO time and NY offset",
    )
    value = datetime.fromisoformat(text)
    require(
        value.utcoffset() == value.astimezone(NY).utcoffset(),
        "offset differs from New York",
    )
    return value


def check_event(event, by_id, now):
    checked = common(event, EVENTS, now.date())
    for key, limit in (("summary", 40), ("why_go_draft", 15)):
        require(nonempty(event[key]) and len(event[key].split()) <= limit, key)
    for key in ("title", "venue_name", "address"):
        require(nonempty(event[key]), key)
    require(url_ok(event["url"]), "event URL")
    require(event["icon"] in {"fireworks", "torii", "market", "other"}, "icon")
    price = event["price"]
    require(
        price is None
        or price == "free"
        or nonempty(price)
        and re.fullmatch(r"\$\d+(?:\.\d{1,2})?", price),
        "price",
    )
    key = event["source_id"]
    if key is not None:
        require(
            key in by_id and site(by_id[key]["website"]) == site(event["url"]),
            "event source",
        )
    start = local_time(event["starts_at"])
    require(
        start > now and checked <= start.date() <= checked + timedelta(days=90),
        "event outside window",
    )
    if event["ends_at"] is not None:
        require(local_time(event["ends_at"]) > start, "end must follow start")


def audit(hours, events, rows, digest):
    from crawl import Site, clean, groups

    state = load(STATE)
    require(
        state["input_sha256"] == digest and load(D / "input.json") == rows,
        "input changed",
    )
    sites = groups()
    require(set(state["completed"]) == set(sites), "incomplete crawl")
    evidence = {}
    links = set()
    count = 0
    minimum = math.inf
    for domain, members in sites.items():
        runner = Site(domain, members)
        cache = runner.data
        pages = cache["pages"]
        log = cache["log"]
        require(
            len(pages) <= 5 and state["completed"][domain].get("pages") == len(pages),
            domain,
        )
        require(
            [r["url"] for r in log if not r["robots"]] == [p["url"] for p in pages],
            domain,
        )
        count += len(pages)
        for left, right in itertools.pairwise(log):
            delta = right["time"] - left["time"]
            require(delta >= 1, domain + " rate limit")
            minimum = min(minimum, delta)
        current_rules = cache["robots"]
        for p in pages:
            runner.rules.clear()
            cache["robots"] = cache.get("policy_history", {}).get(
                p["date"], current_rules
            )
            url = p["url"]
            require(clean(url, domain) == url and p["result"] != "interrupted", url)
            # Never allow validation to hit the network, even on a missing policy.
            runner.request = offline
            rules = runner.robot("https://" + host(url))
            require(rules is not None and rules.can_fetch(url, "FindingJapanNYC"), url)
            if p["result"] == "ok":
                evidence[url] = p
                links.update(p.get("links", {}))
    for r in hours:
        if r["status"] == "fetch_failed":
            continue
        page = evidence[r["source_url"]]
        require(r["checked_at"] == page["date"], "wrong source date")
        quote = r["hours_text"]
        if r["status"] == "closed_notice":
            quote = re.search("“([^”]+)”", r["notes"])[1]
        require(not quote or quote in visible(page), r["source_id"] + " quote mismatch")
    for e in events:
        require(
            e["url"] in evidence or e["url"] in links,
            "event page absent from saved pages and official links",
        )
    print(
        len(sites),
        "sites,",
        count,
        "content requests, minimum spacing",
        round(minimum, 3),
        "s",
    )
    return {"sites": len(sites), "pages": count, "minimum_spacing": round(minimum, 3)}


def offline(*args, **kwargs):
    raise ValueError("missing cached robots policy")


def validate(now, audit_cache=False):
    rows, _, digest, _ = inputs()
    by_id = {r["id"]: r for r in rows}
    run_date = load(STATE)["date"] if STATE.exists() else "2026-12-12"
    hours, events = map(read_lines, paths(run_date))
    require(
        Counter(r["source_id"] for r in hours) == Counter(by_id.keys()),
        "hours coverage or duplicate",
    )
    seen = set()
    for row in hours:
        try:
            check_hours(row, by_id[row["source_id"]], now.date())
            require(row["checked_at"] >= run_date, "wrong hours run date")
        except ValueError as exc:
            raise ValueError(row["source_id"]) from exc
    for e in events:
        check_event(e, by_id, now)
        require(e["checked_at"] == run_date, "wrong event run date")
        key = (e["title"], e["starts_at"], e["venue_name"])
        require(key not in seen, "duplicate event")
        seen.add(key)
    if audit_cache:
        stats = audit(hours, events, rows, digest)
        checkpoint(stage="validated", audit=stats, next_step="Run report.py")
    print(len(hours), "hours,", len(events), "events validated")
    return rows, hours, events


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--audit", action="store_true")
    parser.add_argument("--as-of", help="ISO time with offset for replaying a past run")
    args = parser.parse_args()
    now = local_time(args.as_of) if args.as_of else datetime.now(NY)
    validate(now, args.audit)
