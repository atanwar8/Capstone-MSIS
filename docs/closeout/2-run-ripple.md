# 2. Run Ripple

There are three ways to see Ripple:

| Way | Needs | Good for |
|---|---|---|
| The live site, <https://msis-capstone.vercel.app> | A browser | Looking around, the demo |
| The connected app on your machine | Python 3.12, Node 22.12+ (or 20.19+), Git | Trying changes safely, rehearsing the demo, development |
| The offline design build | Node only | Design work without a backend (approximate dates) |

The commands below are run from the repository root (`Capstone-MSIS/`, or
`3 Code/Capstone-MSIS/` in the handoff package). They were last checked on
8 December 2026 with Python 3.12.15 and Node 25.6.

## 1. The connected app on your machine

**Backend** (terminal 1):

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate              # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m app.cli reset                # creates backend/var/ripple.db from the data package
uvicorn app.main:app --port 8000       # leave it running
```

`reset` deletes and rebuilds the local database: 47 data tables, 3,661 rows.
Check the backend at <http://127.0.0.1:8000/api/health>; it answers
`{"ok": true, "projects": 2, "synthetic": true, …}`. The interactive API
reference is at <http://127.0.0.1:8000/docs>.

**Frontend** (terminal 2):

```sh
cd ripple-ui
npm ci                                 # installs exactly what package-lock.json pins
npm run dev                            # http://127.0.0.1:5174
```

Open <http://127.0.0.1:5174> (Vite is required; opening the HTML file directly
does not work). The development server forwards `/api` to the backend on port
8000 and shows a small feedback toolbar (Agentation) that production does not
have.

**Sign in.** Choose a role, then a person, and type any password. Good starting
points: *Maya Thompson* (program manager), *Grace Kim* (team manager,
Experience), *Anika Rao* (employee). The account menu (your name, top right)
switches to anyone in any role.

**Start again.** Stop the backend, run `python -m app.cli reset-demo` (back to
the baseline, keeps the schema) or `python -m app.cli reset` (rebuilds
everything), then start it again. Each browser clears its own old requests on its
next load.

## 2. The offline design build

```sh
cd ripple-ui
VITE_RIPPLE_API=off npx vite --port 5175   # http://127.0.0.1:5175
```

It runs on the bundled JSON in `ripple-ui/src/data/` with no backend. Dates use
calendar-day approximations, so they can differ from the connected app's
working-day rules. Use it for visual work only.

## 3. Tests and checks

```sh
cd backend && python -m pytest -q
# 367 tests: 366 passed, 1 skipped (the one Postgres-only test)

