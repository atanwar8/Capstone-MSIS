# Design lab · round 3 — F05 change display and F06 team map

**Date:** 17 Sep 2026 · **Judge:** Aneesh · two families per round; shadcn component code in Linear, dashboard-01 and builder constructions; palette unchanged. F05 is shown at the sheet's width, F06 at the Dependencies card's width.

| Family | File | Feeds | Variants | Recommendation |
|---|---|---|---|---|
| **F05** Change display | `F05-…png` | P11 check-in summary, P2 budget lines | **A** Linear activity rows on shadcn Item (who changed what, before → after, delta badge, reason) · **B** check-in table on shadcn Table · **C** dashboard-01 section cards with a delta badge | **B.** The check-in summary is a list of thirty-odd changes read top to bottom, and the table gives the same columns for every row; it is also the construction already picked for F01. A reads well for a handful of items; C is for three or four headline figures, not a list. |
| **F06** Team map | `F06-…png` | P9 | **A** layered flow, the builder's own layout · **B** hub list with dependency chips (shadcn Item + Badge, no graph) · **C** radial graph | **A.** Rows by handoff depth read like the plan and match the builder the sponsors already know. B answers the question without a graph and could be the table's own grouping; C shows the hubs but its crossing lines are not readable. |

Picks (Aneesh, 17 Sep 2026): **F05 B** · **F06 A**. Logged in `DECISIONS.md`.
