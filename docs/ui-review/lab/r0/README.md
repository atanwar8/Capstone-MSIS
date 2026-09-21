# Design lab · round 0 — component styles for the wireframe build

> **Set aside on 17 Sep 2026.** Aneesh judged these hand-drawn variants "very Claude design like"; rounds 1–5 (`../r1` … `../r5`) redrew every family from shadcn/ui component code in Linear, dashboard-01 and dashboard-4 constructions, two families per round. The picks below were never made; see `DECISIONS.md` for the real ones.

**Date:** 17 Sep 2026 · **Judge:** Aneesh · **Built by:** Claude Code on `Annesh-proposed-changes-development`
**Page:** the app with `?lab` in the URL (`ripple-ui/src/DesignLab.tsx`, styles in `src/lab.css`). No navigation item leads there.
**Captures:** one PNG per family below, 1440 px wide at 2× (`docs/ui-review/tools/capture-lab.mjs`); `_full-page.png` is the whole sheet; `_index.json` lists the files and the console-error count (0).

Every variant shows the same real records (PKG-0002 history joined to the bundle) in the frozen dark palette. Pick one letter per family. The pick becomes the production construction for every proposal that uses the family; it is logged in `DECISIONS.md`.

| Family | File | Feeds | Variants | Claude's recommendation (one line) |
|---|---|---|---|---|
| **F01** Attention items | `F01-attention-items-…png` | P10, P13, P20 | **A** icon-tile rows · **B** tinted callout cards · **C** compact ledger | **A.** It is the Inbox's existing row; the expansion carries the v1/v2 diff without a new card type. B is the most legible single item but three tinted cards in a list shout; C is the densest and hides the diff behind a click. |
| **F02** Metadata chips | `F02-metadata-chips-…png` | P14, P16, P18 | **A** outlined · **B** filled pill with dot · **C** inline icon text | **A.** Quiet enough for a 150 px org-chart card and the Workload cell, and the amber border marks time away without a fill. B reads as badges and competes with the status dot; C is lightest but loses the "chip" affordance the builder nodes need for plan state. |
| **F03** Gate sign-offs | `F03-gate-sign-offs-…png` | P8 | **A** avatar stack · **B** signer rows · **C** segmented bar | **B.** The question is "who has not signed", and only B answers it with a name and a date on the card; A needs a hover, C needs a legend. Use A's one-line count as the collapsed state and B as the expanded one. |
| **F04** Launch guardrail | `F04-launch-guardrail-…png` | P4 | **A** track with ticks · **B** segmented zones · **C** three figures | **A.** The buffer question is positional (where does the forecast sit between target and limit) and A shows it as a position; B's zones over-state a 10-day buffer; C gives numbers without the picture. |
| **F05** Change display | `F05-change-display-…png` | P11, P2 | **A** inline arrow · **B** before/after columns · **C** sparkline strip | **A** for the check-in summary (a long list scans as lines); **C**'s trail is worth keeping for the deliverable sheet, where one commitment's history is the point. B is the heaviest per row. |
| **F06** Team map | `F06-team-map-…png` | P9 | **A** radial · **B** layered flow | **B.** Rows by handoff depth read like the plan and the builder already uses that layout; the radial shows the hubs but its crossing lines are not readable at 41 links. |
| **F07** Team lanes | `F07-team-lanes-…png` | P7 | **A** expand in place · **B** nested mini-cards · **C** popover table | **A.** Keeps the board's own day scale, so a late team is late *on the board*; B and C both leave the scale and turn the card into a list. |
| **F08** Person sheet | `F08-person-sheet-…png` | P15, P17 | **A** facts + stacked bar · **B** donut · **C** rows with bars | **C.** It is the Workload grid's language and stays readable with one deliverable or six; A is good at two or three; B's ring wastes the sheet's width. |
| **F09** Mode switches | `F09-mode-switches-…png` | P5, P9 | **A** segmented control · **B** underline tabs · **C** icon toggle | **A.** Two modes with words, in a sheet header and a card head; B is already the view bar's tab style and would read as navigation; C needs a tooltip for the word. |
| **F10** Routing note | `F10-notification-…png` | P20 | **A** footnote · **B** recipient chips · **C** rule pill | **A.** The trust need (03_… §3.10) is to see the rule; a footnote states it in one line under every item. B is warmer but doubles the height; C names the rule without the recipients. |

## Pick form

```
F01 _   F02 _   F03 _   F04 _   F05 _   F06 _   F07 _   F08 _   F09 _   F10 _
```

## Re-running

```bash
cd ripple-ui && npm run build && node ../docs/ui-review/tools/capture-lab.mjs --out ../docs/ui-review/lab/r0
```

## Notes on what is shown

- F01: the changed contract is HO-0014 → HO-0015 on C-22 → C-29 (changed 2 Mar, receiver Reliability); the dispute is Commerce Experience & Platform Engineering on C-07 (5 Mar); the capacity row is computed from `capacity("search")`.
- F03: G2C (Pricing approved, Inventory qualified), G4 (three signers pending, blocked by the unagreed contract), G2B (Content pending), from `gateSignoffs()`.
- F04: the scenario is C-26 (cutover) slipping six days, the only feeder of the go-live event, so the launch forecast lands inside the 10 % buffer (Apr 29 against Apr 23; buffer to May 3; internal limit May 14 shown for P1/P3 only, inside the What-if family only).
- F05: C-05's four check-ins (Feb 12 → Mar 5), C-21's progress, and the Resource plan with the What-if's default request (40 h × $90 × 2 weeks).
- F07: the integrated QA & release phase, twelve deliverables across ten teams.
- F08: Sam Whitfield (Search), the one person with two concurrent assignments in the week of 8 Mar.
- F10: the contract change (2 Mar) and the escalated supply risk (4 Mar), routed by `eventRecipients()`.
