# Status and handoff

Update this file at the end of every work session, so the next session (Aya, Claude or Codex) can start without re-reading the chat.

**Last updated:** 2026-12-12 · by Codex (hi-fi design handoff)

### Hi-fi preview ready for review

Aya selected **A · Washi & Sumi**. The [Midtown map](https://www.figma.com/design/8a2aWrNpgXrmc2RlBwUNf1/UX---FinalProject-WireFrame?node-id=61-887) adds cherry groves and Sat, Mar 27 as a sample spring date. The B comparison and original low-fidelity page remain available in Figma. [Review the screens and components](design/README.md) for S1, S5, S3, S8 and the goshuin book.

The `codex/hifi` branch adds the isolated `/design-preview` route, theme tokens, 14 artwork pairs and 12 screenshots. All places and leads are fictional. The preview uses local state and illustrated maps. No backend changes. Build, lint and typecheck passed. Chrome checks covered 402 × 874 layouts, comparing results, claimed shop controls, optional answers and touch navigation. Claude reviews the draft PR and Aya decides when to merge.

## Where things stand

Phase: **M1 Backend core — in progress** (see `docs/ROADMAP.md`). M0 key setup still open (Aya, in parallel).

Done:
- PRD v1, PLAN, DECISIONS, ROADMAP, repo rules (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`)
- Supabase + Vercel connected (MCP)
- **2026-12-10 M1 session 1 (branch `claude/m1-backend-core`):**
  - Live database: 11 tables, enums, RLS, explicit grants, storage buckets (`stamp-art` public, `find-card-photos` private), 10 category stamp motifs seeded. Migrations in `supabase/migrations/` (match the live versions).
  - Auth: profile row created on sign-up (trigger). Email magic link is Supabase's default.
  - `collect-stamp` edge function deployed (500 m rule, accuracy cap, one per NYC day, refreshes coords older than 30 days once the Places key exists).
  - `answer_stamp` and `search_shops` RPCs live.
  - Tested inside a rolled-back transaction: distance rule, too far / too rough, repeat collect, answer once, closed → flag, tradition votes, visitor report → search, "reported missing", RLS blocks (direct stamp insert, self-promote to admin, non-admin shop insert, anon calling `collect_stamp`, anon seeing pending shops). Supabase security advisor: only the intended `answer_stamp` note.
  - `lib/database.types.ts` generated; `docs/API.md` written (live + planned endpoints).

In progress: nothing.

## Next up

1. Done 2026-12-10: Aya confirmed own `shops.name` and the 500 m accuracy cap; PR #1 merged.
2. Done 2026-12-10: admin account `ayaluo0626@gmail.com` invited from the dashboard and set to `role = admin` (accept the invite email to sign in).
3. Done 2026-12-10: Auth URL configuration: Site URL `http://localhost:3000`, redirect `http://localhost:3000/**`. **Add the Vercel URL to both once the site is deployed.**
4. **Claude (next session), M1 continued:**
   a. Apply the small pending migration that splits the `stamp_motifs` admin policy (the Supabase connector asked for confirmation and timed out; SQL is in the session notes below).
   b. HTTP smoke test of `collect-stamp` (this session's sandbox couldn't reach supabase.co).
   c0. **Open-data import:** Codex runs `docs/codex/discovery-import.md` and delivers `data/discovery/candidates_*.jsonl`; Claude then adds `website`/`instagram` columns to `shops` if missing, matches Google `place_id` (IDs only, free) and loads the review queue.
   c. `place-details`, `discover-shops` (need `GOOGLE_PLACES_API_KEY`), `search-parse` (needs `OPENAI_API_KEY`); then daily quota numbers for Aya's Google console; finish `docs/API.md`.
   d. Gate check (ROADMAP): all obvious places covered, 30+ approved floor, tags 8/10.
5. **Aya (in parallel):** OpenAI project + hard limit $50 / alert $30; Google Cloud keys + Map ID + budget alerts; server keys into Supabase Edge Function secrets; Vercel ↔ GitHub link. Checklist: `docs/PLAN.md` §9.
6. **Aya:** list 20–30 Japanese places you know in Manhattan/Brooklyn/Queens; deadline; Figma hi-fi for S1, S5, S3.
7. **Codex:** first-wave discovery task `docs/codex/discovery-import.md` (needs Aya's `data/discovery/known_places.csv` with a tune/test split). Also can start now: Next.js scaffold, S1 map, auth, goshuin stamp (S8) + book against `docs/API.md` (search and stamp endpoints are live; search-parse and place-details still planned).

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
