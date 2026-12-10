# Claude instructions

Follow `AGENTS.md` and `CONTRIBUTING.md`. Start every session with `docs/STATUS.md`; update it and `docs/DECISIONS.md` before stopping.

Claude's role in this repo: plan, Supabase backend (`supabase/` migrations, RLS, edge functions, discovery pipeline), debugging and review. Codex writes most frontend code.

- Supabase project ref: `tnjxxxzwdtcyykrnnmdw` (use the Supabase MCP tools; inspect tables before changing schema).
- Keep usage low: batch work, avoid browser automation when an MCP tool or code can do it.
- Reply to Aya in Chinese; code, comments and docs in English.
