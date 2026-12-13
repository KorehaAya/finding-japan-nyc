# Codex task: hours and events from official sites (monthly)

Branch: `codex/enrich-YYYYMM` · one PR per run · reviewer: Claude · approver: Aya

Read first: `AGENTS.md`, `docs/PRD.md` §8 data rules, `docs/PLAN.md` §7.

## Goal

For every place we know, read its **official website** and extract (1) opening hours and (2) upcoming Japanese-related events. Every value keeps its source URL and the date it was checked. Never guess: if a page doesn't state it, record that it isn't listed.

Input this run: `data/discovery/candidates_20261212.jsonl` (rows with a website). Later runs: an export of approved shops that Claude provides in `data/enrich/shops_YYYYMMDD.jsonl`.

## Rules

- Official websites only. No Instagram, Facebook, Google, Yelp or any page behind a login.
- Respect `robots.txt`. At most 1 request per second per host and at most 5 pages per site (home + likely pages: about, access, location, hours, contact, store, events, calendar). User-Agent names the project and a contact link to the repo.
- A headless browser (Playwright) is allowed only for sites whose content needs JavaScript.
- Summaries in your own words, ≤ 40 words. Never copy long text from a site.
- Do not touch `supabase/` or app code. Code in `scripts/enrich/`, outputs in `data/enrich/`.
- Resumable: `data/enrich/progress.json`.

## 1. Hours → `data/enrich/hours_YYYYMMDD.jsonl`

One line per place:
```json
{"source": "overture", "source_id": "...", "website": "...",
 "status": "found | not_listed | fetch_failed | closed_notice",
 "hours_text": "verbatim hours text, ≤ 300 chars",
 "weekly": {"mon": [["10:00","20:00"]], "tue": [], "...": []},
 "notes": "e.g. closed on holidays, last order",
 "source_url": "page where the hours were found",
 "checked_at": "YYYY-MM-DD", "confidence": 0.0}
```
- `weekly` uses 24 h local time; `[]` = closed that day; `null` if the text can't be parsed reliably.
- `closed_notice`: the site says the place closed or moved → also put the quote (≤ 20 words) in `notes`.
- Confidence ≥ 0.8 only when the hours are stated clearly on the official site for this exact location (watch multi-branch chains: match the branch address).

**Publishing rule (DECISIONS 2026-12-12):** confidence ≥ 0.8 goes live automatically, shown as "Hours per official site · checked <date>". Lower confidence, `closed_notice` and changed hours on a claimed shop go to Aya's review queue.

## 2. Events → `data/enrich/events_YYYYMMDD.jsonl`

Sources: event or calendar pages found on the places' official sites, plus these seeds: Japan Society, The Noguchi Museum, Japan Village (Industry City), Brooklyn Botanic Garden (Japanese-related programs only).
Only events starting in the next 90 days and clearly related to Japanese culture.
```json
{"title": "...", "starts_at": "ISO 8601 with -05:00/-04:00", "ends_at": "... or null",
 "venue_name": "...", "address": "...", "source_id": "matching place id or null",
 "summary": "own words, ≤ 40 words", "why_go_draft": "≤ 15 words",
 "event_type": "tea_ceremony | workshop | class | exhibition | matsuri | market | performance | film | talk | food_tasting | seasonal | family | fireworks | other",
 "icon": "fireworks | torii | market | other", "price": "free / $X / null",
 "url": "event page", "checked_at": "YYYY-MM-DD", "confidence": 0.0}
```
`event_type` = the main activity, rules in `docs/design/icon-taxonomy.md` (Events): a workshop makes an object, a class teaches a skill, a talk centers on a speaker; use `other` only when none fits.
All events go to Aya's review queue (a wrong event sends people out for nothing).

## 3. Validate and report

- `validate.py`: every input place has exactly one hours line; JSON schema and enums valid; dates parse; no event in the past.
- `data/enrich/report.md`: counts per status, hours found rate, events per source, sites skipped by robots.txt, and **30 random "found" hours** listed with their source URL so Aya can spot-check.
- Open a PR with code, report and the two output files (they are small). Claude imports them.
