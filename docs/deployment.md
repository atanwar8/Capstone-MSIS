# Deployment: Vercel + Supabase

How Ripple runs in the cloud, set up on 15 Oct 2026 (branch `codex/cloud-launch`).
Live at **https://msis-capstone.vercel.app**. Production follows `main` since 20 Nov 2026 (Settings →
Environments → Production → Branch Tracking; it followed `codex/cloud-launch` until then), so a change
reaches the live site when its pull request is merged.
Locally nothing changes: SQLite, `uvicorn` and `npm run dev`, as in
[`development.md`](development.md).

```
 Browser ──► Vercel project "msis-capstone"
              ├─ /            static React app (ripple-ui/dist), Web Analytics
              └─ /api/*  ──►  Python function api/index.py = the FastAPI app (backend/)
                                   │  RIPPLE_DATABASE_URL (Vercel env var, never committed)
                                   ▼
                              Supabase project "MSIS Capstone" (Postgres 17, us-east-1)
                                   seeded by `python -m app.cli seed`, the same rows as SQLite

 Assistant tab ──► /api/assistant ──► the visitor's own model service (their key, their choice)
```

| Piece | Where | Notes |
|---|---|---|
| Frontend | Vercel, `ripple-ui/dist` | Built by `vercel.json` (`npm ci && npm run build` in `ripple-ui/`). Calls `/api` on its own origin, so no CORS. Vercel Web Analytics counts page views (`@vercel/analytics`, `src/main.tsx`). |
| Backend | Vercel Python function `api/index.py` | Imports `backend/app/main.py` unchanged: same routes, same server-side rights (D06). Dependencies in `api/requirements.txt`, kept equal to `backend/requirements.txt` by `backend/tests/test_deploy.py`. Region `iad1`, next to the database. |
| Database | Supabase project **MSIS Capstone** (ref `zbjbaalmrlwjeynwjtwf`, org "atanwar", free plan) | Postgres through Supabase's transaction pooler (port 6543). `backend/app/db.py` uses no pool of its own and no prepared statements, which the pooler needs. Row Level Security is on for every table with no policies, so Supabase's public REST API returns nothing; only the backend (the `postgres` role) reads and writes. |
| Assistant | The visitor's browser tab | No server key is needed: a visitor enters their own OpenAI-compatible address, model and key under **Model settings** (OpenRouter's free models, REALLMS, or another service). See *The assistant's keys* below. |
| GitHub | `atanwar8/Capstone-MSIS` | Vercel deploys every push: `main` to production (since 20 Nov 2026), every other branch as a preview. |

## Environment variables (Vercel → msis-capstone → Settings → Environment Variables)

| Name | Value | Needed |
|---|---|---|
| `RIPPLE_DATABASE_URL` | Supabase → Connect → **Transaction pooler** URI (`postgresql://postgres.zbjbaalmrlwjeynwjtwf:…@aws-…pooler.supabase.com:6543/postgres`). `postgres://` and `postgresql://` are accepted as given (`backend/app/config.py`). | Yes, Production and Preview |
| `RIPPLE_LLM_BASE_URL`, `RIPPLE_LLM_API_KEY`, `RIPPLE_LLM_MODEL` | A model service the deployment pays for itself | No. Without them each visitor brings their own key |

Never commit any of these. Locally they go in `backend/.env` (git-ignored; `backend/.env.example` is the template).

## First-time setup (done once)

1. **Supabase.** Project created (MSIS Capstone, us-east-1). In the dashboard:
   Project Settings → Database → *Reset database password* (generate one), then
   Connect → Transaction pooler → copy the URI with that password.
2. **Seed the database** from a developer machine:
   ```sh
   cd backend && source .venv/bin/activate
   RIPPLE_DATABASE_URL='<the pooler URI>' python -m app.cli seed
   ```
   (Or put the URI in `backend/.env` as `RIPPLE_CLOUD_DATABASE_URL` and run
   `python -m app.cli reset-cloud`, which also does the RLS step below.)
   This runs the Alembic migration and loads the data package: 3,661 rows in 47
   tables, identical to the local SQLite database. Then turn on RLS for every
   table (SQL editor, or the Supabase MCP):
   ```sql
   do $$ declare t text; begin
     for t in select tablename from pg_tables where schemaname = 'public' loop
       execute format('alter table public.%I enable row level security', t);
     end loop;
   end $$;
   ```
