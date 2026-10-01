# Ripple UI — A/B round 5

**Date:** 17 Sep 2026. **Judge:** Aneesh. **Variant A:** `ui-improvements` at `2a47e7a`, which is `main` (`4ce175e`, rounds 1 and 2) plus the ten changes confirmed in rounds 3 and 4. **Variant B:** one branch per hypothesis, each a single change on top of that. As in round 4, A is `ui-improvements` rather than `Aneesh-branch` because rounds 3 and 4 have not yet reached `main`.
**Status:** TEAM PROPOSAL. Nothing here is sponsor-approved. All data on screen is synthetic.

Judging rule: S4 (live build) unless Aneesh amends it; side-by-side stills are in `pairs/`. Preference rounds are stakeholder judgement, not statistical A/B.

## How to judge live

```sh
cd ~/Documents/GitHub/Capstone-MSIS/ripple-ui
git checkout ui-improvements && npm run dev      # variant A, http://127.0.0.1:5174
git checkout ab/r5-h19 && npm run dev            # variant B for pair 1; same URL, refresh
```

Every branch passes `npm run build`, `npm test` (11/11) and `npx tsc --noEmit`; build hashes are listed per pair because `dist/` is git-ignored.

## Pairs

### Pair 1 — h19 · Delivery-state options in sentence case

**Hypothesis.** For P2, changing the deliverable sheet's Delivery state options from raw enums ("IN PROGRESS", "CLOSED") to sentence case ("In progress", "Closed") will match every other status word in the product (Nielsen #4, consistency). The stored values stay the bundle's lifecycle enums; only the labels change. Extends the label dictionary review R-12 asks for on handoff states, which are untouched here.

- **Branch:** `ab/r5-h19` (commit `b82bfae`). File: `ripple-ui/src/Panels.tsx`. Diff: 1 file, +15 / −1. Build: `index-Db460TQP.css` / `index-NEkzo4gZ.js`.
- **Measured.** As Priya on "Post-launch review input": the control reads "Accepted"; its options read Proposed, Accepted, In progress, Delivered, Closed, Cancelled. Saving still writes the enum.
- **Clicks from a fresh load.** Persona → Priya Nair → Deliverables → any row → "Delivery state" control, open it.
- **Screenshots.** A: `A/011-P2-1440-deliverable-sheet.png`. B: `h19/B/001-P2-1440-deliverable-sheet.png`, `h19/B/003-P1-1440-deliverable-sheet.png`. Pair: `pairs/h19-A-vs-B.png`.
- **Question to the judge.** Does the control now read like the rest of the sheet?

### Pair 2 — h21 · ⌘K rows show the team and status of each deliverable

