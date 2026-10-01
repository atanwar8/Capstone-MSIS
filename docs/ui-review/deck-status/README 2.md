# Wireframe deck · what is built, screen by screen

**For:** Aryan, who asked what has been done against the 20 proposals in `Ripple_Wireframe_Review_16Sep2026.pptx`.
**Date:** 19 Sep 2026 (regenerated after slice 6) · **Branch:** `Annesh-proposed-changes-development` (not pushed; `main` untouched).
**Convention:** the pictures are the **current build**, not the deck. A **solid white box** is a proposal that now exists. A **dashed white box** is a proposal that does not exist yet. Deck screen numbers are kept, so slide 3 of the deck reads against `s02-*` here.

**Score: 18 of 20 built.** P3 is deferred and P5 waits on the language layer. The pictures were re-captured on 19 Sep after the slice-6 correction pass (`../build/s6/`), which changed who sees cost, how the person and workload surfaces are worded, and what the Inbox is told when a forecast moves.

| Deck screen | Proposal | State | Where it lives now | Picture |
|---|---|---|---|---|
| 1 Overview | P1 leadership summary | **Built, folded in** | Counts in the Delivery progress card, not a second strip; no hard stop on the landing view | `s01-overview-metrics.png` |
| 1 Overview | P11 entry point | **Built** | "What changed since <date>" on the Team readiness foot | `s01b-overview-checkin-link.png` |
| 2 Pace & budget | P2 budget impact | **Built** | Pending decision and if-approved total in the Resource plan card, repeated on the Inbox decision row. Since slice 6 the card and the cost fragment are for the program manager and leadership; a team manager sees their team's hours in the same slot (`../build/s6/c6-01-overview-team-hours-P2.png`) | `s02-budget-lines.png` |
| 2 Pace & budget | P3 chart markers | **Deferred** | Not built. The axis ends at the target, so a marker sits on the edge; worth doing once the axis can run past it | `s02b-delivery-pace-deferred.png` |
| 3 What-if | P4 launch guardrail | **Built** | Day bars under the forecast: green on target, amber in the 10 % buffer, red past it. Limit is P1/P3 only | `s03-whatif-guardrail.png` |
| 3 What-if | P5 Ask Ripple | **Designed, not built** | A mode of the What-if sheet; answers must come from the same engine. Waits on the language layer | — |
| 4 Timeline | P6 target line | **Built** (A/B round 4) | Target marker on the board. The hard-stop line is deliberately absent | `s04b-timeline-target.png` |
| 4 Timeline | P7 team lanes | **Built** | One bar per team inside the phase, striped where a forecast runs late | `s04-timeline-lanes.png` |
| 5 Checkpoints | P8 gate sign-offs | **Built** (slice 5) | Property rows in each checkpoint card: required signer, team, name, state and date; a contract not re-agreed shows as a separate "Blocked by" line | `s05-checkpoints-signoffs.png` |
| 6 Dependencies | P9 team map | **Built** | Table · Map toggle; rows by handoff depth; a node click filters the table | `s06-dependencies-toggle.png`, `s06b-dependencies-map.png` |
| 6 Dependencies | P10 contract alert | **Built** | Typed Inbox item and the "Review required" row, both opening what changed and Notify | `s12b-contract-alert.png` |
| 7 Deliverables | P11 check-in summary | **Built** | A sheet over the eight real check-in dates with "Copy as check-in summary" | `s07-deliverables-checkin-entry.png`, `s07b-checkin-summary.png`, `s07c-checkin-copy.png` |
| 8 Deliverable detail | P12 log a resource change | **Built** (slice 5, reworded in slice 6) | Reason "capacity lost" opens who is away, who covers and the dates; the re-forecast is computed by a stated rule whose factor the owning manager can change before applying | `s08-deliverable-detail-resource-change.png` |
| 8 Deliverable detail | P13 over-capacity warning | **Built** (slice 5, non-blocking since slice 6) | The proposed weekly figure against the hours the team has free, with the load it would reach; the request still saves, and the warning names the levers | `s08b-allocation-over-capacity.png` |
| 9 Workload | P14 availability | **Built** | The record once under the person, cells say Away or the percentage; since slice 6 every other row carries the person's state word (Assigned or Unassigned) with the hours | `s09-workload-availability.png` |
| 9 Workload | P15 person sheet | **Built** (slice 5, by project since slice 6) | A row opens the person: free hours, capacity, state, hours by project then deliverable, Offer / Plan cover (both route to the program manager) | `s09b-workload-person-sheet.png` |
| 10 Teams & people | P16 card chips | **Built** | Availability pill, free hours and skill level on each org node | `s10-org-chart-chips.png` |
| 10 Teams & people | P17 person card | **Built** (slice 5) | The same person sheet, opened from an org-chart node | `s10-org-chart-chips.png` |
| 11 New project | P18 plan state per team | **Built** | Inside each node card, where the handoff count sits | `s11-builder-plan-state.png` |
| 11 New project | P19 budget roll-up | **Built** | Roll-up table, note, Send to leadership → a Pending decision in the Inbox. Since slice 6 the Cost column and total are for the program manager and leadership; a team manager states hours only (`../build/s6/c6-02-resource-plan-P2-hours-only.png`) | `s11b-resource-plan-rollup.png` |
| 12 Inbox & roles | P20 notifications | **Built** | Feed with recipients and the routing rule; unread count on the bell. Since slice 6 a forecast slip saved in the session and an applied scenario both raise notifications with the differential, and the program manager is told of every slip | `s12-notifications.png` |

## What is not built, and why

- **P3** - deferred by the 17 Sep evaluation until the delivery-pace axis can extend past the target.
- **P5** - designed as a mode of the What-if sheet; waits on the language layer. On 18 Sep the sponsors said flags from the system are business logic, not AI, and that an AI layer belongs over a correct data model; nothing on this page is presented as AI.
- **Hard stop on first-line surfaces** (drawn inside P1, P3 and P6) - **not built by decision**, 16 Sep, and consistent with the 18 Sep guidance that internal buffers are for the program manager and leadership only. The internal limit appears only inside the What-if sheet, for those two personas.

## For the deck

The 16 Sep deck showed all twenty as dashed proposals. Eighteen are now solid. The sponsors accepted the wireframes as a foundation on 18 Sep and asked for the data model to come first; the seven deck questions they did not answer (screens 1, 3, 4, 5, 6, 7, 8) stay open and are listed in `../build/s6/PLAN.md`, section G. Before any screenshot goes back to the sponsors, refresh it from this branch, and never present a built version of an open question as approved.

## Regenerating

```bash
cd ripple-ui && npm run build && node <scratchpad>/shot-deck-status.mjs
```
