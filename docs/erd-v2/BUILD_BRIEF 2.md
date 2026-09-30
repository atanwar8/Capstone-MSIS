# Ripple: ERD v2 build brief (allocations, resource plans, scenarios, two data fixes)

Written 25 September 2026 for whoever builds this (a person or a coding agent) in a fresh clone. It is self-contained: read it first, then `CLAUDE.md` at the repo root, then `docs/ui-review/build/s6/README.md`. Everything below was checked against the code on 25 September; line numbers are from that day and may drift, so search by the quoted comment markers (`c6-04`, `c6-06`, `c6-07`, `P13`, `P18`) when a line does not match.

## 0. What this is and the rules that cannot move

Ripple is a proof of concept for a large industrial distributor: an AI what-if layer over cross-team delivery of a product launch. All data is synthetic. The front end lives in `ripple-ui/` (React 19, TypeScript, Vite, Tailwind, shadcn). There is no backend: state is in memory and in `localStorage`.

Rules from `CLAUDE.md` and the data foundation, restated because they decide what is allowed here:

- Synthetic data only. No sponsor names in code, data, docs or commit messages. The repo refers to the sponsors by role: the engineering-manager sponsor, the cybersecurity sponsor, the engineer sponsor. Quote their words with the meeting date and the timestamp in the recording, the way the existing comments do (for example `18 Sep, 36:37`).
- No status is ever stored (invariant I-13). Health, gate outcome, the three people states: all computed at read time. Do not add a field named `status`, `health`, `rag` or `on_track` to any record.
- The hard-stop constraint is readable by personas P1 (program manager) and P3 (leadership) only (invariant I-09). P3 is read-only.
- The colour palette and dark theme are frozen. Do not touch `src/index.css` tokens.
- Do not rewrite `src/data/ripple.bundle.json` or `src/data/assignments.json`. New records go in new files beside them. `public/ripple.logic.js` and `public/impact.js` are not touched by this brief at all.
- Every change is one commit with `npm test` and `npm run build` green, plus `npx tsc --noEmit` green. Stop and ask when a step cannot meet its acceptance check; do not widen scope to make it pass.
- Scope is closed: nothing beyond the six steps below. Improvements you notice go in a `docs/erd-v2/NOTES.md` list, not in code.

## 1. Why: what the sponsors decided (the basis for every step)

The entity model was reviewed against the four sponsor meetings (28 Aug, 4, 11 and 18 Sep 2026). The changes that need code are these three, plus two data fixes.

1. Allocation is an individual's hours per week against a project. Engineering-manager sponsor, 18 Sep, 36:37: "40 hours is 100 % ... If 20 is going to project A and 20 is going to project B, there you go, that's 100 %. It's an individual's hours allocation against the project is all that we're modeling here, nothing more." Engineer sponsor, 37:09: "The only driver for this is for the manager to know who's available." A person has three states (18 Sep, 34:39 to 35:09): assigned to one or more projects at some allocation, unassigned, or away (PTO). Over-capacity is flagged, never refused (18 Sep, 21:04).
2. A resource plan is a handshake per project and team: the program manager staffs teams and asks for a plan; the team manager enters people and hours, per resource per project, and the program manager cannot change it (11 Sep, 24:21 and 24:44; 18 Sep, 23:16 and 32:25).
3. A what-if is a scenario the tool prices and the program manager accepts or rejects: "it can propose and then I can choose" (18 Sep, 33:58); the tool does "the differential analysis on the delivery" and notifies the program manager (18 Sep, 21:48).
4. Data fix A: almost every deploying team needs QA and Security sign-off (11 Sep, 22:44). Today the QA and Security managers are gate approvers on G4 only.
5. Data fix B: teams must not see the phase buffers (engineer sponsor, 18 Sep, 29:45: "individual teams shouldn't be able to see the buffer periods ... because that's what teams will then do"). Today the buffer-policy constraint is marked visible to all.

