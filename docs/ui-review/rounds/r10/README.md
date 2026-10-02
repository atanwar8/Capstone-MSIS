# Round 10 — the reporting structure, the person profile and the forms (visual polish)

**State:** built and merged on the branch, 2 Oct 2026. Plan: `docs/role-views/PLAN.md` (round 10). Decisions: RV11–RV14 and the round 10 entry in `docs/ui-review/DECISIONS.md`. Branch: `codex/role-views-polish`. **All data is synthetic.**

Asked for by Aneesh on 2 Oct after round 9: "make the reporting structure look really good", check the Add person form, and anything else visual on the role views. The proposals were put first as marked pictures of the screens as they were (`now/`, `proposal/`), with the workspace's own org chart as the pattern to reuse; his picks are RV11–RV14. He then asked for the rest to be built without further questions until the next day, taking the recommended option at each pick; the pairs below are the record he reviews.

## What was built

| Id | Kind | Change | Outcome | Commit |
|---|---|---|---|---|
| h74 | A/B (RV11) | The reporting structure (the dialog from the profile card and the profile's "Reporting line" tab) in the workspace's org chart construction: Leadership and the portfolio manager above, the manager as the root, the reports as branches with availability and free hours, one "Works with" row; the person whose profile is open is selected, not drawn twice | **accept** (Aneesh's variant: leadership kept in the chain) | `ae2745e` |
| h75 | A/B (RV12) | The profile's header as the workspace's sheet header: 198 px instead of 322, so the calendar's foot is on a 900 px screen | **accept** | `0f56260` |
| h77 | A/B (RV13) | A person card shows the title whole, on up to two lines, without the level | **accept** | `a68ffb6` |
| h78 | A/B (RV13) | Add person takes any weekly hours from 1 to 40 ("Other") | **accept** | `7e2fa14` |
| N1 · N2 | decided (RV13) | The profile's card heads in words only; "Remove time off" a link with an icon, like its pair | built | `8f2182c` |
| RF4 | decided (RV14, D02) | Time off in the service's six reasons with the share of the week, in both forms; "Partial" no longer saved as away | built | `3f23ffa` |

## Method

- Connected app: the branch before the round (A, `cadbc82`) on :5188 and each variant (B, `ab/r10-h<id>`, `ab/r10-decided`) on :5176, both against one throwaway API on :8010 with a fresh database, 1440×900, signed in through the sign-in page. Same person and same steps on both sides; nothing in the pairs saves.
- Each save path was tried against the service before capture: a Part-time period through the profile (stored as `PARTIAL_ALLOCATION`, fraction 0.5), a new person with Leave (fraction 0), a person with 24 weekly hours (base capacity 0.6), 45 hours refused in the form.
- Scripts: `docs/ui-review/tools/role-views/annotate-r10.mjs` (the marked "as it is" pictures), `combine-r10.py` (the proposal sheets), `pairs-r10.mjs` and `combine-r10-pairs.py` (the A/B record), `measure-r10.mjs` (the sizes quoted here).
- Every commit passed `npx tsc --noEmit`, `npm test` (97 checks), `npm run build` and the backend's `pytest` (106).

## Notes from the build

- **h74** reads the chain from the role assignments only. The two leadership roles name no team, so the Leadership node lists both people, rather than the code choosing one director per team as before. A shared manager's other team is already in their title, so the root's foot carries only the count of direct reports. The selected branch uses the board's selected-card values; the dialog the manager opens from their own card marks nothing.
- **h75** keeps the stat strip and the tabs; on a phone each takes the full width and the eyebrow's week state wraps under the team name.
- **h77**: with the level gone, three of four titles on a four-person team were still cut beside the state pill, so the title wraps to two lines and the card header keeps that height, so every card's hours line up.
- **RF4 with h78**: both add a field to the same form; the foot now names the first thing to fix (name and title, hours, dates or share).
- At 390 px the team and leadership pages are 390 px wide after the round.
