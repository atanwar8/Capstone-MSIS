# Ripple UI — A/B round 4

**Date:** 17 Sep 2026. **Judge:** Aneesh. **Variant A:** `ui-improvements` at `f142588`, which is `main` (`4ce175e`, rounds 1 and 2) plus the five round-3 changes confirmed on 17 Sep. **Variant B:** one branch per hypothesis, each a single change on top of that.
**Status:** TEAM PROPOSAL. Nothing here is sponsor-approved. All data on screen is synthetic.

**Why A is `ui-improvements` and not `Aneesh-branch` this round.** Round 3 is confirmed but its pull request to `main` has not been opened yet, so `Aneesh-branch` (which tracks `main`) lacks those five changes. Judging round 4 against everything accepted so far keeps each pair to one variable and lets confirmed changes stack without conflicts. The branches are `ab/r4-h<id>` off `ui-improvements`; when round 3 reaches `main`, `Aneesh-branch` catches up and the base rule in CLAUDE.md applies again.

Judging rule: S4 (live build) unless Aneesh amends it; side-by-side stills are in `pairs/`. Preference rounds are stakeholder judgement, not statistical A/B.

## How to judge live

```sh
cd ~/Documents/GitHub/Capstone-MSIS/ripple-ui
git checkout ui-improvements && npm run dev      # variant A, http://127.0.0.1:5174
git checkout ab/r4-h15 && npm run dev            # variant B for pair 1; same URL, refresh
```

Every branch passes `npm run build`, `npm test` (11/11) and `npx tsc --noEmit`; build hashes are listed per pair because `dist/` is git-ignored.

## Pairs

### Pair 1 — h15 · "View all 9 in Inbox" on the Action queue foot

**Hypothesis.** For P1 and P3, changing the Action queue's foot control from a 17 × 17 px arrow icon with no count to the text link "View all 9 in Inbox →" (the same construction as "View deliverables →" on the Team readiness card) will tell the reader that three signals are hidden without a hover, because the card shows six of nine and Nielsen #6 (recognition over recall). The count is `risks.length`, computed live.

- **Branch:** `ab/r4-h15` (commit `2e612a8`). File: `ripple-ui/src/App.tsx`. Diff: 1 file, +12 / −5. Build: `index-B7pFwVdY.css` / `index-u0-qwrvz.js`.
- **Measured.** Link text "View all 9 in Inbox", 106 × 15 px, click lands on the Inbox. Height is unchanged from the card's other foot links (R-18 covers hit-target size separately).
- **Clicks from a fresh load.** Overview → bottom-right of the Action queue card.
- **Screenshots.** A: `A/001-P1-1440-overview.png`. B: `h15/B/001-P1-1440-overview.png`, `h15/B/003-P3-1440-overview.png`. Pair: `pairs/h15-A-vs-B.png`.
- **Question to the judge.** Does the count change whether you would click, and does the text link belong in that footer?

### Pair 2 — h17 · Target-date marker on the timeline board

**Hypothesis.** For P1 and P3, adding a "Target · Apr 23" marker line at the communicated target date on the timeline board (built like the today line, grey, dashed, beneath the cards) will let a phase card be read against the advertised date on the board itself, because on A the target sat 283 px past the right edge at the initial scroll and appeared nowhere on the board, even after "Fit to screen" (P1: never let the advertised date drift, `02_…` §3.2; P3: on track against the advertised date, §5.4). The privileged hard stop is not drawn (I-09).

