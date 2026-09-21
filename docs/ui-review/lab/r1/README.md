# Design lab · round 1 — F01 and F02 rebuilt on shadcn/ui and Linear patterns

**Date:** 17 Sep 2026 · **Judge:** Aneesh · two families per round, on his request.
**Why a round 1:** round 0's variants were hand-drawn CSS. Aneesh asked for constructions taken from the design languages the frontend was built from: shadcn/ui component code (pulled with `npx shadcn@latest add …`: alert, item, kbd, empty, collapsible, hover-card, popover, toggle-group, button-group; no new dependencies), the Linear Design System's component patterns (issue rows, label pills, property rows, filter bar, kbd chips), the React Bits Pro dashboard-4 brief, and the ui-ux-pro-max checklist. Palette and dark theme stay frozen (D1); Linear is a pattern reference, not a visual identity (CLAUDE.md).
**React Bits Pro:** its registry answers 401 without a licence key (`REACTBITS_LICENSE_KEY` in `ripple-ui/.env.local`, plus the `Authorization` header in `components.json`). Claude cannot handle the key; once Aryan or Aneesh adds it, `npx shadcn@latest add @reactbits-pro/dashboard-4` pulls the block.
**Figma:** the Linear file needs the Figma connector authorised in claude.ai connector settings before Claude can read it; until then the patterns come from the file's public component set.

| Family | File | Feeds | Variants | Recommendation |
|---|---|---|---|---|
| **F01** Attention items (shown at the Inbox card's real width) | `F01-…png` | P10, P13, P20 | **A** Linear issue rows on shadcn Item (status icon, muted id, title, label pill, assignee, date; first row open on its properties) · **B** shadcn Alert stack · **C** Linear filter bar + shadcn Table | **A.** One row per item keeps the Inbox a list; the open row carries the v1/v2 properties and the actions without a second card type. B is the heaviest; C is the densest but hides the detail. |
| **F02** Metadata chips | `F02-…png` | P14, P16, P18 | **A** Linear label pills (Badge outline + coloured dot) · **B** shadcn Badge secondary with icons · **C** Linear property rows | **A** on cards and grid cells (three chips fit a 150 px org node); **C** inside sheets, where the property list is the Linear side-panel construction. |

Picks (Aneesh, 17 Sep 2026): **F01 C** · **F02 C**. Logged in `DECISIONS.md`.
