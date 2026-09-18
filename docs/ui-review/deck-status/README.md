# Wireframe deck · what is built, screen by screen

**For:** Aryan, who asked what has been done against the 20 proposals in `Ripple_Wireframe_Review_16Sep2026.pptx`.
**Date:** 18 Sep 2026 · **Branch:** `Annesh-proposed-changes-development` (not pushed; `main` untouched).
**Convention:** the pictures are the **current build**, not the deck. A **solid white box** is a proposal that now exists. A **dashed white box** is a proposal that does not exist yet. Deck screen numbers are kept, so slide 3 of the deck reads against `s02-*` here.

**Score: 13 of 20 built.** Five of the remaining seven are buildable today; one is deferred and one was ruled out.

| Deck screen | Proposal | State | Where it lives now | Picture |
|---|---|---|---|---|
| 1 Overview | P1 leadership summary | **Built, folded in** | Counts in the Delivery progress card, not a second strip; no hard stop on the landing view | `s01-overview-metrics.png` |
| 1 Overview | P11 entry point | **Built** | "What changed since <date>" on the Team readiness foot | `s01b-overview-checkin-link.png` |
| 2 Pace & budget | P2 budget impact | **Built** | Pending decision and if-approved total in the Resource plan card, repeated on the Inbox decision row | `s02-budget-lines.png` |
| 2 Pace & budget | P3 chart markers | **Deferred** | Not built. The axis ends at the target, so a marker sits on the edge; worth doing once the axis can run past it | `s02b-delivery-pace-deferred.png` |
| 3 What-if | P4 launch guardrail | **Built** | Day bars under the forecast: green on target, amber in the 10 % buffer, red past it. Limit is P1/P3 only | `s03-whatif-guardrail.png` |
| 3 What-if | P5 Ask Ripple | **Designed, not built** | A mode of the What-if sheet; answers must come from the same engine. Waits on the language layer | — |
| 4 Timeline | P6 target line | **Built** (A/B round 4) | Target marker on the board. The hard-stop line is deliberately absent | `s04b-timeline-target.png` |
| 4 Timeline | P7 team lanes | **Built** | One bar per team inside the phase, striped where a forecast runs late | `s04-timeline-lanes.png` |
| 5 Checkpoints | P8 gate sign-offs | **Not built** | PKG-0002 has the required signers and their outcomes; the card does not show them yet | `s05-checkpoints-not-built.png` |
| 6 Dependencies | P9 team map | **Built** | Table · Map toggle; rows by handoff depth; a node click filters the table | `s06-dependencies-toggle.png`, `s06b-dependencies-map.png` |
| 6 Dependencies | P10 contract alert | **Built** | Typed Inbox item and the "Review required" row, both opening what changed and Notify | `s12b-contract-alert.png` |
| 7 Deliverables | P11 check-in summary | **Built** | A sheet over the eight real check-in dates with "Copy as check-in summary" | `s07-deliverables-checkin-entry.png`, `s07b-checkin-summary.png`, `s07c-checkin-copy.png` |
| 8 Deliverable detail | P12 log a resource change | **Not built** | The update form takes progress and a reason, but no availability change | `s08-deliverable-detail-not-built.png` |
| 8 Deliverable detail | P13 over-capacity warning | **Not built** | Capacity is computed; nothing warns when a request exceeds it | `s08-deliverable-detail-not-built.png` |
| 9 Workload | P14 availability | **Built** | The record once under the person, cells say Away or the percentage | `s09-workload-availability.png` |
| 9 Workload | P15 person sheet | **Not built** | A row still opens the team sheet, not the person | `s09b-workload-person-sheet-missing.png` |
| 10 Teams & people | P16 card chips | **Built** | Availability pill, free hours and skill level on each org node | `s10-org-chart-chips.png` |
| 10 Teams & people | P17 person card | **Not built** | Same gap as P15; one sheet would serve both | `s10-org-chart-chips.png` |
| 11 New project | P18 plan state per team | **Built** | Inside each node card, where the handoff count sits | `s11-builder-plan-state.png` |
| 11 New project | P19 budget roll-up | **Built** | Roll-up table, note, Send to leadership → a Pending decision in the Inbox | `s11b-resource-plan-rollup.png` |
| 12 Inbox & roles | P20 notifications | **Built** | Feed with recipients and the routing rule; unread count on the bell | `s12-notifications.png` |

## What is not built, and why

- **P8, P12, P13, P15, P17** — buildable now; they were simply not reached. P8 needs no new data: PKG-0002 carries the gate approvers and their outcomes. P15 and P17 are one person sheet serving two entry points.
- **P3** — deferred by the 17 Sep evaluation until the delivery-pace axis can extend past the target.
- **Hard stop on first-line surfaces** (drawn inside P1, P3 and P6) — **not built by decision**, 16 Sep. The internal limit appears only inside the What-if sheet, for the program manager and leadership.

## For the deck

The deck shows all twenty as dashed proposals. Thirteen are now solid. Before it goes to the sponsors, the screenshots should be refreshed from this branch and those thirteen redrawn as built, or the sponsors will be asked to approve work that already exists.

## Regenerating

```bash
cd ripple-ui && npm run build && node ../../scratchpad/shot-deck-status.mjs
```
