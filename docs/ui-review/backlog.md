# Ripple UI — improvement backlog

**Produced by:** `/ui-improve`, 16 Sep 2026, Claude Code. **Build reviewed:** `ripple-ui` at commit `dadb29b` on `Aneesh-branch` (the app source is unchanged since `0020857`; only docs and dev dependencies have moved). Build, 11 tests and `tsc --noEmit` pass; clean-build hashes `index-BqkwA8ek.css` / `index-KTnV--0q.js`.
**Status:** TEAM PROPOSAL. Nothing here is sponsor-approved. All data on screen is synthetic.

**Method.** `dist/` served on 127.0.0.1:5174; 78 screenshots taken with `docs/ui-review/tools/capture.mjs` (P1, P2, P3 × 1440 and 375 px × 13 views; 0 console errors, 0 views with horizontal overflow); a second Playwright pass measured row positions, sheet scroll depths and option counts at 1440 × 900. Every hypothesis cites file:line in `ripple-ui/src/`.

**Exclusions.** Findings R-01…R-29 in `21_ui_design_language_review_15Sep2026.md` are defects with agreed fixes and are not listed here. Where a hypothesis sits next to one, the row says so. Anything touching the frozen list (colour palette, dark theme — D1, S1) is in section 5, discarded, not downgraded. Structural items (S3) are parked in section 4 as `ASK ANEESH`.

**Judging.** Preference rounds are stakeholder judgement by Aneesh on a live branch (S4), not statistical A/B. Each pair is one variable with a measurable outcome so it could be run as a real test later.

---

## 1. Journey maps

Counts are from a fresh load at 1440 × 900 with the Mar 5 snapshot. "Scroll" = one viewport height (900 px) or one full pass of an inner scroll area. Persona switching (2 clicks in the profile menu) is demo mechanics and is not counted.

### P1 — Program Manager (Maya), preparing the weekly check-in
Core question: *which team's slip moves the launch date, and who owes what?*

| # | Step | Where the answer is | Clicks | Scrolls | Sheets | Friction observed |
|---|---|---|---|---|---|---|
| 1 | Is the launch on track, and when does it land? | Nowhere on the Overview. The four metric cards say target Apr 23, "49 days from snapshot", 42 %, owner. The current launch *forecast* appears only inside the What-if sheet as "Previously Apr 23" after a scenario runs. | 2 | 0 | 1 | Hesitation: the preselected scenario (C-05, +7 days) reads "Apr 23 / Previously Apr 23", so the user cannot tell whether the scenario ran or whether the plan is simply on target. |
| 2 | Which teams are slipping? | Team readiness table, 14 rows in a 450 px scroll area (`index.css:654-657`). 4 rows are fully visible without scrolling; 6 teams are flagged (Search blocked; Experience, Reliability, Security, Inventory, Product Data at risk) at rows 2, 4, 6, 7, 11, 14. | 0 | 2 (inner) | 0 | 4 of the 6 flagged teams are below the fold. Product Data, which owns 3 of the 9 signals and feeds the overdue gate, is row 14 of 14. Rows follow definition order (`model.js:33-48`), not health. |
| 3 | Which slip moves the launch date? | What-if sheet only: open (1) → open select (1) → pick from 25 options (1) → Preview (1). Nothing on any list shows slack or launch impact per deliverable. | 4 per deliverable | 0 | 1 | 9 flagged deliverables × 4 clicks = 36 clicks to test them all. |
| 4 | Who owes what, and is it late? | Dependencies tab: 41 rows, 3,588 px tall (4 screens), team names in 10 px, **0 status dots** on either end, 19 handoff cells showing "—". Whether the upstream is late needs a sheet per row. | 1 + 1 per row | 4 | 1 per row | No grouping by team; scanning is the only route. |
| 5 | Open blockers | Action queue shows 6 of 9 signals in data order; the 2 blocked items are 5th and 6th; the "view all" control is a 17 × 17 px icon with no count. Inbox: blocked items are 5th and 6th of 9. | 1 | 0 | 0 | Ordering hides severity. (Overdue gate G2A rendering is R-02, excluded.) |

Total to answer the four sub-questions once: ≥ 8 clicks, ≥ 6 scrolls, ≥ 3 sheet-opens, and sub-question 3 is only answerable by running scenarios one deliverable at a time.

### P2 — Team Manager (Priya, Product Category), posting an update and declaring a dependency
Core question: *what do I owe, what am I owed, whom do I hurt if I slip?*

