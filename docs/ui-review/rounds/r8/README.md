# Round 8 — Aryan's role views in Ripple's language

**State:** built and picked, 1 Oct 2026. Plan: `docs/role-views/PLAN.md` (round 8). Decisions: RV1–RV10 and the round 8 picks in `docs/ui-review/DECISIONS.md`. Branch: `codex/role-views-polish`. **All data is synthetic.**

## What was judged and what was decided before

| Id | Kind | Change | Outcome | Commit |
|---|---|---|---|---|
| X1 | decided (RV7) | Approve / Send back removed from the board's panel; delivered work closes through its team's check-in once receiving teams confirm (D08, D09) | built | `0f45702` |
| X2 | decided (RV6) | The typed budget amount removed from the leadership page; leadership approves the program manager's request under Decisions (F14) | built | `f84022d` |
| X3 | decided (charter) | The 09:00–16:00 column removed from the person calendar; the day lists the work and the free hours | built | `e7ad284` |
| RF1 | decided (RV8, D02) | Offline: a day away keeps its planned hours; an overlapping period is refused in the service's words | built | `675d1a9` |
| RF2 | decided (RV8, D03) | Offline: exact budget verdict (whole dollars); "planned to date", never "used" | built | `292353a` |
| RF3 | decided (RV8, D09) | Offline: "Complete" needs every deliverable closed and every gate passed; the card names what is open | built | `3696925` |
| h57 | A/B | "Hours assigned" tile: "20h of 80h" (the Workload grid's form), amber flag only when over; no "25% load" | **accept** | `5b1d02f` |
| h56 | A/B | People in the sponsors' three words (Assigned · Unassigned · Away) in the Workload grid's tones; "· over capacity" after the hours | **accept** | `7c68511`, phone fix `4b3420b` |
| h55 | A/B | Top bar, buttons, page and section heads, eyebrow and the board's status word take the workspace's measured values | **accept** | `4573650` |
| h54 | A/B | Every colour and font size in `roles.css` is one `index.css` uses; the sidebar's at-risk dots amber again; no `!important` outside reduced motion | **accept** | `99fc55d` |

## Method

- Connected app only: the branch (A) on :5188 and each variant (B, `ab/r8-h<id>` from `3696925`) on :5176, both against one throwaway API on :8010 with a fresh database (`RIPPLE_DATABASE_URL`, `python -m app.cli reset`), 1440×900, reduced motion, signed in through the sign-in page as the person would. Same person and same steps on both sides; nothing saved during capture.
- Scripts: `docs/ui-review/tools/role-views/pairs-r8.mjs` (the pairs, with the regions boxed and labelled), `record-r8.mjs` (the decided changes before and after; the offline steps run on the offline build), `palette_audit.py` (colours and font sizes outside `index.css`).
- Every commit on the branch and every variant passed `npx tsc --noEmit`, `npm test` (97 checks), `npm run build` and the backend's `pytest` (106).
- Pictures: `pairs/` (A above or beside B, one file per screen), `record/` (before and after). `before/` and `before/annotated/` are the 1 Oct scope check.

## Notes from the build

- **h54** is a deterministic transform (`h54_transform.py`, with the reviewed mapping `h54-colour-map.json`): greys and translucent mixes go to the `index.css` value of the same family closest in appearance over the background; coloured text to the workspace's own tints (amber `#f4c46c`, red `#f37b84`, green `#72d8b0`); 28 px → 29 px, 34 px → 30 px. It was re-applied after h55–h57 so it covers their rules too. Removing the 34 `!important` declarations was checked on 16 elements (dialogs, popover, monograms, titles): identical width, padding, radius, type and display; only the mapped colours differ. The one value left outside `index.css` is the `#000` of a mask, which is never drawn.
- **h56** first put "· over capacity" inside the pill; at 1440 that squeezed a name onto two lines, so before review the flag moved after the hours, as the Workload grid writes it. After the picks, the phone-width check (390 px) found the team page 21 px wider than the screen (5 px before the round): the one-column card grid now uses `minmax(0, 1fr)` (`4b3420b`, picture `pairs/h56-phone-fix.png`).
- **Open, not from this round:** at 390 px the connected leadership page is 85 px wider than the screen. The cause is the project picker beside the marker and account in the top bar, which appears once the service returns two projects (since `70a5abe`). For the next round.
