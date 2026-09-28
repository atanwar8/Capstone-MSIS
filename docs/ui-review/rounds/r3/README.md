# Ripple UI — A/B round 3

**Date:** 16 Sep 2026. **Judge:** Aneesh. **Variant A:** `Aneesh-branch` at `e4a0764`, whose app source equals `main` at `4ce175e`, so A already contains every change confirmed in rounds 1 and 2. **Variant B:** one branch per hypothesis, each a single change on top of `Aneesh-branch`.
**Status:** TEAM PROPOSAL. Nothing here is sponsor-approved. All data on screen is synthetic.

Judging rule: S4 (live build) unless Aneesh amends it; side-by-side stills are in `pairs/`. Preference rounds are stakeholder judgement, not statistical A/B.

## How to judge live

```sh
cd ~/Documents/GitHub/Capstone-MSIS/ripple-ui
git checkout Aneesh-branch && npm run dev        # variant A, http://127.0.0.1:5174
git checkout ab/r3-h07 && npm run dev            # variant B for pair 1; same URL, refresh
```

Every branch passes `npm run build`, `npm test` (11/11) and `npx tsc --noEmit`; build hashes are listed per pair because `dist/` is git-ignored.

## Pairs

### Pair 1 — h07 · Status filter as chips with live counts (Deliverables)

**Hypothesis.** For P1, changing the status filter from a dropdown (open + pick, options hidden) to a row of chips "All 40 · At risk 7 · Blocked 2 · On track 18 · Complete 12" will reach the flagged rows in one click and show the counts before anything is clicked, because the choices are visible (Hick) and the pattern is the Linear reference file's filter bar (Jakob). The team chip (h03) and the search are unchanged, and the counts follow them.

