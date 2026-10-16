# Ripple — cross-team launch decision support

Ripple is a proof of concept for the **IU Kelley MSIS Capstone (S546, Fall 2026)**, built with an industry sponsor. It gives a program manager, team managers and employees one place to see how a product launch moves across teams: who works on what, who is booked above capacity and who could cover, how a slip ripples through dependencies to the launch date, and what a budget change would mean. It works at the level of **team commitments**, above tasks and tickets.

> **All data is synthetic.** No real people, teams, systems, dates or metrics appear anywhere, and nothing here is sponsor-approved. The sign-in page chooses who is acting in the demo (any password works); it is not authentication.

**Live demo:** https://msis-capstone.vercel.app (Vercel project `msis-capstone`, database on Supabase; how it is set up: [`docs/deployment.md`](docs/deployment.md)).

## How it fits together

```
 ripple-ui/  React app ─────────►  /api/*  backend/  FastAPI  ─────►  database
             (Vercel static site)          (Vercel Python function)  SQLite locally,
                                           every rule and permission  Supabase Postgres in the cloud
                                                  │
                                                  └──► the visitor's own AI model (Assistant tab)
 ripple-data-foundation-v0.3/  the synthetic data package the database is seeded from
```

- **Frontend** — [`ripple-ui/`](ripple-ui/README.md): React 19, TypeScript, Vite, Tailwind v4, shadcn/ui.
- **Backend** — [`backend/`](backend/README.md): FastAPI, SQLAlchemy, Alembic. The server decides who may see and do what (golden rule D06).
- **Data** — [`ripple-data-foundation-v0.3/`](ripple-data-foundation-v0.3/README.md): a verified synthetic launch with fourteen teams.
- **Cloud** — Vercel serves the app and the API from one project; Supabase hosts the Postgres database; GitHub pushes deploy automatically. Details in [`docs/deployment.md`](docs/deployment.md).

## Run it on your machine

You need **Python 3.12** and **Node.js 20.19+** (22 or 24 is fine).

```sh
# Terminal 1: the backend on http://127.0.0.1:8000
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.cli reset          # builds backend/var/ripple.db from the data package
uvicorn app.main:app --port 8000
```

```sh
# Terminal 2: the app on http://127.0.0.1:5174
cd ripple-ui
npm ci
npm run dev
```

Open http://127.0.0.1:5174, choose **Program manager** (Maya Thompson), type any password and sign in.

No backend? `VITE_RIPPLE_API=off npx vite --port 5175` in `ripple-ui/` runs an offline build on bundled data.

## What you can do

**Program manager** — a hub of every project, then six tabs per project:
- **Overview**: launch target and forecast, delivery progress, team progress by phase.
- **Workload**: each person's planned hours by day and week, over capacity flagged.
- **Timeline**: phases (A, B, C1 …) and gates on a board you can pan and zoom.
- **Dependencies**: the handoffs between teams and their status.
- **Budget revision**: a request to leadership with an email preview (nothing is sent).
- **Assistant**: who is booked above 1 FTE and who could cover ("Request person" asks their team manager), plus an AI assistant that answers questions about the project from the facts the app computes.

Across projects: **People & capacity** (teams, org charts, hours; CSV import), **Build new project** (lay teams out on a canvas), **What-if** (move a date and see what moves with it), **Attention items**, and **⌘K** search.

**Team manager** — their team's people, capacity, time off, time-off requests and staffing requests. **Employee** — the projects their team works on and their dependencies, with no budget or cost.

### The AI assistant: bring your own key

Open a project → **Assistant** → **Model settings**, pick a provider and paste an API key:

| Provider | Key | Notes |
|---|---|---|
| OpenRouter (free models) | Free at [openrouter.ai/keys](https://openrouter.ai/keys) | Works from anywhere; the default model is free |
| REALLMS (IU) | An IU REALLMS key | May only answer from the IU network |
| Any OpenAI-compatible service | That service's key | Enter its `https://…/v1` address and a model id |

The key stays in your browser tab and is sent only with your questions. Ripple never stores it, and closing the tab forgets it. The assistant explains and proposes; it never changes data (golden rule D12).

## Checks

| Where | Command | Expect |
|---|---|---|
| `backend/` | `python -m pytest -q` | 126 passed |
| `backend/` (Postgres) | `RIPPLE_TEST_POSTGRES_URL=… python -m pytest -q` ([how](docs/deployment.md#checks-before-a-deploy)) | 126 passed |
| `ripple-ui/` | `npx tsc --noEmit`, `npm test`, `npm run build` | clean, 103 checks, built |

## Repository layout

```
Capstone-MSIS/
├── README.md                      you are here
├── AGENTS.md / CLAUDE.md          rules, commands and conventions for contributors and AI agents
├── vercel.json, api/              the cloud deployment: build settings and the Python function entry point
├── backend/                       FastAPI + SQLAlchemy + Alembic: every rule, right and write
│   ├── app/                       api/ (routes, schemas) · services/ (one module per golden rule) · seed · cli
│   ├── migrations/ · seeds/       the schema; overlays loaded with the data package
│   └── tests/                     126 tests (SQLite, and Postgres on request)
├── ripple-ui/                     React app: src/ (screens, roles/, api/), tests/, tools/, archive/ (old builds)
├── ripple-data-foundation-v0.3/   the synthetic data package (fourteen teams), model docs, verifiers
├── ripple-data-foundation-v0.2/   the ten-team package of 11 Sep (history, never edited)
├── docs/                          handoff, architecture, development, deployment, glossary, API reference,
│                                  golden rules (backend-w4-w5/), UI reviews and rounds (ui-review/)
└── prototypes/                    an early single-file mockup (history)
```

## Read next

1. [`docs/handoff.md`](docs/handoff.md) — where the project stands, its history and open items.
2. [`docs/architecture.md`](docs/architecture.md) — how the three parts fit.
3. [`docs/development.md`](docs/development.md) — running, testing and changing things.
4. [`docs/deployment.md`](docs/deployment.md) — Vercel, Supabase and the assistant's keys.
5. [`AGENTS.md`](AGENTS.md) — the rules every change follows.
6. [`docs/readme/ripple-readme.pdf`](docs/readme/ripple-readme.pdf) — this README as a structured, printable engineering guide (source: `ripple-readme.tex`). [`docs/README.md`](docs/README.md) indexes every document.

## For developers: Agentation

`npm run dev` shows the [Agentation](https://www.agentation.com/install) toolbar (bottom right): click any element to leave a visual note an AI agent can act on. It is development-only and never ships to Vercel. To let Claude Code read the notes directly, run `claude mcp add agentation -- npx -y agentation-mcp server` once, then start the app with `VITE_AGENTATION_ENDPOINT=http://localhost:4747 npm run dev`.

## Status

Capstone proof of concept, 15 Oct 2026. The demo sign-in is not authentication, so the public deployment is a demonstration on synthetic data only (to put the live data back to the original: [`docs/runbooks/reset-supabase.md`](docs/runbooks/reset-supabase.md), or `/reset-supabase` in Claude Code). See [`docs/handoff.md`](docs/handoff.md) for what is open.
