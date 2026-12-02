# Ripple frontend — React redesign

> **Stage 3 (28 Sep 2026): the app now runs against the Ripple backend.** Start the service first (`backend/README.md`: `python -m app.cli reset`, then `uvicorn app.main:app --port 8000`), then `npm run dev`; Vite forwards `/api` to port 8000. The persona switcher chooses who is acting (synthetic demo mode, not sign-in) and the server checks every right and leaves out what a person may not see (golden rules D01–D12 in `docs/backend-w4-w5/decisions.md`). Health, forecasts in working days, capacity, cost and notifications come from the server. If the service is not running the app says so and offers a retry; it never falls back to the bundled data. For design work without the backend, `VITE_RIPPLE_API=off npm run dev` (or the `ripple-ui-offline` launch entry on port 5175) runs the earlier offline build on the bundled data, unchanged. The notes below describe that offline build.

A frontend-only cross-functional planning workspace for the Grainger MSIS capstone. Rebuilt with React, Vite, Tailwind CSS, actual shadcn/ui components, Radix primitives, Lucide icons, and Recharts. The visual direction follows the supplied React Bits screenshots: near-black canvas, neutral cards, fine borders, white actions, and spacious tables.

## Run

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5174. This React version requires the Vite server; opening the source HTML directly is no longer supported.

```sh
npm run build
npm run preview
npm test
npx tsc --noEmit
```

The production output is `dist/` (git-ignored). Fonts are bundled locally. The default build needs the Ripple API on port 8000 (`npm run preview` forwards `/api` to it); the offline design build (`VITE_RIPPLE_API=off npx vite --port 5175`) runs on the bundled data with no backend. No external messaging, login or live integration with any sponsor system is involved.

## Role views