- **Branch:** `ab/r3-h07` (commit `1d6cc55`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +95 / −12. Build: `index-J13nVfLd.css` / `index-DCgsc4zR.js`.
- **Measured.** Chips read All 40, At risk 7, Blocked 2, On track 18, Complete 12; clicking Blocked shows 2 rows; the dropdown is gone; 0 px overflow at 1440 and 375. As Priya the counts are over her 4 rows.
- **Clicks from a fresh load.** Deliverables tab. A: the "All statuses" dropdown at the right of the toolbar. B: five chips in its place; click "At risk".
- **Screenshots.** A: `A/003-P1-1440-deliverables.png`. B: `h07/B/001-P1-1440-deliverables.png`, `h07/B/003-P2-1440-deliverables.png`, 375 px equivalents. Pair: `pairs/h07-A-vs-B.png`.
- **Question to the judge.** Do the counts tell you something before you click, and does the chip row read as a filter?

### Pair 2 — h09 · What-if preview runs on change and on open

**Hypothesis.** For P1 and P2, changing the What-if preview from click-to-run to run-on-change (300 ms after the last input, and on open with the sheet's default deliverable) will remove one click from every scenario and give feedback within 400 ms of the last input (Doherty), because every scenario on Aneesh-branch cost four clicks, one of them "Preview impact". The button stays for a manual re-run and keyboard users; partial dates are ignored silently.

- **Branch:** `ab/r3-h09` (commit `5e0e4a4`). File: `ripple-ui/src/Panels.tsx`. Diff: 1 file, +22 / −0. Build: `index-DCrgcvHD.css` / `index-CwQLXV4P.js`.
- **Measured.** Result visible 289 ms after opening the sheet with nothing clicked (A: nothing until Preview is clicked); changing the date clears the result and re-runs it automatically; 0 console errors.
- **Clicks from a fresh load.** What-if scenario. A: the sheet shows the form only until "Preview impact" is clicked. B: "Connected changes" and "Launch forecast" appear on their own; change the date and watch them update.
- **Screenshots.** A: `A/P1-1440-whatif-on-open-no-click.png`, `A/P2-…`. B: `h09/B/P1-1440-whatif-on-open-no-click.png`, `h09/B/P2-…`. Pair: `pairs/h09-A-vs-B.png`.
- **Question to the judge.** Does the sheet now feel like it answers as you type, and is the remaining button still useful or just noise?

### Pair 3 — h12 · Dependencies grouped by the team that waits

**Hypothesis.** For P1 and P2, changing the flat 41-row Dependencies table to rows grouped under the waiting team (the owner of the downstream deliverable) with a header row "Search · waits on 7" will answer "what does this team wait on, and from whom?" per team in one scroll instead of four screens of scanning, because that is P2's question (`02_…` §4.4) and, read across groups, P1's "who owes what" (`03_…` §1). Rows keep their order inside a group; a graph view stays out of scope (R-12 note).

- **Branch:** `ab/r3-h12` (commit `4b9220f`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +48 / −2. Build: `index-DZNpb-3k.css` / `index-CY1F0eg5.js`.
- **Measured.** 12 groups in sidebar order (Search 7, Merchandising 1, Experience 8, Platform 4, Reliability 2, Security 2, Compliance 1, Q&A 1, Inventory Availability 4, Pricing 4, Content Asset 4, Product Data 3), the same 41 rows, page 4,029 px tall (A: 3,588 px), 0 px overflow.
- **Clicks from a fresh load.** Dependencies tab. A: one flat table. B: a grey header row before each team's rows.
- **Screenshots.** A: `A/004-P1-1440-dependencies.png`. B: `h12/B/001-P1-1440-dependencies.png`, 375 px equivalents. Pair: `pairs/h12-A-vs-B.png`.
- **Question to the judge.** Grouped by the team that waits: is that the axis you think in during a check-in, or would you rather group by the team that owes?

### Pair 4 — h13 · A P2 team manager's own signals first

**Hypothesis.** For P2, changing the signal order so the persona's own team's signals come first (blocked-first order kept inside each group) will surface "my problems" as the first rows of the Action queue and the Inbox instead of somewhere in nine, because the team manager must be able to say "I'm causing a problem here" once (`02_…` §4.2). P1 and P3 are unaffected; other teams' signals stay visible (Q5 unchanged).

- **Branch:** `ab/r3-h13` (commit `0026e08`). File: `ripple-ui/src/App.tsx`. Diff: 1 file, +12 / −0. Build: `index-DCrgcvHD.css` / `index-DvVF0K_o.js`.
- **Measured** as Amara Diallo (Reliability): A Inbox order Search, Search, Product Data ×3, Inventory, Experience, **Reliability (8th)**, Security, and Reliability absent from the Overview's six. B: **Reliability 1st** in both lists, then the blocked Search items, then the rest unchanged. As Priya (no flagged deliverables) nothing changes; as Maya nothing changes.
- **Clicks from a fresh load.** Persona → Amara Diallo → Overview action queue, then Inbox.
- **Screenshots.** A: `A/P2reliability-1440-inbox.png`, `A/P2reliability-1440-overview.png`. B: `h13/B/P2reliability-1440-inbox.png`, `h13/B/P2reliability-1440-overview.png`. Pair: `pairs/h13-A-vs-B.png`.
- **Question to the judge.** Should a team manager's own risk outrank another team's blocker in her lists, which is what this does?

### Pair 5 — h14 · Status dot and word on Action queue rows

**Hypothesis.** For P3 and P1, changing each Action queue row from icon-only severity (octagon for blocked, clock for at risk) to icon plus the `Status` dot and word beside the team name, as the Inbox row already renders for the same list, will make blocked versus at-risk readable without decoding icons (Nielsen #4 consistency, #6 recognition). Level only; the reason text stays in the sheet (R-03).

- **Branch:** `ab/r3-h14` (commit `1ccefbb`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +26 / −1. Build: `index-CMh7qqNO.css` / `index-BVhaoPsN.js`.
- **Measured.** 6 of 6 rows carry a status; first row reads "Search · Blocked"; 0 px overflow.
- **Clicks from a fresh load.** Overview, Action queue in the right column.
- **Screenshots.** A: `A/001-P1-1440-overview.png`. B: `h14/B/001-P1-1440-overview.png`, `h14/B/003-P3-1440-overview.png`. Pair: `pairs/h14-A-vs-B.png`.
- **Question to the judge.** Is the word worth the space, or was the icon enough?

## Capture record

- A: 30 views (P1, P2, P3 × 1440 and 375 × overview, inbox, deliverables, dependencies, whatif-sheet) plus four custom shots (What-if on open without a click, and the Reliability persona's Overview and Inbox); 0 console errors, 0 overflow.
- B per pair: the views the change touches, same widths and personas, plus the matching custom shots; 0 console errors, 0 overflow in every run.
- Pairs: `pairs/h<id>-A-vs-B.png`, A left, B right, same persona and width, one neutral outline on both sides marking where the change lives.

## Picks

One line per pair with a reason: `r3: h07 B — …; h09 B — …; h12 B — …; h13 B — …; h14 B — …`. Picks are logged in `docs/ui-review/DECISIONS.md`, marked in `docs/ui-review/backlog.md`; confirmed changes are cherry-picked onto `ui-improvements` and reach `main` by one pull request.
