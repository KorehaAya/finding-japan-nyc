# Status and handoff

Update this file at the end of every work session, so the next session (Aya, Claude or Codex) can start without re-reading the chat.

**Last updated:** 2026-12-10 · by Claude

## Where things stand

Phase: **M1 Backend core — approved 2026-12-10** (see `docs/ROADMAP.md`). M0 key setup still open (Aya, in parallel).

Done:
- PRD v1 (goshuin stamp now Must, KPIs, launch plan, roadmap, budget, decision gates)
- Repo, `README`, `.gitignore`, `.env.example`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`
- `docs/PLAN.md` (architecture, data model), `docs/PRD.md` v1 (requirements, acceptance criteria, QA), `docs/DECISIONS.md`, `docs/ROADMAP.md`
- Supabase project created and connected to Claude (MCP); Vercel connected (MCP)
- 2026-12-10: stamp-first flow + new stamp questions (private like slider, find-intent question), seasonal layer (Could), cost ceilings (OpenAI hard $50, Google $20 via daily quotas), coverage goal (all obvious places). See `docs/DECISIONS.md`.

In progress: nothing.

## Next up

1. **Claude (new chat): M1 backend**, in this order so keys aren't needed at the start:
   a. Migrations + RLS for the PLAN §5 tables (stamps uses the new answer columns); seed category motifs list.
   b. Auth (email magic link; anonymous decision still open, default email only).
   c. `collect-stamp` + `answer-stamp`, `search` (no keys needed).
   d. `place-details`, `discover-shops` (need `GOOGLE_PLACES_API_KEY`), `search-parse` (needs `OPENAI_API_KEY`).
   e. `docs/API.md` for Codex; regenerate `lib/database.types.ts`; daily quota numbers for Aya's Google console.
   f. Gate check (ROADMAP): all obvious places covered, 30+ approved floor, tags 8/10.
2. **Aya (in parallel):** claim the ChatGPT Pro API credits (ChatGPT → Settings → Billing) and create the app's OpenAI project inside that linked org, hard limit $50 + alert $30; Google Cloud keys + Map ID + budget alerts; server keys into Supabase Edge Function secrets; Vercel ↔ GitHub link. Checklist: `docs/PLAN.md` §9.
3. **Aya:** list 20–30 Japanese places you know in Manhattan/Brooklyn/Queens (for the coverage check); deadline; Figma hi-fi for S1, S5, S3.
4. **Codex:** Next.js scaffold + S1 map once `docs/API.md` exists.

## Blockers / open questions

- Deadline (needed to date the milestones)
- Anonymous sign-in or email only
- Claim verification method
- Stamp naming in Japanese copy
- Visual direction (after Figma hi-fi)

## How to start a session

Claude, in the "Find_Japan_NYC" project:
> Read `docs/STATUS.md`, then continue with the next Claude task. Update `docs/STATUS.md` before you stop.

Codex, in this repo:
> Read `AGENTS.md`, `docs/STATUS.md` and `docs/API.md`, then do task `<task>` on a new branch and open a PR.
