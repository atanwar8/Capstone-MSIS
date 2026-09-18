# Wireframe build · slice 1 — P14, P16, P10

**Date:** 17 Sep 2026 · **Branch:** `Annesh-proposed-changes-development` · **Judge:** Aneesh (screenshot check after each slice).

| Proposal | Commit | Where | Construction (design-lab pick) | Pictures |
|---|---|---|---|---|
| P14 availability in the grid | `p14:` | Workload tab, every persona | Cell caption names the availability kind (PTO, Leave, Training, Onboarding 50%, Part-time 50%, Away); fully-away days amber. Closes review R-06. | `p14-workload-P2-own-team.png` (Product Category, week of Mar 1: Chloe Dubois part-time), `p14-workload-all-teams-mar8.png` (Xenia Popov on PTO) |
| P16 skill · availability · free hours on org cards | `p16:` | Team sheet org chart | Linear property rows (F02 C): Skill · level, Availability (next record, amber), Free this week. Hidden under 800 px. | `p16-team-sheet-platform-orgchart.png` |
| P10 contract-change alert | `p10:` | Inbox · Needs attention; Dependencies row | Type filter chip + shadcn Table (F01 C) over `RippleLogic.attentionItems` (14 typed items on the snapshot); the contract row and the "Review required" cell open in place into property rows with Notify (P1 and the changing team's manager) and Open. Closes review R-09. | `p10-inbox-attention-table-contract-open.png`, `p10-inbox-type-filter-open.png`, `p10-dependencies-review-required-open.png` |

All three: build, 11 tests and tsc green; nothing pushed to `main`. Notify writes to `state.notifications` (the P20 feed, built in a later slice) and to the activity log.