cd ripple-ui && npm test && npx tsc --noEmit && npm run build
# 516 checks, a clean type check and a production build in ripple-ui/dist/
```

To run the backend tests on Postgres as well (Docker needed):

```sh
docker run -d --name ripple-pg -e POSTGRES_PASSWORD=pw -p 55432:5432 postgres:17-alpine
RIPPLE_TEST_POSTGRES_URL=postgresql+psycopg://postgres:pw@127.0.0.1:55432/postgres python -m pytest -q
```

**Rehearse the demo in a real browser** (with both servers running locally;
never against the live site). Each script signs in as each person, takes every
step, checks the result and resets the local database at the end:

```sh
cd ripple-ui
# the main story, 20 checks
node ../docs/ui-review/tools/rehearse-w13.mjs --base http://127.0.0.1:5174 --out /tmp/w13
# the two more scenarios
node ../docs/ui-review/tools/rehearse-ripple.mjs --base http://127.0.0.1:5174 --out /tmp/ripple
```

**Rebuild and verify the data package** (only after a data change; see guide 4):

```sh
cd ripple-data-foundation-v0.3
python3 scripts/upgrade_pkg0002_to_pkg0003.py && python3 scripts/export_csvs.py && python3 scripts/build_database.py
python3 verification/verify_baseline.py     # 66 PASS · 0 FAIL · 0 WARN · 3 INFO
python3 verification/verify_semantics.py    # 67 PASS · 0 FAIL · 2 WARN · 1 INFO
python3 scripts/build_manifest.py
```

Then rebuild the local database (`python -m app.cli reset`) and reseed the cloud
(section 5).

## 4. The cloud: Vercel and Supabase

The live site is one Vercel project serving both the built app and the API, and
one Supabase Postgres database ([diagram 1](diagrams/1-system-context.svg),
[diagram 7](diagrams/7-release-flow.svg)).

| Piece | Where | Notes |
|---|---|---|
| Source | GitHub `atanwar8/Capstone-MSIS` (public since 9 Dec 2026) | Every push deploys: `main` to production, every other branch to a preview URL |
| App and API | Vercel project `msis-capstone`, region iad1 | `vercel.json` builds `ripple-ui/` and serves `api/index.py` (the FastAPI app) for `/api/*` |
| Database | Supabase project "MSIS Capstone", us-east-1, Postgres 17 | Row-level security on every table; the app connects through the transaction pooler (port 6543) |
| Keep-alive | A Vercel cron calls `/api/health` daily at 12:00 UTC | A free Supabase project pauses after about a week without activity |

**Environment variables** (Vercel → Settings → Environment Variables; locally in
`backend/.env`, which Git ignores; `backend/.env.example` is the template):

| Name | Value | Required |
|---|---|---|
| `RIPPLE_DATABASE_URL` | Supabase → Connect → Transaction pooler URI, with the database password | Yes, for Production and Preview |
| `RIPPLE_CLOUD_DATABASE_URL` | The same URI, in `backend/.env` only, for the reset commands | Only on the machine that resets the live data |
| `RIPPLE_LLM_BASE_URL`, `RIPPLE_LLM_API_KEY`, `RIPPLE_LLM_MODEL` | An OpenAI-compatible model service the deployment pays for | No. Without them each visitor brings their own key |

Never commit any of these values.

**Set it up from nothing** (for example, under a new owner's accounts):

1. **Supabase.** Create a project. Project Settings → Database → reset the
   database password, then Connect → Transaction pooler → copy the URI.
2. **Load the data** from a developer machine: put the URI in `backend/.env` as
   `RIPPLE_CLOUD_DATABASE_URL` and run `python -m app.cli reset-cloud` from
   `backend/`. It creates the schema, loads the 3,661 rows and turns on
   row-level security for every table (about 30 seconds).
3. **Vercel.** Add New → Project → import the GitHub repository. Leave the build
   settings as detected (they come from `vercel.json`), add
   `RIPPLE_DATABASE_URL`, deploy. Then set the production branch to `main` and
   enable Analytics.
4. **Check.** `https://<your-deployment>/api/health` answers `{"ok": true, …}`;
   the sign-in page loads; Maya Thompson sees two projects.

## 5. Resetting the live data

Every action taken on the live site is saved. Before a demonstration, put the
data back to the baseline (the launch on target for 8 January, Anika Rao's time
off waiting) from a developer machine:

```sh
cd backend && source .venv/bin/activate
python -m app.cli reset-demo --cloud --yes   # ~20 s, one transaction
```

Use `python -m app.cli reset-cloud` instead only when the schema itself must be
rebuilt (after a new migration). There is deliberately no reset button on the
site, so nobody can wipe a demonstration in progress. The step-by-step runbook,
with checks, is [`docs/runbooks/reset-supabase.md`](../runbooks/reset-supabase.md).

## 6. The Assistant's model (optional)

The Assistant's recommendations work without any model. A language model only
adds a chat that phrases them. On the live site each visitor enters their own
OpenAI-compatible address, model and key under **Model settings**; they stay in
that browser tab, are sent with each request and are never stored or logged by
the server. Any OpenAI-compatible service works (OpenRouter's free models work
from anywhere).

## 7. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| The app loads but every screen says it cannot reach the service | The backend is not running on port 8000 (local), or the database is paused (cloud). Local: start `uvicorn`. Cloud: Supabase dashboard → the project → Restore, wait a few minutes, check `/api/health`. |
| `/api/health` takes long and answers 500 | The Supabase project is paused (see above). |
| Port 5174 or 8000 is already in use | Stop the other process, or run Vite with `--port 5176` and uvicorn with `--port 8001` (then change the `/api` proxy in `ripple-ui/vite.config.ts`). |
| Old requests or a moved layout appear after a reset | Reload the page: each browser compares the database's import time and clears its own saved state. |
| A new table is missing on the live site after a merge | The schema changed; run `python -m app.cli reset-cloud` once. |
| The live site shows someone else's changes | Others have used it; reset the live data (section 5). |
| `npm ci` fails | Node is too old; Vite 8 needs Node 20.19+ or 22.12+. |
| The demo numbers differ from guide 5 | The data is not at the baseline: reset it. |
