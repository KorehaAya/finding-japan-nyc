# Status and handoff

Update this file at the end of every work session, so the next session (Aya, Claude or Codex) can start without re-reading the chat.

**Last updated:** 2026-12-12 · by Claude (open-map stack and discovery) and Codex (Washi & Sumi icons)

### Icon library ready for review

`codex/icon-set` adds the [icon library](http://localhost:3000/design-preview/icons), [bilingual taxonomy](design/icon-taxonomy.md), typed React icons and 1×/2× MapLibre sprites. The ten shop keys are checked against `shop_category`. Claude will map the 13 event keys separately. The existing `events.icon` enum, Supabase files and application map are unchanged.

Run `npm run icons` after editing SVGs or taxonomy rows. Build, lint, typecheck and `npm run icons:check` passed. Chrome checks covered 320–1280 px, search, filtering, marker selection, 44 px targets and both sprite densities. See the [phone](design/screenshots/icons-mobile.png) and [desktop](design/screenshots/icons-desktop.png) previews. Contrast checks cover the illustrated map and seven Liberty fills. Recheck live map overlays at integration.

### Hi-fi preview ready for review

Aya selected **A · Washi & Sumi**. The [Midtown map](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=61-887) adds cherry groves and Sat, Mar 27 as a sample spring date. The B comparison and original low-fidelity page remain available in Figma. [Review the screens and components](design/README.md) for S1, S5, S3, S8 and the goshuin book.

The `codex/hifi` branch adds the isolated `/design-preview` route, theme tokens, 14 artwork pairs and 12 screenshots. All places and leads are fictional. The illustrated maps and Figma frames show “© OpenStreetMap contributors · OpenFreeMap”. S3 Go opens a Google Maps directions URL with sample Midtown coordinates. Other preview interactions use local state. No backend changes. Build, lint and typecheck passed. Chrome checks covered 402 × 874 layouts, comparing results, claimed shop controls, optional answers and touch navigation. Claude reviews the draft PR and Aya decides when to merge.


## Where things stand

Phase: **M1 Backend core — in progress** (see `docs/ROADMAP.md`). M0 key setup still open (Aya, in parallel).

Done:
- PRD v1, PLAN, DECISIONS, ROADMAP, repo rules (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`)
- Supabase + Vercel connected (MCP)
- **2026-12-10 M1 session 1 (branch `claude/m1-backend-core`):**
  - Live database: 11 tables, enums, RLS, explicit grants, storage buckets (`stamp-art` public, `find-card-photos` private), 10 category stamp motifs seeded. Migrations in `supabase/migrations/` (match the live versions).
  - Auth: profile row created on sign-up (trigger). Email magic link is Supabase's default.
  - `collect-stamp` edge function deployed (500 m rule, accuracy cap, one per NYC day). Its Places coordinate refresh is obsolete after the open-map decision (step 4c).
  - `answer_stamp` and `search_shops` RPCs live.
  - Tested inside a rolled-back transaction: distance rule, too far / too rough, repeat collect, answer once, closed → flag, tradition votes, visitor report → search, "reported missing", RLS blocks (direct stamp insert, self-promote to admin, non-admin shop insert, anon calling `collect_stamp`, anon seeing pending shops). Supabase security advisor: only the intended `answer_stamp` note.
  - `lib/database.types.ts` generated; `docs/API.md` written (live + planned endpoints).

In progress: nothing.

## Next up

1. Done 2026-12-10: Aya confirmed own `shops.name` and the 500 m accuracy cap; PR #1 merged.
2. Done 2026-12-10: admin account `ayaluo0626@gmail.com` invited from the dashboard and set to `role = admin` (accept the invite email to sign in).
3. Done 2026-12-10: Auth URL configuration: Site URL `http://localhost:3000`, redirect `http://localhost:3000/**`. **Add the Vercel URL to both once the site is deployed.**
4. **Claude (next session), M1 continued — open-map stack (DECISIONS 2026-12-12):**
   a. Apply the pending `motif_policies` migration (session notes below).
   b. Migration `open_data_shops`: `shops.place_id` nullable; add `source`, `source_id` (unique per source), `address`, `website`, `instagram`, `hours_text`, `hours_source_url`, `hours_checked_at`; drop `coords_fetched_at` use. Same open-data fields on `ingest_queue` payload. Regenerate `lib/database.types.ts`; update `docs/API.md` (shop fields, no `place-details`).
   c. `collect-stamp`: remove the Places coordinate refresh; coordinates come from `shops`. Redeploy and HTTP smoke test.
   d. Import `data/discovery/candidates_20261212.jsonl` (449 rows: 259 yes, 190 possible, 24 closure flags) into `ingest_queue` with the AI verdict; known issues: Midoriya Park Slope geocoded in Manhattan, Kettl Matcha Sen Mon Ten and Fujisan missing (add by hand).
   e. Give Aya a simple way to review before `/admin` exists (e.g. a Supabase view she can edit, or a sheet to tick, then approve in bulk).
   f. `search-parse` (needs `OPENAI_API_KEY`).
   g. Gate check (ROADMAP): all obvious places covered (known list 100% after manual adds), 30+ approved floor, tags 8/10.
5. **Aya:** merge PR #3 (discovery); OpenAI project + hard limit $50 / alert $30, key into Supabase Edge Function secrets; Vercel ↔ GitHub link. **No Google Cloud setup needed.**
6. **Aya:** deadline; finish Figma hi-fi (Codex task `docs/codex/hifi.md`); review the 449 candidates once imported.
7. **Codex:** hours + events run `docs/codex/enrich.md` (can start now on the candidates file). After the hi-fi PR merges: app scaffold + S1 map with MapLibre behind `lib/map/`, auth (prompt from the PM chat).

## Blockers / open questions

- Deadline (needed to date the milestones)
- Anonymous sign-in or email only (currently email only)
- Claim verification method
- Stamp naming in Japanese copy
- Visual direction (after Figma hi-fi)
- Motif art for the 10 categories (until then the seal is text only)

## Session notes

Pending migration (apply next session as `motif_policies`):

```sql
drop policy "motifs: admin write" on public.stamp_motifs;
create policy "motifs: admin insert" on public.stamp_motifs
  for insert to authenticated with check ((select private.is_admin()));
create policy "motifs: admin update" on public.stamp_motifs
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "motifs: admin delete" on public.stamp_motifs
  for delete to authenticated using ((select private.is_admin()));
```

Edge functions import `npm:@supabase/supabase-js@2` (jsr.io was unreachable from the build sandbox). Type-check with `deno check supabase/functions/<name>/index.ts`.

## How to start a session

Claude, in the "Find_Japan_NYC" project:
> Read `docs/STATUS.md`, then continue with the next Claude task. Update `docs/STATUS.md` before you stop.

Codex, in this repo:
> Read `AGENTS.md`, `docs/STATUS.md` and `docs/API.md`, then do task `<task>` on a new branch and open a PR.