## 2. Where hours live today (the problem being fixed)

Three stores hold "how many hours is this person on", and they do not join:

- `src/data/assignments.json` (68 rows): person × deliverable (`resource_id`, `commitment_id`, `effort_fraction`, `effective_from`, `effective_to`). No project field. Read by `resourceDay()` (`src/model.js` ~196) and `assignmentHours()` (~1549).
- `state.allocations["<projectId>:<teamId>"]`: weekly hours per team on a project. Written by the team-sheet form ("Additional hours / week", `src/Panels.tsx` ~40 to 60 and ~222 to 250, marker `c6-06`) and by `createProject()` (`src/model.js` ~480 to 495, marker `P18`), which copies each draft plan's team hours into `project.allocations` and merges them into `state.allocations` (`src/App.tsx` ~773). Read by `capacity()` (~209, as `extra`) and `budget()` (~259).
- `project.plan[<teamId>].people[<personId>]`: weekly hours per named person on a project built in Ripple (marker `c6-04 fix`). Written by `createProject()` from `state.plans["draft:<teamId>"]` (`planFor()` ~1325). Read by `plannedHours()` (~1374) on the person sheet only (`src/PersonSheet.tsx` ~110).

Consequences: the Workload grid and the capacity cards never see a person booked on a second project (only the person sheet does, through `plannedHours`); a plan is not a record with a state; a scenario decision is a row in `state.decisions` with the result attached but no identity of its own.

Reference facts you will need:

- Baseline project id `launch-f`, start `2027-01-11`, target `2027-04-23`, snapshot `SNAPSHOT = "2027-03-05"`. Projects built in Ripple get id `project-<uid>` and a fixed start `2027-03-08` (`createProject`, ~365), which is after the snapshot.
- The front end splits the 10 source teams (`TM-01` to `TM-10`) into 14 functional teams (`definitions`, `src/model.js` ~35 to 49; ids such as `search`, `merch`, `qa`, `release`, `security`, `compliance`). A person's functional team is `personTeam(person)` (~1539). Records you derive from the bundle carry the source team id; the app maps to the functional team through the person.
- Personas: P1 program manager, P2 team manager, P3 leadership (`personas`, ~82).
- Availability is on each resource: `availability: [{from, to, fraction, reason}]`; `fraction === 0` means away. `resourceDay(r, date).capacity` already applies it.
- `src/model.js` imports JSON with plain `import x from "./x.json"`, which Vite accepts and Node does not. Tests that need pure logic therefore import a plain module with no JSON imports (see step 1). The existing test `tests/logic.test.cjs` loads `public/*.js` through `vm`; keep it as is and add new test files to the `test` script.

## 3. The steps

### Step 0: branch and baseline

- `git fetch --all`. Use the branch that contains the slice-6 code: `grep -n "c6-04" ripple-ui/src/model.js` must find matches. If `main` has it, branch from `main`; otherwise from `Annesh-proposed-changes-development`. Branch name: `erd-v2/allocations`.
- `cd ripple-ui && npm install && npm test && npm run build && npx tsc --noEmit`. Record the output in `docs/erd-v2/NOTES.md` under "Baseline". If anything is red before you change a line, stop and report; do not fix unrelated failures.

### Step 1: derive the allocation record from the assignments (no app change)

Add `ripple-ui/tools/derive-allocations.mjs` and run it to produce `ripple-ui/src/data/allocations.json`. Add `ripple-ui/src/allocations.js` (pure helpers, no JSON imports).

