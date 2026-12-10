# Agent instructions (Codex, Claude)

Read `docs/PLAN.md` (architecture, data model, phases) and `docs/PRD.md` (requirements and acceptance criteria) before doing anything. Then read `docs/STATUS.md` (what's next) and `CONTRIBUTING.md` (git rules). Frontend: build against the request/response shapes in `docs/API.md`.

## Rules

- Stack: Next.js App Router + TypeScript + Tailwind, `@vis.gl/react-google-maps` for the map, `@supabase/supabase-js` for data. Ask before adding other big dependencies.
- Mobile first: design for 402 × 874, then check desktop.
- One pattern everywhere: map on top, half sheet from the bottom, primary actions in the thumb zone.
- Never put secret keys in client code. Only `NEXT_PUBLIC_*` values go to the browser. OpenAI and Places calls go through Supabase Edge Functions.
- Places content is shown only on the Google map, with Google attribution visible. Do not store Places fields other than `place_id` (and lat/lng for under 30 days).
- Never commit `.env*` files except `.env.example`.
- Do not invent stock or event data about real shops. Demo-only data must be labeled "Sample data" in the UI.
- Keep components small; put screens in `app/`, shared UI in `components/`, Supabase helpers in `lib/`.
- Work on a branch (`codex/<topic>`), one task per PR, following `CONTRIBUTING.md`.
- After each task: run `npm run build` and `npm run lint`, fix errors, update `docs/STATUS.md`, then open a PR.

## Division of work

Claude owns `supabase/` (migrations, edge functions, seed). Codex owns the frontend. If a frontend task needs a backend change, write it down in the PR or commit message instead of editing `supabase/`.
