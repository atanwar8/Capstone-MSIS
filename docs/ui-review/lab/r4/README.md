# Design lab · round 4 — F07 team lanes and F08 person sheet

**Date:** 17 Sep 2026 · **Judge:** Aneesh · two families per round; shadcn component code in the board's, Linear's and dashboard-01's constructions; palette unchanged. Both families are shown at their real width (the timeline card, the side sheet).

| Family | File | Feeds | Variants | Recommendation |
|---|---|---|---|---|
| **F07** Team lanes in a phase card | `F07-…png` | P7 | **A** the board's own bars, one lane per deliverable on the day scale (striped where the forecast runs late) · **B** collapsible shadcn Card with a Table (team · deliverable, window, forecast, status) · **C** nested shadcn Item rows | **A.** The board's question is "who is late, on the board"; only the bars answer it on the day scale the phases already use. B is the fullest reading and the table construction picked twice already; C repeats B without the columns. |
| **F08** Person sheet | `F08-…png` | P15, P17 | **A** Linear property rows for the facts + shadcn Progress per deliverable · **B** shadcn Table of assignments (deliverable, hours, share) with the facts as a header badge · **C** dashboard-01 section cards + shadcn Item list | **A.** Facts first, then each deliverable with its share, in the property-row construction picked for F02 and F03. B is equivalent in a table; C spends the sheet's height on three tiles. |

Picks (Aneesh, 17 Sep 2026): **F07 A** · **F08 B**. Logged in `DECISIONS.md`.
