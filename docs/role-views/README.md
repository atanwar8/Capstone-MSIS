# Role views: program manager, team manager and leadership

Branch `codex/role-views-polish`, from `origin/main` at `6f28b73`; `main` is untouched. Frontend only; every name, date and figure is synthetic.

## Run it

```sh
cd ripple-ui
npm ci
npx vite --host 127.0.0.1 --port 5188
```

| View | Link | Sign in |
| --- | --- | --- |
| Program manager | http://127.0.0.1:5188/#/program | password `P` |
| Team manager | http://127.0.0.1:5188/#/team | pick a department, then its capital first letter (Merchandising → `M`) |
| Leadership | http://127.0.0.1:5188/#/leadership | password `L` |

The passwords are a demo rule in `src/roles/session.ts`, not access control. **Reset demo changes** (program manager's account menu) clears everything saved in the browser.

## The three views

**Program manager.** The existing workspace, with Deliverables as a board:

- the launch's ten phases along the top (Scope to Stabilise, each with its progress and health; a click filters the board);
- columns in the ERD v2 lifecycle (Proposed, Accepted, In progress, Delivered, Closed), where cards are neutral and status is a dot and a word;
- **+** on Proposed to propose a new deliverable to a team, with the phase, due date and gate defaulted from the team's current work and the name suggested from product-launch templates;
- a card's panel has one next-step button, **Approve** or **Send back** (with a reason) for delivered work, **Waiting on** and **Unblocks**, **Done when**, and the history.

**Team manager.** One department only, as a dashboard:

- **Hours assigned** by week and **Free to staff** (two graphs, the week arrows move both);
- **Due next** (the team's next deliverables) and **Needs you** (proposals to accept, notices to acknowledge, people over capacity);
- people as cards: Available, Partly booked, Fully booked, Over capacity or Away, the week day by day, and what they are on;
- a person opens to their hours, a month calendar (PTO as a red block, company holidays marked, **Log time off**) and their reporting line;
- **Deliverables**: the team's work on a small schedule against today and the target date;
- **Add person**: name, title, level and weekly hours, plus optional time off.

**Leadership.** The two answers the sponsors asked for, **Budget** (forecast vs approved: under, on or over) and **Complete** (yes or no), the dates, the decisions waiting, delivery pace, weekly labour, launch dates and gates, where the budget goes, the projects, the program manager's timeline (read-only) and the decisions. **Approve budget** records ERD `PROJECT.approved_budget` as an APPROVAL of kind budget.

## Changes flow between the views

All three read and write one state (`src/roles/store.ts`); every open window reloads it when another saves.

| Someone does | Everyone else sees |
| --- | --- |
| The program manager proposes a deliverable | It is under **Needs you** for the team, on its schedule, and on the timeline |
| The team manager accepts, starts or delivers it | The card moves on the program manager's board; a delivery is flagged **Review** |
| The program manager sends work back | The team is notified with the reason |
| The team manager logs time off | The program manager gets a notification naming the deliverables in that window, and the person is away on the Workload grid and person sheet |
| The team manager adds a person | The person is on the program manager's Workload grid and capacity |
| Leadership approves the budget | The budget verdict appears for everyone |

Health and people states are never stored; every screen computes them (invariant I-13).

## Matches the data model

Every write is the ERD v2 row (`src/roles/api.ts`):

- **PERSON**: `name`, `title`, `level` (junior · mid · senior · lead), `has_login` false, `weekly_hours` (40 = 100 %).
- **AVAILABILITY**: `from_date`, `to_date`, `fraction` (0 · 0.5), `reason` (PTO · partial · other work).
- **DELIVERABLE**: `lifecycle`, and new deliverables with `phase_id`, `owner_team_id`, `milestone_id`, `planned_start/end` and `effort_hours`.
- **DEPENDENCY**: when a new deliverable waits on another.
- **CHANGE_LOG**: every lifecycle move.
- **APPROVAL**: acceptance, delivery review and budget.
- **NOTIFICATION**: availability changes, proposals, deliveries and send-backs.

The form fields are exactly the ERD's; nothing outside the model is collected. Team ids map to PKG-0003 (`PKG3_TEAM`; Merchandising is `TM-11`).

## Connecting the backend

Set `VITE_RIPPLE_API=http://host:port`. `persist()` in `src/roles/api.ts` then POSTs each row as it is written:

- `/api/people`, `/api/availability`, `/api/deliverables`, `/api/change-log` and `/api/approvals` take a POST;
- `/api/deliverables/{id}` takes a PATCH for a lifecycle change.

The screen updates first and a failed save is reported. Replacing the shared state with API reads is the remaining step.

## Sponsor guidance applied

- 40 h a week is full, and more is flagged, never refused (25 Sep).
- A person is assigned, unassigned or away (18 Sep).
- Six company holidays are shown on the calendar (25 Sep).
- Managers type as little as possible; everything else is defaulted (25 Sep).
- Budget is hours × rate by level, with outcomes under, on or over (18 and 25 Sep).
- The hard stop and budget are only for the program manager and leadership (18 Sep).

## Checks

`npx tsc --noEmit`, `npm test` (71 checks) and `npm run build` pass. Both cascades were clicked through in two windows at 1440 px.
