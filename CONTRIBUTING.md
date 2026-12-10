# Git rules

Three contributors share this repo: Aya, Claude and Codex. These rules keep their work from colliding.

## Branches

- `main` is always deployable. Vercel deploys it to production.
- Never commit straight to `main`. One task = one branch = one pull request.
- Branch names: `claude/<topic>`, `codex/<topic>`, `aya/<topic>`, e.g. `codex/s1-map-home`, `claude/db-schema`.
- Keep branches short-lived (a day or two). Rebase on `main` before opening the PR.

## Who owns what

| Path | Owner | Others |
|---|---|---|
| `supabase/` (migrations, edge functions, seed) | Claude | Read only. Need a change? Say so in the PR. |
| `app/`, `components/`, `public/`, styles | Codex | Claude may fix bugs when asked |
| `lib/database.types.ts` | Claude (regenerated after each migration) | Don't edit by hand |
| `docs/PRD.md`, `docs/PLAN.md` | Aya decides, Claude writes | Log every change in `docs/DECISIONS.md` |
| `docs/STATUS.md` | Whoever ends a work session | Always update before stopping |

## Commits

- Present tense, one idea per commit: `feat(map): show event icons on home`, `fix(stamp): handle denied location`, `db: add stamps table`, `docs: update status`.
- Prefixes: `feat`, `fix`, `db`, `docs`, `chore`, `test`.
- Mention the PRD feature when it applies: `feat(search): editable tags (F3)`.

## Pull requests

Before opening one:
1. `npm run build`, `npm run lint` and the type check pass.
2. The acceptance criteria for that feature in `docs/PRD.md` pass.
3. UI changes include a phone-size screenshot or the Vercel preview link.

Then:
- The PR description says what changed, which PRD feature, and anything left undone.
- Aya merges. Claude can review a Codex PR when Aya pastes the link.
- Squash merge, then delete the branch.

## Database

- Schema changes only through files in `supabase/migrations/`. Never change the live database by hand.
- After a migration, regenerate `lib/database.types.ts` in the same PR.

## Secrets

- Never commit keys. Only `.env.example` (names, no values) is tracked.
- If a key is ever committed or pasted somewhere public: rotate it right away in its dashboard, then remove it from the code.