Derivation rule (must reproduce today's numbers exactly):

- For each resource `r` in `ripple.bundle.json` `resources`, and each calendar day `d` from the earliest `effective_from` to the latest `effective_to` across that person's assignments: `daily(d) = sum of a.effort_fraction over assignments a of r with a.effective_from <= d <= a.effective_to`. Do not apply availability or working days here; the app applies both at read time, as it does today.
- Merge consecutive days with the same `daily(d) > 0` into one row: `{ allocation_id: "ALC-0001"..., person_id, project_id: "launch-f", team_id: r.team_id, hours_per_week: round(daily * 40, 4), from, to, source: "DERIVED_FROM_ASSIGNMENTS", assignment_ids: [...] }`. Deterministic order: by person id, then `from`.
- File shape: `{ "meta": { "derived_from": "assignments.json", "rule": "<one sentence>", "generated_at": "<date>", "synthetic": true }, "rows": [...] }`.

`src/allocations.js` exports, all pure:

- `rowsCoveringDay(rows, personId, date)`.
- `hoursOnDay(rows, personId, date)` = sum of `hours_per_week / 5` over rows covering the day. (`fraction * 8` per day today equals `fraction * 40 / 5`; this is the equality the test checks.)
- `allocationHours(row, person, dates, isWorkday, availabilityOn)`: the row's hours in a week counted day by day, zero on non-working days and on days the person is fully away, mirroring `assignmentHours()`.
- `projectsOf(rows, personId, dates)`: distinct `project_id` values overlapping the week.
- `mergeRows(...lists)`: concatenation with stable ids.

Tests, `tests/allocations.test.mjs` (add to `package.json` `test`: `node tests/logic.test.cjs && node tests/allocations.test.mjs`):

- Equality: for every resource and every day in range, `hoursOnDay(rows)` equals the sum of `effort_fraction * 8` from `assignments.json`, within 1e-6. This is the regression guard for the whole brief.
- Rows never overlap for the same person within the same project unless they come from distinct assignment sets (document the check you choose).
- No row has a field named `status`, `health`, `rag` or `on_track` (I-13 guard, run over every file in `src/data/`).
- Re-running the derivation script produces a byte-identical file (determinism).

Acceptance: `npm test`, `npm run build`, `npx tsc --noEmit` green. Commit: `erd-v2: derive person x project allocations from the assignments (no behaviour change)`.

### Step 2: one accessor for allocations; the model reads it

In `src/model.js`:

- `import allocations from "./data/allocations.json"` and `export const ALLOCATIONS = allocations.rows`.
- `export function allocationRows(state)` returning, in this order: (a) the baseline rows; (b) for each non-baseline project `p` in `state.projects` and each `teamId` in `p.plan`, one row per named person: `{ person_id, project_id: p.id, team_id: <person's source team or null>, hours_per_week, from: p.start, to: p.target, source: "PLAN" }`; (c) for each `state.allocations["<projectId>:<teamId>"]` where that project has no named people for that team, one team-level row `{ person_id: null, functional_team_id: teamId, project_id, hours_per_week, from, to, source: "TEAM_LEVEL" }`. Rule (c) exists because `createProject` writes both the team hours and the named people for the same team; counting both would double the hours.
- `resourceDay(r, date, state)`: third argument optional. `hours` becomes `hoursOnDay(allocationRows(state), r.id, date)`; with no `state` it reads the baseline rows only. `capacity` (the availability side) is unchanged.
- `capacity(teamId, state)`: pass `state` into `resourceDay`; keep `extra` exactly as today (team-level `state.allocations`). Because projects built in Ripple start on 2027-03-08 and the snapshot is 2027-03-05, PLAN rows do not overlap the snapshot week, so the capacity cards keep today's numbers. Add a test asserting `createProject`'s start is later than `SNAPSHOT` so this assumption is guarded (put the constant beside `SNAPSHOT` if that makes the test easier).
- `plannedHours(project, person)` stays exported but is reimplemented as the sum of PLAN rows for that person and project (same numbers as today).
- Keep `assignmentHours()` and `personCapacity()` unchanged: the deliverable rows on the person sheet and the Workload grid still come from the assignments; the allocation is the person's total against the project.

Call sites to update (search, do not assume the lines):

- `src/App.tsx` Workload grid, `value = (r, d) => ... M.resourceDay(r, d).hours` (~2112) and the capacity sum (~2184): pass `state`. The `personState` call (~2223): `projects` = `projectsOf(allocationRows(state), r.id, dates).length`.
- `src/Panels.tsx` team sheet, `M.resourceDay(r, M.SNAPSHOT)` (~343): pass `state`.
- `src/PersonSheet.tsx`: the `planned` figure per project (~110) reads PLAN rows through `M.plannedHours` (unchanged call, new implementation) and the `projects` count for `personState` (~148) reads `projectsOf`. The `useMemo` dependency list must include `state?.plans`.
- `src/DesignLab.tsx` (`?lab` only): pass `state0` where `resourceDay` is called; no other change.

Tests to add in `tests/allocations.test.mjs` (pure, through `src/allocations.js` with hand-made rows): a person with 40 h on project A and 20 h on B has `hoursOnDay` 12 per day and two projects; a person with `fraction 0` availability across the week gets zero from `allocationHours`; a week that straddles a row's `to` date counts only the days inside it.

Manual check (`npm run dev`, then in the browser): Overview capacity cards unchanged at the snapshot; Workload grid unchanged for the snapshot week; person sheet unchanged; build a new project with named people on two teams and confirm the person sheet and the Workload grid for a week after 8 March both show the person booked on it, and that the team sheet's over-capacity warning still saves rather than refuses.

Acceptance: tests, build, tsc green; the manual check recorded in `NOTES.md`. Commit: `erd-v2: allocationRows() is the single source for a person's hours against a project`.

### Step 3: the resource plan is a record with a state

Additive fields only, no key bump:

- `state.plans["draft:<teamId>"]` gains `state` (`"REQUESTED"` when the program manager requests the plan, `"IN"` when the team manager saves hours or people), `requested_by`, `requested_at`, `entered_by`, `entered_at`. Both writes already exist in `src/Builder.tsx`: `request(teamId)` (~211 to 224) writes `{ hours: 0, by, at }` and `save(teamId)` (~237 to 260, marker `c6-04 fix`) writes `{ hours, people, by, at }`; `send()` (~262) raises the budget decision to leadership and stays as it is. `planFor()` keeps computing `code` from the hours (`NONE` / `REQUESTED` / `IN`) so existing callers do not change; add the new fields to its return value.
- `createProject()` copies the plan for each team into `project.plan[teamId]` with `state: "ACCEPTED"` and the who/when fields, and keeps writing `project.allocations` as today.
- `export function resourcePlans(state)` returning one row per (project, team): `{ project_id, team_id, state, people, hours, weeklyCost, requested_by, entered_by }`, from draft plans and from `project.plan`.
- No UI change in this step except that the Builder's per-team plan state (`PlanState`, `src/Builder.tsx` ~956) can read `state` from the record instead of only from the hours if that is a one-line change; otherwise leave it.

Test: a draft plan requested by P1 and then filled by P2 goes `REQUESTED` to `IN`; `createProject` yields `ACCEPTED`; `resourcePlans()` hours equal the sum of the people's hours. Commit: `erd-v2: resource plan carries its state and who entered it`.

### Step 4: the scenario is a record

`src/Panels.tsx`, the what-if panel (search `Request decision` ~1415 and `function apply()` ~1193):

- Every decision the panel creates gets `kind: "SCENARIO"`, `scenario_id: "SCN-" + Date.now()`, `requested_by: me.id`, `requested_at`, `source: "MANAGER"`, and `changes: [{ target_type: "deliverable", target_id: <source commitment>, field: "forecast", proposed_value: <date> }]` (add the cover or resource change as a second entry when the panel's resource option is used). `scenario: result` stays.
- The inbox handlers that set `state = "Approved"` / `"Declined"` (`src/App.tsx` ~914 to 930) also stamp `decided_by: me.id` and `decided_at`.
- `apply()` stamps `applied_by`, `applied_at` and sets `state: "Applied"` on the matching decision when one exists; the forecast writes and the `c6-11` notifications stay exactly as they are.
- Do not change who may approve: leadership approves the budget decision (11 Sep, 24:44: leadership signs off), the program manager applies the forecast. If the existing code has P3 approving, keep it.

Test: pure test of a small `scenarioRecord(...)` helper if you extract one; otherwise a `NOTES.md` manual check that a scenario runs, is requested, is approved and is applied with the stamps visible in the exported JSON (`exportData` in `src/App.tsx` ~526). Commit: `erd-v2: a what-if is a scenario record with its changes and its decision`.

### Step 5: the two data fixes

A. Gate approvers. In `src/data/ripple.history.json`, `role_assignments` has 30 rows; `GATE_APPROVER` rows are scoped by `milestone_id`. The QA manager `USR-018` and the Security manager `USR-020` are approvers on `MS-G4` only. Add six rows (`RA-0031` to `RA-0036`, `role: "GATE_APPROVER"`, `launch_id: "LI-0001"`, `from: "2027-01-11"`, `to: null`) putting both on `MS-G3A`, `MS-G3B` and `MS-G5`. `tools/derive-history.mjs` regenerates this file from the PKG-0002 source, which is not in this repo: if you have the source, add the rows there and re-run the script; if not, edit the JSON and record the manual edit in `NOTES.md` so the next regeneration carries it. `gateSignoffs()` in `src/model.js` (~735) reads these rows, so the gates screen shows the new signers with no code change. Leave the readiness gates `MS-G2A` to `MS-G2C` alone: whether they count as deployments is an open question for the sponsors.

B. Buffer visibility. In `src/data/ripple.bundle.json`, constraint `CN-0003` (`kind: "BUFFER_POLICY"`) has `visibility: "ALL"`; change it to `"PRIVILEGED"`. Then `grep -n "BUFFER_POLICY\|visibility" src/*.tsx src/*.js public/ripple.logic.js` and make sure every surface a P2 persona sees filters constraints by `visibility === "ALL"` the way `exportData` in `src/App.tsx` (~530) already does; if a P2 surface renders the buffer, hide it behind the same check. The hard stop already follows I-09 in `public/ripple.logic.js` (`canSeeHardStop`); do not edit that file, the check goes in the caller.

Test: extend `tests/logic.test.cjs` with one assert that `MS-G3A`, `MS-G3B` and `MS-G5` each list `USR-018` and `USR-020` among their approvers, and one that no `PRIVILEGED` constraint appears in a P2 export. Commit: `erd-v2: QA and Security sign the deploying gates; buffer policy hidden from teams`.

### Step 6 (only after 1 to 5 are merged and reviewed): the team-sheet form goes per person

Replace "Additional hours / week" on the team sheet with rows per person (name, hours per week, from, to) that write PLAN rows for this project and team into the same record `createProject` uses, so the team manager enters allocation "per resource per project" (18 Sep, 32:25). The over-capacity check keeps flagging and saving (18 Sep, 21:04). Team-level hours remain as the fallback for an unnamed plan. This is the only step that changes what the sponsors see; do it as its own pull request.

## 4. What to report back after each step

Paste, in this order: the branch name and commit hash; `git diff --stat`; the last 30 lines of `npm test`; `npm run build` summary; the `NOTES.md` entries for the step. Reviews happen against this brief and the ERD v2 diagram (`FA26CAP_Grainger_ERD_v2.png`, kept outside the repo).

## 5. Stop conditions

Stop and ask rather than guess when: the branch does not contain `c6-04`; `npm install` fails; the baseline tests are red; the equality test in step 1 fails (that means the derivation rule is wrong, not the data); a step needs a change in `public/ripple.logic.js`, `public/impact.js`, `src/index.css` or the bundle's existing rows; a persona would gain visibility of the hard stop, the buffers or the budget; or you find yourself adding a stored status.
