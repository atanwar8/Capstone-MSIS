# Ripple — cross-team launch decision support

Ripple is a proof of concept for the **IU Kelley MSIS Capstone (S546, Fall 2026)** with an industry sponsor. It gives a program manager, team managers and leadership one place to see how a product launch moves across teams: who owns each deliverable, how a slip ripples through dependencies to the launch, who has capacity, what a change would cost, and what needs a decision. It works at the level of **team commitments**, above tasks and tickets.

> **All data is synthetic.** No real people, teams, systems, processes, dates or metrics appear anywhere, and nothing here is sponsor-approved. The sign-in page is a demonstration device that chooses who acts, not authentication.

## Quick start

Requirements: Python 3.12, Node.js 20.19+ or 22.12+.

```sh
# 1. The backend (FastAPI + SQLite) on http://127.0.0.1:8000
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.cli reset                 # builds the local database from the data package
uvicorn app.main:app --port 8000

# 2. The app (React + Vite) on http://127.0.0.1:5174, in a second terminal
cd ripple-ui
npm ci
npm run dev
```

Checks: `python -m pytest -q` in `backend/` (106 tests); `npm test` (97 checks), `npx tsc --noEmit` and `npm run build` in `ripple-ui/`. More in [`docs/development.md`](docs/development.md).

## Repository layout

```
Capstone-MSIS/
├── AGENTS.md                      rules, commands and conventions for contributors and AI agents
├── CLAUDE.md                      imports AGENTS.md, plus Claude Code specifics
├── backend/                       FastAPI + SQLAlchemy + SQLite + Alembic: every rule, right and write
│   ├── app/                       api/ (routes, schemas, deps) · services/ (one module per golden rule) · seed · cli
│   ├── migrations/ · seeds/       the schema; overlays imported with the data package
│   └── tests/                     106 tests
├── ripple-ui/                     React 19 + Vite 8 + Tailwind v4 + shadcn/ui: the screens
│   ├── src/                       App, sheets, Builder, Inbox …; api/ (connection); model.js; rights.js
│   ├── public/                    the offline build's scheduling logic
│   ├── tests/                     97 checks
│   └── archive/                   earlier builds, not loaded
├── ripple-data-foundation-v0.3/   the synthetic data package PKG-0003 (fourteen teams), model docs, verifiers
├── ripple-data-foundation-v0.2/   the ten-team package of 11 Sep (history, never edited)
├── docs/                          handoff, architecture, development guide, glossary, API reference,
│                                  golden rules and decisions (backend-w4-w5/), UI review and rounds (ui-review/)
└── prototypes/ripple-mockup.html  an early single-file mockup (history)
```

Project documents (charters, plans, RAID logs, minutes, decks) stay out of the repository.

## What the app does

**One project at a time** (the launch, `LI-0001`, or the Search refresh, `PRJ-0002`), in six views:
- **Overview** — launch target, delivery progress, budget against the approved budget (privileged roles only), team readiness, delivery pace, resource plans for a project still being planned.
- **Workload** — each person's planned hours by day and week across projects, over capacity flagged, never refused.
- **Deliverables** — search by name, team or code (`C-05`, `c5`); each opens a sheet with progress, forecast, acceptance criteria, dependencies, the weekly check-in and the resource-change re-forecast.
- **Timeline** — phases and gates on a board you can pan, zoom and rearrange.
- **Dependencies** — the handoff register and interface contracts.
- **Activity** — the project's history and the assumptions Ripple calculates with.

**Across projects**
- **People & capacity** — every team, its org chart, people and hours; the program manager creates teams or imports them from a CSV file; a team's manager adds people or imports them.
- **Build new project** — lay teams out on a canvas, link them, create the project on the server and ask each team for its resource plan.
- **What-if** — move a deliverable's date and see what else moves and why, the effect on the launch, the buffer and the cost; request a decision or apply it.
- **Inbox** — decisions for leadership (with notes), notifications to acknowledge or dispute, and the items that need attention.
- **⌘K / Ctrl+K** search, a demo sign-in that chooses who acts (not authentication), and a synthetic-data marker on every screen.

**Team manager and leadership** sign in to their own views: a team manager to one department (people, hours, time off, what the team owes the launch), leadership to the budget and completion answers, the dates, the gates and the decisions ([`docs/role-views/README.md`](docs/role-views/README.md)).

Who may see and do what is decided on the server (golden rule D06): a team manager's data never contains budget, cost, rates, the buffer or the hard stop.

## Documentation

Start with [`docs/handoff.md`](docs/handoff.md). Then [`docs/architecture.md`](docs/architecture.md), [`docs/development.md`](docs/development.md), [`docs/glossary.md`](docs/glossary.md) and the generated [`docs/api-reference.md`](docs/api-reference.md). [`docs/README.md`](docs/README.md) indexes every document and says which are authoritative. The golden rules are in [`docs/backend-w4-w5/decisions.md`](docs/backend-w4-w5/decisions.md); every UI decision is in [`docs/ui-review/DECISIONS.md`](docs/ui-review/DECISIONS.md).

## Tech stack

Backend: Python 3.12, FastAPI, SQLAlchemy 2, SQLite, Alembic, pytest. Frontend: React 19, TypeScript, Vite 8, Tailwind CSS v4, shadcn/ui (Radix), Lucide icons, Recharts, Sonner, Inter (bundled locally), Playwright for screenshots.

## Status

Capstone proof of concept, team draft, 30 Sep 2026. Not for deployment: there is no authentication, and the database is a local SQLite file. See [`docs/handoff.md`](docs/handoff.md) for what is open.