The app opens on a sign-in page with three exclusive views behind it. (9 Oct 2026: a **team manager**, the head of one department, signs in to their team's page, `src/roles/TeamManagerView.tsx`: their people's capacity, projects and time off, the time-off requests employees send, approved or denied there, and "Edit schedule". Approvals and edits are availability records, so they show in the program manager's Workload, person sheet and People & capacity; requests are kept in the browser (`src/timeoff.ts`); since 1 Dec 2026, connected to the service, they are a table of the service (`GET`/`POST /api/time-off`, `POST /api/time-off/{id}/decide`), so a request reaches the manager on any computer and the demo starts with one waiting. One team, Search, for now.) The other two, from 7 Oct 2026: **program manager**, who lands on a hub of every project as tiles (`src/Workspace.tsx`: name, people staffed, estimated completion) and opens a project's tabs — Overview, Workload, Timeline, Dependencies, Budget revision (a request to leadership with an email preview; no email is sent yet) and Assistant; and **employee** (`src/roles/EmployeeView.tsx`), who sees only the projects their team works on and their dependencies, with no budget or cost. Phases are labelled by stage (A, B, C1–C5 …, `src/phases.js`); a phase clicked in Team progress opens on the Timeline, outlined until the cursor moves. A sun / moon button switches between the warm dark and light themes (`src/theme.tsx`, `src/theme.css`). The Assistant tab (`src/Assistant.tsx`, `src/assistant-client.ts`) lists who is booked above 1 FTE with recommended cover ("Request person" sends a staffing request to the person's team manager, `src/staffing.ts`; since 1 Dec 2026, connected, a record of the service, `/api/staffing-requests`), and, connected to the backend with a model configured, answers questions about the project from the facts the app computes (backend `POST /api/assistant`; a visitor can enter their own API key under Model settings, kept in that browser tab only, or the server uses `backend/.env`; see `docs/deployment.md`). Any password is accepted (a proof-of-concept sign-in in `src/roles/session.ts`, not authentication). Attention items is a status view (notifications and what needs attention); decision requests and their approval are removed. The offline build carries two projects: the launch and a smaller one, "Search refresh" (9 people), exported from the backend's seed by `tools/export-project-b.py` into `src/data/project_b.json` (regenerate with the backend's Python after `python -m app.cli reset`). The team manager and leadership views, the Deliverables tab, the Overview's Action queue and the Activity tab were removed on 7 Oct 2026. Connected to the service, every save goes through the service's own endpoints and rules; what is not connected yet is listed in [`docs/role-views/README.md`](../docs/role-views/README.md). The code lives in `src/roles/`.

## Included workflows

- Overview with project summary, computed team readiness, action queue, cumulative schedule chart, and labor estimate.
- Weekly workload table, team filter, week navigation, planned hours, nonworking days, and utilization. Rows prioritize assigned work. This shows workspace resource assignments for the participating teams; additional local reservations remain at team level.
- Searchable/filterable deliverables, timeline, milestone criteria, dependency and handoff register, and project activity.
- Team drawers with a manager above connected direct reports, named people, responsibilities, weekly capacity, current projects, and allocations.
- Project builder with sidebar drag-and-drop, movable nodes, explicit handoff connections, cycle prevention, removable nodes/edges, a launch template, and keyboard-accessible team addition. Generated projects include Q&A, Security, and Release.
- Owning-manager progress, forecast, acceptance criteria, and narrative updates. Profile switching demonstrates team, program, and leadership permissions.
- What-if date changes with downstream impact, schedule slack, indicative added resource cost, program-manager apply, and leadership decisions in the local inbox.
- Cmd/Ctrl+K workspace search, JSON export, mobile navigation, and browser persistence. The offline design build has a browser-only Reset demo in the profile menu; the connected app has none (the demo is reset on the database, `docs/runbooks/reset-supabase.md`, and browsers clear their own requests afterwards, `src/reseed.js`).

## Sources and implementation

The uploaded weekly sync transcript remains the business-context source. Planning stays at the cross-team commitment level. Original JSON contains 40 commitments (39 noncancelled), 41 dependencies, and 11 milestones. Fourteen functional teams adapt the source's ten team groups without duplicating members; shared managers remain shared. All operational figures and names are synthetic demo data.

The original data is preserved. The preceding vanilla interface is archived in `archive/graphite-v3/`; earlier source backups also remain in `archive/`. The React application lives in `src/App.tsx`, `src/Panels.tsx`, `src/Builder.tsx`, and `src/model.js`; shadcn components live in `src/components/ui/`.

The shadcn CLI installed the actual open-source primitives from https://ui.shadcn.com/. Reference inspection covered React Bits dashboards and installation documentation at https://pro.reactbits.dev/docs/installation. The requested `@reactbits-pro/dashboard-9` install returned `Unauthorized: License key required`. No paid dashboard source was installed or copied. Its screenshot composition was recreated using shadcn components. UI/UX Pro Max guidance informed hierarchy, keyboard access, and responsive layout; the user's dark screenshot direction supersedes older light-theme notes.

## Calculations and limits

> **Offline design build only.** In the default, connected build every calculation below comes from the backend instead: working-day schedules (D01), dated hours × each named person's rate with estimates labelled (D03), ramp-up for people new to a project (D04), health and gates computed on the server (D09), and rights enforced on the server (D06). See `docs/architecture.md`.

`public/ripple.logic.js` derives health from source facts; accepted work is not automatically complete. `public/impact.js` is a calendar-day finish-to-start approximation supporting lag, slack, cycle detection, informational-link exclusion, and protection of completed work. It is not a resource-optimization engine.

Baseline labor cost uses assignment fractions, inclusive calendar weeks, and illustrative rates: lead $150/hour, senior $120, mid $90, junior $60, resource pool $100. New-project estimates use reserved weekly hours, the project duration, and $90/hour. Added scenario hours estimate cost but do not automatically shorten dates. Capacity is anchored to the March 5, 2027 snapshot. Workload is planned allocation, not logged time.

Personas are frontend demonstrations, not authorization boundaries. Team-manager exports omit restricted constraints and decision records. Changes remain in localStorage under `ripple.react.v4`; the prior `ripple.frontend.v3` state can be imported on the same origin. Storage on another localhost port is separate.

## Verification

Production build, TypeScript check, and the 516 checks of `npm test` (17 scheduling/visibility, 23 allocation, 33 rights, 14 search, 10 CSV, 6 phase labels, 7 new-project layout, 406 demo combinations, reset and What-if checks) pass. Browser checks covered the four-report Platform org chart, weekly navigation, scenario impact, decision submission and leadership approval, connected project creation, manager allocation, progress editing, reload persistence, deliverable search, and a 390px phone layout with no page-level horizontal overflow. Test-created records were reset afterward.
