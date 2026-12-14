# Status and handoff

Update this file at the end of every work session, so the next session (Aya, Claude or Codex) can start without re-reading the chat.

**Last updated:** 2026-12-14 · by Claude (final class deliverables assembled; roadmap progress)

### Walkthrough fixes · Codex · 2026-12-14

`codex/qa-fixes-1` addresses the [frontend walkthrough findings](testing/qa-20261213-claude.md). Home checks upcoming events within 3 km of the visitor or the Midtown fallback. If none qualify, it frames up to three closest events within 90 days. Manual pan and zoom still use the viewport. Tapping Use my location requests a fresh reading.

Shop and event sheets link to Google Maps by place name and address. Go uses the same destination, falling back to coordinates without an address. Missing hours link to Google Maps and to the official site when available. Both sample seals now show March 27, 2026.

Build, lint, typecheck, icon checks and all 31 tests passed. Chrome checks covered 320–1280 px, the QA coordinates, a location outside the radius, recentering, denied location, empty results, grouped pins and the generated Maps URLs. The [402 × 874 comparisons](screenshots/qa-fixes-1/) use public listings and simulated locations. Opening the native Maps app on a physical phone remains unverified. No Supabase changes.

### First use and search · Codex · 2026-12-13

`codex/first-use-search` connects `search-parse` on submit and reruns only `search_shops` on tag changes. Three ranked rows share their numbers with map pins. Item searches pass the category hint and distinguish sourced leads from likely shops using the deployed `match_kind` contract on `claude/m1-likely-places`. Go and Save in a result’s shop sheet record the item for 24 hours. Empty results offer the best tag to remove, category browsing and an editable find card. The card can be copied. Direct delivery awaits F7.

First visits get three skippable cards. Book opens a signed-out sample or the private book, with instructions for the first stamp. The home map checks for approved shops within 500 m only with existing location permission while visible. It skips shops stamped today and remembers only the NYC day and place IDs for reminders. Collect stamp still requests a fresh position. See [First use & search in Figma](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=110-870) and the [402 × 874 captures](screenshots/first-use-search/). The reference route lives on `codex/hifi-first-use`.

Build, lint, typecheck, icon checks and all 25 tests passed. Chrome checks at 320–1280 px covered live public searches and simulated locations. Signed-in saves, sightings, collection and failure responses used isolated fixtures. Cached parsing took under a second in one run. A cold request took about 2.9 s and another request hit the six-second client fallback. Recheck the two-second target, a live signed-in visit and first-time discovery on a phone. No Supabase or generated type changes.

### F1 grouped event pins · Codex · 2026-12-13

`codex/pin-groups` replaces event offsets and leader lines with centred icon pills. Pan or zoom to regroup. Tap a pill to separate venues within two zoom levels or open its chronological list. Each row opens the S2 card. Back returns to the list. See [Pin groups in Figma](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=100-870) and [East Village screenshots](screenshots/pin-groups/). The reference route `/design-preview/pins` lives on `codex/hifi-pin-groups`. No Supabase changes.

Build, lint, typecheck, icon checks and all 18 tests passed, including [seven grouping tests](../tests/pin-groups.test.mjs). Chrome checks covered 320–1280 px, panning, zoom, keyboard focus, reduced motion and S2 navigation. The 402 × 874 screenshots use live listings with simulated East Village coordinates. Separate sample data covered an 11-event widened group. A physical phone check remains open.

### S8 and goshuin book · Codex · 2026-12-13

`codex/app-s8-book` adds Collect stamp to the S3 shop sheet. Each signed-in tap requests one precise position and sends it to `collect-stamp`. The returned snapshot and NYC date go into the book before optional answers. Skipping makes no RPC. Account → Goshuin book opens `/book`. Swipe or use the arrows, then tap a page to see the shop and private answers. A service worker scoped to the book caches its public shell and static assets. The separate on-device book belongs to one account and clears on sign-out or account change.

For Find, pass the result's item name as `findItem` to `VisitSheet` or `VisitActions`. Separate result controls can call `rememberFindIntent(shopId, itemName)` from `lib/find-intent.ts` on Go or Save. The helper expires each shop's intent after 24 hours. The live search form on this base branch still shows a placeholder. No changes to Supabase.

