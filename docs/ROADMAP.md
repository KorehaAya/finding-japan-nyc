# Roadmap

Dates come once the submission deadline is set. Estimates assume Aya works most days; "session" = one Claude usage window.

## Progress (2026-12-14)

| Milestone | State | Still open |
|---|---|---|
| M0 Setup | Done | — |
| M1 Backend core | Built; gate not closed | Search follow-up (related categories as a weaker hint, no stray year tags; prompt in `docs/testing/qa-20261213-claude.md`). 3 known places need coordinates (Aya). Chain-branch check (Codex). Signed-in stamp on the live app (Aya). |
| M2 Frontend core | Done | Check on a physical phone with a real sign-in |
| Hi-fi (parallel) | Done | — |
| M3 Alpha | Not started | Dot runs `docs/testing/TEST-KIT.md`; Claude's expert walkthrough is done |
| M4 Should | Events pipeline done (moved earlier) | Find card, shop claim + inbox, compare |
| M5 Beta | Later | Real testers, demo video |
| M6 Submit | Deliverables ready (3 PDFs) | Aya's own write-up text; testing results after beta |

## Now: class project (v0.1 beta), until the submission deadline

| Milestone | What | Who | Estimate | Done when |
|---|---|---|---|---|
| M0 Setup | Repo, docs, Supabase, Vercel, OpenAI key (no Google in v1) | Aya, Claude | 1 day | Keys in place, `docs/STATUS.md` says M0 done |
| M1 Backend core | Schema + RLS, auth, shop discovery + admin review, search, place details, stamp check, `docs/API.md` | Claude | 1–2 sessions | All Phase 1 functions answer with real data |
| M2 Frontend core | Next.js app: S1–S5, shop page, goshuin stamp + book | Codex | 3–5 days | Must acceptance criteria pass on a phone |
| M3 Alpha | Dot runs the 5-task script; fix P0/P1 | Aya + Dot, Claude for bugs | 1 day | No open P0/P1 |
| M4 Should features | Find card, shop claim + inbox, compare, events pipeline | Claude (backend), Codex (UI) | 3–4 days | Should criteria pass |
| M5 Beta | 2–3 real testers, fixes, demo video | Aya | 2–3 days | Success metrics measured |
| M6 Submit | Hi-fi screens, prototype link, write-up | Aya | 1–2 days | Submitted |

**Parallel tracks**
- Figma hi-fi for S1, S5, S3 (Aya) during M1, so Codex styles the UI with it in M2.
- Content: approve as many real places as discovery finds and review time allows (all the obvious ones at minimum), plus their Community stamps, during M2.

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

## Budget (class version)

| Item | Plan | Expected cost | Cap |
|---|---|---|---|
| Claude | Pro plan already paid. M1: 1–2 sessions; bug fixing in M3–M5: 1–2 sessions | $0 extra | Stop at usage limit or turn on usage credits with a cap |
| Codex | Aya's existing OpenAI/ChatGPT plan | $0 extra | — |
| OpenAI API | Search tags + shop classification with a small model | A few dollars at most (approximate); Aya's account has $100/month free API credit | Project **hard** spend limit $50/month (requests get 429 after it) + alert at $30 |
| Map tiles | OpenFreeMap public instance (no key, no request limits) | $0 | Fallback: self-host Protomaps PMTiles (a few $/month) |
| Google Maps Platform | Not used in v1; optional adapter later | $0 | If enabled: $20/month ceiling via daily quotas |
| Codex | Discovery runs, hi-fi, frontend | First full discovery + hi-fi ≈ 6% of one Codex reset | — |
| Supabase, Vercel | Free tiers | $0 | — |

## Decision gates

Tokens are approved one milestone at a time.

| Gate | Go if | Otherwise |
|---|---|---|
| After M1 | Discovery covers **all the obvious places** (100% of Aya's known list of 20–30, every NYC branch of the Japanese chains in the three boroughs), with 30+ approved as the floor; search tags right on 8/10 test queries | Fall back to a hand-picked list; tune the prompt before M2 |
| After M2 | All Must criteria pass on a phone | Fix before any Should feature |
| After M3 (alpha) | Task 1 (find something Japanese nearby and decide to go) and task 2 (find a shop for an item) succeed without help | Redesign search/list before M4 |
| Before M4 | At least 4 days left before the deadline | Skip M4, go to beta |
