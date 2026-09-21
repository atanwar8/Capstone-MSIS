# Wireframe build · slice 4 — P1, P9, P7

**Date:** 17 Sep 2026 · **Branch:** `Annesh-proposed-changes-development` · **Judge:** Aneesh (screenshot check after each slice; alternatives drawn in place on request).

| Proposal | Commit | Where | Construction | Pictures |
|---|---|---|---|---|
| P1 leadership summary, folded in | `p1:` | Overview · Delivery progress card | The deck drew a second strip under the metric cards. Folded in as the 17 Sep evaluation recommended: the counts leadership came for ("2 blocked · 7 at risk") sit in the detail line of the card that already carries progress; the labour figure keeps its own card with the pending decision (P2); "what changed" is a link on the readiness card (P11). No strip, and no hard stop on the landing view. | `p1-overview-metrics.png` |
| P9 team map | `p9:` | Dependencies · card head | Table · Map toggle group (design-lab pick F09 A), table as the default. Map is the layered flow (F06 A), the same layout the project builder uses: teams in rows by handoff depth from the acyclic subset of the cross-team links, arrow weight by dependency count, a dashed amber edge where a contract changed without the receiver re-agreeing, node border carrying computed team health. Clicking a team hands it back to the table, filtered to the dependencies that team is on either end of, under a clearable chip. | `p9-dependencies-map.png`, `p9-table-filtered-by-map-click.png` |
| P7 team lanes on the board | `p7:` | Timeline · phase detail | One thin bar per deliverable on the phase's own day scale (design-lab pick F07 A): the planned window is the solid bar in the deliverable's computed status colour, and where the owning team's forecast runs past its planned end a striped amber tail carries the forecast date. Week ticks above, team and label on the left, computed status at the right; clicking a lane opens the deliverable. This is the "testing is one bar, the late team hides" pain the sponsors named twice. | `p7-phase-team-lanes.png` (integrated QA & release, twelve deliverables across ten teams), `p7-phase-lanes-forecast-tail.png` (product-data readiness, C-05's forecast running to Mar 10) |

All three: build, 11 tests and tsc green; nothing pushed to `main`.

**Still open, not a defect.** The Project scope card reads "Family F → Channel W". Adopting the PKG-0002 naming ("Ferrogrip line · web storefront") is data decision DP-2 in `23_pkg0002_readiness_and_build_plan_17Sep2026.md`, which is Aneesh's to make; it is two strings when he does.
