# Codex task: first-wave place discovery from open data

Branch: `codex/discovery-import` · one PR · owner of review: Claude · approver: Aya

Read first: `AGENTS.md`, `docs/PLAN.md` §7 (content pipeline), `docs/PRD.md` "Places in v1".

## Goal

Find every real Japanese attraction in **Manhattan, Brooklyn and Queens** in open data, judge each candidate, and hand Claude one file to import into the review queue. Recall matters more than precision: Aya reviews everything, so a wrong "maybe" costs seconds, a missed shop costs trust.

In scope: Japanese shops (grocery, stationery, books/manga, anime/games, home goods), Japanese-brand chains, tea, sweets, bakeries, cultural spots (cultural centers, museums, gardens, galleries).
Out of scope: ordinary restaurants (ramen, sushi, izakaya, etc.).

## Rules

- Do not touch `supabase/`. Do not use or ask for server keys. No database writes.
- Never scrape Instagram or Google. Websites: at most one GET of the homepage per place, only in step 4c, with a 1 s delay.
- Code in `scripts/discovery/`. Data files in `data/discovery/` (gitignored, except `known_places.csv` and `rubric.md`). Commit code and rubric only.
- Keep the Apache-2.0 / CDLA notice: add `data/discovery/NOTICE.md` naming Overture Maps and Foursquare OS Places.
- Runs on Aya's machine (needs internet). Must be **resumable**: a `progress.json` records finished steps and batches.

## Steps

### 1. Pull the area (script, DuckDB)
- Overture Places, latest release (GeoParquet on S3/Azure). Filter by bounding box, then by the three borough polygons (Overture divisions or NYC Open Data borough boundaries).
- Foursquare OS Places is optional (it now needs a free registration and token; Overture already contains part of it). Skip unless Aya has a token.
- Keep: id, source, names, categories, brand (incl. Wikidata id), websites, socials, phones, address, lat/lng, confidence, and Foursquare `date_refreshed`/`date_closed` when present.

### 2. Build the pool (script) — flags rank, they never drop
A place enters the pool if **any** is true:
1. Category in the relevant set (grocery/convenience, stationery, bookstore, comics, toys/games, home goods, gift, bakery, dessert, tea/coffee, garden, museum, gallery, cultural center).
2. Inside a Japanese-cluster area (start with East Village around St Marks Pl and Midtown East around E 41st–45th St; add more if the data shows clusters).
3. Name keyword hit (list in `scripts/discovery/keywords.txt`) or kana/kanji in the name.
4. Brand matches a Wikidata brand whose country of origin (P495) or HQ country is Japan (SPARQL, cache the result in `data/discovery/jp_brands.json`).
5. Website on `.jp`, or keyword in website domain or Instagram handle.
6. Restaurant category **with** another signal above (send to judging, never auto-keep or auto-drop).

Rows with `date_closed`: keep, set `closed_flag`. Rows refreshed > 2 years ago: keep, set `stale_flag`.
Dedupe: same normalized name within 50 m → one row, keep both source ids.
Write `data/discovery/pool.jsonl` with all flags and a `priority` score (more signals → higher).

### 3. Calibrate before judging
- `data/discovery/known_places.csv` (Aya provides, 20–30 rows, column `split` = tune | test).
- Make `calibration.jsonl`: the **tune** rows found in the pool + 10 clear negatives (e.g. a US pharmacy, a Korean bakery, a Japanese-named nail salon that is not a cultural spot).
- At the start of **every** Codex session, judge the calibration set first. Need ≥ 90% agreement with the expected answers, else stop and report.

### 4. Judge (Codex itself, batches of 100, highest priority first)
a. Use only `data/discovery/rubric.md` (write it in this PR: what counts, what doesn't, the 10 categories, edge cases, 6–10 worked examples). Same rubric text every batch.
b. Output one line per input row to `data/discovery/judged/batch_XXXX.jsonl`:
```json
{"id": "...", "is_japanese_attraction": true, "category": "stationery", "confidence": 0.85, "reason": "≤ 20 words", "why_go_draft": "≤ 15 words or null"}
```
`category` ∈ grocery, stationery, books_manga, anime_games, home_goods, japanese_brand, bakery_sweets, cafe_tea, culture_spot, other.
c. Confidence 0.5–0.8 only: fetch the official homepage title + meta description once, re-judge.
d. After each batch run `validate.py`: every input id has exactly one output, JSON schema and enums valid. Re-run failed rows only.

### 5. Report and hand off
- `data/discovery/candidates_YYYYMMDD.jsonl`: rows with `is_japanese_attraction = true` or confidence ≥ 0.3, plus source ids, name, address, lat/lng, website, Instagram, flags.
- `data/discovery/report.md`:
  - counts per stage (area → pool → judged → candidates), per category, per borough;
  - recall on the **test** rows of `known_places.csv` (target 100%; list every miss and why);
  - 200 random pool rows judged "no": Codex re-checks them; report how many flip to "yes" (miss estimate);
  - 50 random "yes" rows for Aya to spot-check (just list them).
- Open the PR with code + rubric + report (no large data files). Tell Aya where the candidates file is. Claude imports it, matches Google `place_id` (IDs-only, free) and fills the review queue.

## Later runs (top-ups)
Same scripts on a newer Overture release: only rows that are new or changed since the last `pool.jsonl` go through steps 3–5. Every miss Aya finds becomes a new keyword, brand or cluster.
