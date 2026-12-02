# Role views: program manager, team manager and leadership

> **7 Oct 2026:** the team manager and leadership views
> described below are removed. The app now has two views — program manager
> and employee — and accepts any password; see
> [`ripple-ui/README.md`](../../ripple-ui/README.md). This page records the
> role views as they were built and reviewed.

Branch `codex/role-views-polish` (Aryan, 29 Sep 2026), merged with `main` on 1 Oct 2026 so it carries the backend, the connected app and PKG-0003. Every name, date and figure is synthetic.

## Run it

The connected app (`docs/development.md`, section 2): start the API, then `npm run dev` in `ripple-ui/`, and open http://127.0.0.1:5174. The offline design build (`VITE_RIPPLE_API=off npx vite --port 5175`) runs the same screens on the bundled data and keeps every change in the browser.

| View | Link | Sign in |
| --- | --- | --- |
| Program manager | http://127.0.0.1:5174/#/program | password `P` |
| Team manager | http://127.0.0.1:5174/#/team | pick a department, then its capital first letter (Merchandising → `M`) |
| Leadership | http://127.0.0.1:5174/#/leadership | password `L` |

The passwords are a demo rule in `src/roles/session.ts`, not access control: signing in chooses who acts, as the persona switcher did (D11), and the service still checks every right (D06). **Reset demo changes** (program manager's account menu) clears what the offline build saved in the browser; connected, the facts live in the service (`python -m app.cli reset` in `backend/` starts it over).

## The three views

**Program manager.** The existing workspace, with Deliverables as a board:

- the launch's ten phases along the top, L0 to L9 (Scope to Stabilise, each with its progress and health; a click filters the board);
- columns in the ERD v2 lifecycle (Proposed, Accepted, In progress, Delivered, Closed), labelled "Stage" apart from the "Health" chips above, with delivered work not yet complete counted beside its column ("7 · 2 at risk"); a card leads with the deliverable's name, the code beneath, and says "waits on n" for unfinished predecessors; the page scrolls once and the column heads stay in view (round 11);
- **+** on Proposed to propose a new deliverable to a team, with the phase, due date and gate defaulted from the team's current work and the name suggested from product-launch templates;
- a card's panel has one next-step button for the owning team (**Accept**, **Start**, **Mark delivered**), **Waiting on** and **Unblocks**, **Done when**, and the history. A delivered deliverable closes through its team's check-in once every receiving team has confirmed receipt (D08, D09); the board has no program-manager review (removed in round 8, X1; decision RV7).

**Team manager.** One department only, as a dashboard:

- **Hours assigned** by week ("20h of 80h", the Workload grid's form, with an amber "over capacity" flag only when the team is over) and **Free to staff** (two graphs, the week arrows move both);
- **Due next** (the team's next deliverables, each with what it waits on and whether that has slipped, round 9 h60) and **Needs you** (proposals to accept, notices to acknowledge or dispute with an optional note as the Inbox offers, round 9 h58; people over capacity);
- people as cards in the sponsors' three words, **Assigned**, **Unassigned** or **Away** (the record's word, e.g. PTO), in the Workload grid's tones, with "· over capacity" in amber after the hours when the week is over (D02: a flag, never a state; a full week is not red); the filter chips use the same words; the week day by day, and what they are on;
- a person opens to their hours, a month calendar (PTO as a red block, company holidays marked, **Log time off** in the service's six reasons with the share of the week still available, round 10 RF4; the chosen day lists what the person is on and the free hours, with no clock times, round 8 X3) and their reporting line, under a header laid out as the workspace's sheets (round 10 h75);
- the **reporting structure** (from the account menu, and the profile's Reporting line tab) is the workspace's org chart: Leadership and the portfolio manager where the data names one, the manager, and the reports with their availability and free hours, the person whose profile is open selected (round 10 h74);
- a deliverable in **Due next** opens to its facts, who is on it, and **Record check-in**, the workspace's own check-in sheet (N of M, forecast, reason, criteria), through which its stage moves (round 9 h59; **Accept** stays for a proposal);
- a manager of two functional teams (the four split pairs) switches between them in the page head; the address keeps the choice (round 9 h61);
- **Deliverables**: the team's work on a small schedule against today and the target date;
- **Add person**: name, title, level and weekly hours (40, 32, 20 or any number from 1 to 40, round 10 h78), plus optional time off; the save confirms in plain words, and **Import people from a file** opens the workspace's import (round 9 h62).

**Leadership.** The two answers the sponsors asked for, **Budget** (forecast against approved, in the Overview's words: under by, over by, at budget) and **Complete** (yes or no), with **What changed since the last check-in** under them (the Overview's check-in summary), the dates, the decisions waiting, delivery pace (the Overview's own chart), weekly labour, launch dates and gates, where the budget goes, the projects, the program manager's timeline (read-only) and the decisions, which read as the Inbox's and take leadership's optional note (round 12). Leadership sets the approved budget by approving the program manager's budget request under **Decisions** (F14); the page has no typed budget amount (removed in round 8, X2; decision RV6).

**Look.** Since round 8 the views use the workspace's values: every colour and font size in `src/roles/roles.css` is one `index.css` uses, and the top bar, buttons, page and section heads, eyebrow and status words match the program manager's screens (h54, h55; `docs/ui-review/rounds/r8/`). On a phone the top bar's marker shortens to "Synthetic data" as the workspace's does (R-01), and the leadership page fits a 390 px screen (round 9).

## Changes flow between the views

Offline, all three read and write one state (`src/roles/store.ts`) and every open window reloads it when another saves. Connected, each change is a call to the service and the view reloads the signed-in person's workspace; the first row is not connected yet (see below).

| Someone does | Everyone else sees |
| --- | --- |
| The program manager proposes a deliverable | It is under **Needs you** for the team, on its schedule, and on the timeline |
| The team manager accepts it, or moves it on through a check-in | The card moves on the program manager's board; a delivery notifies the program manager |
| The team manager logs time off | The program manager gets a notification naming the deliverables in that window, and the person is away on the Workload grid and person sheet |
| The team manager adds a person | The person is on the program manager's Workload grid and capacity |
| Leadership approves the program manager's budget request | The budget verdict appears for everyone |

Health and people states are never stored; every screen computes them (invariant I-13).

## Matches the data model

Every write is the ERD v2 row (`src/roles/api.ts`):

- **PERSON**: `name`, `title`, `level` (junior · mid · senior · lead), `has_login` false, `weekly_hours` (40 = 100 %).
- **AVAILABILITY**: `from_date`, `to_date`, `fraction` (the share of the week still available, 0 away to 1), `reason` (PTO · leave · training · onboarding · part-time · other, the service's six, round 10 RF4).
- **DELIVERABLE**: `lifecycle`, and new deliverables with `phase_id`, `owner_team_id`, `milestone_id`, `planned_start/end` and `effort_hours`.
- **DEPENDENCY**: when a new deliverable waits on another.
- **CHANGE_LOG**: every lifecycle move.
- **APPROVAL**: acceptance and budget.
- **NOTIFICATION**: availability changes, proposals and deliveries.

The form fields are exactly the ERD's; nothing outside the model is collected. Team ids map to PKG-0003 (`PKG3_TEAM`; Merchandising is `TM-11`).

## Connected to the Ripple service (1 Oct 2026)

Signing in loads that person's workspace (`GET /api/workspace`), already redacted for their roles (D06), and the role views then use main's own endpoints through `act()` (`src/api/live.ts`): the call, the workspace again, then the confirmation or the service's reason.

- **Team manager.** Add person → `POST /api/teams/{team}/people`. Log time off → `POST /api/people/{id}/availability` (an overlapping period is refused and planned hours in the period are flagged, D02). Accept, and the board's Start and Mark delivered → `POST /api/deliverables/{id}/checkins` with the stage, under the service's transition rules (forward only; Delivered needs the work complete and every criterion met or waived, D09); the team page's **Record check-in** is the workspace's check-in sheet, the same call with the progress, forecast, reason and criteria. Acknowledge or dispute, with the optional note → `POST /api/notifications/{id}/respond`. Import people from a file → `POST /api/teams/{team}/people/import`. Hours, free time, working days and holidays are the service's (`M.personWeek`, `M.isWorkday`), the same figures as the program manager's Workload grid.
- **Program manager's board.** A card moves forward by its owning team or by the program manager (Aneesh, 2 Oct 2026: "cards move as Aryan intended"), under the same rule; the program manager's move is recorded by the service as a stage-only check-in under the program manager's own role, and the owning team is notified (a named D06 exception, `decisions.md`). Only the team accepts a proposal; nothing moves back (D09).
- **Leadership.** Budget and Complete are the service's cost and completion (D03: exact equality is "met", actual spend is unavailable, never "used"; D09: every deliverable closed and every gate passed). Approve and Decline → `POST /api/decisions/{id}`. The weekly bars show planned hours (the service prices the plan as a whole); there is no "to date" or by-phase cut.
- **Staffing requests** (1 Dec 2026): the team manager's Staffing requests list → `GET /api/staffing-requests`; Approve or Deny → `POST /api/staffing-requests/{id}/decide`, which books the cover week by week (`services/staffing_requests.py`); the program manager's Request person (Assistant) → `POST /api/staffing-requests`.
- **Time-off requests** (1 Dec 2026): an employee's request → `POST /api/time-off` (for themselves only); the team manager's Requests list → `GET /api/time-off`; Approve or Deny → `POST /api/time-off/{id}/decide`, which records the time off on approval (`services/timeoff.py`).
- **Not connected yet**, shown disabled with the reason on screen (`store.ts` `NOT_CONNECTED`): proposing a deliverable to a team; removing time off. Each waits for a decision in `docs/backend-w4-w5/decisions.md`.
- `persist()` in `src/roles/api.ts` is for the offline build only, when `VITE_RIPPLE_API` is an explicit `http(s)://` address.
- **The offline build follows the same rules** (round 8, decision RV8): a day away keeps the hours planned on it, so the conflict shows, and an overlapping period is refused in the service's words (D02, RF1); the budget verdict compares whole dollars and only exact equality is "on budget", and planned cost to date is called "planned", never "used" (D03, RF2); "Complete" needs every deliverable closed and every gate passed, and says what is still open (D09, RF3).

## Sponsor guidance applied

- 40 h a week is full, and more is flagged, never refused (25 Sep).
- A person is assigned, unassigned or away (18 Sep).
- Six company holidays are shown on the calendar (25 Sep).
- Managers type as little as possible; everything else is defaulted (25 Sep).
- Budget is hours × rate by level, with outcomes under, on or over (18 and 25 Sep).
- The hard stop and budget are only for the program manager and leadership (18 Sep).

## Checks

`npx tsc --noEmit`, `npm test` (97 checks), `npm run build` and the backend's `python -m pytest -q` (106) pass after the merge. Connected, each save above was made against a fresh database on 1 Oct 2026 and the service's answer checked: a stage move the rules refuse, an overlapping period, a period with planned hours flagged, a person added, a decision approved. Offline, both cascades were clicked through in two windows at 1440 px (29 Sep).
