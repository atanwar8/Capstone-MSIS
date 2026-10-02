# Round 9 — the team manager's questions, on Aryan's page

**State:** built and picked, 1–2 Oct 2026. Plan: `docs/role-views/PLAN.md` (round 9). Decisions: the round 9 entry in `docs/ui-review/DECISIONS.md`. Branch: `codex/role-views-polish`. **All data is synthetic.**

## What was judged

| Id | Persona | Change | Outcome | Commit |
|---|---|---|---|---|
| h58 | P2 | "Needs you" answers a notice as the Inbox does: the tick acknowledges, **Dispute** disputes, and the Inbox's optional note (Q10) goes with either answer; connected, the service records it and passes a dispute with its note to the program manager (F4, D12) | **accept** | `61c7260` |
| h59 | P2 | A deliverable on the team page opens its check-in: **Record check-in** opens the workspace's deliverable sheet (`CommitmentPanel`); **Start** and **Mark delivered** are gone, since a stage changes through the check-in under D09 (the first check-in on accepted work starts it, V-CMT-13); **Accept** stays for a proposal | **accept** | `5e2ddcf` |
| h60 | P2 | Each "Due next" row carries one line saying what it waits on and whether that has slipped ("waits on C-05 · Product Data · 12 d late", "C-06 delivered · nothing to wait for", "waits on nothing"), from the dependencies and the upstream forecasts (02 §4.4) | **accept** | `9a22d1f` |
| h61 | P2 | A manager of two functional teams (Search and Merchandising, Experience and Platform, Q&A and Release, Security and Compliance) switches between them in the page head; the department chosen at sign-in is the default and the address keeps the choice (`#/team/<team>`) | **accept** | `38325c0` |
| h62 | P2 | Add person, two commits: the save confirms in plain words (what was saved, then Add another · Done · Open profile) instead of the animated person → team → records diagram; and the form offers **Import people from a file**, the workspace's import (h53) | **accept** (both) | `bb31464`, `3edf1bd` |
| fix | P3 | The connected leadership page fits a 390 px screen: the marker shortens to "Synthetic data" (the workspace's R-01), the project picker may shrink, and beside a picker the brand mark stands without the word; the page was 85 px wider than the screen since `70a5abe`, with the synthetic-data marker and the account menu cut off | **accept** | `16f0f79` |

## Method

- Connected app only: the branch (A) on :5188 and each variant (B, `ab/r9-h<id>` from `c9cf0b8`) on :5176, both against one throwaway API on :8010 with a fresh database (`RIPPLE_DATABASE_URL`, `python -m app.cli reset`), 1440×900, reduced motion, signed in through the sign-in page as the person would. Same person and same steps on both sides. The one capture that saves (h62, adding a test person) was run on a fresh database for each side.
- Scripts: `docs/ui-review/tools/role-views/pairs-r9.mjs` (the pairs, with the regions boxed and labelled; a screen only B has is captured on B alone), `combine-r9.py` (one review picture per hypothesis), `overflow.mjs` (which elements stick out past a 390 px screen).
- Every commit on the branch and every variant passed `npx tsc --noEmit`, `npm test` (97 checks), `npm run build` and the backend's `pytest` (106).
- Pictures: `pairs/` (A and B per screen), `review/` (the pictures Aneesh judged from).

## Notes from the build

- **h58** first put the note field beside the two buttons, where it was 60 px wide; before review it moved under the row, across the tile's width. With four notices the tile row grows by about 150 px; Aneesh took it.
- **h60** writes "12 d late" without the forecast date, so the line fits the tile; the date is on the board and in the sheet. With several open upstream deliverables the one forecast to finish last is named, with "+n more".
- **h61** applies to the four shared managers the data has (`managerOf`); a manager of one team sees no switch. Switching keeps the week in view and clears the filters.
- **h62**'s two parts are separate commits so either could have been taken alone. The import is connected only, as on the team sheet; the offline build shows no link.
- **The phone fix** hides the word "Ripple" only in a top bar that carries a picker (the leadership page); the team page keeps it. Measured after: both pages 390 px wide at 390 px.
