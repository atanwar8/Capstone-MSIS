# Ripple UI — A/B round 1

**Date:** 16 Sep 2026. **Judge:** Aneesh, live in the browser (decision S4). **Variant A:** `Aneesh-branch` at `b3c2765` (app source identical to `0020857`). **Variant B:** one branch per hypothesis, each a single change on top of `Aneesh-branch`. Screenshots in this folder are for the record, not the test.
**Status:** TEAM PROPOSAL. Nothing here is sponsor-approved. All data on screen is synthetic.

Preference rounds are stakeholder judgement, not statistical A/B. Each pair changes one variable and names a measurable outcome so it could be run as a real test later.

## How to judge

Same URL, same browser, same persona. The app keeps its state in `localStorage` under `ripple.react.v4`, so the persona you pick stays selected when you switch branches. If anything looks stale, use "Reset demo changes" in the persona menu (bottom-left).

```sh
cd ~/Documents/GitHub/Capstone-MSIS/ripple-ui
git checkout Aneesh-branch && npm run dev        # variant A, http://127.0.0.1:5174
git checkout ab/r1-h01 && npm run dev            # variant B for pair 1; same URL, refresh
```

Every branch passes `npm run build`, `npm test` (11/11) and `npx tsc --noEmit`. `dist/` is git-ignored, so the build hashes are recorded per pair below instead of committed.

## Pairs

### Pair 1 — h01 · Computed launch forecast on the Launch target metric

**Hypothesis.** For P3 (Leadership Consumer), changing the Launch target detail line from "49 days from snapshot" to "Computed forecast Apr 23 · on target" (or "Computed forecast Apr 30 · 7 days late"), computed by `RippleImpact.schedule` from the bundle's dependencies, will answer "on track or not?" on the landing view with 0 clicks instead of 2 clicks and a sheet, because the launch forecast was previously visible only as "Previously …" inside a hypothetical What-if scenario (journey P1-1, P3-1; `02_…` §5.4, §3.2; `03_…` §1 "colour traces to inputs in one step").

**Constraints applied (Aneesh, 16 Sep).** The value is computed on every render and never stored (I-13); the copy says "Computed"; it compares to the communicated target only and never reads the hard stop (I-09), so the same line is safe under P2; when forecast equals target the line still shows "on target".

