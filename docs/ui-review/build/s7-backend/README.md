# Stage 3 · the existing screens connected to the backend

**Date:** 28 Sep 2026 · **Branch:** `codex/w4-w5-data-foundation` · **Judge:** Aneesh.
**What this is:** the React app reading from and writing to the Ripple service (`backend/`) instead of static JSON, under the golden rules D01–D12 (`docs/backend-w4-w5/decisions.md`). The design is unchanged: same components, classes, palette and layout. The offline build on the bundled data still exists (`VITE_RIPPLE_API=off`) for design rounds.

"Before" pictures for comparison are the slice-6 set in `../s6/` and `../../deck-status/`, the same screens on the static data. The pictures here were captured with `docs/ui-review/tools/capture.mjs` against the connected app on a freshly reset database: **0 console errors and 0 views with horizontal overflow** in all four runs (merged in `_results.json`). The small-target list there names existing controls only, the sidebar "+" and the notification routing-rule buttons, which Stage 3 did not change.

## What changed on screen, and why

| Change | Where | What the reader sees | Rule |
|---|---|---|---|
| Data from the server | every view | Fourteen teams from the data itself (not a split of ten); the hands-on managers under one name; two projects (Product launch, Search refresh); the server's health, gate outcomes, attention items and cost | D05, D09, D10 |
| Forecasts in working days | Overview launch line, What-if | Weekends and the six company holidays skipped; every movement labelled in calendar and working days ("+7 days · +5 working") | D01 |
| Capacity and cost from one source | Workload, person sheet, team cards, plans | The server's hours per person per day and per project; hours booked on a PTO day stay visible as a conflict; cost only for the program manager, portfolio managers and leadership | D02, D03, D06 |
| Check-in | Deliverable sheet | Saved by the server: appended, never overwritten; state changes follow the package's own rules; a later forecast notifies the program manager and every team downstream with the differential | D01, D07, D09, D12 |
| Resource change | Deliverable sheet · capacity lost | The re-forecast comes from the ramp-up rule (a cover new to the project: 50, 75, 90, 100 % by week; a familiar cover: no delay). The editable cover factor becomes a familiar / new choice | D04 |
| What-if | What-if sheet | Preview, decision request and apply go through the server. Applying moves exactly the previewed deliverables and tells each owner; past the internal limit the program manager records a reason. The hourly-rate field is gone: the cost comes from the rate card | D03, D07 |
| Resource plans | Overview of a planned project (new card, same table as the builder's) | The program manager requests and accepts plans; each team manager names people and weekly hours for their own team; unnamed requests must be named before acceptance; the roll-up goes to leadership with a note | D02, D03, D06, D11 |
| Team hours form | Team sheet · Capacity & allocation | A named person, hours per week and dates in the team's plan (was: one "additional hours" figure for the team); the server's over-capacity check shows before saving and never blocks | D02, D06 |
| Entry forms | Team sheet, person sheet, People & capacity | Add a person (team manager); record availability (the person's manager); New team (program manager) | D11 |
| Notifications | Inbox | The feed is the person's own, stored by the server with acknowledge and dispute; the "Recipient" chip is not shown because there is nothing to filter | D12 |
| Contracts | Dependencies · contract detail | "Agree v2" for the receiving team's manager; Notify sends a stored reminder | D08 |
| Synthetic marker | top bar, every width | "Synthetic data" stays visible under 800 px (the agreed fix for review finding R-01) | CLAUDE.md |

## For Aneesh's review

- **Where plans are entered.** On the canvas the plans used to be requested and entered before the project existed. The server keeps plans on a project and checks who enters them (D06), so the program manager now creates the project first and the plans are entered and accepted on its Overview. Recorded as Q8 in `decisions.md`; the screen changes themselves are listed there as U1–U10, awaiting review.
- **Screens that read the server's result instead of computing their own**, listed so a reviewer can find them: `model.js` `status`, `gateStatus`, `attention`, `launchForecast`, `budget`, `capacity`, `resourceDay`, `personProjects`, `personWeek`, `isWorkday`, `gateSignoffs`, `notificationFeed`.

## Pictures

| Persona | Width | Views |
|---|---|---|
| P1 Maya Thompson (program manager) | 1440 | overview, workload, inbox, whatif-sheet (+ bottom), deliverable-sheet (+ bottom), team-sheet (+ org chart) |
| P1 | 375 | overview, inbox |
| P2 Priya Nair (team manager) | 1440 | overview, whatif-sheet (+ bottom), inbox, team-sheet (+ org chart) |
| P3 Daniel Brooks (leadership) | 1440 | overview, inbox |
