# Official hours and events

Run from the repository root with Python 3.11 or newer. The December input is `data/discovery/candidates_20261212.jsonl`. This branch started before that file landed on main. When absent, the loader reads it directly from discovery commit `5a3d2b0`. If that object is missing in a fresh clone, fetch it with `git fetch origin refs/pull/3/head`.

## Verify the committed handoff offline

```sh
python -m pip install -r scripts/enrich/requirements.txt
python -B -m unittest discover -s scripts/enrich
python -B scripts/enrich/validate.py --as-of 2026-12-12T17:10:00-05:00
```

The timestamp is for historical replay. Omit `--as-of` for a live check that rejects past events. The JSONL files are the durable record of manual decisions. A fresh checkout can validate them against the input. The optional evidence audit also needs the original local cache.

## Resume from progress.json

Read `data/enrich/progress.json` first. It records the input hash, date, stage, completed sites, counts and next step. Keep the same workspace and run one crawler process at a time. Do not repeat a finished run. All scratch files, policy snapshots and page text are local to `data/enrich/`. Archive them separately before a different monthly run.

1. Run `python -B scripts/enrich/common.py` to initialize or confirm the input. It preserves the original place IDs and website values. The four calendar seeds are present in this input.
2. Run `python -B scripts/enrich/crawl.py` for the first three requests per site. It resumes unfinished sites. Each worker groups hosts under the same site, consults robots policies per origin, waits at least 1.1 seconds and honors longer published delays. A missing policy (404 or 410) allows a request. Other policy failures stop access. Every page attempt counts toward five, including redirects. Only robots lookups are separate. No automated login or external redirect is followed.
3. Use `python -B scripts/enrich/evidence.py example.org` to review saved page indices, candidate addresses and possible hours or dates. Replace the example domain with a site key. Inspect the full page text and structured data under `sites/` before deciding. Prefer branch directories and event calendars. To spend the remaining budget, select official URLs with `crawl.py --limit 5 --domain example.org --url https://example.org/visit`. A local `--plan filename.json` can supply a mapping of domains to ordered URL lists. Checkpointed requests are never repeated. The December follow-ups used `plan.json`, `extra.json`, `classes.json` and `contacts.json`.
4. Review explicit hours and closures in the ignored UTF-8 file `data/enrich/review.txt`. Each line has seven pipe-separated fields, as shown below. Run `python -B scripts/enrich/review.py` to export. This step replaces the hours file, so keep the accumulated review file intact. A readable site with no selected hours becomes `not_listed`. Missing or unusable pages become `fetch_failed`.
5. Transcribe qualifying events into the dated events JSONL using the fields in the task. The `save_events` helper in `review.py` sorts a list of reviewed records and checkpoints its count. Verify dates, local offsets, venues, Japanese relevance and source links manually. Use a separate occurrence per advertised start time. Avoid assuming that a booking window establishes a class time. No event is automatically published.
6. Run `python -B scripts/enrich/validate.py --audit` and `python -B scripts/enrich/report.py` locally. The audit checks saved quotes, official source links, requests, spacing and robots permissions without network access. The report includes a seeded sample for review. Refresh the calendar notes for each month.

## Hours review fields

```text
input index|page index|start phrase|end before|weekly schedule|confidence|notes
```

Both indices start at zero. The start phrase must occur in whitespace-normalized source text. To disambiguate identical hours use `branch name >> start phrase`. An empty end field selects the start phrase alone. The export rejects missing anchors and quotes over 300 characters.

Weekly schedules start Monday. For example, `1*- 4*10-18 2*1130-14,17-21` represents a Monday closure, four 10 am–6 pm days, then split weekend service. Midnight at the end of the day is `00:00`. Use `?` for missing days, conflicts or irregular schedules and `closed` for a quoted closure or move. Only assign 0.8 or higher to clear, exact-location hours. Claimed-shop changes still require review.