- **Branch:** `ab/r4-h17` (commit `fd6c23f`). Files: `ripple-ui/src/TimelineBoard.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +41 / −0. Build: `index-DvAV_ZqN.css` / `index-B2I2XUb5.js`.
- **Measured.** After "Fit to screen" (board 1,144 px in a 1,088 px view) the marker is at 900 px with the label "Target · Apr 23"; A has no marker element. The line sits at z-index 1, under the cards, so it never crosses card text (the today line's z-index 3 issue is R-10, untouched).
- **Clicks from a fresh load.** Timeline tab → "Fit to screen", or pan the board right to Apr 23.
- **Screenshots.** A: `A/P1-1440-timeline-fit.png`, `A/003-P1-1440-timeline.png`. B: `h17/B/P1-1440-timeline-fit.png`, `h17/B/001-P1-1440-timeline.png`. Pair: `pairs/h17-A-vs-B.png`.
- **Question to the judge.** With the target on the board, can you see which phases run past it, and is the dashed grey line quiet enough next to the violet today line?

### Pair 3 — h18 · At-risk and blocked status words take the dot's colour and weight

**Hypothesis.** For P3 and P1, changing the status word for at-risk and blocked from the grey used by every other status to the same colour as its dot, at weight 500, will make flagged rows stand out in a 14-row table, because only a 6 px dot carried the difference (Von Restorff; Refactoring UI: emphasis by weight and colour, not size). Frozen-list check: the two values are the frozen status colours, unchanged; nothing new is introduced.

- **Branch:** `ab/r4-h18` (commit `9b40a42`). File: `ripple-ui/src/index.css`. Diff: 1 file, +16 / −0. Build: `index-VuaeDtfE.css` / `index-BPmc1Lml.js`.
- **Measured.** Computed styles on B: "Blocked" rgb(250, 71, 88) weight 500; "At risk" rgb(239, 165, 32) weight 500; "On track" rgb(170, 170, 170) weight 400, unchanged. Contrast on the card surface: amber 8.6:1, red 5.3:1 (both above the 4.5:1 AA floor). Applies wherever the Status element shows its word: readiness table, Deliverables, Inbox, sheets, dependency rows.
- **Clicks from a fresh load.** Overview → Team readiness; then Deliverables and Inbox.
- **Screenshots.** A: `A/001-P1-1440-overview.png`, `A/002-P1-1440-deliverables.png`. B: `h18/B/001-P1-1440-overview.png`, `h18/B/002-P1-1440-deliverables.png`, `h18/B/003-P1-1440-inbox.png`. Pair: `pairs/h18-A-vs-B.png`.
- **Question to the judge.** Do the flagged rows now catch your eye first, and does the colour on the word feel like emphasis or like noise?

### Pair 4 — h20 · "Work" column header renamed "Deliverables"

**Hypothesis.** For P1, changing the Team readiness column header "Work" to "Deliverables" will remove one inference per read, because it was the one ambiguous label in the table (it counts the team's deliverables in this launch, the same items the Deliverables tab lists) and the rest of the product uses that word (Refactoring UI: label only where the value is ambiguous, then with the product's own word).

- **Branch:** `ab/r4-h20` (commit `8c2c8fb`). File: `ripple-ui/src/App.tsx`. Diff: 1 file, +9 / −1. Build: `index-B7pFwVdY.css` / `index-kkYa3J3f.js`.
- **Measured.** Headers on B: "Team / lead, Progress, Deliverables, Status". Column widths unchanged; 0 px overflow at 375.
- **Clicks from a fresh load.** Overview → Team readiness header row.
- **Screenshots.** A: `A/001-P1-1440-overview.png`. B: `h20/B/001-P1-1440-overview.png`, `h20/B/002-P1-375-overview.png`. Pair: `pairs/h20-A-vs-B.png`.
- **Question to the judge.** Is "Deliverables" the word you would use for that column?

### Pair 5 — h26 · Workload opens on the P2 persona's own team

**Hypothesis.** For P2, changing the Workload team filter's default from "All teams" (43 people and units across 14 teams) to the persona's own team will show the team's week first, because a team manager comes here to check "is my capacity statement still true?" (`02_…` §4.4). Same pattern as h03, confirmed in round 1; "All teams" stays one pick away in the same dropdown. P1 and P3 keep the full list.

- **Branch:** `ab/r4-h26` (commit `e876800`). File: `ripple-ui/src/App.tsx`. Diff: 1 file, +15 / −3. Build: `index-B7pFwVdY.css` / `index-DoJkK7s0.js`.
- **Measured.** As Maya: "All teams", 43 rows (unchanged). As Priya: "Product Category", 3 rows. Re-derived when the persona changes; not persisted.
- **Clicks from a fresh load.** Persona → Priya Nair → Workload tab.
- **Screenshots.** A: `A/014-P2-1440-workload.png`. B: `h26/B/001-P2-1440-workload.png`, `h26/B/003-P1-1440-workload.png` (unchanged for P1). Pair: `pairs/h26-A-vs-B.png`.
- **Question to the judge.** As Priya, is your team's week what you expect to see first here?

## Capture record

- A: 30 views (P1, P2, P3 × 1440 and 375 × overview, deliverables, timeline, workload, inbox) plus the "Fit to screen" timeline shot; 0 console errors, 0 overflow.
- B per pair: the views the change touches, same widths and personas; 0 console errors, 0 overflow in every run.
- Pairs: `pairs/h<id>-A-vs-B.png`, A left, B right, same persona and width, one neutral outline on both sides marking where the change lives.

## Picks

One line per pair with a reason: `r4: h15 B — …; h17 B — …; h18 B — …; h20 B — …; h26 B — …`. Picks are logged in `docs/ui-review/DECISIONS.md`, marked in `docs/ui-review/backlog.md`; confirmed changes are cherry-picked onto `ui-improvements` and reach `main` by one pull request.
