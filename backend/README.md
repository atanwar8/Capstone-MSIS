# Ripple backend

A FastAPI service built with SQLAlchemy and Alembic for the Ripple proof of concept: over SQLite on your machine, over Supabase Postgres in the cloud ([`docs/deployment.md`](../docs/deployment.md)). Every rule it applies comes from the golden rules D01–D12 in [`docs/backend-w4-w5/decisions.md`](../docs/backend-w4-w5/decisions.md), approved on 28 September 2026. **All data is synthetic.** Nothing here describes a real company, team, person, system, date or figure.

The persona switcher is a synthetic demo convenience, not sign-in. The acting person travels in the `X-Ripple-Actor` header, and the server checks every right itself (D06, D11).

## Run it

Python 3.12 is needed. Run these from `backend/`:

```sh
python3.12 -m venv .venv && source .venv/bin/activate   # 3.9 and 3.14 cannot install the pinned packages
pip install -r requirements.txt
python -m app.cli reset          # create var/ripple.db, migrate, seed (deletes the local database first)
uvicorn app.main:app --reload --port 8000
python -m pytest -q              # the rule and API tests (each test gets its own seeded copy)
```

Other commands:

```sh
python -m app.cli seed           # migrate and seed an empty database; an already-seeded one is left alone
python -m app.cli migrate        # schema only
python -m app.cli report         # the import report: hashes, row counts, transformations, warnings
python -m app.cli dictionary     # the data dictionary, generated from the model (docs/backend-w4-w5/data-dictionary.md)
python -m app.cli api-docs       # the API reference, generated from the app (docs/api-reference.md; a test checks it is current)
python -m app.cli reset-cloud    # put the LIVE Supabase database back to the baseline (asks first; docs/runbooks/reset-supabase.md)
```

