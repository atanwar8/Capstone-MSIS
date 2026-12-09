# Ripple — see how one change moves a whole launch

**Ripple is a coordination layer for cross-team product launches.** It sits above tasks and tickets, at the level of **team commitments**, and answers the questions a launch is decided on: *Will we hit the date? What is in the way? If this slips, who feels it? Who can cover, and what does it cost?*

Built for the **IU Kelley MSIS Capstone (S546, Fall 2026)** with an industry sponsor. **Live:** https://msis-capstone.vercel.app

**Project closeout (8 Dec 2026):** eight guides, the architecture diagrams and every screen, for anyone meeting Ripple for the first time, are in [`docs/closeout/`](docs/closeout/README.md).

> **All data is synthetic.** No real people, teams, systems, dates or metrics appear anywhere, and nothing here is sponsor-approved. The sign-in page chooses who is acting in the demo (any password works); it is not authentication.

---

## Contents

1. [The business case](#1-the-business-case)
2. [Who uses it, and what each person gets](#2-who-uses-it-and-what-each-person-gets)
3. [The ripple, in one story: someone goes on leave](#3-the-ripple-in-one-story-someone-goes-on-leave)
4. [How it works](#4-how-it-works)
5. [Data flows](#5-data-flows)
6. [The data model](#6-the-data-model)
7. [The golden rules](#7-the-golden-rules)
8. [Security and trust](#8-security-and-trust)
9. [Quality: how we know it works](#9-quality-how-we-know-it-works)
10. [Deployment and operations](#10-deployment-and-operations)
11. [Run it on your machine](#11-run-it-on-your-machine)
12. [Repository layout and further reading](#12-repository-layout-and-further-reading)

---

## 1. The business case

### The problem

A product launch in a large retailer is not one team's work. In the synthetic launch Ripple ships with, **fourteen teams** (product data, content, pricing, inventory, search, merchandising, experience, platform, reliability, security, compliance, Q&A, release, product category) hand **40 deliverables** to each other through **49 dependencies** and **gated checkpoints** on the way to one go-live date.

Each team plans in its own tool. Nobody sees the chain. So:

| What happens today | What it costs |
|---|---|
| Status is typed into slides and spreadsheets ("green") | A launch can read green until the week it slips |
| A slip in one team is discovered by the team that waits on it | Days lost before anyone with the authority to act hears of it |
| People are booked on several projects with nobody adding it up | Over-allocation is found when the work is late, not when it is planned |
| "What if this moves two weeks?" is a meeting | Decisions wait for the next status meeting |
| Leadership asks for a check-in deck | Program managers rebuild the same facts by hand every week |

### The solution

Ripple keeps one connected model of the launch (teams, people, commitments, handoffs, gates, calendars, rates) and **computes** everything else from it, live:

- **Status is computed, never typed.** A deliverable is blocked or at risk because of a fact (an open blocker, a forecast past its plan, a late upstream handoff), and Ripple says which fact.
- **Every change ripples.** Move one date, record one person's time off, and Ripple shows what moves with it, wave by wave, down to go-live, before anyone commits to it.
- **Capacity is counted across projects.** A person's hours on every project are added up day by day against their calendar, so a clash is flagged the moment it is planned.
- **The right person decides.** Rights are enforced on the server: a team manager staffs their own people, the program manager applies a schedule change, leadership reads.
- **The check-in writes itself.** What changed since the last check-in is a list, not a deck.

### The value, demonstrated

The demo (section 3) takes one person going on leave with nobody covering her work and, in a few minutes, shows the hours that now wait for her, every deliverable that moves because of it, and go-live sliding from 8 January to 17 March; then who on her team has the hours, and go-live coming back to 8 January once a manager approves the cover. Nobody adds anything up by hand. In a spreadsheet the same answer is a week of meetings.

### Scope of this proof of concept

| In scope | Not in scope (yet) |
|---|---|
| Team-commitment planning, dependencies, gates, capacity, what-if, budget forecast, notifications, three role views, an AI assistant that explains (never changes) data | Real authentication (SSO), integration with ticketing tools, real data, multi-tenant hosting |

---

## 2. Who uses it, and what each person gets

| Persona | Their question | What Ripple gives them |
|---|---|---|
| **Program manager** (P1) — owns the launch date | "Does the plan still land, what is in the way, and what do I do about it?" | A hub of every project; per project an Overview (target vs computed forecast, team progress with the reason behind every Blocked/At risk), Workload, Timeline, Dependencies (a report of what each deliverable is needed by, when, and why a date moved, with Team, Status and text filters, and a map), Budget revision, Assistant (who is over 1 FTE or away, and work left by someone moved to another project, every week earliest first, and who to request); What-if (move a date, someone is away, or move someone to another project); Attention items; Build new project |
| **Team manager** (P2) — owns a team's delivery | "Is my team delivering what it committed, with the right people?" | A sidebar view: **Requests** (time-off and staffing requests from every team they run), **People** (hours against capacity, projects, time off, Edit schedule, **Move** someone's hours to another project), **Timeline** |
| **Employee** — does the work | "What does my work hold up, and how do I ask for time off?" | A sidebar view: **My projects**, **Timeline**, **Dependencies** (what their team waits on, who waits on their team), **Time off** |
| **Leadership** (P3) — read-only | "On track or not, and do I need to step in?" | Modelled in the rights (reads everything, changes nothing; sees budgets, buffers and the internal hard stop with the program manager). This build has no leadership sign-in yet |

Personas and decision rights come from the data foundation: [`02_role_based_proto_personas.md`](ripple-data-foundation-v0.3/docs/foundation/02_role_based_proto_personas.md), [`03_decision_rights_and_information_flows.md`](ripple-data-foundation-v0.3/docs/foundation/03_decision_rights_and_information_flows.md).

---

## 3. The ripple, in one story: someone goes on leave

Friday 20 November 2026, week 8 of 17. The launch is on target for **Friday 8 January 2027**. Lena Fischer (Content & Digital Assets) is planned half time on two deliverables: content approvals (C-08) in the week of 23 November and the content test exit (C-25.1) in December. She has to go on leave from 23 November to 12 February, and nobody has been asked to cover her.

```mermaid
sequenceDiagram
    autonumber
    actor PM as Program manager (Maya)
    actor EMP as Employee (Lena)
    actor TM as Team manager (Elena, Content)
    participant R as Ripple service
    PM->>R: What-if: someone is away (Lena, 23 Nov – 12 Feb, no cover)
    R-->>PM: 5 deliverables move across 4 teams, go-live 8 Jan → 17 Mar (nothing saved)
    EMP->>TM: Time off 23 Nov – 12 Feb (leave)
    TM->>R: Approve → availability recorded
    R-->>PM: "Lena Fischer is away: go-live moves to Mar 17"<br/>72 h on C-08 and C-25.1 wait for her, with no cover
    R-->>PM: Go-live card: "Forecast Mar 17 · Lena Fischer away, was Jan 8"
    PM->>R: Assistant: Lena, 72 h over 4 weeks from 23 Nov, Julia Moreau has them all
    PM->>TM: Request person: Julia Moreau, 72 h over 4 weeks
    TM->>R: Approve → Julia's hours recorded as cover for Lena's work
    R-->>PM: Nothing waits any more, go-live back to 8 Jan
```

The forecast moved the moment the absence was recorded and came back by exactly the hours covered (40 of the 72 hours would have left go-live on 3 March). The steps each presenter clicks are in [`docs/demo/someone-away-demo.md`](docs/demo/someone-away-demo.md).

---

## 4. How it works

```mermaid
flowchart LR
    subgraph Browser
      UI["React app (ripple-ui/)<br/>three role views · What-if · map"]
    end
    subgraph Vercel["Vercel (project msis-capstone, region iad1)"]
      STATIC["Static site<br/>ripple-ui/dist"]
      API["Python function api/index.py<br/>FastAPI app (backend/)"]
      CRON["Daily cron → /api/health<br/>(keeps the database awake)"]
    end
    subgraph Supabase["Supabase (us-east-1)"]
      PG[("Postgres<br/>49 tables · RLS on every table")]
    end
    PKG["ripple-data-foundation-v0.3/<br/>synthetic data package (14 teams)"]
    LLM["The visitor's own AI model<br/>(key stays in the browser tab)"]

    UI -- "HTML, JS" --> STATIC
    UI -- "/api/* + X-Ripple-Actor" --> API
    API -- "SQLAlchemy via the transaction pooler" --> PG
    PKG -- "seed (D10) · manual reset (CLI)" --> PG
    UI -- "questions + facts (Assistant)" --> LLM
    CRON --> API
```

| Layer | Technology | What it owns |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind v4, shadcn/ui (Radix), Lucide, Recharts, React Flow | Screens, the three role views, the canvas builder, the ripple trace and map, browser-held requests |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic | Every rule, permission and write; scheduling on working days; capacity; cost; scenarios; notifications; the manual demo reset (CLI) |
| Database | SQLite locally, Supabase Postgres in the cloud | The single source of facts; status is never stored |
| Data | `ripple-data-foundation-v0.3/` | The verified synthetic launch the database is seeded from (66 + 67 automated checks) |
| Hosting | Vercel (static site + Python function + cron), GitHub (every push deploys) | Delivery |

Deeper: [`docs/architecture.md`](docs/architecture.md), [`backend/README.md`](backend/README.md), [`ripple-ui/README.md`](ripple-ui/README.md).

---

## 5. Data flows

### 5.1 One request, end to end

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as FastAPI route
    participant RG as Rights (D06)
    participant S as Service (one per rule)
    participant DB as Postgres
    B->>A: POST /api/... (X-Ripple-Actor: USR-017)
    A->>RG: actor_for(person) → roles in scope
    RG-->>A: allowed (role assignment) or 403
    A->>S: run the rule
    S->>DB: write in ONE transaction (commit or roll back)
    S-->>A: result
    A-->>B: JSON, then the browser reloads the workspace
```

### 5.2 Status is computed, never stored (invariant I-13)

```mermaid
flowchart LR
    F["Facts: progress updates, forecasts,<br/>impediments, handoff agreements, gates"] --> H["health(): blocked · at risk · on plan · done<br/>+ the reason in words"]
    H --> T["Team roll-up (Team progress)"]
    H --> L["Launch forecast vs target"]
    H --> N["Attention items"]
```

### 5.3 The ripple of a what-if (D07)

```mermaid
flowchart TD
    C["Move C-21 to 18 Dec"] --> P["Preview: schedule on working days<br/>(weekends + company holidays skipped,<br/>slack used first; checkpoints kept in order) — nothing written"]
    P --> W1["Ripple 1: C-32 Security review, C-25.5 test exit"]
    W1 --> W2["Ripple 2: C-26 Cutover"]
    W2 --> G["Go-live 8 → 18 Jan<br/>(the test exit crosses New Year's Day)"]
    G --> W3["After go-live: C-31, C-28"]
    P --> D{"Program manager decides"}
    D -- "Apply" --> A["Forecasts written as dated check-ins;<br/>every owning team notified"]
    D -- "Close" --> X["Nothing changes"]
```

### 5.4 Time off → capacity clash → the right people told (D01, D02, D12)

```mermaid
flowchart LR
    E["Employee asks for time off"] --> M["Their team manager approves<br/>(only they may, D06)"]
    M --> AV["Availability recorded"]
    AV --> CAP["Capacity recomputed day by day<br/>across every project"]
    CAP -- "hours planned on days away" --> NT["Notification to the program manager<br/>and the team: 'is away: go-live moves to …'<br/>(the forecast moves by itself, 5.5)"]
    NT --> AS["Assistant lists who has the hours to cover,<br/>every week earliest first (staying under 1 FTE)"]
    AS --> SR["One staffing request for all those weeks →<br/>that person's manager approves → the forecast comes back"]
```

### 5.5 Someone is away, moved off or double-booked: the forecast moves by itself

One rule covers every people change (`backend/app/services/absence.py`). For each person and working day, the hours planned for them on a project's deliverables are compared with what they can give that project. Time away lowers what they have. Being moved off (their hours on the project cut or removed from the plan) lowers what the project is staffed for. Being booked above their hours across projects splits what they have between the projects in proportion, so both projects share the slip. Whatever does not fit waits for them, after the planned end and after their return, and the forecast moves at once: the deliverable, everything downstream, the checkpoints in order and go-live. The program manager is told ("Lena Fischer is away: go-live moves to Mar 17", "… hours were cut …", "… is double-booked …").

**Moving someone between projects** (20 Nov 2026) is the same rule. Will Hastings works half on the launch and half on the Search refresh; when his team manager moves all his refresh hours to the launch for six weeks (team page, **Move**), his 108 h on the refresh's filter panel wait for him, the test exit and the release follow, and the refresh's go-live moves from Feb 26 to Mar 15 while the launch holds. The What-if previews it first (**Move someone**), and the Assistant lists the work left behind with the people who could take it. The demo, step by step: [`docs/demo/ripple-demo.md`](docs/demo/ripple-demo.md).

Nobody's spare hours absorb the work automatically. Cover counts only when a manager approves it (the Assistant's **Request person**), and then by exactly the hours covered. The What-if previews an absence ahead of time (**Someone is away**: person, dates, cover found); the API's staffing previews (a swap, extra hours) also say what happens to the other projects that person works on. A forecast a team reports, or a What-if the program manager applies, after the change wins over it. Every scenario Ripple handles, with the test that runs it, is listed in [`docs/scenarios.md`](docs/scenarios.md).

```mermaid
flowchart LR
    TM["Lena recorded away, moved off,<br/>or booked above her hours"] --> LOST["Her planned hours that no longer fit<br/>(holidays excluded) wait for her"]
    LOST --> COV{"Cover approved?"}
    COV -- "yes: those hours" --> LESS["Fewer hours wait"]
    COV -- no --> ALL["All of them wait"]
    LESS --> FC["Deliverable finishes after her return"]
    ALL --> FC
    FC --> RIP["Successors, checkpoints in order, go-live"]
    RIP --> SEE["Alert: 'go-live Jan 8 → Mar 17';<br/>go-live card: 'Lena Fischer away, was Jan 8'"]
```

### 5.6 Resetting the demo (manual, by design)

The live site has no reset button and no reset endpoint, so nobody on it can wipe a demo in progress. A person asks Claude Code to reset the demo (`/reset-supabase`), says yes, and the command runs on the database; each browser then clears its own requests on its next load.

```mermaid
flowchart LR
    ASK["Aryan asks Claude: reset the demo → yes"] --> CLI["python -m app.cli reset-demo --cloud"]
    CLI --> TX["One transaction on Supabase: empty every table,<br/>run the seeder again (D10); RLS stays on"]
    TX --> SEED["New import run → meta.seeded_at changes"]
    SEED --> BR["Each browser, on its next load: sees the new value,<br/>forgets its own requests and layout"]
```

---

## 6. The data model

The core of the 48 tables (the full dictionary: [`docs/backend-w4-w5/data-dictionary.md`](docs/backend-w4-w5/data-dictionary.md)):

```mermaid
erDiagram
    PROGRAM ||--o{ PROJECT : contains
    PROJECT ||--o{ PHASE : "is planned in"
    PROJECT ||--o{ MILESTONE : "has gates"
    PROJECT ||--o{ DELIVERABLE : commits
    PROJECT ||--o{ PROJECT_TEAM : involves
    TEAM ||--o{ PROJECT_TEAM : "takes part"
    CALENDAR ||--o{ TEAM : "sets working days"
    CALENDAR ||--o{ HOLIDAY : skips
    TEAM ||--o{ PERSON : employs
    TEAM ||--o{ DELIVERABLE : owns
    PHASE ||--o{ DELIVERABLE : groups
    DELIVERABLE ||--o{ DEPENDENCY : "upstream of"
    DELIVERABLE ||--o{ DEPENDENCY : "downstream of"
    DEPENDENCY ||--o{ HANDOFF : "agreed through"
    DELIVERABLE ||--o{ DELIVERABLE_MILESTONE : feeds
    MILESTONE ||--o{ DELIVERABLE_MILESTONE : "waits for"
    DELIVERABLE ||--o{ PROGRESS_UPDATE : "checked in"
    DELIVERABLE ||--o{ IMPEDIMENT : "blocked or at risk by"
    DELIVERABLE ||--o{ ACCEPTANCE_CRITERION : "accepted by"
    PERSON ||--o{ ROLE_ASSIGNMENT : holds
    PERSON ||--o{ AVAILABILITY : "is away"
    PROJECT ||--o{ RESOURCE_PLAN : "staffed by"
    TEAM ||--o{ RESOURCE_PLAN : plans
    RESOURCE_PLAN ||--o{ ALLOCATION : contains
    PERSON ||--o{ ALLOCATION : "booked in"
    PROJECT ||--o{ SCENARIO : "what-ifs"
    SCENARIO ||--o{ SCENARIO_CHANGE : proposes
    PROJECT ||--o{ CONSTRAINT : "target, buffer, hard stop"
    PROJECT ||--o{ NOTIFICATION : raises
    PERSON ||--o{ NOTIFICATION : receives
```

Also: rate cards (D03), cost items, approvals, assumptions and their sources (D12), the change log of every write, readiness requirements and launch scope, ID counters, and the import report of the seed.

**The baseline:** 2 projects (the launch and a smaller Search refresh), 14 teams, 3,661 rows, snapshot date **20 November 2026** (work from 28 Sep 2026, go-live 8 Jan 2027; AM-35 placed the calendar around the presentation, 19 Nov 2026).

---

## 7. The golden rules

Approved 28 September 2026 ([`docs/backend-w4-w5/decisions.md`](docs/backend-w4-w5/decisions.md)); every schema, service and screen change cites the one it implements.

| Rule | What it says |
|---|---|
| D01 | Calendars and holidays: work happens on a team's working days; company holidays are skipped |
| D02 | Capacity is a person's hours across every project, day by day |
| D03 | Rates, forecast cost and budget come from the rate card and planned hours |
| D04 | Ramp-up for someone new to a project, instead of a seniority multiplier |
| D05 | People and fourteen teams, as in the data package |
| D06 | Permissions are enforced on the server |
| D07 | Scenarios are previewed, reviewed and applied by the program manager |
| D08 | Gates and handoffs: named sign-offs, agreed contracts |
| D09 | Lifecycle states; health is derived, never stored |
| D10 | The migration from the data package is lossless and deterministic |
| D11 | Structured entry and integration (projects, teams, people, CSV) |
| D12 | Assumptions are stated; notifications follow rules; the assistant explains, never changes data |

---

## 8. Security and trust

- **Rights on the server (D06).** Every write checks the acting person's roles in scope; the browser only hides what the server would refuse anyway. The demo reset is not reachable from the site at all.
- **Restricted values.** Budgets, rates, buffers and the internal hard stop are returned to privileged roles only (invariant I-09).
- **Database.** Supabase with row-level security on every table and no public policies: only the API, holding the connection secret, reads or writes. Secrets live in Vercel and `backend/.env`, never in Git.
- **The assistant.** Visitors bring their own model key; it stays in their browser tab and is sent only with their questions. The assistant proposes; it never writes.
- **Synthetic data only.** A hashed list of prohibited real names is checked by the test suite; the sign-in is a demo persona picker, not authentication.

---

## 9. Quality: how we know it works

| Suite | Command | Result |
|---|---|---|
| Backend: rules, API, assistant, deployment, documentation | `cd backend && python -m pytest -q` | **367 tests** (129 + 186 demo + 16 absence + 22 staffing + 8 time-off + 6 staffing request tests): SQLite 366 passed, 1 skipped (Postgres-only); the reset tests also pass on Supabase Postgres |
| Frontend: scheduling, allocation, rights, search, CSV, phases, layout, demo combinations | `cd ripple-ui && npm test` | **516 checks** (406 for the demo: 71 builder combinations) |
| Type check and build | `npx tsc --noEmit && npm run build` | clean, built |
| Data package | `python3 verification/verify_baseline.py`, `verify_semantics.py` | 66/0/0/3 and 67/0/2/1 (PASS/FAIL/WARN/INFO) |
| The final demo in a real browser | `node ../docs/ui-review/tools/rehearse-w13.mjs --base …` (the team manager approves a waiting PTO; the program manager sees the ripple and gets cover) | 20 of 20: C4 won't fit, C-19 needed by C-25.5, Anika's PTO approved, the launch 10 days late (Jan 18), the What-if with 80 h cover holds Jan 8, Yusuf Kaya requested and approved, back on Jan 8 |
| More demo scenarios in a real browser | `node ../docs/ui-review/tools/rehearse-ripple.mjs --base …` (move someone between projects, then PTO during the launch) | 29 of 29: the What-if, the move, switching team manager and then role from the account menu, the refresh 17 days late with its reason, the Assistant's request approved, back on Feb 26; Lena's Dependencies is the shared report; Lena's PTO, the launch 14 days late, cover approved, back on Jan 8 |
| Someone on leave (earlier demo) | `node ../docs/ui-review/tools/rehearse-away.mjs --base …` (someone goes on leave) | 17 of 17: the What-if, the leave approved, go-live 8 Jan → 17 Mar, one cover request for all 4 weeks, back to 8 Jan |
| The retired PHP demo | `node ../docs/ui-review/tools/rehearse-demo.mjs --base …` | 15 of 15 |

What the demo tests cover, and what they found and fixed, is in [`docs/demo/readiness-report.md`](docs/demo/readiness-report.md).

---

## 10. Deployment and operations

| | |
|---|---|
| **Production** | Vercel project `msis-capstone`, production branch `main`: a merged pull request goes live; every other branch gets a preview |
| **Database** | Supabase project "MSIS Capstone" (Postgres, us-east-1) through the transaction pooler |
| **Keep-alive** | A daily Vercel cron calls `/api/health` so the free database never pauses |
| **Health** | `GET /api/health` → `{"ok": true, "as_of": "2026-11-20", "projects": 2, "synthetic": true}` |
| **Reset the demo** | Ask Claude Code "reset the demo" (`/reset-supabase`) and say yes. It runs `python -m app.cli reset-demo --cloud --yes`; browsers clear their own requests on their next load |
| **Roll back** | Promote the previous deployment in Vercel, or `git revert` and push |

Full guide: [`docs/deployment.md`](docs/deployment.md) · runbook: [`docs/runbooks/reset-supabase.md`](docs/runbooks/reset-supabase.md).

---

## 11. Run it on your machine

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

Open http://127.0.0.1:5174, choose **Program manager** (Maya Thompson), type any password and sign in. No backend? `VITE_RIPPLE_API=off npx vite --port 5175` in `ripple-ui/` runs an offline build on bundled data.

**The AI assistant:** a project → **Assistant** → **Model settings**, pick a provider (OpenRouter free models, IU REALLMS, or any OpenAI-compatible service) and paste a key.

`npm run dev` also shows the [Agentation](https://www.agentation.com/install) toolbar for visual notes (development only).

---

## 12. Repository layout and further reading

```
Capstone-MSIS/
├── README.md                      this business case
├── AGENTS.md / CLAUDE.md          rules, commands and conventions for contributors and AI agents
├── vercel.json, api/              the cloud deployment: build settings and the Python function entry point
├── backend/                       FastAPI + SQLAlchemy + Alembic: every rule, right and write
│   ├── app/                       api/ (routes, schemas) · services/ (one module per golden rule) · seed · cli
│   ├── migrations/ · seeds/       the schema; overlays loaded with the data package
│   └── tests/                     367 tests (SQLite, and Postgres on request); fixtures/ for the demo
├── ripple-ui/                     React app: src/ (screens, roles/, api/), tests/, tools/
├── ripple-data-foundation-v0.3/   the synthetic data package (fourteen teams), model docs, verifiers
├── ripple-data-foundation-v0.2/   the ten-team package of 11 Sep (history, never edited)
├── docs/                          demo/ (steps, readiness), handoff, architecture, development, deployment,
│                                  glossary, API reference, golden rules, UI reviews and rounds
└── prototypes/                    an early single-file mockup (history)
```

1. [`docs/demo/ripple-demo.md`](docs/demo/ripple-demo.md) — the demo, step by step: move someone between projects, then PTO during the launch; who decides what; the flow as a diagram.
2. [`docs/demo/someone-away-demo.md`](docs/demo/someone-away-demo.md) — the earlier demo (someone goes on leave), step by step for each presenter.
3. [`docs/scenarios.md`](docs/scenarios.md) — every project-management scenario Ripple handles (staffing, time off, cover, dependencies, checkpoints, What-if, cost, rights), what it does, and the test that runs it.
4. [`docs/demo/readiness-report.md`](docs/demo/readiness-report.md) — every combination tested for the earlier PHP demo (retired 19 Nov 2026), and the result.
5. [`docs/handoff.md`](docs/handoff.md) — where the project stands, its history and open items.
6. [`docs/architecture.md`](docs/architecture.md) and [`docs/development.md`](docs/development.md) — how it is built and changed.
7. [`docs/README.md`](docs/README.md) — the index of every document; [`docs/glossary.md`](docs/glossary.md) for any ID.

**Status:** capstone proof of concept on synthetic data, 20 November 2026. The demo sign-in is not authentication; the public site is a demonstration only.
