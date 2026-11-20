Reset the live Ripple database (Supabase project "MSIS Capstone", behind https://msis-capstone.vercel.app) to the original baseline, following `docs/runbooks/reset-supabase.md`.

1. Read `docs/runbooks/reset-supabase.md`.
2. Tell the person, in one or two sentences, that this deletes every change anyone made on the live site and restores the original synthetic data (about 20 seconds), and that each browser clears its own pending requests and layout the next time it loads the site. Ask for a clear yes with the AskUserQuestion tool where available. Do not continue without it.
3. On yes, run from `backend/`: `.venv/bin/python -m app.cli reset-demo --cloud --yes` (one transaction; the site keeps working). Never print `backend/.env` or the database password. Only if it fails because the schema itself is broken, run `.venv/bin/python -m app.cli reset-cloud --yes` instead.
4. Report the JSON summary. Success is `"ok": true` with 2 projects, 3658 rows and `rls_on` equal to `tables` (47). Tell the presenters to open or reload the site. If the command says the address is missing or the checks fail, say exactly what it printed and point to the runbook's "What it needs".
