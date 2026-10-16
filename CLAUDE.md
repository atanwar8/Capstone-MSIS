# Ripple — Claude Code project instructions

The project's instructions live in `AGENTS.md`, shared with every other agent
and contributor, and are imported here in full. Change them there, not here.

@AGENTS.md

## Claude Code specifics

- **Slash commands** (`.claude/commands/`):
  - `/ui-improve` — runs the improvement review: persona journey walk-throughs, craft lenses, hypothesis backlog with objective scoring, and proposes the next round. Writes `docs/ui-review/backlog.md`.
  - `/ab-round <n>` — implements the next 3–5 untested hypotheses as `ab/r<n>-h<id>` branches from the current work branch, captures before-and-after screenshots, writes `docs/ui-review/rounds/r<n>/README.md`, then asks Aneesh for his picks and logs them in `docs/ui-review/DECISIONS.md`.
  - `/reset-supabase` — puts the live Supabase database back to the baseline after asking (`docs/runbooks/reset-supabase.md`).
- **Dev servers** (`.claude/launch.json`, for the app's preview tools): `ripple-api` (backend on :8000), `ripple-ui` (connected app on :5174), `ripple-ui-offline` (offline design build on :5175). Temporary entries for A/B captures are removed when the round ends.
- **Questions to Aneesh** go through the AskUserQuestion tool where available, with the recommended option first.