3. **Vercel.** Add New → Project → import `atanwar8/Capstone-MSIS`, name it
   `msis-capstone`. Leave the framework and commands as detected (they come
   from `vercel.json`). Add `RIPPLE_DATABASE_URL`, deploy. Then Settings → Git →
   Production Branch = `main` (Settings → Environments → Production → Branch
   Tracking), and Analytics → Enable.
4. **Check.** `https://<deployment>/api/health` answers `{"ok": true, "projects": 2, "synthetic": true, …}`; the
   sign-in page loads; signing in as Maya Thompson shows both projects.

## Resetting the cloud data

Every edit made on the live site is kept in Supabase. The demo is reset by hand,
never from the site (19 Nov 2026: the app's Reset demo button and its endpoint
were removed the day they were added, so nobody on the live site can wipe a demo
in progress): ask Claude Code to reset the demo (`/reset-supabase`), or run
`python -m app.cli reset-demo --cloud` from `backend/` (one transaction, about
20 s; browsers clear their own requests on their next load), or, to rebuild the
tables too, `python -m app.cli reset-cloud` (about 30 s),
with `RIPPLE_CLOUD_DATABASE_URL` in `backend/.env`. Full steps, rules for agents
and what is not reset: [`runbooks/reset-supabase.md`](runbooks/reset-supabase.md).

## When the database is paused

A free Supabase project is paused after about a week without activity. The
site still loads, but every request to the service fails and
`/api/health` answers 500 after a long wait (seen on 13 Nov 2026). To bring it
back: Supabase dashboard → project MSIS Capstone → Restore (a few
minutes); the data is kept as it was. Since 13 Nov 2026 `vercel.json` carries a
daily job (`crons`: `/api/health` at 12:00 UTC) that reads the database once a
day so the project stays active; it runs on the production deployment only.
Before any live demonstration, open `/api/health` and check it answers
`{"ok": true, …}`.

## The assistant's keys

A visitor's settings are kept in that browser tab only (`sessionStorage`) and
sent with each assistant request as `X-Ripple-LLM-Base`, `X-Ripple-LLM-Model`
and `X-Ripple-LLM-Key`. The backend uses them for that one call and never
stores, logs or returns the key (`backend/app/services/assistant.py`). It
accepts only an HTTPS address that resolves to a public host and follows no
redirects, so a visitor cannot aim the server at its own network. REALLMS
(IU) may answer only from the IU network; OpenRouter's free models work from
anywhere with a free key.

## Checks before a deploy

```sh
cd backend && python -m pytest -q                               # SQLite
docker run -d --name ripple-pg -e POSTGRES_PASSWORD=pw -p 55432:5432 postgres:17-alpine
RIPPLE_TEST_POSTGRES_URL=postgresql+psycopg://postgres:pw@127.0.0.1:55432/postgres python -m pytest -q
cd ../ripple-ui && npx tsc --noEmit && npm test && npm run build
```

Without Docker, on Supabase itself (19 Nov 2026). The suite creates and drops
only its own `ripple_test_*` databases on the Supabase server; the app's
database (`postgres`) is not written. The address comes from `backend/.env`
and is never printed:

```sh
cd backend
export RIPPLE_TEST_POSTGRES_URL="$(.venv/bin/python -c "from app.cloud import cloud_url; from sqlalchemy.engine import make_url; print(make_url(cloud_url()).set(drivername='postgresql+psycopg').render_as_string(hide_password=False))")"
.venv/bin/python -m pytest -q
```

Every query crosses the internet (about 60 ms from a laptop), so the run is
slow; splitting the tests across two or three processes (`pytest @shard.txt`, each a
list of test IDs from `pytest --collect-only -q`) runs them side by side, each
with its own template database. More is not faster: every query opens a new
connection (the pooler needs it, `backend/app/db.py`), so five processes ran
the laptop out of network ports after about 40 minutes ("Can't assign requested
address") and ten crashed the client library and had the pooler refuse the
laptop for a few minutes (the live site was unaffected both times).
