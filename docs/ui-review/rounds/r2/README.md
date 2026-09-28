# Ripple UI — A/B round 2

**Date:** 16 Sep 2026. **Judge:** Aneesh. **Variant A:** `Aneesh-branch` at `c83f818` (app source identical to `0020857`; only docs differ from round 1's A). **Variant B:** one branch per hypothesis, each a single change on top of `Aneesh-branch`. Round 1's confirmed changes (h01–h04) live on `ui-improvements` and are *not* in these branches, so each pair isolates one variable against the same baseline.
**Status:** TEAM PROPOSAL. Nothing here is sponsor-approved. All data on screen is synthetic.

Judging rule: S4 (live build) applies unless Aneesh amends it as he did for round 1 (S4-r1). Side-by-side stills are in `pairs/` either way. Preference rounds are stakeholder judgement, not statistical A/B.

## How to judge live

```sh
cd ~/Documents/GitHub/Capstone-MSIS/ripple-ui
git checkout Aneesh-branch && npm run dev        # variant A, http://127.0.0.1:5174
git checkout ab/r2-h33 && npm run dev            # variant B for pair 1; same URL, refresh
```

Persona choice persists across branches (localStorage). Every branch passes `npm run build`, `npm test` (11/11) and `npx tsc --noEmit`; build hashes are listed per pair because `dist/` is git-ignored.

## Pairs

### Pair 1 — h33 (S-5) · "Owes and is owed" section in the team sheet

**Hypothesis.** For P2, adding an "Owes and is owed" section to the team sheet, after the org chart, listing what the team waits on (other teams' upstream deliverables with their computed status and any unagreed handoff) and what it owes (its own deliverables that other teams wait on), will answer "what am I owed, what do I owe" inside the sheet the persona already opens instead of scanning the 41-row Dependencies table, because it is P2's core question (`03_…` §1; `02_…` §4.4) and `RippleLogic.connectTeams` already computes the boundary edges. Structural item S-5, approved by Aneesh 16 Sep. The org chart stays first, per the round-1 reason on h05.

- **Branch:** `ab/r2-h33` (commit `6289c1c`). Files: `ripple-ui/src/Panels.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +105 / −0. Build: `index-DNtkJxNO.css` / `index-DYl0wr2t.js`.
- **Measured on B (1440 × 900).** Section head at 894–928 px from the top of the sheet, directly under the 524 px org chart. Search: waits on 5 (three Product Data deliverables at risk, one Content Asset complete, one Merchandising on track), owes 0. Platform: waits on 2, owes 4, one row flagged "Review required" (the interface contract changed without re-agreement, HO-0015). Product Category: waits on 0, owes 6. 0 console errors. Nothing new is exposed: the same edges are on the Dependencies tab for every persona (Q5 unchanged).
- **Clicks from a fresh load.** Any persona → sidebar → Search → scroll once past the org chart. A: "Current projects" follows the org chart. B: "Owes and is owed · Waits on 5 · owes 0" with five rows, each opening the deliverable it names. Then sidebar → Platform for the "Review required" case.
- **Screenshots.** A: `A/P2-1440-team-sheet-Search-after-orgchart.png`, `A/011-P2-1440-team-sheet-orgchart.png`. B: `h33/B/P2-1440-team-sheet-Search-after-orgchart.png`, `h33/B/001-P2-1440-team-sheet-orgchart.png`, `h33/B/002-P2-375-team-sheet-orgchart.png`. Pair: `pairs/h33-A-vs-B.png`.
- **Question to the judge.** As a team manager, does this section tell you what you are waiting on and what you owe without leaving the sheet, and is "after the org chart" the right place for it?

### Pair 2 — h06 · Delivery signals ordered blocked first

**Hypothesis.** For P1, changing the order of the signal list that feeds the Overview's Action queue and the Inbox's "Needs attention" from bundle order to blocked first, then at risk, will show the two blocked deliverables at positions 1–2 instead of 5–6 in both lists, because a blocker stops work and a risk may (`02_…` §4.3), `attentionItems` already ranks by severity (`ripple.logic.js:231`), and the Overview shows only six of nine. Same principle as the round-1 pick on h02.

- **Branch:** `ab/r2-h06` (commit `9dfbeda`). File: `ripple-ui/src/App.tsx`. Diff: 1 file, +21 / −3. Build: `index-BqkwA8ek.css` / `index-BEn5UdWP.js`.
- **Measured.** A: Inbox order at risk ×4, blocked ×2, at risk ×3; Action queue shows C-04, C-05, C-06, C-14, C-16, C-17. B: Inbox blocked ×2 then at risk ×7; Action queue shows C-16, C-17 (blocked) first, then C-04, C-05, C-06, C-14. Counts and the sidebar badge are unchanged.
- **Clicks from a fresh load.** As Maya: Overview → Action queue (right column); then sidebar → Inbox → "Needs attention".
- **Screenshots.** A: `A/002-P1-1440-inbox.png`, `A/001-P1-1440-overview.png`. B: `h06/B/002-P1-1440-inbox.png`, `h06/B/001-P1-1440-overview.png`, 375 px equivalents. Pair: `pairs/h06-A-vs-B.png`.
- **Question to the judge.** Do the blockers now land where your eye goes first, and does the list still read as the same list?

### Pair 3 — h11 · Internal limit inside the What-if launch forecast card (re-specified)

**Hypothesis.** For P1 and P3, changing the hard-stop mention in the What-if sheet from a muted note under the impact list ("Internal planning limit: May 14") to a line inside the Launch forecast card, "Internal limit May 14", that turns amber and says "exceeded by N days" when the scenario lands after the limit, will make a limit breach visible at the moment the forecast is read, because P1's goal is to know before the meeting whether the plan still lands before the hard stop (`02_…` §3.2). Nothing renders for P2 (invariant I-09).

**Constraint applied (Aneesh, 16 Sep).** The limit never appears on the Launch target card: sponsor evidence describes the hard stop as kept "in the back pocket", and that card is the first thing on screen in a demo. Note: the amber treatment overlaps the second half of R-08's agreed fix; R-08's threatened-gates list stays a defect fix.

- **Branch:** `ab/r2-h11` (commit `cee9476`). Files: `ripple-ui/src/Panels.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +45 / −10. Build: `index-DwoZ2OqT.css` / `index-CtFojQM2.js`.
- **Measured.** Scenario "Cutover executed" → 21 May (the only deliverable feeding the go-live gate): launch forecast May 21. A shows "Internal planning limit: May 14" as a grey note below the impact list for P1/P3. B shows "Internal limit May 14 · exceeded by 7 days" inside the card, colour `#e8ad42` (the existing `.amber`); with the default scenario (C-05 +7 days, launch unchanged) the line is grey with no suffix. P2: nothing in A, nothing in B. The old note is removed in B.
- **Clicks from a fresh load.** As Maya or Daniel: What-if scenario → Starting deliverable "Cutover executed" → Proposed forecast 2027-05-21 → Preview impact. Then persona → Priya → What-if → Preview: no limit anywhere.
- **Screenshots.** A: `A/P1-1440-whatif-cutover-may21.png`, `A/P3-…`, `A/P2-…`. B: `h11/B/P1-1440-whatif-cutover-may21.png`, `h11/B/P3-…`, `h11/B/P2-…`, plus the default-scenario `h11/B/00x-…-whatif-sheet*.png`. Pair: `pairs/h11-A-vs-B.png`.
- **Question to the judge.** When a scenario breaches the limit, do you see it where you read the forecast, and is amber enough without being alarmist?

### Pair 4 — h10 · Health dot beside each team in the sidebar

**Hypothesis.** For P1, adding a computed health dot before each team name in the sidebar (word omitted; the same `Status` dot and colours) will show which teams are blocked or at risk from every page with 0 clicks, because P1 opens the app to find which team is slipping (`02_…` §3.4) and today only the Overview's readiness table answers it. Teams with no work in the current project get no dot.

- **Branch:** `ab/r2-h10` (commit `1b16af9`). Files: `ripple-ui/src/App.tsx`, `ripple-ui/src/index.css`. Diff: 2 files, +35 / −1. Build: `index-BFAN8Yps.css` / `index-BLmPxszv.js`.
- **Measured.** 14 dots, 6 × 6 px: Search red; Experience, Reliability, Security, Inventory Availability, Product Data amber; eight grey. Hover shows the word; the word is also the element's accessible label. 0 px overflow. Shows nothing the Overview does not already show to every persona (Q5 unchanged).
- **Clicks from a fresh load.** Any page at 1440: look at TEAMS in the sidebar. At 375: "Open navigation".
- **Screenshots.** A: `A/001-P1-1440-overview.png`. B: `h10/B/001-P1-1440-overview.png`, `h10/B/002-P1-1440-inbox.png`. Pair: `pairs/h10-A-vs-B.png`.
- **Question to the judge.** Can you find the slipping teams from any page now, and does the dot make the sidebar busier than you want?

### Pair 5 — h08 · What-if sheet opens on the P2 persona's own deliverable

**Hypothesis.** For P2, changing the What-if sheet's default starting deliverable from "first open commitment in the launch" (C-05, Product Data) to "the persona's own first open commitment" will make the first preview answer "whom do I hurt if I slip?" with 1 click instead of 4 (open select, scroll 25 options, pick, preview), because the question is P2's (`02_…` §4.4) and the default today is another team's work. P1 and P3 keep the launch-wide default.

- **Branch:** `ab/r2-h08` (commit `149b8d3`). File: `ripple-ui/src/Panels.tsx`. Diff: 1 file, +17 / −4. Build: `index-BqkwA8ek.css` / `index-ClHRL6hb.js`.
- **Measured.** Default on open: Maya and Daniel "Required-attribute completeness for channel" (unchanged); Priya "Post-launch review input" (Product Category, her only open deliverable). Rahul Menon, opened as the Search persona, gets "Taxonomy / navigation placement approved", a Merchandising deliverable, because he manages both functional teams: a consequence of the shared-manager split (review R-04), not of this change.
- **Clicks from a fresh load.** Persona → Priya Nair → What-if scenario. A: the select reads "Required-attribute completeness for channel". B: "Post-launch review input". Preview impact works the same in both.
- **Screenshots.** A: `A/012-P2-1440-whatif-sheet.png`. B: `h08/B/001-P2-1440-whatif-sheet.png`, `h08/B/003-P1-1440-whatif-sheet.png` (unchanged for P1). Pair: `pairs/h08-A-vs-B.png`.
- **Question to the judge.** As Priya, does the sheet open on the question you came to ask?

## Capture record

- A: 24 views (P1, P2, P3 × 1440 and 375 × overview, inbox, team-sheet, whatif-sheet) plus four custom shots; 0 console errors, 0 views with horizontal overflow.
- B per pair: the views the change touches at the same widths and personas, plus custom shots for h33 (Search sheet after the org chart) and h11 (Cutover → May 21 per persona); 0 console errors, 0 overflow in every run.
- Pairs: `pairs/h<id>-A-vs-B.png`, A left, B right, same persona and width, one neutral outline on both sides marking where the change lives.

## Picks

One line per pair with a reason, for example: `r2: h33 B — …; h06 B — …; h11 A — …; h10 B — …; h08 B — …`. Picks are logged in `docs/ui-review/DECISIONS.md`, marked in `docs/ui-review/backlog.md`, and confirmed changes are cherry-picked onto `ui-improvements`.
