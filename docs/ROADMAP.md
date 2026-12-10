# Roadmap

Dates come once the submission deadline is set. Estimates assume Aya works most days; "session" = one Claude usage window.

## Now: class project (v0.1 beta), until the submission deadline

| Milestone | What | Who | Estimate | Done when |
|---|---|---|---|---|
| M0 Setup | Repo, docs, Supabase, Vercel, Google + OpenAI keys | Aya, Claude | 1 day | Keys in place, `docs/STATUS.md` says M0 done |
| M1 Backend core | Schema + RLS, auth, shop discovery + admin review, search, place details, stamp check, `docs/API.md` | Claude | 1–2 sessions | All Phase 1 functions answer with real data |
| M2 Frontend core | Next.js app: S1–S5, shop page, goshuin stamp + book | Codex | 3–5 days | Must acceptance criteria pass on a phone |
| M3 Alpha | Dot runs the 5-task script; fix P0/P1 | Aya + Dot, Claude for bugs | 1 day | No open P0/P1 |
| M4 Should features | Find card, shop claim + inbox, compare, events pipeline | Claude (backend), Codex (UI) | 3–4 days | Should criteria pass |
| M5 Beta | 2–3 real testers, fixes, demo video | Aya | 2–3 days | Success metrics measured |
| M6 Submit | Hi-fi screens, prototype link, write-up | Aya | 1–2 days | Submitted |

**Parallel tracks**
- Figma hi-fi for S1, S5, S3 (Aya) during M1, so Codex styles the UI with it in M2.
- Content: approve 30–50 shops and their Community stamps during M2.

**Cut line if time runs short:** M2 (all Must features, goshuin included) is the minimum to submit. Then drop M4 in this order: events pipeline → compare → shop claim + find card. Keep M3 and a short M5.

## Next: after submission (v0.2), if the project continues

- Saved / "on my way" list
- AI-drawn motif per shop; counter QR for shops with weak GPS; limited seasonal stamps; share a stamp as an image
- Stamps grouped by neighborhood in the book
- Monthly coordinate refresh job; push notifications for find card replies
- Outreach: get 5–10 shops to claim their pages using their stamp counts

## Later (v1)

- Photo search, JAN barcode scan, seasonal Japan calendar
- More boroughs and shop categories
- A native app if background location (nearby stamp alerts) proves worth it
- Revisit Won't items only with research behind them