Build, lint, typecheck and [stamp tests](../tests/stamps.test.mjs) passed. Chrome checks used simulated locations, sessions and API responses. They covered repeat visits, retries, skipped answers, reduced motion, touch navigation, offline opening and reloading, sign-out across tabs and account switching. The [phone screenshots](screenshots/app-s8-book/) use fictional sample data. A signed-in live visit and physical phone check are still open.

### Icons (PR #8, merged 2026-12-12)

`codex/icon-set` adds the [icon library](http://localhost:3000/design-preview/icons), [bilingual taxonomy](design/icon-taxonomy.md), typed React icons and 1×/2× MapLibre sprites. The ten shop keys are checked against `shop_category`. Claude will map the 13 event keys separately. The existing `events.icon` enum, Supabase files and application map are unchanged.

Run `npm run icons` after editing SVGs or taxonomy rows. Build, lint, typecheck and `npm run icons:check` passed. Chrome checks covered 320–1280 px, search, filtering, marker selection, 44 px targets and both sprite densities. See the [phone](design/screenshots/icons-mobile.png) and [desktop](design/screenshots/icons-desktop.png) previews. Contrast checks cover the illustrated map and seven Liberty fills. Recheck live map overlays at integration.

### S2 and S3 · Codex · 2026-12-12

On `codex/app-s2-s3`, the map widens each event type independently to 7, 30 or 90 days (F1). Open an event or shop from a pin, a list row, `/?event=<id>` or `/?shop=<id>`. The sheets link the venue and its upcoming events, show series and New York hours, open directions and support signed-in saves (F2, F5). Nearby shops use `search_shops` within 1 km of the event. A count opens the shops sharing that part of the map.

Build, lint, typecheck, icon checks and six [discovery tests](../tests/discovery.test.mjs) passed. Chrome checks covered 320–1280 px, approved Supabase listings, location allowed and denied, shared venues, browser history and the design preview. [Phone screenshots](screenshots/app-s2-s3/) use live listings with simulated locations. Auth, save writes and edge cases used intercepted responses. Real email delivery, saved rows on a live account and physical devices remain untested.

The live database already returns `events.event_type`. The query in `lib/discovery.ts` supplies its result type until the backend's regenerated types land on main. No changes to `supabase/` or generated types.

### S1 (PR #7, merged 2026-12-12)

The app at `/` shares the Washi & Sumi theme with `/design-preview`. The MapLibre adapter in `lib/map/` styles Liberty, starts at NYC and moves to the device location or Midtown. Events come from the approved upcoming rows in Supabase. The category chips use `search_shops`. Free-text search still has no backend connection. The account sheet handles email magic links, session restoration and sign-out. The install manifest, [data credits](../app/about/page.tsx) and directions helper are in place. No backend changes.

Build, lint and typecheck passed. Chrome checks covered 320–1366px layouts, location allowed and denied, map and data retries, event expiry, category selection, auth redirects and the preview. The live events query returned zero rows. [Phone screenshots](screenshots/app-s1/) show the real empty state and city view, a labeled event fixture and the sign-in form. Auth responses were simulated locally. Real email delivery and a physical phone pass remain untested.


### Live now
- App (PR #7 branch, Vercel): https://finding-japan-nyc.vercel.app — Vercel ↔ GitHub linked; every PR gets a preview URL.
- Data: **246 shops approved** (`approve_shop_candidates()` run 2026-12-12 with Aya's OK), 31 hours published, **10 events approved** (Aya: "all").
- Hi-fi: Figma file (direction **A · Washi & Sumi**), code preview at `/design-preview` (PR #4 merged).

## Where things stand

Phase: **M2 done, M3 alpha next** (see the progress table in `docs/ROADMAP.md`). M1 is built; its gate waits on the search follow-up, 3 known-place coordinates, the chain check and a signed-in stamp. Class deliverables (3 PDFs, built by `/home/claude/final/build.py` in the Claude session) were assembled 2026-12-14; Aya is rewriting the write-up in her own words.

Done:
- PRD v1, PLAN, DECISIONS, ROADMAP, repo rules (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`)
- Supabase + Vercel connected (MCP)
- **2026-12-10 M1 session 1 (branch `claude/m1-backend-core`):**
  - Live database: 11 tables, enums, RLS, explicit grants, storage buckets (`stamp-art` public, `find-card-photos` private), 10 category stamp motifs seeded. Migrations in `supabase/migrations/` (match the live versions).
  - Auth: profile row created on sign-up (trigger). Email magic link is Supabase's default.
  - `collect-stamp` edge function deployed (500 m rule, accuracy cap, one per NYC day).
  - `answer_stamp` and `search_shops` RPCs live.
  - Tested inside a rolled-back transaction: distance rule, too far / too rough, repeat collect, answer once, closed → flag, tradition votes, visitor report → search, "reported missing", RLS blocks (direct stamp insert, self-promote to admin, non-admin shop insert, anon calling `collect_stamp`, anon seeing pending shops). Supabase security advisor: only the intended `answer_stamp` note.
  - `lib/database.types.ts` generated; `docs/API.md` written (live + planned endpoints).

- **2026-12-12 M1 session 2 (branch `claude/m1-open-map-stack`):**
  - Migrations: `motif_policies`, `open_data_shops` (open-data shop fields, review columns on `ingest_queue`, `approve_shop_candidates()`), `enable_http_for_imports`, `enrich_hours_events` (hours rows, `shops.hours_weekly`, event series), `approve_hours_nyc_date`. Types regenerated; `docs/API.md` updated (shop page, hours, event series, admin review).
  - `collect-stamp` v2 without the Places refresh; HTTP smoke test from the browser passed (no auth → 401, non-user → `not_signed_in`, GET → 405, CORS ok). A signed-in collect over HTTP is still untested (needs the app's login).
  - Imported into `ingest_queue`: 451 shop candidates (449 + Kettl Matcha Sen Mon Ten and Fujisan by hand), 246 pre-approved; 104 hours (48 pre-approved). Into `events`: 10 events (from 17 listings), all pending. Scripts: `supabase/imports/`, `scripts/build_events_sql.py`.
  - Dry run of `approve_shop_candidates()` (rolled back): 246 shops, 31 hours published, 7 events linked, 0 problems; anon search returns them.
  - Review guide: `docs/REVIEW.md`. PR #2 closed (already on main).

- **2026-12-13 M1 session 3 (branch `claude/m1-event-types`):** migration `event_type`: `events.event_type` (13 icon keys + `other`, default `other`); the 10 live events classified (3 class, 3 workshop, 2 tea ceremony, 2 exhibition). `docs/API.md`, types, `docs/codex/enrich.md` and `scripts/build_events_sql.py` carry the new field. Gate status unchanged (see 5b). `OPENAI_API_KEY` still not set. Dropping `coords_fetched_at` timed out at the confirmation prompt.

- **2026-12-13 M1 session 4 (branch `claude/m1-search-parse`, based on `claude/m1-event-types`):**
  - `search-parse` edge function v2 deployed (OpenAI `gpt-4.1-mini`, structured outputs; empty/nonsense skipped; 4.5 s budget → keyword fallback; no retry on 429/spend limit; 30/min per user or hashed IP; 30-day cache). Tag test **9/10** (round 1: 6/10), 0.8–1.5 s per query: `docs/search-parse-test.md`. `docs/API.md` documents it for the search bar.
  - Migrations `search_parse_support` (rate-limit table, parse cache) and `drop_coords_fetched_at` applied 2026-12-13 afternoon with Aya present. Checked: 30 calls allowed and the 31st blocked (database test, rolled back); live cache hit 0.28 s vs 3.4 s for a fresh AI parse; the new RPCs are service_role only. Types updated.
  - Gate check below (5b). Signed-in stamp test not run: not signed in on the live app in Chrome.

- **2026-12-13 M1 session 5 (branch `claude/m1-likely-places`):** migration `search_shops_likely` (Aya approved the proposal): item searches also return "likely" places (name / why-go / category match, ranked below real leads, `match_kind: lead | likely`). The 10 test queries: all 8 item queries now return likely places (2–50 rows); category queries unchanged; a temporary lead ranked above likely places (rolled back). `docs/API.md`, types, `docs/search-parse-test.md` updated.

In progress: nothing.

## Next up

1. Done 2026-12-10: Aya confirmed own `shops.name` and the 500 m accuracy cap; PR #1 merged.
2. Done 2026-12-10: admin account `ayaluo0626@gmail.com` invited from the dashboard and set to `role = admin` (accept the invite email to sign in).
3. Done 2026-12-10: Auth URL configuration: Site URL `http://localhost:3000`, redirect `http://localhost:3000/**`. **Add the Vercel URL to both once the site is deployed.**
4. **Aya: rest of the review** (`docs/REVIEW.md`): 246 pre-approved shops and all 10 events are live. Still open: Midoriya Park Slope location, coordinates for Kettl Matcha Sen Mon Ten and Fujisan, flagged rows (Ippodo closed, Foula moved), 190 "possible" rows, 56 hours without a decision. Check the KINKA Shimekazari link (URL slug says matcha-101).
5. **Claude (next session), M1 gate:**
   a. Done 2026-12-13: `search-parse` live, tag test 9/10, rate limit + cache live (migration `search_parse_support`).
   b. **Gate check 2026-12-13:**
      - Approved shops: **246** (floor 30: met).
      - Known list (`data/discovery/known_places.csv`): **21 / 24 approved**. Missing: Midoriya Park Slope (open data put it at 60 5th Ave in Manhattan; needs Brooklyn coordinates), Kettl Matcha Sen Mon Ten and Fujisan Japanese Market (not in open data; added by hand, need coordinates). All three are waiting in `ingest_queue` for Aya (`docs/REVIEW.md`).
      - Tag test: **9 / 10** (target 8: met).
      - Chain branches vs. official store locators: not checked yet (Codex task, item 8).
      - Gate passes once the 3 known places are fixed and approved and the chain check finds no missing branch.
   c. Signed-in `collect-stamp` test. Once S8 is deployed, Aya can sign in to the [app](https://finding-japan-nyc.vercel.app) in Chrome, open the email link in the same browser and tap Collect stamp at an approved shop. Verify the visit appears in her book. Never share a login token or session in chat.
   d. Done 2026-12-13: `shops.coords_fetched_at` dropped.
   e. Done 2026-12-13: `events.event_type`.
   f. Done 2026-12-13: likely places in item search (`match_kind`). Possible follow-up: related categories as a weaker hint (stationery items only reach the 2 `stationery` shops today, not Kinokuniya or MUJI).
6. **Aya:** Done: PRs #3–#8 merged, Vercel redirect URLs added to Supabase Auth, OpenAI key in Edge Function secrets (expires 2027-03-12). Open: the review items in 4; sign in on the live app in Chrome for test 5c; sign-in for 5c is still open.
7. **Aya:** deadline.
8. **Codex:** check chain branches against official store locators (MUJI, Daiso, Uniqlo, Kinokuniya, Sunrise Mart, BOOKOFF, Beard Papa's, Shiseido) and list missing branches. PRs #6, #7 and #8 merged 2026-12-12. S2, S3 and the adaptive event window are on `codex/app-s2-s3`. Next for search: wire the search bar to `search-parse` + `search_shops` (item mode with `p_category`), show `match_kind: likely` rows under "No recent sighting · Places likely to carry it" (`docs/API.md`).

## Blockers / open questions

- **OpenAI key** (`OPENAI_API_KEY` in Edge Function secrets, dedicated key with a $30/month cap) **expires 2027-03-12: rotate before then**, or search falls back to simple matches.

- Deadline (needed to date the milestones)
- Anonymous sign-in or email only (currently email only)
- Claim verification method
- Stamp naming in Japanese copy

## Session notes

- Supabase's MCP `apply_migration` asks Aya to confirm destructive SQL (drop column, drop policy) and sometimes other DDL (it asked for `search_parse_support`, which only creates tables and functions). If she isn't watching, it times out and can't be retried in the same turn: prefer non-destructive migrations, or warn her first.
- Imports: `supabase/imports/*.sql` run with `execute_sql` (data, not schema). They download pinned files from GitHub and check SHA-256.
- Edge functions import `npm:@supabase/supabase-js@2` (jsr.io unreachable from the sandbox). Type-check with `deno check --node-modules-dir=none supabase/functions/<name>/index.ts` (the repo now has a Next.js `node_modules`). The sandbox can't reach supabase.co; HTTP tests run from Aya's Chrome.

## How to start a session

Claude, in the "Find_Japan_NYC" project:
> Read `docs/STATUS.md`, then continue with the next Claude task. Update `docs/STATUS.md` before you stop.

Codex, in this repo:
> Read `AGENTS.md`, `docs/STATUS.md` and `docs/API.md`, then do task `<task>` on a new branch and open a PR.
