# Ripple architecture

How the three parts of the repository fit together, where each rule lives, and
what flows where. Written 30 Sep 2026 from the code at the head of
`codex/handoff-docs`; when this file and the code disagree, the code wins and
this file is wrong.

## The three parts

| Part | Folder | What it is | Authoritative for |
|---|---|---|---|
| Data package | `ripple-data-foundation-v0.3/` | The synthetic golden baseline (PKG-0003): one product launch run by fourteen teams, as JSON, CSVs and a verified SQLite build, with the model and foundation documents | What the launch contains: teams, people, deliverables, dependencies, gates, history, provenance |
| Backend | `backend/` | FastAPI + SQLAlchemy 2 + Alembic, over SQLite locally and Supabase Postgres in the cloud. Imports the package, holds the rules (golden rules D01–D12), answers the screens | Every calculation, every right, every write |
| Frontend | `ripple-ui/` | React 19 + Vite 8 + Tailwind v4 + shadcn/ui. The screens | Presentation only: in connected mode it computes no business rule |

`ripple-data-foundation-v0.2/` is the earlier ten-team package, kept unchanged
as history. `docs/` holds requirements, decisions, reviews and records (index:
[`docs/README.md`](README.md)).

```mermaid
flowchart LR
  subgraph Build["Data package (build time)"]
    P2["data/archive/baseline_project_pkg0002.json"] -->|"scripts/upgrade_pkg0002_to_pkg0003.py<br/>amendments AM-26 … AM-34"| P3["data/baseline_project.json<br/>(PKG-0003)"]
    P3 --> CSV["export_csvs.py → data/csv/"]
    P3 --> SQLITE["build_database.py → verification DB"]
    SQLITE --> VER["verify_baseline.py · verify_semantics.py"]
  end
  subgraph Backend["backend/ (run time)"]
    SEED["app/seed.py<br/>+ seeds/*.json overlays"] --> DB[("backend/var/ripple.db<br/>SQLite, never committed")]
    DB --> DATA["services/data.py<br/>Data snapshot per request"]
    DATA --> SVC["services/*<br/>one module per golden rule"]
    SVC --> API["api/routes.py<br/>/api/…"]
  end
  subgraph UI["ripple-ui/ (browser)"]
    BOOT["api/Boot.tsx · api/live.ts"] --> ADAPT["api/adapter.js"] --> MODEL["model.js (M)"] --> SCREENS["roles/Gateway.tsx → App.tsx (program manager), EmployeeView"]
    SCREENS -->|"act(): POST/PUT/DELETE, then reload"| BOOT
  end
  P3 -->|"python -m app.cli reset"| SEED
  API -->|"GET /api/workspace (redacted per person)"| BOOT
```

## Data flow

**Build time (data workstream).** The package is never edited by hand. Every
change is a recorded amendment in `scripts/upgrade_pkg0002_to_pkg0003.py`,
which rebuilds `data/baseline_project.json` deterministically from the
archived PKG-0002 and refuses to write if a guard rail fails (duplicate IDs,
team counts, working-week windows, prohibited terms). The CSVs, the
verification SQLite and `MANIFEST.md` are regenerated from it, and two
independent verifiers check it (`verify_baseline.py`, 66 structural checks;
`verify_semantics.py`, 67 checks that every state is earned). History of the
amendments: `ripple-data-foundation-v0.3/CHANGELOG.md`.

**Seeding (backend).** `python -m app.cli reset` deletes the local database,
runs the Alembic migration (`migrations/versions/0001_initial_schema.py`) and
imports, in one transaction (`app/seed.py`, golden rule D10: lossless and
deterministic):

1. the package JSON (read, never changed);
2. `seeds/display_overlay.json` — the names, titles, team labels, icons the
   screens show (the package uses role labels), and the launch's synthetic
   approved budget;
3. `seeds/backend_reference.json` — sources of the golden rules, calculation
   assumptions, calendars and company holidays, rates, code lists, gate
   policies;
4. `seeds/project_b.json` — the second synthetic project, the Search refresh
   (PRJ-0002), which shares people with the launch (D02).

The import report (`python -m app.cli report`) and `tests/test_seed.py`
check it against the package.

**Reading (every screen).** The browser asks for one document,
`GET /api/workspace`, as the acting person (header `X-Ripple-Actor`). The
backend builds a `Data` snapshot of the whole database (`services/data.py`;
the data set is hundreds of rows, so one snapshot per request keeps every
number consistent), runs the rule services over it and returns everything that
person's screens need, **already redacted** (`services/workspace.py`, D06): a
team manager's copy contains no budget, cost, rates, buffer policy or hard
stop at all. `api/adapter.js` turns it into the shapes the screens were first
built on (the bundle, history, assignments, allocations), and `model.js`
(`M.hydrate`) holds it for the components.

