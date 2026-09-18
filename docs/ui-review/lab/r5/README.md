# Design lab · round 5 — F09 mode switches and F10 notification routing

**Date:** 17 Sep 2026 · **Judge:** Aneesh · two families per round; shadcn component code (ToggleGroup, Tabs line variant, ButtonGroup, Tooltip, Kbd, Item with footer, HoverCard, Alert, Badge, Avatar); palette unchanged. F10 is shown at the Inbox card's width.

| Family | File | Feeds | Variants | Recommendation |
|---|---|---|---|---|
| **F09** Mode switches (Form · Ask, Table · Map) | `F09-…png` | P5, P9 | **A** shadcn ToggleGroup, outline, icon + word · **B** shadcn Tabs, line variant, with the view bar's shortcut chips · **C** ButtonGroup of icon buttons with a Tooltip carrying the word and shortcut | **A.** Two named modes in a sheet head or a card head; the pressed fill says which is on without reading an underline. B reads as navigation because the view bar already uses it; C needs a hover to name the mode. |
| **F10** Notification with its routing rule | `F10-…png` | P20 | **A** shadcn Item with a footer line naming recipients and the rule · **B** recipient avatar group with the rule in a HoverCard · **C** shadcn Alert with the rule as a badge | **A.** The trust need is to see the rule without asking; one muted footer line under every item does that and keeps the list a list. B hides the rule behind a hover; C makes every routine notification an alert. |

Picks (Aneesh, 17 Sep 2026): **F09 A** · **F10 B**. Logged in `DECISIONS.md`.
