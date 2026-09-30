# ERD v2 build notes

Companion to `BUILD_BRIEF.md`. One entry per step, with the checks that were run. Built 25 September 2026 on a clean copy of `main` (the commit that carries the slice-6 code, `c6-04` present in `ripple-ui/src/model.js`). Node 22, npm 10; `npm install` from `package-lock.json`.

## Baseline

`npm test`: 11 passed. `npm run build`: built (one pre-existing chunk-size warning, unchanged). `npx tsc --noEmit`: clean. A headless capture of the projects page, the Overview, the Workload grid and one person sheet was taken from this build and kept as the reference for every later step.

## Step 1: derive person × project allocations (no behaviour change)

Files: `ripple-ui/tools/derive-allocations.mjs` (new), `ripple-ui/src/data/allocations.json` (new, 69 rows for 42 people), `ripple-ui/src/allocations.js` (new, pure helpers), `ripple-ui/tests/allocations.test.mjs` (new), `ripple-ui/package.json` (`test` runs both test files).

Decision beyond the brief: a run of days is split not only when the total fraction changes but also when the set of active assignments changes, so every row's `assignment_ids` is exact. The equality still holds; the file has a few more rows than the minimum.

Checks: equality guard passes on every resource and every day from 1 January to 30 June 2027 (max difference 0); no overlapping rows per person and project; no field named status, health, rag or on_track in any file under `src/data`; re-deriving reproduces the committed file byte for byte. `npm test`: 11 + 14. Build and tsc clean.

## Step 2: `allocationRows()` is the single source for a person's hours

Files: `src/model.js` (`ALLOCATIONS`, `allocationRows`, `resourceDay(r, date, state)`, `allocationHours`, `personProjects`, `capacity`, `plannedHours`, `personState`), `src/allocations.js` (`stateRows`, `standingTeamHours`), `src/App.tsx` (Workload grid), `src/PersonSheet.tsx`, `src/Panels.tsx` (a comment on the org-chart node), `tests/allocations.test.mjs`.

Decisions beyond the brief:

- `capacity()` is the manager's standing view, not a calendar week: it adds every PLAN and TEAM_LEVEL row of the team regardless of dates, exactly the figure `state.allocations` gave before (createProject kept the team hours equal to the sum of the named people's hours). The Workload grid and the person sheet are calendar weeks and read the dated rows. The brief's alternative (dated rows on the capacity card too) would have dropped a project built in Ripple from the card, because those projects start after the snapshot day.
- `personState` says "40h of 40h" for one project and "60h across 2 projects" for two or more, on both the grid and the person sheet. Before, the grid always said "of capacity" (it passed zero projects) and the sheet said "across 1 project". This is the only wording change in steps 1 to 5.
- The org-chart node in `Panels.tsx` and the design lab (`?lab`) keep reading baseline rows only (no app state in scope there); every project built in Ripple starts after the snapshot, so the figures are the same either way.
- The pure logic lives in `src/allocations.js` because `model.js` imports JSON in a form Node cannot load outside Vite; the tests run against the pure module and against the running app.

Checks: `npm test`: 11 + 20. Build and tsc clean. Headless capture of the built app: projects page, Overview and Workload grid byte-identical to the baseline capture; the person sheet differs only in the one-project wording above; no console errors. Second-project check in the running app (dev server): a project built through `createProject` naming two Search people at 20 h and 10 h from 8 March shows the first person at 12 h a day and "Assigned · 60h across 2 projects" on the Workload grid for the week of 8 March, "0h free · 150% load" on the person sheet with the hours by project, `capacity("search")` = 90 assigned of 80 (the same figure as before the change), and the over-capacity is flagged, not refused.

## Step 3: the resource plan is a record with a state

Files: `src/Builder.tsx` (`request` writes REQUESTED with requested_by/at; `save` writes IN with entered_by/at and keeps the request stamps), `src/model.js` (`planFor` returns the fields; `createProject` copies a plan as ACCEPTED with accepted_by/at; new `resourcePlans(state)`).