| # | Step | Where the answer is | Clicks | Scrolls | Sheets | Friction observed |
|---|---|---|---|---|---|---|
| 1 | What is my team committed to? | Overview is identical to P1's (first readiness row is own team only by coincidence of definition order; Action queue is all teams). Route A: Deliverables tab → 40 rows, own rows at 1, 2, 3 and **28** (row 28 at y = 2,427 px, third screen); the only filter is status. Route B: sidebar team → team sheet → deliverables list at 1,432 px inside a 900 px sheet (below a 524 px org chart, projects and allocation). | 1–2 | 2 | 0–1 | Search matches team name, but nothing says so; no "my team" default anywhere. |
| 2 | Post a progress update | Deliverable row (1) → sheet: form is above the fold; done, forecast, narrative, Save. | 5 | 0 | 1 | Good path. Delivery-state select shows raw enum labels ("IN PROGRESS", `Panels.tsx:414-425`). Progress shape and unit are R-14, excluded. |
| 3 | What am I owed, and has it slipped? | "Connected work" at the bottom of the deliverable sheet (head at 979 px in a 900 px sheet); rows say "Depends on …" with **no status and no date**. To know whether it slipped: close, open the other deliverable. | 2 per row | 1 | 1 per row | Same missing status cue as P1 step 4. |
| 4 | Whom do I hurt if I slip? | What-if sheet: default deliverable is C-05 (Product Data, not own team); open select (1), pick (1) from 25, Preview (1). Result lists affected deliverables with +days. Hard stop correctly hidden. | 4 | 0 | 1 | The default is another team's work. |
| 5 | Declare a dependency | **No control exists.** Dependencies are read-only; the deliverable sheet has no "add dependency". | — | — | — | Dead end. Parked as `ASK ANEESH` (S-1). |

Total: ≈ 8 clicks, 4 scrolls, 3 sheet-opens, one dead end.

### P3 — Leadership Consumer (Daniel), reading the launch
Core question: *on track or not, and why? what changed since last time?*

| # | Step | Where the answer is | Clicks | Scrolls | Sheets | Friction observed |
|---|---|---|---|---|---|---|
| 1 | On track or not? | No launch-level status word or forecast anywhere on the Overview (metrics text contains none of "on track / late / forecast"). The reader infers from 14 team rows (4 visible) and "9 delivery signals". The largest number on the page is "$402,814" (30 px) below the fold; the launch date is 15 px. | 0 | 1–2 | 0 | Von Restorff failure: the one thing that matters does not stand out. Plan/forecast chart lines overlap (R-26, excluded). |
| 2 | Why? | Action queue rows show name + team; "Review" opens a sheet whose reason is a machine string (R-13) inside an editable-looking form (R-14). | 1 per signal | 0 | 1 per signal | 9 signals = 9 sheet-opens. The blocked ones are 5th and 6th. |
| 3 | What changed since last time? | Activity tab → "Your project history starts here" (empty on a fresh load). The bundle carries no history object. | 1 | 0 | 0 | Dead end. Parked as `ASK ANEESH` (S-2); already OPEN in review C.0. |
| 4 | What is being asked of leadership? | Inbox → Decision requests: "No pending decisions" (none in the fixture). | 1 | 0 | 0 | Fine. |

Total: the landing view answers none of the four questions directly; "why" costs one sheet per signal; one dead end.

---

## 2. Scoring key

Each criterion is yes = 1 / no = 0. **V** visible without scrolling at 1440 · **N** noticeable within 5 seconds · **P** on a persona's core path (section 1) · **C** removes a click, a scroll or a decision · **E** evidenced by a journey count or a foundation document (a named law counts; taste does not) · **T** touches only the touchable list (no = DISCARD) · **B** build cost ≤ 1 hour. Score = sum, max 7. Tags: Polish / Hierarchy / Interaction / Component / Copy / Structure(ASK). Cost: S < 1 h, M = half a day.

Hypothesis form: *For <persona>, changing <one element> from <A> to <B> will <observable outcome> because <evidence>.*

---

## 3. Backlog (sorted by score, then by friction removed)

