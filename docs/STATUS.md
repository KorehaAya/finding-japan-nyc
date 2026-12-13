# Status and handoff

Update this file at the end of every work session, so the next session (Aya, Claude or Codex) can start without re-reading the chat.

**Last updated:** 2026-12-13 · by Claude (M1 session 3: event types)

### Icons (PR #8, merged 2026-12-12)

`codex/icon-set` adds the [icon library](http://localhost:3000/design-preview/icons), [bilingual taxonomy](design/icon-taxonomy.md), typed React icons and 1×/2× MapLibre sprites. The ten shop keys are checked against `shop_category`. Claude will map the 13 event keys separately. The existing `events.icon` enum, Supabase files and application map are unchanged.

Run `npm run icons` after editing SVGs or taxonomy rows. Build, lint, typecheck and `npm run icons:check` passed. Chrome checks covered 320–1280 px, search, filtering, marker selection, 44 px targets and both sprite densities. See the [phone](design/screenshots/icons-mobile.png) and [desktop](design/screenshots/icons-desktop.png) previews. Contrast checks cover the illustrated map and seven Liberty fills. Recheck live map overlays at integration.

### S1 (PR #7, merged 2026-12-12)

The app at `/` shares the Washi & Sumi theme with `/design-preview`. The MapLibre adapter in `lib/map/` styles Liberty, starts at NYC and moves to the device location or Midtown. Events come from the approved upcoming rows in Supabase. The category chips use `search_shops`. Free-text search still has no backend connection. The account sheet handles email magic links, session restoration and sign-out. The install manifest, [data credits](../app/about/page.tsx) and directions helper are in place. No backend changes.

Build, lint and typecheck passed. Chrome checks covered 320–1366px layouts, location allowed and denied, map and data retries, event expiry, category selection, auth redirects and the preview. The live events query returned zero rows. [Phone screenshots](screenshots/app-s1/) show the real empty state and city view, a labeled event fixture and the sign-in form. Auth responses were simulated locally. Real email delivery and a physical phone pass remain untested.


### Live now
- App (PR #7 branch, Vercel): https://finding-japan-nyc.vercel.app — Vercel ↔ GitHub linked; every PR gets a preview URL.
- Data: **246 shops approved** (`approve_shop_candidates()` run 2026-12-12 with Aya's OK), 31 hours published, **10 events approved** (Aya: "all").
- Hi-fi: Figma file (direction **A · Washi & Sumi**), code preview at `/design-preview` (PR #4 merged).

## Where things stand

Phase: **M1 Backend core — in progress** (see `docs/ROADMAP.md`). M0 key setup still open (Aya, in parallel).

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

In progress: nothing.

## Next up

1. Done 2026-12-10: Aya confirmed own `shops.name` and the 500 m accuracy cap; PR #1 merged.
2. Done 2026-12-10: admin account `ayaluo0626@gmail.com` invited from the dashboard and set to `role = admin` (accept the invite email to sign in).
3. Done 2026-12-10: Auth URL configuration: Site URL `http://localhost:3000`, redirect `http://localhost:3000/**`. **Add the Vercel URL to both once the site is deployed.**
4. **Aya: rest of the review** (`docs/REVIEW.md`): 246 pre-approved shops and all 10 events are live. Still open: Midoriya Park Slope location, coordinates for Kettl Matcha Sen Mon Ten and Fujisan, flagged rows (Ippodo closed, Foula moved), 190 "possible" rows, 56 hours without a decision. Check the KINKA Shimekazari link (URL slug says matcha-101).
5. **Claude (next session), M1 gate:**
   a. `search-parse` once `OPENAI_API_KEY` is in Edge Function secrets (checked 2026-12-13: no custom secrets yet); then the 10-query tag test (needs ≥ 8/10).
   b. Gate check after Aya's review. Status 2026-12-13: 246 shops approved (floor of 30 met); known list 21/24 (open: Midoriya Park Slope location, coordinates for Kettl Matcha Sen Mon Ten and Fujisan); 205 shop rows and 56 hours undecided; chain branches still to check against brand store pages (Codex task).
   c. Signed-in HTTP test of `collect-stamp`: needs a session. Easiest: Aya signs in on the deployed app and collects a stamp at a nearby approved shop (the app shows the result; Claude checks the stamp row afterwards). Never share a login token or session in chat.
   d. Cleanup migration `drop_coords_fetched_at` (`alter table public.shops drop column coords_fetched_at;`, nothing references it). Needs Aya to click allow on Supabase's confirmation, so warn her first.
   e. Done 2026-12-13: `events.event_type`.
6. **Aya:** PRs #3, #4, #5 merged. Add `https://finding-japan-nyc.vercel.app/**` and `https://*-ayaluo0626-9512s-projects.vercel.app/**` to Supabase Auth redirect URLs (Site URL → the vercel.app URL). OpenAI project + hard limit $50 / alert $30, key into Edge Function secrets.
7. **Aya:** deadline.
8. **Codex:** check chain branches against official store locators (MUJI, Daiso, Uniqlo, Kinokuniya, Sunrise Mart, BOOKOFF, Beard Papa's, Shiseido) and list missing branches; PRs #6, #7, #8 merged 2026-12-12. Next (after 5e): S2 event card + S3 shop page + adaptive event window (PRD F1), prompt in the PM chat.

## Blockers / open questions

- Deadline (needed to date the milestones)
- Anonymous sign-in or email only (currently email only)
- Claim verification method
- Stamp naming in Japanese copy
- Motif art for the 10 categories (until then the seal is text only)

## Session notes

- Supabase's MCP `apply_migration` asks Aya to confirm destructive SQL (drop column, drop policy). If she isn't watching, it times out and can't be retried in the same turn: prefer non-destructive migrations, or warn her first.
- Imports: `supabase/imports/*.sql` run with `execute_sql` (data, not schema). They download pinned files from GitHub and check SHA-256.
- Edge functions import `npm:@supabase/supabase-js@2` (jsr.io unreachable from the sandbox). Type-check with `deno check supabase/functions/<name>/index.ts`. The sandbox can't reach supabase.co; HTTP tests run from Aya's Chrome.

## How to start a session

Claude, in the "Find_Japan_NYC" project:
> Read `docs/STATUS.md`, then continue with the next Claude task. Update `docs/STATUS.md` before you stop.

Codex, in this repo:
> Read `AGENTS.md`, `docs/STATUS.md` and `docs/API.md`, then do task `<task>` on a new branch and open a PR.
