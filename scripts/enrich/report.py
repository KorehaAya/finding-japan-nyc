"""Generate the review sample and coverage metrics from validated local files."""

import random
from collections import Counter
from datetime import datetime, timedelta

from common import NY, STATE, D, checkpoint, load, site
from validate import validate

SEEDS = {
    "japansociety.org": "Japan Society",
    "noguchi.org": "The Noguchi Museum",
    "japanvillage.com": "Japan Village",
    "bbg.org": "Brooklyn Botanic Garden",
}


def ratio(n, total):
    return f"{n}/{total} ({n / total:.1%})" if total else "n/a"


def main():
    state = load(STATE)
    now = datetime.now(NY)
    rows, hours, events = validate(now, True)
    by_id = {r["id"]: r for r in rows}
    domains = {site(r["website"]) for r in rows}
    checked = {site(r["website"]) for r in hours if r["status"] != "fetch_failed"}
    found = [r for r in hours if r["status"] == "found"]
    auto = sum(r["confidence"] >= 0.8 for r in found)
    weeks = sum(r["weekly"] is not None for r in found)
    published = Counter(r["status"] for r in hours)
    sources = Counter(site(e["url"]) for e in events)
    caches = {d: load(D / "sites" / (d + ".json")) for d in sorted(domains)}
    audit = load(STATE)["audit"]
    day = datetime.fromisoformat(state["date"]).date()
    snapshot = state["input_revision"]
    source = (
        "The working tree"
        if snapshot == "local"
        else f"[Discovery snapshot {snapshot[:7]}](https://github.com/KorehaAya/finding-japan-nyc/blob/{snapshot}/{state['input_file']})"
    )
    sample_seed = int(day.strftime("%Y%m%d"))
    output = [
        f"# Official website enrichment · {day}",
        "",
        f"**Hours found for {ratio(len(found), len(rows))} website candidates.** Among candidates with readable official pages, the rate was {ratio(len(found), len(rows) - published['fetch_failed'])}. {weeks} schedules have complete weekly times.",
        "",
        f"{auto} schedules meet the 0.8 confidence threshold before the claimed-shop check. Route the other {len(found) - auto} schedules, {published['closed_notice']} closure or relocation notices, changes on claimed shops and all {len(events)} event occurrences to Aya for review.",
        "",
        "## Coverage",
        "",
        f"{source} supplied {state['total']} candidates. {state['total'] - len(rows)} without a website were excluded.",
        "",
        "| Hours status | Candidates |",
        "| --- | ---: |",
        *[
            f"| \x60{k}\x60 | {published[k]} |"
            for k in ("found", "not_listed", "fetch_failed", "closed_notice")
        ],
        "",
        f"The run obtained readable official pages for {ratio(len(checked), len(domains))} sites. A site can cover several branches. Each candidate retains its own Overture ID. No branch inherited times from a different address.",
        "",
        "A found record can be partial. Unspecified days, conflicting schedules and irregular exceptions can leave the weekly field null. An empty day means explicitly closed. Hours quotes preserve the site's wording with layout whitespace collapsed.",
        "",
        "Missing listings refer only to the pages checked. Failed fetches include missing or restrictive robots policies, blocked requests, empty or JavaScript-only pages, unrelated content and third-party links. No logins, third-party listings or browser rendering were used.",
        "",
        "## Closure and relocation notices",
        "",
    ]
    for r in hours:
        if r["status"] == "closed_notice":
            place = by_id[r["source_id"]]
            output.append(
                f"- [{place['name']}]({r['source_url']}) at {place['address']['freeform']} — {r['notes']}"
            )
    output.extend(
        [
            "",
            "## Upcoming Japanese cultural events",
            "",
            f"{len(events)} occurrences start within 90 days of the check, through {day + timedelta(days=90)} in New York. Events appeared on {ratio(len(sources), len(domains))} sites overall and {ratio(len(sources), len(checked))} readable sites. {ratio(len(set(sources) & set(SEEDS)), len(SEEDS))} seed sites yielded dated events.",
            "",
            "| Official source | Occurrences |",
            "| --- | ---: |",
        ]
    )
    for d in [*SEEDS, *sorted(set(sources) - set(SEEDS))]:
        output.append(f"| {SEEDS.get(d, d)} | {sources[d]} |")
    output.extend(
        [
            "",
            *(
                [
                    "- Japan Society explicitly lists its free evening on January 8. Brooklyn Botanic Garden lists two kokedama sessions on December 19. The garden address is an entrance, with the classroom to be confirmed. No individual garden attraction ID was assigned.",
                    "- The [Japan Village calendar](https://www.japanvillage.com/eventscalendar) gives Monday tea ceremony availability without dated session starts. The Noguchi Museum returned HTTP 403. Neither yielded a confirmed occurrence.",
                    "- Verify the room and registration for JAA classes. Its listings show the association address without specifying a classroom. Setsugekka lists Tuesday, December 15 without a year on the detail page. Check the date before publication.",
                    "- The [OrigamiUSA listing](https://origamiusa.org/calendar-event/folding-sunday-12) gives a city without a street address. It was omitted. Other exclusions include exhibitions already underway, listings without start times and programs outside NYC.",
                ]
                if state["date"] == "2026-12-12"
                else []
            ),
            "- Some event links come from a dated official calendar without an additional detail-page request. Review availability and any taxes before publication.",
            "",
            "## Crawl limits and skipped sites",
            "",
            f"The offline audit checked {audit['pages']} content requests across {audit['sites']} site groups. The maximum was {max(len(c['pages']) for c in caches.values())} per site, counting redirects and failures. The minimum interval within a site was {audit['minimum_spacing']:.2f} seconds, including robots requests.",
            "",
        ]
    )
    for reason, label in [
        ("robots disallow", "Robots rules disallowed a requested URL"),
        ("robots unavailable", "The robots policy could not be verified"),
    ]:
        skipped = [d for d, c in caches.items() if reason in c["skips"].values()]
        output.extend(
            [
                f"### {label} on {len(skipped)} sites",
                "",
                ", ".join(f"\x60{d}\x60" for d in skipped) or "None",
                "",
            ]
        )
    partial = [
        d
        for d, c in caches.items()
        if c["skips"] and any(p["result"] == "ok" for p in c["pages"])
    ]
    output.extend(
        [
            "A skipped path can coexist with a readable page. Partial access occurred on "
            + ", ".join(partial)
            + ".",
            "",
            "## Random hours sample for Aya",
            "",
            f"Uniform sample without replacement from all found rows, using seed {sample_seed}. Check the branch, hours and exceptions against the linked page.",
            "",
            "| Place and source | Candidate address | Hours as printed | Confidence |",
            "| --- | --- | --- | ---: |",
        ]
    )
    for r in random.Random(sample_seed).sample(found, min(30, len(found))):
        place = by_id[r["source_id"]]
        cells = [
            f"[{place['name']}]({r['source_url']})",
            place["address"]["freeform"],
            r["hours_text"],
            f"{r['confidence']:.2f}",
        ]
        output.append("| " + " | ".join(c.replace("|", r"\|") for c in cells) + " |")
    (D / "report.md").write_text("\n".join(output) + "\n", encoding="utf8")
    checkpoint(
        stage="reported",
        hours=dict(published),
        events=len(events),
        events_by_source=dict(sources),
        next_step="Check the staged paths, commit and open a draft PR",
    )
    print(output[2])


if __name__ == "__main__":
    main()
