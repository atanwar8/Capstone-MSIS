# Design lab · round 2 — F03 gate sign-offs and F04 launch guardrail

**Date:** 17 Sep 2026 · **Judge:** Aneesh · two families per round. Same rule as round 1: every variant is shadcn/ui component code (Card with header, title, description, action, content, footer; Table; Progress; HoverCard; Avatar; Badge) arranged in Linear patterns or the shadcn dashboard-01 / React Bits dashboard-4 constructions. Palette unchanged.

| Family | File | Feeds | Variants | Recommendation |
|---|---|---|---|---|
| **F03** Gate sign-offs | `F03-…png` | P8 | **A** Linear property rows in the checkpoint card (team, person · date, state icon + word) · **B** shadcn Table of signers inside the card · **C** avatar group + count badge, list in a HoverCard | **A.** It answers "who has not signed" on the card without a hover, in the property-row construction already picked for F02. B repeats the table grammar inside a 300 px card; C hides the names. |
| **F04** Launch guardrail (What-if sheet, P1/P3 only) | `F04-…png` | P4 | **A** shadcn Progress for buffer consumed + Linear property rows · **B** dashboard-01 section cards (value, delta badge, footnote) · **C** dashboard-4 status-board day bars (green on target, amber buffer, red beyond, white forecast day) | **C.** The buffer question is positional and the day bars show the position in the status board's own idiom; A is the plainest and also good; B gives numbers without the picture. |

Picks (Aneesh, 17 Sep 2026): **F03 A** · **F04 C**. Logged in `DECISIONS.md`.
