# Round 11 — the board (RV2), made readable

**State:** built and merged on the branch, 2 Oct 2026, on Aneesh's delegation of that day (the recommended option taken at each pick; `docs/ui-review/DECISIONS.md`). Plan: `docs/role-views/PLAN.md` (round 11). Branch: `codex/role-views-polish`. **All data is synthetic.** The board itself is a team decision awaiting change control (PLAN §7); this round makes it readable and does not settle that.

## What was built

| Id | Persona | Change | Pick | Commit |
|---|---|---|---|---|
| h63 | P1 | The phase strip runs L0 to L9, the lifecycle's order; sorted by planned start it put L6 before L5 | accept (delegated) | `ad13cec` |
| h64 | P1 | "Health" labels the status chips and "Stage" the columns; the Delivered and Closed heads say how many of their cards are not complete ("7 · 2 at risk"), so the stage count and the health chips are not read as one | accept (delegated) | `67718e3` |
| h65 | P1 | A card leads with the deliverable's name; the code is the small line beneath (with the phase only when every phase is shown) and the gate the tag | accept (delegated) | `fdbe87f` |
| h66 | P1 | The card's foot says "waits on 1" in words; the panel's "Waiting on" counts the same unfinished deliverables (C-16 read 1 on the card and 2 in the panel) | accept (delegated) | `8a03232` |
| h67 | P1 | One scroll: the columns grow with their cards, the column heads stay at the top of the screen, and the side panel stays in view beside a card far down a column (five scrolling areas to one) | accept (delegated) | `177f549` |

## Method

- Connected app as the program manager: the branch before the round (A, `fca72c3`) on :5188 and each variant (B, `ab/r11-h<id>`) on :5176, both against the throwaway API on :8010, 1440×900. Same person and steps; nothing saves.
- Scripts: `pairs-r11.mjs`, `combine-r11-pairs.py`, `measure-board.mjs` (scroll containers, column sizes, cards in view), `board-scroll-check.mjs` (head positions and the panel after scrolling), in `docs/ui-review/tools/role-views/`.
- Every commit passed `npx tsc --noEmit`, `npm test` (97 checks), `npm run build` and the backend's `pytest` (106).

## Notes from the build

- **h64**: with today's data the chips read Complete 12 and the columns Delivered 7 and Closed 7; the two delivered at risk (C-04, C-06) feed the late gate G2A.
- **h65** keeps the title at 13 px rather than the table's 12 px: on a card the name is now the first thing read.
- **h67** could not meet the plan's "four cards per column on the first screen": the board starts 626 px down the page under the project header, tabs and the four summary cards, which this round does not change. What it removes is the nested scrolling: a wheel over a column no longer scrolls the column instead of the page (seen while capturing h64's "before"). The heads stick only when all five columns fit side by side (a container query on the board's width, 1090 px); with the panel open, or on a narrower screen, the columns scroll sideways as before and the heads scroll with them. The board's card now clips with `overflow: clip`, so the panel's existing sticky position works for the first time.
- At 390 px the page is 390 px wide and the columns scroll sideways, as before.
