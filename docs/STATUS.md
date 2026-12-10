# Status and handoff

Update this file at the end of every work session, so the next session (Aya, Claude or Codex) can start without re-reading the chat.

**Last updated:** 2026-12-10 · by Claude

## Where things stand

Phase: **M0 Setup** (see `docs/ROADMAP.md`).

Done:
- PRD v1 (goshuin stamp now Must, KPIs, launch plan, roadmap, budget, decision gates)
- Repo, `README`, `.gitignore`, `.env.example`, `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`
- `docs/PLAN.md` (architecture, data model), `docs/PRD.md` v1 (requirements, acceptance criteria, QA), `docs/DECISIONS.md`, `docs/ROADMAP.md`
- Supabase project created and connected to Claude (MCP); Vercel connected (MCP)

In progress: nothing.

## Next up

1. **Aya:** Vercel ↔ GitHub link; Google Cloud keys + Map ID; OpenAI project key with a spend cap; server keys into Supabase Edge Function secrets (checklist in `docs/PLAN.md` §9).
2. **Aya:** deadline; Figma hi-fi for S1, S5, S3.
3. **Aya:** approve M1 tokens (see Decision gates in `docs/ROADMAP.md`).
4. **Claude (new chat):** Phase 1 backend: migrations + RLS, auth, `discover-shops`, `place-details`, `search-parse`, `search`, `collect-stamp`; write `docs/API.md` (request/response shapes for Codex); regenerate `lib/database.types.ts`.
5. **Codex:** Next.js scaffold + S1 map once `docs/API.md` exists.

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
