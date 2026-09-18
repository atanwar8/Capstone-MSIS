# Wireframe build · slice 1 — P14, P16, P10

**Date:** 17 Sep 2026 · **Branch:** `Annesh-proposed-changes-development` · **Judge:** Aneesh (screenshot check after each slice).

| Proposal | Commit | Where | Construction (design-lab pick) | Pictures |
|---|---|---|---|---|
| P14 availability in the grid | `p14:` | Workload tab, every persona | The availability record (kind and dates) once under the person's name, amber when fully away; cells say "Away" or a percentage (Aneesh's in-place pick, option d). Closes review R-06. | `p14-workload-P2-own-team.png` (Product Category, week of Mar 1: Chloe Dubois part-time), `p14-workload-all-teams-mar8.png` (Xenia Popov on PTO) |
| P16 skill · availability · free hours on org cards | `p16:` | Team sheet org chart | The availability as an amber label pill ("Full week available" otherwise), then free hours and skill level as one muted line (Aneesh's in-place pick). Hidden under 800 px. | `p16-team-sheet-platform-orgchart.png` |
| P10 contract-change alert | `p10:` | Inbox · Needs attention; Dependencies row | Type filter chip + incident cards (Aneesh's in-place pick, option d): one card per item with badge, title, team and date on one line, over `RippleLogic.attentionItems` (14 typed items on the snapshot); the contract card opens beneath its title into property rows with Notify (P1 and the changing team's manager) and Open; the "Review required" cell on Dependencies opens the same detail under its row. Closes review R-09. | `p10-inbox-attention-table-contract-open.png`, `p10-inbox-type-filter-open.png`, `p10-dependencies-review-required-open.png` |

All three: build, 11 tests and tsc green; nothing pushed to `main`. Notify writes to `state.notifications` (the P20 feed, built in a later slice) and to the activity log.
