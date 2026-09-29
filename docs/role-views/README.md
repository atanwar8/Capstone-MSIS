# Role views: program manager, team manager and leadership

Branch `claude/role-views`, cut from `origin/main` at `6f28b73` (29 Sep 2026). `main` is untouched.
Frontend only. Every name, date and figure is synthetic.

## Run it

```sh
cd ripple-ui
npm ci
npx vite --host 127.0.0.1 --port 5188    # or: npm run dev (port 5174)
```

| Preview | Link | Sign in with |
| --- | --- | --- |
| Program manager | http://127.0.0.1:5188/#/program | Maya Thompson · password `P` |
| Team manager | http://127.0.0.1:5188/#/team | pick a department · its capital first letter (Merchandising → `M`) |
| Leadership | http://127.0.0.1:5188/#/leadership | Daniel Brooks, Sarah Chen or Alex Morgan · password `L` |

Each link opens the sign-in page with that role already chosen. Once you are signed in, the bare address takes you to your own view. Sign out from the profile menu (top right; bottom left in the program manager's sidebar). **Reset demo changes** in the program manager's profile menu clears everything saved in the browser, including people added on the team page.

The passwords are a demo rule written in `src/roles/session.ts`, not access control.

## What was built, and where

| Brief | Built as | File |
| --- | --- | --- |
| auth-1: a sign-in per role | Split page. The left side has role, account or department, and password. The right side is a slow marquee of the launch's own live signals. | `src/roles/Login.tsx`, `Gateway.tsx`, `session.ts` |
| **Program manager**: keep everything, but make Deliverables a Kanban (kanban-4) | Four lifecycle columns (Planned, In progress, Delivered, Approved). A card opens a side panel with properties, **Move to**, **Approve / Send back** (a send-back needs a reason), plain-word dependencies (**Waiting on**, **Unblocks**) and an activity thread with notes. Cards drag between columns, and dragging follows the same rights. The status chips, the team chip, the search and the check-in link still filter the board. | `src/roles/DeliveryBoard.tsx`; wired in `src/App.tsx` |
| **Team manager**: one department only; the people under the manager as cards (dashboard-9 → card-9); the manager's profile at the top right | Hero with week arrows, four KPI tiles (bento-6) and a card per person. Each card shows a status word (green Available, amber Limited or at-risk work, red Fully booked, Blocked work or Away), the week as five day bars, skills, a stat strip (free hours, deliverables, projects), "Assigned now", "Risky work", and **Calendar** / **Profile** buttons. "Team deliverables" lists what the department owes. | `src/roles/TeamView.tsx` |
| profile-5 / profile-6: open a person | Spotlight card with three tabs. **Overview**: working hours, this week's work, skills, time off. **Calendar**: see the next row. **Reporting line**: the chain up to leadership, with the program and project managers as dotted lines. | `src/roles/MemberProfile.tsx` |
| scheduling-4 with more colour: the calendar | Quick presets above a month grid and a one-slot-per-hour day column. Free days are green, partly booked amber, fully booked white, over capacity or blocked red, and PTO or leave a neon-red striped block. **Log time off** picks the dates on the calendar. | `src/roles/MemberProfile.tsx` (`AvailabilityCalendar`) |
| contact-10: a detailed add-person pop-up | The left side says what happens and which tables it writes. The dense form covers identity, role and hours, skills with levels, planned time off and focus. | `src/roles/AddMember.tsx` |
| bento-4: what happens after the form | An animated run: the person joins, team onboarding runs, and three table nodes light up (`resources`, `resource_skills`, `availability_periods`), with Replay and the saved rows. | `src/roles/AddMember.tsx` (`Saved`) |
| **Leadership**: budgets, actual launch dates, where the budget goes (bento-2/6/9, dashboard-12, pricing-2) | The desk header carries the headline budget and four date and decision tiles. The pace chart sits beside KPI tiles with sparklines. A weekly-labour histogram has a today marker. The launch-dates track shows start, today, target, forecast and hard stop, with every gate. Budget cards (pricing-2): Committed, Run rate (weekly/monthly toggle; struck-through "was" when decisions are pending), and a breakdown by team, phase or seniority (used vs to come). There is also a portfolio table and the decisions leadership signs. | `src/roles/LeadershipView.tsx`, `leadMath.ts` |
| "Make the leadership timeline exactly like the program manager's, smaller" | The same `TimelineBoard` component with `readOnly compact initialZoom={0.75}`. Leadership can pan and open a phase's team lanes, but cannot move anything. | `src/TimelineBoard.tsx` (three optional props; the program manager's board is unchanged) |

React Bits Pro (`npx shadcn add @reactbits-pro/…`) returns `401 Unauthorized` without a licence key, so none of its code was installed or copied. Each block's construction was rebuilt from the shadcn primitives already in `src/components/ui`, in the frozen dark palette. The only colour added is the timeline's existing green `#4fcb96`, used for "free".

## Where the numbers come from

- **Hours** (`src/roles/teamMath.ts`) follow the same rules as the Workload grid:
  - working days come from the working-week pattern;
  - capacity is the availability fraction × day hours;
  - assigned hours come from the deliverable assignments plus named-person plans of projects built in Ripple;
  - a day away carries no hours.
- **Budget** (`src/roles/leadMath.ts`) is `model.js budget()` split by team, phase and seniority. Its total equals the program manager's labour estimate ($402,814 on the baseline).
- **"To date"** is planned allocation through the 5 Mar 2027 snapshot. There are no timesheets.
- **Reporting line** is derived from role assignments: person → team manager → portfolio manager scoped to the team → leadership. The data package has no reports-to column yet.

## Backend hand-off

Every write from the new views goes through `src/roles/api.ts`, and only that file needs to change to connect the API.

- `VITE_RIPPLE_API` unset (today): rows are saved in `localStorage` (`ripple.team.v1`), and open tabs update.
- `VITE_RIPPLE_API=http://127.0.0.1:8000`: the same rows are POSTed:

| Action | Endpoint | Body |
| --- | --- | --- |
| Add member | `POST /api/teams/{team_id}/members` | `{ resource, resource_skills[], availability_periods[], resource_profile }` |
| Log time off | `POST /api/resources/{resource_id}/availability` | one `availability_periods` row |

Column names match `ripple-data-foundation-v0.3/schema/schema.sql` (PKG-0003, on `codex/w4-w5-data-foundation`). `team_id` is the PKG-0003 id; Merchandising is `TM-11`. Press **Show the saved rows** after adding someone to see the exact payload.

The form asks for details the schema has no column for yet: job title, work email, location, start date, employment type, working pattern per person, day start time and reports-to. They travel as a `resource_profile` row. [`proposed_schema_additions.sql`](proposed_schema_additions.sql) proposes the table. It is a proposal for Aneesh; nothing in `ripple-data-foundation-*` was changed.

Deliverable moves on the board are written to the app state (`commitments.state`) plus a `boardLog` entry. For the backend, that is a `status_history` row (field `state_code`) and, for approve or send-back, an `approvals` row on the commitment.

## Checks

`npx tsc --noEmit`, `npm test` (71 checks) and `npm run build` pass. Each view was clicked through in the browser at 1440 px and 390 px, with no page-level horizontal scroll at 390 px.