Checks: in the running app, a plan goes REQUESTED (code REQUESTED) to IN (code IN, 30 h) to ACCEPTED on the created project; `resourcePlans()` lists the draft plans and the accepted plan with hours equal to the sum of the named people. A plan that is only requested (no people) is not copied onto the project, as before. Build, tsc and tests clean.

## Step 4: a what-if is a scenario record

Files: `src/Panels.tsx` (scenario id, `changes`, `question`, request stamps, apply stamps), `src/App.tsx` (inbox Approve and Decline stamp decided_by and decided_at).

Decision beyond the brief: the scenario id is the question itself, `SCN:<project>:<deliverable>:<proposed date>`, not a timestamp, so a decision requested for a scenario and a forecast applied for the same scenario later land on one record.

Checks: in the running app, the default what-if on the launch raises a decision with kind SCENARIO, id `SCN:launch-f:CMT-0005:2027-03-17`, the question in words, and two changes (the deliverable's forecast; the support hours per week for the owning team); leadership approves it (decided_by, decided_at set); the program manager applies the same scenario (state Applied, applied_by, applied_at set) and the four c6-11 notifications go out as before. Build, tsc and tests clean.

## Step 5: QA and Security sign the deploying gates; buffer policy hidden from teams

Files: `src/data/ripple.history.json` (RA-0031 to RA-0036: USR-018 and USR-020 as GATE_APPROVER on MS-G3A, MS-G3B, MS-G5; note added to the package header), `src/data/ripple.bundle.json` (CN-0003 visibility ALL to PRIVILEGED, one field), `src/Panels.tsx` (the what-if guardrail draws the buffer only for personas allowed to see it), `tests/logic.test.cjs` (+6 asserts).

To carry forward: the PKG-0002 source is not in this repo; `tools/derive-history.mjs` would drop the six rows unless they are added to the source first (the package note in the JSON says so). The readiness gates G2A to G2C were left alone pending the sponsors' answer on whether they count as deployments.

Checks: the Timeline view's gate cards show Quality & Release Management and Security & Compliance among the signers of Discoverable, Build complete and Go / No-go (0 of 3 signed on each); the what-if guardrail for the program manager still shows target, buffer and limit, and for a team manager shows target and forecast only ("On target", no buffer zone or buffer label). `npm test`: 17 + 20. Build and tsc clean.

## Not done here, on purpose

- Step 6 (the per-person team-sheet form) waits for review of this pull request.
- `ripple-data-foundation-v0.2/` was not touched; the two data fixes and the allocation record need to reach the foundation docs and PKG-0002 through Aneesh's workstream.
- Three questions for the sponsors: sign-off per deploying deliverable or per gate; whether readiness gates count as deployments; who may change a stated assumption.

## Follow-up, 25 Sep 2026: the over-capacity flag is seen, not only computed

The allocation record made an over-booking visible as a number (150 % of 40h). This makes it a flag, without changing the rule that nothing is refused (18 Sep, 21:04).

Files: `src/allocations.js` (`standingLoad`: a person's load over a project's window, the peak baseline week inside it plus overlapping plans), `src/model.js` (`NEW_PROJECT_START`, `personLoad`, `overCapacity`), `src/Builder.tsx` (each person's line in the plan panel reads "0h free of 40h (40h on the launch while this one runs)" and, when the typed hours exceed the free hours, an amber "20h over capacity"; the foot counts the people over and says the plan is saved as entered and flagged), `src/App.tsx` (Workload grid: the total, the percentage and the state line turn amber with "over capacity" when a person's week exceeds their capacity; on project creation, one "capacity" notification per over-booked person to the program manager and the naming team), `src/Panels.tsx` (the team sheet's "Additional hours / week" overrun also raises the notification), `src/Notifications.tsx` (icon for the new kind), `tests/allocations.test.mjs` (+3).

Decision beyond the ask: the load is read over the project's window (start to target), not at the snapshot day, because a person on 20 h at the snapshot who goes to 40 h the following week is not free for a project that starts then. The team capacity card keeps its snapshot view.

Checks: `npm test` 17 + 23; build and tsc clean; baseline screens byte-identical to the original capture; in the running app the Search manager typing 20 h for a person who is on 40 h sees the amber note and the foot line, `overCapacity()` reports that person at 20 h over, the Workload grid shows the amber total and state line, and the program manager's Inbox holds "planned 20h over capacity" with Acknowledge / Dispute.

## ERD v2 personas, 25 Sep 2026: people and roles come from the data; rights come from roles

The ERD's PERSON and ROLE_ASSIGNMENT, built into the app. The team's own model of 11 Sep, accepted by the sponsors: a persona is what someone sees (the three views P1, P2, P3 stay), a role is what they may do, and one person can hold several.

Files: `src/rights.js` (new, pure: `VIEW_OF`, `ROLE_LABEL`, `viewOf`, `teamsOf`, `can(me, right, target)`, `roleLine`), `src/model.js` (`people` derived from `ripple.history.json` users and role assignments active at the snapshot; `personas` is that list; `person`, `personaFor` with the old-id migration; `can`; `editable` and `notifiedTo` through rights; `gateSignoffs(ms, state)` reads the app's approvals too; `approvals` in the state), `src/App.tsx` (me from `personaFor`; the switcher lists the roles beyond the title; every persona check goes through `can`; a "Sign" button on a gate card for the approver previewing, writing an APPROVAL row with target MILESTONE and kind GATE_OUTCOME), `src/Panels.tsx`, `src/Builder.tsx`, `src/PersonSheet.tsx`, `src/Notifications.tsx`, `src/Attention.tsx` (checks through `can`), `src/data/ripple.history.json` (USR-030 to USR-032, RA-0037 to RA-0041: a portfolio manager over three engineering source teams, a second leadership user, a project manager for Search & Merchandising), `tests/rights.test.mjs` (new, 31 asserts), `package.json`.

The rights, from the sponsors' words: anyone sees everything; a team's plan is edited by its manager only; check-ins by the team's manager or its project manager; project creation, plan requests, date changes and applying a forecast by the program manager; budget approval by leadership; a gate signed by the approvers scoped to it; cost, buffer and hard stop visible to the program manager, the portfolio manager and leadership; leadership and the portfolio manager are read-only apart from those decisions.

How the ERD's roles map to the data's codes: senior leader = LEADERSHIP; product manager = LAUNCH_SCOPE_OWNER; the rest have the same name. Engineers are the bundle's resources and have no login, so they are not people the switcher offers (18 Sep, 31:09).

Fixed on the way: a manager of two functional teams (the source-team split) now owns both plans; before, the Builder decided by persona id and the deliverable editor by name, and they disagreed.

Checks: `npm test` 17 + 23 + 31; build and tsc clean; baseline screens byte-identical to the original capture. In the running app: fifteen people listed from the data with their role lines (the product and category manager shows "Product manager (launch scope owner) · signs 1 gate", the platform manager "Cutover lead"); old saved persona ids resolve; the Search manager edits both Search and Merchandising plans; the project manager can enter a check-in on Search but not its plan and sees no cost; the portfolio manager sees cost and buffers, is notified about his teams, cannot enter; leadership approves the budget and nothing else; the QA manager signs Discoverable from the gate card (0 of 3 to 1 of 3 signed, approval recorded), and a manager who is not an approver of that gate has no button.

Not built, on purpose: separate screens for the portfolio manager and the per-team project manager (a structural change for Aneesh, and a sponsor question first: what does a portfolio manager need beyond the leadership view). The new users and role rows need to reach the PKG-0002 source.