| id | Persona | View | file:line | Hypothesis (A → B) | Evidence | V N P C E T B | Score | Tag | Cost | Frozen check | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| h01 | P3, P1 | Overview › Launch target metric | `App.tsx:767-773`; `impact.js:4-17` (`RippleImpact.schedule`) | For P3, changing the Launch target detail line from "49 days from snapshot" to "Forecast Apr 23 · on target" (or "Forecast May 2 · 9 days late", computed from `schedule(p.data)` on the go-live gate vs `p.target`) will answer "on track or not?" on the landing view with 0 clicks instead of 2 clicks + 1 sheet, because the launch forecast is currently visible only as "Previously …" inside a hypothetical scenario (P1 journey step 1; `02_…` §5.4, §3.2). | Journey P1-1, P3-1; `03_…` §1 "colour traces to inputs in one step" | 1 1 1 1 1 1 1 | **7** | Component | S | Uses existing greys; no colour change | **Round 1 · B (confirmed, 16 Sep 2026)** |
| h02 | P1 | Overview › Team readiness | `App.tsx:821-830`; order source `model.js:33-48` | For P1, changing the Team readiness row order from definition order to health order (blocked → at risk → on track → complete, stable within groups) will put all 6 flagged teams in the 4–5 rows visible without scrolling instead of 2 of 6, because 4 flagged teams (including Product Data, row 14, which feeds the overdue gate) are currently below the fold (journey P1-2). | Journey P1-2 (rows 2, 4, 6, 7, 11, 14 flagged; 4 visible) | 1 1 1 1 1 1 1 | **7** | Interaction | S | — | **Round 1 · B (confirmed, 16 Sep 2026; pick went B → A → B the same day, final B)** |
| h03 | P2 | Deliverables › toolbar | `App.tsx:247-248, 1076-1087, 1101-1109`; persona→team id `model.js:96-102` | For P2, changing the Deliverables default filter from "all 40 rows" to "own team, shown as a clearable chip (Product Category ×)" will bring the persona's 4 deliverables into the first 4 rows instead of rows 1, 2, 3 and 28 (row 28 on the third screen), because P2's first question is "what is my team committed to?" (`02_…` §4.4) and the current only filter is status. | Journey P2-1; `02_…` §4.4 | 1 1 1 1 1 1 1 | **7** | Interaction | S | — | **Round 1 · B (confirmed, 16 Sep 2026)** |
| h04 | P1, P2 | Dependencies table; Deliverable sheet › Connected work | `App.tsx:1195-1215`; `Panels.tsx:490-503`; `Status` at `App.tsx:203-210` | For P1 and P2, changing each dependency row from name + team only to name + team + computed status dot of that deliverable will show whether an upstream is late without opening it (41 rows, 0 status cues today; 1 sheet per row to find out), because P2 must know "what am I waiting on, from whom, and has it slipped?" (`02_…` §4.4) and P1 "who owes what" (`03_…` §1). Not R-12 (handoff-state labels) and not R-03 (reason text): this adds the *level* of the linked deliverable. | Journey P1-4, P2-3; `02_…` §4.4 | 1 1 1 1 1 1 1 | **7** | Component | S | Reuses `Status`; no new colour | **Round 1 · B (confirmed, 16 Sep 2026)** |
| h05 | P2, P1 | Team sheet | `Panels.tsx:69-73` (structure head) vs `:147-164` (deliverables) | For P2, changing the team sheet section order from facts → org chart → projects → allocation → deliverables to facts → deliverables → org chart → projects → allocation will put the team's deliverables at ≈ 300 px instead of 1,432 px inside a 900 px sheet (1.6 screens of scrolling removed), because the sheet is opened to answer "what is my team committed to?" and the 524 px org chart is reference material (`02_…` §4.4). D3 (keep the sheet) is respected; nothing is removed. | Journey P2-1 route B, P1-2 drill-down | 1 1 1 1 1 1 1 | **7** | Hierarchy | S | — | **Round 1 · A (refuted, 16 Sep 2026)** |
| h06 | P1, P3 | Overview › Action queue; Inbox › Needs attention | `App.tsx:298-300` (`risks`), rendered at `:896`, `:646` | For P1, changing the order of the signal list from data order to blocked-first then at-risk (the ranking `attentionItems` already uses, `ripple.logic.js:231`) will show the 2 blocked deliverables at positions 1–2 instead of 5–6 in both lists, because blockers stop work and risks may (`02_…` §4.3) and the Overview shows only 6 of 9. | Journey P1-5, P3-2 | 1 1 1 1 1 1 1 | 7 | Interaction | S | — | **Round 2 · B (confirmed, 16 Sep 2026)** |
| h07 | P1 | Deliverables › toolbar | `App.tsx:1076-1087` | For P1, changing the status filter from a `Select` (open + pick = 2 clicks, hidden options) to a chip row "All 39 · At risk 7 · Blocked 2 · On track 18 · Complete 12" (Linear filter-bar pattern, built from `Button`/`Badge`) will reach the flagged rows in 1 click and show the counts without opening anything, because Hick's law (visible choices) and the 9-flagged-of-40 count. | Journey P1-2/3; Hick; Jakob (Linear) | 1 1 1 1 1 1 1 | 7 | Component | S | — | **Round 3 · B (confirmed, 17 Sep 2026)** |
| h08 | P2 | What-if sheet › Starting deliverable | `Panels.tsx:517-528` | For P2, changing the default starting deliverable from "first open commitment in the launch" (C-05, Product Data) to "the persona's own first open commitment" will make the first preview answer "whom do I hurt if I slip?" with 1 click instead of 4 (open select, scroll 25 options, pick, preview), because the question is P2's (`02_…` §4.4) and the default today is another team's work. | Journey P2-4 | 1 1 1 1 1 1 1 | 7 | Interaction | S | — | **Round 2 · B (confirmed, 16 Sep 2026)** |
| h09 | P1, P2 | What-if sheet › Preview impact | `Panels.tsx:530-536, 594-608` | For P1, changing the preview from click-to-run to run-on-change (when a deliverable and a valid date are set; button stays as "Re-run") will remove 1 click per scenario and give feedback under 400 ms of the last input, because Doherty and the 4-click count per scenario (journey P1-3). | Journey P1-3; Doherty | 1 1 1 1 1 1 1 | 7 | Interaction | S | — | **Round 3 · B (confirmed, 17 Sep 2026)** |
| h10 | P1 | Sidebar › Teams list | `App.tsx:414-428`; `teamHealth` `model.js:166-178` | For P1, changing each sidebar team item from "name + member count" to "health dot + name + member count" will show which teams are blocked or at risk from every page with 0 clicks, because P1's first question is which team is slipping and today only the Overview table (behind a scroll) answers it. Shows no more than the Overview already shows to every persona (Q5 unchanged). | Journey P1-2; Von Restorff | 1 1 1 1 1 1 1 | 7 | Component | S | Reuses status dot colours unchanged | **Round 2 · B (confirmed, 16 Sep 2026)** |
| h11 | P1, P3 | What-if sheet › Launch forecast card | `Panels.tsx:621-625` (card), `:650-659` (old note line); invariant I-09 | For P1 and P3, changing the hard-stop mention in the What-if sheet from a muted note line under the impact list ("Internal planning limit: May 14") to a line inside the Launch forecast card, "Internal limit May 14", that turns amber and says "exceeded by N days" when `launchAfter` is later than the limit, will make a scenario that breaches the limit visible at the moment the forecast is read, because P1's goal is to know before the meeting whether the plan still lands before the hard stop (`02_…` §3.2). Nothing renders for P2 (I-09). **Re-specified by Aneesh, 16 Sep:** the hard stop is kept "in the back pocket" (sponsor evidence) and must not appear on the Launch target card, the first thing on screen in a demo. Overlaps the amber part of R-08's fix; R-08's threatened-gates list stays a defect fix. | `02_…` §3.2; journey P1-3 | 1 1 1 1 1 1 1 | 7 | Component | S | Uses the existing `.amber` colour | **Round 2 · B (confirmed, 16 Sep 2026)** |
| h12 | P1, P2 | Dependencies table | `App.tsx:1189-1232` | For P1, changing the flat 41-row table to rows grouped under the downstream (owing) team with a header row "Search · waits on 4" will answer "who owes what" per team in 1 scroll instead of 4 screens of scanning, because P2's "what am I waiting on, from whom" and P1's "who owes what" are per-team questions (`03_…` §1). A graph view stays out of scope (D4 note in R-12). | Journey P1-4, P2-3 | 1 1 1 1 1 1 1 | 7 | Hierarchy | S (≈ 1 h) | — | **Round 3 · B (confirmed, 17 Sep 2026; grouped by waiting team)** |
| h13 | P2 | Overview › Action queue; Inbox | `App.tsx:298-300` + `me` | For P2, changing the signal order so the persona's own-team signals come first (others unchanged) will surface "my problems" without scanning 9 rows, because the team manager must be able to say "I'm causing a problem here" once (`02_…` §4.2). Visibility of other teams is unchanged (Q5 open). | Journey P2-1 | 1 1 1 1 1 1 1 | 7 | Interaction | S | — | **Round 3 · B (confirmed, 17 Sep 2026)** |
| h14 | P1, P3 | Overview › Action queue rows | `App.tsx:896-919` vs Inbox row `:668` | For P3, changing each Action queue row from icon-only severity (`OctagonAlert` vs `Clock3`) to icon + `Status` dot and word (as the Inbox row already renders) will make blocked vs at-risk readable without decoding icons, because Nielsen #4 (the same list is rendered two ways) and #6. Adds the level only; the reason line is R-03. | Consistency with `App.tsx:668` | 1 1 1 1 1 1 1 | 7 | Component | S | — | **Round 3 · B (confirmed, 17 Sep 2026)** |
| h15 | P1, P3 | Overview › Action queue foot | `App.tsx:926-934` | For P1, changing the card-foot control from a 17 × 17 px arrow icon to the text link "View all 9 in Inbox →" will tell the reader that 3 signals are hidden (6 of 9 shown) without a hover, because Nielsen #6 (recognition) and the 6-of-9 count. Size is R-18; this is the label. | Journey P1-5 | 1 1 1 1 1 1 1 | 7 | Copy | S | — | **Round 4 · B (confirmed, 17 Sep 2026)** |
| h16 | P1 | Overview › Team readiness | `index.css:654-657` (`max-height: 450px`) | For P1, changing the readiness table from a 450 px inner scroll area to full height (14 rows, ≈ 1,100 px) will remove the inner scroll and its hidden 10 rows, because a scroll region inside a scrolling page is a double scroll (Nielsen #7). Alternative to h02; if h02 is confirmed this may be unnecessary. | Journey P1-2 | 1 1 1 1 1 1 1 | 7 | Hierarchy | S | — | Hold (alternative to h02; h02 confirmed 16 Sep, so not needed unless the inner scroll itself is judged a problem) |
| h33 (S-5) | P2, P1 | Team sheet, after the org chart | `Panels.tsx:73-77`; `ripple.logic.js:267-289` (`connectTeams` → `boundaryDeps`, computed and unused) | For P2, adding an "Owes and is owed" section to the team sheet, after the org chart, listing what the team waits on (upstream deliverables owned by other teams, with their computed status and any unagreed handoff) and what it owes (its own deliverables that other teams wait on), will answer "what am I owed, what do I owe" inside the sheet the persona already opens instead of scanning the 41-row Dependencies table, because it is P2's core question (`03_…` §1; `02_…` §4.4) and the boundary edges are already computed. Approved as structural item S-5 on 16 Sep 2026 (Aneesh). The org chart stays first, per the h05 reason. | `03_…` §1; journey P2-3 | 1 1 1 1 1 1 1 | 7 | Structure (approved) | S–M | Reuses `Status` and badge greys | **Round 2 · B (confirmed, 16 Sep 2026)** |
| h17 | P1, P3 | Timeline board | `TimelineBoard.tsx:301-305` (today marker pattern); `index.css:1733-1764` | For P1, adding a "Target · Apr 23" vertical marker at `x(p.target)` (same construction as the today line, in the existing `#737373` on-plan grey) will let the reader relate every phase card to the advertised date on the board, because today the target is 283 px past the right edge at the initial scroll and appears nowhere on the board (P1 goal "never let the advertised date drift", `02_…` §3.2). | Measured: target at 2,250 px, viewport ends at 1,967 px | 0 1 1 1 1 1 1 | 6 | Component | S | Existing grey only | **Round 4 · B (confirmed, 17 Sep 2026)** |
| h18 | All | `Status` word | `index.css:702-731` | For P3, changing the status *word* for at-risk and blocked from `#aaa` to the same colour as its dot (values unchanged) with weight 500 will make flagged rows stand out in a 14-row table, because Von Restorff and Refactoring UI "emphasis by weight and colour, not size". | Lens | 1 1 1 0 1 1 1 | 6 | Hierarchy | S | Uses frozen values as-is; adds no colour | **Round 4 · B (confirmed, 17 Sep 2026)** |
| h19 | P2 | Deliverable sheet › Delivery state | `Panels.tsx:414-425` | For P2, changing the state options from raw enums ("IN PROGRESS") to sentence case ("In progress") will match every other status word in the product, because Nielsen #4. Extends the label dictionary R-12 asks for; listed so it is not forgotten. | Consistency | 1 1 1 0 1 1 1 | 6 | Copy | S | — | **Round 5 · B (confirmed, 17 Sep 2026)** |
| h20 | P1 | Overview › Team readiness header | `App.tsx:815` | For P1, changing the column header "Work" to "Deliverables" will remove one inference per read, because the label is the one ambiguous one in the table (Refactoring UI: label only where the value is ambiguous). | Lens | 1 0 1 1 1 1 1 | 6 | Copy | S | — | **Round 4 · B (confirmed, 17 Sep 2026)** |
| h21 | P1 | ⌘K palette › Deliverables | `App.tsx:1356-1369` | For P1, changing each deliverable item from name only to name + team + status dot will let search results be chosen without opening them, because recognition over recall (Nielsen #6); Linear pattern (command bar rows carry status). | Lens | 1 1 0 1 1 1 1 | 6 | Component | S | — | **Round 5 · B (confirmed, 17 Sep 2026)** |
| h22 | P1 | People & capacity cards | `App.tsx:546-569` | For P1, adding the team's health `Status` to each capacity card head will make the capacity page usable for chasing (which teams are slipping *and* how loaded they are), because the page currently shows load only. | Lens; P1 §3.5 chasing | 1 1 0 1 1 1 1 | 6 | Component | S | — | **Round 5 · B (confirmed, 17 Sep 2026)** |
| h23 | All | Metric cards | `index.css:616-620` (15 px; `:2547` already 17 px ≥ 1600) | For P3, changing metric values from 15 px to 17 px at 1440 will make the four headline numbers the second-largest text after the H1 instead of smaller than table body copy, because Refactoring UI hierarchy (de-emphasise secondary before enlarging primary is already done; the primary is under-sized). | Lens; measured 15 px vs 29 px H1 vs 30 px "$" | 1 1 1 0 1 1 1 | 6 | Hierarchy | S | Type size only | **Round 5 · B (confirmed, 17 Sep 2026)** |
| h24 | P1 | View tabs | `App.tsx:718-734`, key handler `:256-265` | For P1, adding keyboard shortcuts 1–6 for the six view tabs with small `kbd` chips will cut tab switching to one key, because Jakob (Linear/Jira users expect single-key navigation) and the check-in walks all six views. | Lens | 1 0 1 1 1 1 1 | 6 | Interaction | S | — | **Round 5 · B (confirmed, 17 Sep 2026)** |
| h25 | P3 | Overview › Team readiness foot | `App.tsx:877-886` | For P3, adding a status legend "● On track ● At risk ● Blocked ● Complete" in the card foot will explain the dots where words are hidden (compact timeline cards) and give first-time readers the vocabulary, because Nielsen #10. | Lens | 1 1 1 0 1 1 1 | 6 | Component | S | Dots reuse frozen colours | Round 4 |
| h26 | P2 | Workload › team filter | `App.tsx:1405-1406` | For P2, defaulting the Workload team filter to the persona's own team (clearable) will show the team's week first, because P2 checks "is my capacity statement still true?" (`02_…` §4.4). Same pattern as h03. | `02_…` §4.4 | 1 1 0 1 1 1 1 | 6 | Interaction | S | — | **Round 4 · B (confirmed, 17 Sep 2026)** |
| h27 | All | Tables, metrics, dates | `index.css:198-211, 616` (tabular-nums exists only at `:1438`) | For P1, adding `font-variant-numeric: tabular-nums` to table cells, metric values and date columns will align percentages and dates in columns, because Refactoring UI "tabular numerals for dates and numbers". | Lens | 1 0 1 0 1 1 1 | 5 | Polish | S | Font feature of Inter; no font change | Round 5 |
| h28 | P3 | Overview › "Computed from team updates" | `App.tsx:877-881`; rules `ripple.logic.js:56-79` | For P3, adding a tooltip to the footer stating the rules (blocked = open blocker; at risk = forecast past plan, open risk, feeds an overdue gate, or past plan and not delivered) will let the colour be traced to inputs in one step, because `03_…` §1 (P3 trust need). Not R-03: this explains the rule, not a row's reason. | `03_…` §1 | 1 0 1 0 1 1 1 | 5 | Component | S | — | Round 5 |
| h29 | All | Project title dropdown | `App.tsx:687-704` | For P1, hiding the title chevron and menu when only one project exists will remove an affordance that opens a one-item menu, because Nielsen #8 (minimalism). | Lens | 1 0 0 1 1 1 1 | 5 | Interaction | S | — | Round 5 |
| h30 | All | View bar › collaborators "+" | `App.tsx:736-743` | For P1, removing the "+" button from the avatar cluster (it opens the project builder; the sidebar has two routes already) will stop it reading as "add collaborator", because Nielsen #2 (a plus beside avatars means add a person). | Lens | 1 0 0 1 1 1 1 | 5 | Interaction | S | — | Round 5 |
| h31 | All | Topbar breadcrumb | `App.tsx:480-490` | For P3, changing "Workspace › Launch workspace" to "Workspace › Product launch › Overview" will name where the reader is, because Nielsen #1. | Lens | 1 0 0 0 1 1 1 | 4 | Copy | S | — | Backlog |
| h32 | P1 | Overview › Resource plan | `index.css:861-866` | For P1, changing the labour estimate from 30 px to 21 px (the team-facts size) will stop an "indicative" figure that no persona question mentions from being the largest number on the page, because Refactoring UI "de-emphasise secondary text before enlarging primary". | Lens; measured 30 px | 0 1 0 0 1 1 1 | 4 | Hierarchy | S | Type size only | Backlog |

---

## 4. Parked — `ASK ANEESH` (structural, S3)

Present with hypothesis, evidence and cost; build only after a yes. Decisions in the last column are TEAM DECISIONS by Aneesh, 16 Sep 2026.

| id | Item | Persona | Evidence | What it would add | Cost | Decision (Aneesh, 16 Sep 2026) |
|---|---|---|---|---|---|---|
| S-1 | **Declare a dependency.** No control exists anywhere; the P2 journey dead-ends at step 5. Would need a form (in the deliverable sheet or the Dependencies view) writing a `dependencies` row with `state: "PROPOSED"`. | P2 | `02_…` §4.3, §4.7 (P2 declares outgoing dependencies; the "I'm causing a problem here" event); `03_…` §2 row "Declare outgoing dependency: P2 D". | A new form/section; touches the data shape. | M | **NOT approved.** A feature with a write model, not an improvement; needs Aryan. Stays parked. |
| S-2 | **"What changed since last time"** for P3. The bundle has no history object (verified: no `history`/`snapshot` keys beyond `meta`), so a delta needs either a stored previous snapshot in the data package or a synthetic "last check-in" marker. | P3 | `02_…` §5.4; review C.0 records it as OPEN. | A new section or view; a data-package decision (Aneesh's workstream). | L | **NOT approved.** Needs a data-package decision from Aneesh first. Stays parked. |
| S-3 | **Persona lens on the Overview** for P2 (a "My team" block, or own-team-first ordering in every card). h03, h13 and h26 are the per-list, non-structural versions. | P2 | Journey P2-1 (Overview identical to P1's). | Possibly a new region; ask before going beyond per-list defaults. | M | **HOLD** until round 1 results; overlaps h03. |
| S-4 | **Launch status banner** above the metrics (forecast vs target vs hard stop, blocked/at-risk counts from `launchSummary`). h01 and h11 deliver the two numbers inside the existing card. | P3, P1 | Journey P3-1; `ripple.logic.js:106-129` already computes it. | A new region on the Overview. | S–M | **HOLD** until round 1 results; overlaps h01. |
| S-5 | **Per-team "owes / owed" view** (a tab or a section in the team sheet listing what the team waits on and what it owes, from `connectTeams` boundary edges). h12 is the non-structural grouping. | P2, P1 | `ripple.logic.js:267-289` (`boundaryDeps` computed, unused); `03_…` §1 (P2 core question). | New section in the team sheet or a new tab. | M | **APPROVED for round 2.** It is P2's core question in `03_…` §1. |

---

## 5. Discarded — frozen list (S1, D1)

| Idea | Why discarded |
|---|---|
| Tint at-risk / blocked table rows with a status background | Adds colour usage outside the five status values; palette is frozen. |
| Accent colour on the "What-if scenario" primary button | New chromatic use; frozen. |
| Light theme for a leadership print/deck view | D1: no light theme. |

Nothing else in sections 3–4 changes a colour value, the theme, Inter or Lucide.

---

## 6. Round 1 proposal (5 pairs, all non-structural, each ≤ 1 hour, no two on the same element)

| Pair | Hypothesis | Persona | Branch | Judge's question |
|---|---|---|---|---|
| 1 | h01 launch forecast on the Launch target metric | P3, P1 | `ab/r1-h01` | Does the Overview now answer "on track or not?" without opening anything? |
| 2 | h02 Team readiness sorted by health | P1 | `ab/r1-h02` | Are all six flagged teams visible before you scroll, and is the order still recognisable? |
| 3 | h03 P2 Deliverables default to own team (clearable chip) | P2 | `ab/r1-h03` | As Priya, are your four deliverables the first thing you see, and is clearing the chip obvious? |
| 4 | h04 status dot on dependency rows (Dependencies table + Connected work) | P1, P2 | `ab/r1-h04` | Can you tell which upstream is late without opening it? |
| 5 | h05 team sheet: deliverables above the org chart | P2, P1 | `ab/r1-h05` | Does the sheet now open on what the team owes, and is the org chart still where you expect it? |

Variant A for every pair is `Aneesh-branch`. Held for round 2 because they share an element or a principle with a round-1 pair: h06 (same principle as h02), h07 (same toolbar as h03), h11 (same card as h01), h08, h09, h10.

**Judged 16 Sep 2026 from side-by-side screenshots (S4-r1): h01 B, h02 B, h03 B, h04 B, h05 A.** Reasons are in the A/B round log in `DECISIONS.md`.

**Round 2 (approved by Aneesh, 16 Sep 2026):** h33 (S-5 owes/owed section), h06, h11 as re-specified, h10, h08. Branches `ab/r2-h<id>` off `Aneesh-branch`. **Judged 16 Sep 2026: all five B.**

**Round 3 (judged 17 Sep 2026, all five B):** h07, h09, h12, h13, h14.

**Round 4 (judged 17 Sep 2026, all five B, against `ui-improvements` = main + round 3):** h15, h17, h18, h20, h26.

**Round 5 (judged 17 Sep 2026, all five B, against `ui-improvements` = main + rounds 3–4):** h19, h21, h22, h23, h24.

**After round 5:** 24 of 32 hypotheses tested (23 confirmed, 1 refuted); h16 is held; the remaining seven (h25, h27–h32) score 6 or lower and are polish. Next step: the pull request that takes rounds 3–5 to `main`, then a fresh `/ui-improve` on the new baseline rather than working down to taste-level items.

**Approved 16 Sep 2026 by Aneesh (TEAM DECISION), with two constraints:**

- **h01:** the forecast is a computed value from `RippleImpact` / `RippleLogic`, never a stored field (invariant I-13); label it as computed in the UI; under P2 show no comparison to the hard stop (invariant I-09). If the forecast equals the target, still show it: "Forecast Apr 23 · on target" is the answer P3 is looking for.
- **h05:** record in the round README the click and scroll counts that motivate moving the org chart below the deliverables, so the result can be explained to Aryan whichever way the pick goes.

---

## 7. Tested

| Round | id | Branch | Pick | Outcome | Date |
|---|---|---|---|---|---|
| 1 | h01 | `ab/r1-h01` | B | confirmed | 16 Sep 2026 |
| 1 | h02 | `ab/r1-h02` | B | confirmed (pick went B → A → B the same day; final B) | 16 Sep 2026 |
| 1 | h03 | `ab/r1-h03` | B | confirmed | 16 Sep 2026 |
| 1 | h04 | `ab/r1-h04` | B | confirmed | 16 Sep 2026 |
| 1 | h05 | `ab/r1-h05` | A | refuted — not re-proposed | 16 Sep 2026 |
| 2 | h33 (S-5) | `ab/r2-h33` | B | confirmed | 16 Sep 2026 |
| 2 | h06 | `ab/r2-h06` | B | confirmed (merged to `main` via PR #2) | 16 Sep 2026 |
| 2 | h11 | `ab/r2-h11` | B | confirmed (re-specified: What-if sheet only) | 16 Sep 2026 |
| 2 | h10 | `ab/r2-h10` | B | confirmed | 16 Sep 2026 |
| 2 | h08 | `ab/r2-h08` | B | confirmed | 16 Sep 2026 |
| 3 | h07 | `ab/r3-h07` | B | confirmed | 17 Sep 2026 |
| 3 | h09 | `ab/r3-h09` | B | confirmed | 17 Sep 2026 |
| 3 | h12 | `ab/r3-h12` | B | confirmed (grouped by the waiting team) | 17 Sep 2026 |
| 3 | h13 | `ab/r3-h13` | B | confirmed | 17 Sep 2026 |
| 3 | h14 | `ab/r3-h14` | B | confirmed | 17 Sep 2026 |
| 4 | h15 | `ab/r4-h15` | B | confirmed | 17 Sep 2026 |
| 4 | h17 | `ab/r4-h17` | B | confirmed | 17 Sep 2026 |
| 4 | h18 | `ab/r4-h18` | B | confirmed | 17 Sep 2026 |
| 4 | h20 | `ab/r4-h20` | B | confirmed | 17 Sep 2026 |
| 4 | h26 | `ab/r4-h26` | B | confirmed | 17 Sep 2026 |
| 5 | h19 | `ab/r5-h19` | B | confirmed | 17 Sep 2026 |
| 5 | h21 | `ab/r5-h21` | B | confirmed | 17 Sep 2026 |
| 5 | h22 | `ab/r5-h22` | B | confirmed | 17 Sep 2026 |
| 5 | h23 | `ab/r5-h23` | B | confirmed | 17 Sep 2026 |
| 5 | h24 | `ab/r5-h24` | B | confirmed | 17 Sep 2026 |

(`/ab-round` appends here and to the A/B round log in `DECISIONS.md`.)