**Hypothesis.** For P1, changing each deliverable row in the search palette from name only to name plus owning team and computed status will let a result be chosen without opening it (Nielsen #6; the Linear reference file's command-bar rows carry status). Because cmdk matches on row text, typing a team name now also finds that team's deliverables, the same rule the Deliverables search applies.

- **Branch:** `ab/r5-h21` (commit `fd5a9fa`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +28 / −0. Build: `index-DxnGbOAB.css` / `index-Du-n7gxq.js`.
- **Measured.** 40 of 40 deliverable rows carry team and status; typing "Search" lists the Search team, its three deliverables with their status (two Blocked), and the deliverables whose name contains the word.
- **Clicks from a fresh load.** ⌘K (or the search box in the sidebar) → scroll to Deliverables, or type a team name.
- **Screenshots.** A: `A/004-P1-1440-cmdk.png`. B: `h21/B/001-P1-1440-cmdk.png`, `h21/B/002-P1-375-cmdk.png`. Pair: `pairs/h21-A-vs-B.png`.
- **Question to the judge.** Does the extra text help you pick the right result, or crowd the list?

### Pair 3 — h22 · Team health on the People & capacity cards

**Hypothesis.** For P1, adding each team's computed health beside the icon in the capacity card head will make the page usable for chasing (which teams are slipping and how loaded they are), because P1 chases teams from here (`02_…` §3.5) and the page carried load only. Same live roll-up as the sidebar dot (h10); teams with no work in the project show nothing.

- **Branch:** `ab/r5-h22` (commit `534e239`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +20 / −1. Build: `index-CxyWwVM_.css` / `index-BhdOvBqz.js`.
- **Measured.** 14 of 14 cards show a status; 0 px overflow at 1440 and 375.
- **Clicks from a fresh load.** Sidebar → People & capacity.
- **Screenshots.** A: `A/002-P1-1440-capacity.png`. B: `h22/B/001-P1-1440-capacity.png`, `h22/B/002-P1-375-capacity.png`. Pair: `pairs/h22-A-vs-B.png`.
- **Question to the judge.** With health beside load, is this the page you would open to decide whom to call?

### Pair 4 — h23 · Metric values 15 px to 17 px at 1440

**Hypothesis.** For P3, changing the four headline metric values from 15 px to 17 px at 1440 (the size the ≥ 1600 px rule already gives them) will make the numbers a leadership reader comes for the second-largest text after the page title, because on A the launch date was 15 px next to a 29 px title and a 30 px labour figure, smaller than table body copy (Refactoring UI: the primary was under-sized). Type size only; Inter unchanged.

- **Branch:** `ab/r5-h23` (commit `2d198b8`). File: `ripple-ui/src/index.css`. Diff: 1 file, +7 / −1. Build: `index-40OLDQz9.css` / `index-94M5Nsqt.js`.
- **Measured.** Computed size 17 px at 1440 and 1680, 13 px at 1200 (the narrow rule is unchanged); 0 px overflow at all three; the four values still fit on one line.
- **Clicks from a fresh load.** Overview → the four metric cards.
- **Screenshots.** A: `A/001-P1-1440-overview.png`. B: `h23/B/001-P1-1440-overview.png`. Pair: `pairs/h23-A-vs-B.png`.
- **Question to the judge.** Two pixels: do the numbers now carry the row, or is it not worth a change?

### Pair 5 — h24 · Keyboard shortcuts 1–6 for the view tabs

**Hypothesis.** For P1, adding single-key shortcuts 1–6 for the six project views, with a small key chip on each tab, will cut tab switching to one keystroke during a check-in that walks all six views, because Linear, Jira and Asana users expect it (Jakob's law) and the chip makes it discoverable (Nielsen #10). Ignored while typing in a field, while a sheet or dialog is open, with a modifier held, or outside the project pages.

- **Branch:** `ab/r5-h24` (commit `c486f25`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +56 / −8. Build: `index-DE73J8Kt.css` / `index-DQpMqI-1.js`.
- **Measured.** Chips 1–6 on the tabs (hidden under 800 px); "3" opens Deliverables; "1" typed into the search box stays in the box and does not switch; "5" opens Dependencies; "1" with the What-if sheet open does nothing.
- **Clicks from a fresh load.** Overview → press 3, then 5, then 1. Then click into "Search deliverables…" and type a digit.
- **Screenshots.** A: `A/001-P1-1440-overview.png`. B: `h24/B/001-P1-1440-overview.png`, `h24/B/002-P1-375-overview.png` (no chips at 375). Pair: `pairs/h24-A-vs-B.png`.
- **Question to the judge.** Do the chips earn their space on the tab row, and do the shortcuts ever get in your way?

## Capture record

- A: 16 views (P1, P2 × 1440 and 375 × overview, capacity, deliverable-sheet, cmdk); 0 console errors, 0 overflow.
- B per pair: the views the change touches, same widths and personas; 0 console errors, 0 overflow in every run.
- Pairs: `pairs/h<id>-A-vs-B.png`, A left, B right, same persona and width, one neutral outline on both sides marking where the change lives.

## Picks

One line per pair with a reason: `r5: h19 B — …; h21 B — …; h22 B — …; h23 B — …; h24 B — …`. Picks are logged in `docs/ui-review/DECISIONS.md`, marked in `docs/ui-review/backlog.md`; confirmed changes are cherry-picked onto `ui-improvements` and reach `main` by one pull request.
