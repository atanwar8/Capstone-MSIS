# Ripple — Cross-functional launch planning workspace

Ripple is the frontend prototype for the **W.W. Grainger × IU Kelley MSIS Capstone (Fall 2026)**. It gives program managers, team managers, and leadership one place to see how a product launch moves across teams: who owns what, how work hands off between teams, where the schedule is at risk, and what a date change would ripple into downstream.

> **All data in this repository is synthetic.** No Grainger people, systems, processes, dates, or metrics appear anywhere. There is no backend, no login, and no live integration.

---

## Repository layout

```
Capstone-MSIS/
├── ripple-ui/                     React + Vite frontend (the app)
│   ├── src/                       Application source
│   │   ├── App.tsx                Shell, navigation, project views
│   │   ├── Builder.tsx            "Build new project" canvas
│   │   ├── TimelineBoard.tsx      Movable phase timeline
│   │   ├── Panels.tsx             Team, deliverable, and scenario drawers (incl. org chart)
│   │   ├── ProjectFlow.tsx        Owner and analytics cards used on the canvas
│   │   ├── model.js               Data access, derived metrics, project creation
│   │   ├── components/ui/         shadcn/ui components (Radix primitives)
│   │   └── data/                  Synthetic launch data used by the app
│   ├── public/                    Scheduling and status logic loaded at runtime
│   ├── tests/                     Scheduling and visibility regression checks
│   ├── archive/                   Earlier versions and pre-change backups
│   └── README.md                  Frontend implementation notes
├── ripple-data-foundation-v0.2/   Data foundation package (model, dictionary, golden dataset)
│   ├── docs/                      Brief, staged design documents, handoff guide
│   ├── data/golden/               36 CSVs + baseline_project.json
│   ├── schemas/                   JSON schema for the baseline
│   └── tests/                     Authoring script and validator
└── prototypes/
    └── ripple-mockup.html         Early single-file UI mockup
```

Project documents (charters, plans, RAID logs, meeting minutes, and slide decks) are intentionally kept out of this repository.

---

## Running the frontend

**Requirements:** Node.js 20.19+ or 22.12+ and npm.

```sh
cd ripple-ui
npm install
npm run dev          # http://127.0.0.1:5174
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Production build into `ripple-ui/dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the scheduling and visibility regression checks |
| `npx tsc --noEmit` | Type-check the project |

The app must be served by Vite (or any static server for `dist/`); opening `index.html` directly from disk will not work.

---

## What the app does

**Project workspace**
- **Overview** — project scope, launch target, delivery progress, owner, team readiness, action queue, delivery pace chart, and a labor estimate.
- **Workload** — weekly planned hours and utilization by person and team.
- **Deliverables** — searchable, filterable list; each deliverable opens a detail drawer with progress, forecast, acceptance criteria, and connected work.
- **Timeline** — phases shown as cards on a board with a "today" marker. Drag the board to pan, drag a card to move it, drag its edges to change its dates, and zoom or fit to screen. Board adjustments are saved in the browser and do not change reported forecasts; **Reset layout** restores the plan.
- **Dependencies** and **Activity** — the handoff register and a project activity feed.

**Teams and people**
- **People & capacity** — every team's allocation at a glance.
- **Team drawer** — an org chart (manager and direct reports, people search, zoom and fit controls), current projects, capacity, and the team's deliverables.

**Build new project**
- Drag teams from the sidebar onto the canvas, move them freely, and **drag from the dot on any team's edge to another team** to create a handoff. Circular dependencies are blocked.
- Click a line to remove it (with undo).
- **Use launch template** loads a small example; **How the current project works** lays the current project out on the canvas — the project owner at the top, teams arranged by their handoffs, and an analytics card at the bottom showing who owns each metric.
- Creating a project automatically adds Q&A, Security, and Release gates.

**Planning and decisions**
- **What-if scenario** — change a deliverable's date and preview downstream impact, schedule slack, and indicative added cost. Program managers can apply the forecast; others can request a leadership decision.
- **Inbox** — risks and pending decisions.

**Across the app**
- Switch personas from the profile menu to see program manager, team manager, and leadership views (demonstration only, not real access control).
- ⌘K / Ctrl+K workspace search, JSON export, and browser persistence. **Reset demo changes** is in the profile menu.

---

## Data

- **Frontend data** lives in `ripple-ui/src/data/`: one synthetic launch with 40 commitments (39 not cancelled), 41 dependencies, 11 milestones, and 10 phases. The source's ten team groups are presented as fourteen functional teams.
- The demo is anchored to a **March 5, 2027** snapshot. Workload is planned allocation, not logged time, and costs use illustrative rates.
- **Data foundation** (`ripple-data-foundation-v0.2/`) documents how the model was designed — personas, launch lifecycle, conceptual and logical models, data dictionary, business rules, and the synthetic golden baseline. Start with its [README](ripple-data-foundation-v0.2/README.md) and `docs/handoff/HANDOFF_GUIDE.md`.
- App changes are stored in the browser's `localStorage` under `ripple.react.v4`; nothing is sent anywhere.

---

## Tech stack

React · TypeScript · Vite · Tailwind CSS · shadcn/ui (Radix) · Lucide icons · Recharts · Sonner · Inter (bundled locally)

---

## Status

Capstone prototype, team draft. Nothing here is sponsor-approved, and the scheduling logic is a calendar-day, finish-to-start approximation rather than a resource-optimization engine. See `ripple-ui/README.md` for calculation details and known limits.