- **Branch:** `ab/r1-h01` (commit `ec12592`). Files: `ripple-ui/src/model.js` (new `launchForecast`), `ripple-ui/src/App.tsx`. Diff: 2 files, +75 / −1. Build: `index-BqkwA8ek.css` / `index-BiPpC9Ot.js`.
- **Clicks from a fresh load.** As Daniel Brooks (P3) or Maya Thompson (P1): Overview (default) → second metric card, "Launch target". A reads "49 days from snapshot"; B reads "Computed forecast Apr 23 · on target". To watch it move (P1 only, because Apply is P1's): What-if scenario → Starting deliverable "Cutover executed" (the only deliverable feeding the go-live gate) → Preview impact → Apply forecast → back on the Overview the line reads "Computed forecast Apr 30 · 7 days late". Then "Reset demo changes" to restore.
- **Screenshots.** A: `A/021-P3-1440-overview.png`, `A/001-P1-1440-overview.png`, `A/026-P3-375-overview.png`. B: `h01/B/003-P3-1440-overview.png`, `h01/B/001-P1-1440-overview.png`, `h01/B/004-P3-375-overview.png`.
- **Question to the judge.** Does the Overview now answer "on track or not?" without opening anything, and is "Computed" the right word for the reader?

### Pair 2 — h02 · Team readiness rows ordered by computed health

**Hypothesis.** For P1 (Program Manager), changing the Team readiness row order from team definition order to health order (blocked → at risk → on track → complete, stable within groups) will put the flagged teams in the rows visible without scrolling instead of 2 of 6, because 4 flagged teams, including Product Data at row 14 which feeds the overdue gate, were below the fold (journey P1-2; `02_…` §3.4).

- **Branch:** `ab/r1-h02` (commit `45300ad`). File: `ripple-ui/src/App.tsx`. Diff: 1 file, +28 / −3. Build: `index-BqkwA8ek.css` / `index-B6wLOiml.js`.
- **Measured.** A: flagged teams at rows 2, 4, 6, 7, 11, 14; rows 1–4 fully inside the first viewport at 1440 × 900, so 2 of 6 flagged teams visible. B: flagged teams at rows 1–6; rows 1–5 inside the first viewport (row 6, Product Data, starts at 929 px), so 5 of 6 visible and the sixth is one row down. The table's 450 px inner scroll area is unchanged (h16 in the backlog is the alternative that removes it).
- **Clicks from a fresh load.** As Maya Thompson: Overview (default) → Team readiness. A: Product Category, Search, Merchandising, Experience, Platform … B: Search (Blocked), Experience, Reliability, Security, Inventory Availability, Product Data (At risk), then the on-track teams in their old order.
- **Screenshots.** A: `A/001-P1-1440-overview.png`, `A/006-P1-375-overview.png`. B: `h02/B/001-P1-1440-overview.png`, `h02/B/002-P1-375-overview.png`.
- **Question to the judge.** Are the teams that need a conversation the ones you see first, and is the table still recognisable as the same table?

### Pair 3 — h03 · Deliverables open on the P2 persona's own team, with a clearable chip

**Hypothesis.** For P2 (Team Manager), changing the Deliverables default filter from "all 40 rows" to "own team, shown as a clearable chip" will bring the persona's deliverables into the first rows instead of rows 1, 2, 3 and 28 (row 28 on the third screen), because P2's first question is "what is my team committed to, by when, for whom?" (`02_…` §4.4) and the only filter offered was status (journey P2-1).

- **Branch:** `ab/r1-h03` (commit `7380797`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +67 / −19. Build: `index-iTQpr1NV.css` / `index-PKq6UG3H.js`.
- **Measured.** As Priya Nair: A shows 40 rows, hers at 1, 2, 3, 28 (row 28 at 2,427 px). B shows 4 rows under a "Product Category ×" chip; clicking × shows all 40; switching persona resets the default; P1 and P3 see all 40 rows and no chip. Not persisted, so a reload restores the default.
- **Clicks from a fresh load.** Persona menu (bottom-left) → Priya Nair → Deliverables tab. B: 4 rows and the chip in the table tools; click × on the chip → 40 rows. Persona menu → Maya Thompson → Deliverables: 40 rows, no chip.
- **Screenshots.** A: `A/012-P2-1440-deliverables.png`, `A/017-P2-375-deliverables.png`. B: `h03/B/001-P2-1440-deliverables.png`, `h03/B/002-P2-375-deliverables.png`; unchanged for P1: `h03/B/003-P1-1440-deliverables.png`.
- **Known limit.** After clearing the chip there is no "my team" control to bring it back other than switching persona or reloading. If B is picked, a follow-up can add that.
- **Question to the judge.** As Priya, are your four deliverables the first thing you see, and is it obvious how to widen the list?

### Pair 4 — h04 · Computed status on both ends of every dependency row

**Hypothesis.** For P1 and P2, changing each dependency row from name + team only to name + team + the computed status of that deliverable (in the Dependencies table and in the sheet's Connected work list) will show whether an upstream is late without opening it, because 41 rows carried 0 status cues and finding out cost one sheet per row (journey P1-4, P2-3; `02_…` §4.4 "what am I waiting on, from whom, and has it slipped?"; `03_…` §1). Level only; the reason text stays in the sheet (review R-03 covers that separately) and handoff-state labels are R-12.

- **Branch:** `ab/r1-h04` (commit `68744e8`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/Panels.tsx`, `ripple-ui/src/index.css`. Diff: 3 files, +55 / −3. Build: `index-Due2u9Aw.css` / `index-HyV840Ob.js`.
- **Measured.** B: 82 status dots on 41 rows (28 ends flagged at risk or blocked), 0 px horizontal overflow at 1440 and 375; the C-05 sheet's five Connected work rows each carry a status.
- **Clicks from a fresh load.** As Maya Thompson: Dependencies tab → every upstream and downstream cell shows the team and a status dot. Then Deliverables tab → row C-05 "Required-attribute completeness for channel" → scroll the sheet to "Connected work" → each linked deliverable shows its status (At risk, Blocked, Complete).
- **Screenshots.** A: `A/003-P1-1440-dependencies.png`, `A/008-P1-375-dependencies.png`, `A/P1-1440-deliverable-sheet-C05-connected-work.png`. B: `h04/B/001-P1-1440-dependencies.png`, `h04/B/002-P1-375-dependencies.png`, `h04/B/P1-1440-deliverable-sheet-C05-connected-work.png`, and the P2 equivalents.
- **Question to the judge.** Can you tell which upstream deliverables are late without opening them, and does the table stay readable with two statuses per row?

### Pair 5 — h05 · Team sheet opens on the team's deliverables, org chart follows

**Hypothesis.** For P2 (and P1 drilling into a slipping team), changing the team sheet's section order from facts → org chart → projects → allocation → deliverables to facts → deliverables → org chart → projects → allocation will put the team's deliverables inside the first screen of the sheet instead of 1.6 screens down, because the sheet is opened to answer "what is my team committed to?" (`02_…` §4.4) and the org chart is reference material. Decision D3 is respected: the org chart keeps its side-sheet placement; nothing is removed.

- **Branch:** `ab/r1-h05` (commit `1ae9758`). File: `ripple-ui/src/Panels.tsx`. Diff: 1 file, +29 / −18. Build: `index-BqkwA8ek.css` / `index-B4a4h3r3.js`.
- **Counts that motivate the change (recorded for Aryan whichever way the pick goes).** Measured at 1440 × 900 in a 900 px-tall sheet:

  | | A (`Aneesh-branch`) | B (`ab/r1-h05`) |
  |---|---|---|
  | First deliverable row, from the top of the sheet | 1,432 px (Product Category, as Priya); 1,409 px (Platform, as Maya) | 378 px |
  | Screens of scrolling to reach it | 1.6 (two scroll gestures) | 0 |
  | Last of the 4 deliverables ends at | ≈ 1,750 px | 674 px (all four inside the first screen) |
  | Clicks to open a deliverable from the sidebar | 2 (team, deliverable) + 2 scrolls | 2 + 0 scrolls |
  | Org chart section head | 314 px | 700 px (its title is still inside the first screen; the chart itself starts just below the fold) |
  | Sections above the deliverables | org chart (524 px tall), Current projects, Capacity & allocation | none |

- **Clicks from a fresh load.** As Priya Nair or Maya Thompson: sidebar → any team (Platform has 4 deliverables; Product Category is Priya's own). A: the sheet opens on the org chart; scroll twice to reach "Team deliverables". B: the sheet opens on "Team deliverables"; "Team structure" and the org chart follow directly.
- **Screenshots.** A: `A/015-P2-1440-team-sheet.png`, `A/015-P2-1440-team-sheet-orgchart.png`, `A/020-P2-375-team-sheet.png`. B: `h05/B/001-P2-1440-team-sheet.png`, `h05/B/001-P2-1440-team-sheet-orgchart.png`, `h05/B/002-P2-375-team-sheet.png`.
- **Question to the judge.** Does the sheet now open on what the team owes, and is the org chart still where you would expect to find it?

## Capture record

- A: 30 views (P1, P2, P3 × 1440 and 375 × overview, deliverables, dependencies, deliverable-sheet, team-sheet) plus two C-05 Connected-work shots; 0 console errors, 0 views with horizontal overflow. `A/_results.json` holds the overflow and hit-target scan.
- B per pair: the views the change touches, same widths, same personas; 0 console errors, 0 overflow in every run.
- Tool: `docs/ui-review/tools/capture.mjs` (Playwright 1.63, Chromium headless shell 153) against `npm run preview` of each branch's build.

## Picks

Reply with one line per pair, for example: `r1: h01 B — the forecast is the answer; h02 A — order change is disorienting; h03 B; h04 B; h05 B`. Picks are logged in `docs/ui-review/DECISIONS.md` (A/B round log) and marked in `docs/ui-review/backlog.md`; confirmed changes are cherry-picked onto `ui-improvements`.