Environment variables change where things are. `RIPPLE_DATABASE_URL` sets the database, with a default of the SQLite file `backend/var/ripple.db`; a `postgres://` or `postgresql://` address (Supabase's) is used through psycopg, and `python -m app.cli seed` with it fills an empty Postgres database. `RIPPLE_TEST_POSTGRES_URL` runs the tests on a throwaway Postgres server instead of SQLite. The assistant reads `RIPPLE_LLM_BASE_URL`, `RIPPLE_LLM_API_KEY` and `RIPPLE_LLM_MODEL` (`backend/.env`, see `.env.example`), all optional: a visitor's own key, sent from the Assistant tab in `X-Ripple-LLM-*` headers, always wins and is never stored. `RIPPLE_DATA_PACKAGE` sets the package to import, with a default of PKG-0003. `RIPPLE_DEMO_MODE=1` turns on the persona header and is on by default. Database files are never committed (D10).

The frontend's development server forwards `/api` to port 8000. See `ripple-ui/README.md`.

## How it is built

```
app/api/        HTTP only: request bodies (schemas.py), the acting person (deps.py), endpoints (routes.py)
app/services/   the rules, one module per golden rule (see app/services/__init__.py for the map)
app/models.py   what is stored: 45 tables following ERD v2 plus the package's supporting tables
app/seed.py     the deterministic import of the data package and the seed files
migrations/     Alembic migrations (0001 creates the schema)
seeds/          reviewed synthetic source records the backend adds to the package
tests/          one test file per rule area; the acceptance examples of the implementation plan
```

Three conventions hold everywhere:

- **Facts are stored and judgements are computed.** Health, gate outcomes, a person's state, cost and scenario impact are never columns. They are computed from the facts on every read, following invariant I-13 and D09.
- **One facts snapshot per request.** Every calculation reads `services.data.Data`, loaded once per request, so capacity, cost, health and schedule always agree.
- **One transaction per write.** A change, its change-log rows and its notifications commit or roll back together. IDs continue the package's series (PU-0037, APR-0051, RS-0044 and so on) in write order.

### What happens when a team manager saves a check-in

1. `POST /api/deliverables/CMT-0005/checkins` arrives with the manager's user ID in the header. `api/deps.py` turns the ID into an actor carrying the manager's active roles.
2. `services/checkins.py` checks the right: the owning team's manager, or that team's project manager on this project (D06). It then validates the counts and the state change against the package's own transition rules (V-CMT-09 to 13), and moves a weekend forecast to the next working day (D01).
3. The check-in is appended as a new progress update and never overwrites an older one. Every changed field is logged.
4. If the forecast moved later, the schedule engine computes the differential: the downstream deliverables that move and the launch before and after, in calendar and working days. The program manager and every team downstream receive a notification that carries it (D12).
5. Nothing is stored about health. The next read computes it again from the new facts.

## Where each golden rule lives

| Rule | Code | Tests |
|---|---|---|
| D01 calendars, holidays, dependency timing | `services/calendar.py`, `services/schedule.py` | `test_calendar.py`, `test_schedule_gates_health.py` |
| D02 capacity and multi-project allocation | `services/capacity.py`, `services/plans.py` | `test_capacity.py`, `test_workflows.py` |
| D03 rates, forecast cost, budget | `services/cost.py`, `services/approvals.py` | `test_cost.py` |
| D04 ramp-up, no seniority multiplier | `services/ramp.py`, `services/effort.py` | `test_workflows.py` |
| D05 people and fourteen teams | `seed.py`, `models.Person` | `test_seed.py` |
| D06 rights on the server, redaction | `services/rights.py`, `services/workspace.py` | `test_rights_api.py`, `test_synthetic.py` |
| D07 scenarios | `services/scenarios.py` | `test_workflows.py` |
| D08 gates and contracts | `services/gates.py`, `services/workflow.py` | `test_schedule_gates_health.py`, `test_workflows.py` |
| D09 lifecycle and health | `services/health.py`, `services/checkins.py` | `test_schedule_gates_health.py` |
| D10 lossless import | `seed.py` | `test_seed.py` |
| D11 structured entry | `services/intake.py` | `test_workflows.py` |
| D12 assumptions and notifications | `services/admin.py`, `services/notifications.py`, `services/suggestions.py` | `test_workflows.py` |

## The data

The seed imports **PKG-0003**, the fourteen-team data package in `ripple-data-foundation-v0.3/`, without changing it. Its SHA-256 is recorded in the import report. It adds:

- `seeds/display_overlay.json`: the synthetic names, titles, team labels, icons and team types the application shows. The package itself uses role labels only.
- `seeds/backend_reference.json`: the sources of the golden rules, the assumptions the calculations use (versioned, D12), the two working calendars, the six company holidays for 2026 to 2028, the synthetic rate card, code lists and gate policies.
- `seeds/project_b.json`: a second synthetic project that shares people with the launch, so the 20 h + 20 h case, a part-time overrun, hours booked during PTO, the contract pool, an unnamed request, a changed contract and a company holiday (Thanksgiving, Christmas and New Year's Day since AM-35) are all real in the data (D02).

The launch's allocations are derived from the package's deliverable assignments. They equal the frontend's `allocations.json` row for row, and the import report proves it every time.

**Time.** The business "today" is the package snapshot, Friday 20 November 2026 (AM-35 moved the calendar there on 19 Nov 2026), and every calculation uses it. App writes are stamped by a synthetic clock one second after the snapshot, then one more second per write. That keeps new check-ins after the seeded history. See `services/audit.py`.

## Changing things safely

- **A rate, an assumption or a cost line.** Use the API as the program manager (`POST /api/rates`, `PUT /api/assumptions/{key}`, `POST /api/projects/{id}/cost-items`). Versions are kept, and scenarios record the versions they used.
- **A team, a person, availability or a project.** Use the entry endpoints under `/api/teams`, `/api/teams/{id}/people`, `/api/people/{id}/availability` and `/api/projects`. The same forms reach the UI (D11).
- **A new column.** Add it to `app/models.py`, then run `alembic revision --autogenerate -m "..."`, review the file, and run `python -m app.cli migrate`. Check with `alembic check`.
- **A new rule.** Put the calculation in the matching service module, cite the D-ID in its docstring, and add a test that states the example in words. A detail the golden rules do not settle is asked for first and recorded in `decisions.md`.
- **Starting over.** `python -m app.cli reset` rebuilds the local database from the seed files. It is the only destructive command. Restart the running service afterwards: it keeps the previous database file open until it restarts.

## API overview

Every endpoint except `/api/health` and `/api/personas` needs the `X-Ripple-Actor` header. The status codes are: 403 when the actor's roles do not allow the action, 404 when the record does not exist, 409 when the request contradicts current facts (stale, overlapping, wrong state) and 422 when the input is invalid. No error message carries a restricted value.

| Area | Endpoints |
|---|---|
| Read | `GET /api/workspace`, `/api/capacity?from&to`, `/api/people/{id}/window`, `/api/projects/{id}/cost` (privileged), `/api/projects/{id}/events`, `/api/suggestions/overload` |
| Check-ins | `POST /api/deliverables/{id}/checkins`, `/resource-change/preview`, `/impediments`; `POST /api/impediments/{id}/state` |
| Gates and contracts | `POST /api/milestones/{id}/signoffs`, `/api/dependencies/{id}/contract`, `/api/handoffs/{id}/agree`, `/api/handoffs/{id}/remind`, `/api/consumers/{id}/ack` |
| Plans | `GET /api/plans/{id}`; `POST /api/projects/{id}/plans`, `/api/plans/{id}/allocations`, `/submit`, `/accept`; `PUT`/`DELETE /api/allocations/{id}`; `POST /api/allocations/check` |
| Scenarios | `GET`/`POST /api/projects/{id}/scenarios`, `POST /api/projects/{id}/scenarios/preview`; `POST /api/scenarios/{id}/decide`, `/apply` |
| Decisions | `POST /api/projects/{id}/budget-requests`, `/api/decisions/{approval_id}` |
| Notifications | `GET /api/notifications`, `POST /api/notifications/{id}/respond`, `POST /api/people/{id}/offer` |
| Entry | `POST /api/teams`, `/api/teams/{id}/people`, `/api/people/{id}/availability`, `/api/projects`; file import `POST /api/teams/import`, `/api/teams/{id}/people/import` |
| Admin | `GET/PUT /api/assumptions`, `GET/POST /api/rates`, `POST /api/projects/{id}/cost-items`, `DELETE /api/cost-items/{id}` |
| Assistant | `GET /api/assistant/status`; `POST /api/assistant` (program manager; proposes only, writes nothing) |

The assistant needs a model service: copy `.env.example` to `.env` (git-ignored) and fill in `RIPPLE_LLM_BASE_URL`, `RIPPLE_LLM_API_KEY` and, optionally, `RIPPLE_LLM_MODEL`. It calls an OpenAI-compatible chat endpoint (REALLMS at IU is Open WebUI; the key is an API key from Settings > Account > API keys) with the standard library, so there is no new dependency; the key never reaches the browser. Without it, the assistant reports that it is not connected and everything else works.

Every endpoint with its parameters, body and the service it calls: [`docs/api-reference.md`](../docs/api-reference.md), generated by `python -m app.cli api-docs`. The interactive reference is at `http://127.0.0.1:8000/docs` while the server runs.