**Writing.** A component never changes server facts in local state. It calls
`act(() => post(…), message)` (`api/live.ts`): the request goes to the API,
the route runs the service inside `write()` (`api/deps.py`: one transaction,
commit on success, roll back on any error), the service checks the right
(`services/rights.py`), validates, writes and records a change-log row
(`services/audit.py`), and the browser reloads the acting person's workspace.
Errors come back with the server's reason: 403 not allowed, 404 no such
record, 409 conflict with current state, 422 invalid input (`app/main.py`).

## Connected and offline modes

| | Connected (default) | Offline design build |
|---|---|---|
| Started with | `npm run dev` (needs the API on :8000) | `VITE_RIPPLE_API=off npx vite --port 5175` |
| Data | the backend's workspace | `ripple-ui/src/data/*.json` (bundled synthetic data) |
| Rules | computed by the backend | `public/ripple.logic.js` and `public/impact.js` (`window.RippleLogic`, `window.RippleImpact`), calendar-day approximations |
| Persona switch | localStorage `ripple.api.v1` → `personaId` = a user ID | localStorage `ripple.react.v4` → `personaId` = `maya`, `category`, `daniel` … |
| Writes | the API | browser storage only |

`M.LIVE` is true in connected mode; components branch on it where the two
differ (for example the budget card, the What-if preview, the entry forms,
which only appear when connected). The offline build exists for design work
and for `docs/ui-review/tools/capture.mjs`; new behaviour is built for the
connected mode first.

## In the cloud (15 Oct 2026)

The same code runs on Vercel and Supabase; nothing in the rules or screens
changes. Vercel serves `ripple-ui/dist` as static files and runs `api/index.py`,
which imports `backend/app/main.py`, as one Python function for every `/api/…`
request (`vercel.json`). The function reads `RIPPLE_DATABASE_URL`, a Supabase
Postgres address through its transaction pooler; `backend/app/db.py` opens a
connection per request (no pool, no prepared statements) because each function
instance is short-lived. Supabase's own REST API is closed (Row Level Security
on, no policies), so the backend stays the only way in and its rights (D06)
still decide everything. The Assistant tab sends a visitor's own model settings
in `X-Ripple-LLM-*` headers; the backend checks the address and uses them for
that call only. Setup, secrets and resetting the data: [`deployment.md`](deployment.md).

```mermaid
flowchart LR
  B["Browser"] --> V["Vercel: ripple-ui/dist + Web Analytics"]
  B -->|"/api/…"| F["Vercel function api/index.py → backend app"]
  F -->|"RIPPLE_DATABASE_URL (pooler :6543)"| S[("Supabase Postgres<br/>MSIS Capstone")]
  F -->|"visitor's key, HTTPS, public host only"| L["OpenAI-compatible model"]
  G["GitHub push"] --> V
```

## Rights and redaction

- **The server decides** (`backend/app/services/rights.py`, D06). A right comes
  from a scoped role assignment (a team manager is scoped to their team, a gate
  approver to their gate), not from the persona view. `PM_ONLY` lists what only
  the program manager may do: create teams and projects, request and accept
  plans, decide and apply scenarios, change dates, send to leadership, edit
  assumptions, rates and cost lines. The owning team's manager edits that team's plan, people and
  availability; leadership approves budgets and is otherwise read-only.
- **Restricted values are omitted, not hidden** (`services/workspace.py`):
  budget, cost, rates, buffer policy and the hard stop reach only the program
  manager, a portfolio manager and leadership (invariant I-09 for the hard
  stop). Error messages and scenario explanations never carry them.
- **The frontend mirrors the rules only to decide what to show**
  (`ripple-ui/src/rights.js`, `M.can(me, right, target)`), so a button a person
  may not use is not drawn. `tests/rights.test.mjs` keeps the mirror honest;
  the server still refuses on its own.
- **The persona switcher is not authentication** (D11). `X-Ripple-Actor` names
  the acting user in this synthetic demo; `RIPPLE_DEMO_MODE=0` makes the API
  refuse every request that needs an acting person (501) until a real sign-in
  replaces the header.
- **The sign-in page is the same device** (`ripple-ui/src/roles/session.ts`):
  choosing a role and an account chooses who acts (any password is
  accepted), the Gateway loads the program manager's workspace, and every
  request still carries `X-Ripple-Actor`. Nothing is verified. The employee
  view has no service account and hides budget and cost in the browser only.

## Backend map

```
backend/
├── app/
│   ├── main.py          FastAPI app, CORS for :5174, error → status mapping
│   ├── config.py        paths and env overrides (RIPPLE_DATABASE_URL, RIPPLE_DATA_PACKAGE, RIPPLE_DEMO_MODE)
│   ├── db.py            engine and sessions (SQLite foreign keys on)
│   ├── models.py        the schema (ERD v2 + PKG-0003 supporting tables)
│   ├── seed.py          the lossless import (D10)
│   ├── cli.py           migrate · seed · reset · report · dictionary
│   ├── api/
│   │   ├── deps.py      session, Data snapshot, acting person, write()
│   │   ├── schemas.py   request bodies (types only; rules live in services)
│   │   └── routes.py    every endpoint, grouped by what the screens do
│   └── services/        one module per rule; each opens with the rule it implements
├── migrations/          Alembic (one initial migration)
├── seeds/               the three overlay files above
└── tests/               353 tests (SQLite; Postgres with RIPPLE_TEST_POSTGRES_URL, Supabase included), one file per rule group (test_docs.py keeps the API reference current), each test on a fresh seeded copy
```

