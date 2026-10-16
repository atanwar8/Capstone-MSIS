Reset the live Ripple database (Supabase project "MSIS Capstone", behind https://msis-capstone.vercel.app) to the original baseline, following `docs/runbooks/reset-supabase.md`.

1. Read `docs/runbooks/reset-supabase.md`.
2. Tell the person, in one or two sentences, that this deletes every change anyone made on the live site and restores the original synthetic data (about 30 seconds), and that browser-only items (pending time-off and staffing requests, layout) are not affected. Ask for a clear yes with the AskUserQuestion tool where available. Do not continue without it.
3. On yes, run from `backend/`: `.venv/bin/python -m app.cli reset-cloud --yes`. Never print `backend/.env` or the database password.
4. Report the JSON summary. Success is `"ok": true` with 3640 rows in 45 tables and RLS on every table. If the command says the address is missing or the checks fail, say exactly what it printed and point to the runbook's "What it needs".