| Rule | Service module(s) |
|---|---|
| D01 calendars, holidays, working-day scheduling | `calendar.py`, `schedule.py` |
| D02 capacity, availability, multi-project allocation | `capacity.py`, `plans.py` |
| D03 rates, forecast cost, budget | `cost.py`, `admin.py` (rates, cost lines), `approvals.py` |
| D04 ramp-up instead of a seniority multiplier | `ramp.py`, `effort.py`, `checkins.py` |
| D05 people and fourteen teams | `seed.py`, `intake.py` |
| D06 rights enforced on the server | `rights.py`, `workspace.py` |
| D07 scenario review and application | `scenarios.py`, `schedule.py` |
| D08 gates and handoffs | `gates.py`, `workflow.py` |
| D09 lifecycle and derived health | `health.py` |
| D10 lossless migration | `seed.py`, `audit.py` |
| D11 structured entry and integration | `intake.py` (forms and file imports), `workspace.py` |
| D12 assumptions, notifications, assistant boundary | `admin.py`, `notifications.py`, `suggestions.py`, `events.py` |

`backend/README.md` walks one request end to end and lists every endpoint;
[`docs/api-reference.md`](api-reference.md) is generated from the running app.

## Frontend map

```
ripple-ui/
├── index.html           loads public/ripple.logic.js and public/impact.js, then src/main.tsx
├── public/              the offline scheduling and status logic (window.RippleLogic, window.RippleImpact)
├── src/
│   ├── main.tsx         renders <Boot><Gateway/></Boot>
│   ├── api/             Boot.tsx (first load, errors, retry) · live.ts (LIVE_MODE, workspace load, act) ·
│   │                    client.ts (fetch with X-Ripple-Actor) · adapter.js (workspace → screen shapes)
│   ├── roles/           the sign-in page and the employee view (7 Oct 2026: program manager and employee only):
│   │                    Gateway.tsx (route → view) · Login.tsx · session.ts (roles and accounts; any password) ·
│   │                    EmployeeView.tsx (an employee's projects, dependencies and time-off requests) ·
│   │                    TeamManagerView.tsx (a department's people, schedules and requests) · kit.tsx (top bar, profile
│   │                    card, segmented toggle) · AccountMenu.tsx · roles.css
│   ├── model.js         M: the data the components read, derived values, offline fallbacks
│   ├── rights.js        who may do what (mirror of the server's rules, for showing controls)
│   ├── App.tsx          shell, navigation, pages (workspace, projects, builder, capacity, inbox, lab) and the
│   │                    project views (overview, workload, timeline, dependencies, budget, assistant)
│   ├── Workspace.tsx    the workspace hub of project tiles and the budget revision request
│   ├── Panels.tsx       sheets: TeamPanel (team, org chart, hours), CommitmentPanel (deliverable, check-in,
│   │                    resource change), ScenarioPanel (What-if)
│   ├── Builder.tsx      the new-project canvas and ProjectPlans (resource plans)
│   ├── TimelineBoard.tsx · TeamMap.tsx · ProjectFlow.tsx   timeline board, team map, canvas cards
│   ├── Notifications.tsx · Attention.tsx                   Attention items notifications and the attention table
│   ├── Checkin.tsx · PersonSheet.tsx                       weekly check-in sheet, person sheet
│   ├── Intake.tsx       entry forms: add a person, availability, new team, cost lines, file import
│   ├── DesignLab.tsx    the design lab page (proposal variants, lab.css)
│   ├── allocations.js · search.js · csv.js   pure helpers (tested in tests/)
│   ├── data/            the offline build's bundled synthetic data
│   ├── components/ui/   shadcn/ui components
│   └── index.css        all app styles (palette in :root is frozen)
├── tests/               516 checks (node, no framework)
├── tools/               scripts that derive src/data/allocations.json and ripple.history.json
└── archive/             earlier builds, kept for history (not loaded)
```

## Invariants that hold everything together

- **Status is computed, never stored** (I-13): deliverable health, gate
  outcomes and attention items are derived on each request (`health.py`).
- **The hard stop and the buffer policy are privileged** (I-09, D06).
- **One transaction per write, one change-log row per change** (`write()`,
  `audit.log_change`); a failed request adds nothing.
- **The seed is deterministic and lossless** (D10); the local database is
  disposable (`backend/var/`, git-ignored) and rebuilt with `reset`.
- **Business rules exist once**: in the backend for the connected app. The
  frontend shows what the server computed and never recomputes a date, a cost
  or a right from its own copy.
- **All data is synthetic**; prohibited names are checked by hash in
  `backend/tests/test_synthetic.py` and in the upgrade script.
