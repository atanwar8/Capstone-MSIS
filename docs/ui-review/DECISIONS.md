# Ripple UI — decision log

Team decisions that bound UI work. Every entry is a **TEAM DECISION** by the named person on the date shown; none is sponsor-approved. Later entries override earlier ones on the same point. Append; never rewrite history.

## Direction decisions — 15 Sep 2026, Aneesh

| # | Question | Decision | Consequence |
|---|---|---|---|
| D1 | Theme | **Dark as built is final.** | No light theme. Token work names the existing values; it does not change them. |
| D2 | Team count | **14 functional teams is intentional.** | The split currently lives only in `ripple-ui/src/model.js` (alternating member index, line 59). It must become a deliberate, recorded membership in the data package, and shared managers must render as shared. Cross-workstream item; owner Aneesh with Aryan. See review R-04. |
| D3 | Org chart placement | **Keep the side sheet.** | No master→detail push. The back-path issue (closing a deliverable opened from a team sheet drops to the page) stays a Minor note. |
| D4 | Authority of `RIPPLE_FRONTEND_SPEC.md` | **AI-generated working artefact; not team-endorsed.** | Only the foundation docs, the Project Charter, the review and this log count as the UI contract. Spec-only wording is background. |

## Scope for the improvement rounds — 15 Sep 2026, Aneesh

| # | Question | Decision | Consequence |
|---|---|---|---|
| S1 | Frozen list | **Colour palette & dark theme only.** | Typography (Inter), icons (Lucide), the shell layout and the shadcn component set are *not* frozen, but the "same product, one thing better" rule still applies to them: a change to any of them needs a scored hypothesis like everything else. |
| S2 | Touchable list | **All four kinds:** hierarchy & density; copy, labels & naming; new small components from shadcn primitives; interaction changes. | — |
| S3 | Structure (add / merge / remove views) | **Ask per case.** | Present hypothesis, evidence and cost; build only after a yes. |
| S4 | A/B judging | **Live build Aneesh clicks through.** | Each variant B is a branch `ab/r<n>-h<id>`; Aneesh runs it locally against `main` and decides. Screenshots are captured for the record, not as the test. |

## Round 1 judging — 16 Sep 2026, Aneesh

| # | Question | Decision | Consequence |
|---|---|---|---|
| S4-r1 | A/B judging, round 1 | **Screenshots, Aneesh decides.** | For round 1 only, the judge decides from side-by-side screenshots (A left, B right, same persona and width) in `docs/ui-review/rounds/r1/pairs/`, shown one pair at a time, one pick and one reason each. The live branches `ab/r1-h01…h05` stay available for re-checks. S4 (live build) remains the rule for later rounds unless amended. |

## Reference: the Figma file — 15 Sep 2026

"Linear Design System (Community)" by Decio Emanuel, CC BY 4.0, a 2023 replica of Linear's pre-revamp app, dark only. Pages: *Design System (Dark Mode)*, *App Screens*. Components: Colour Palette, Typography (micro → title1), Shadows, Buttons, Input Fields, Toggle & Checkbox, Tooltips, Filters, Keys, Command Bar, Navigation Sidebar, Icons 16/24, Issue templates. **No AI-native UI elements.** Use: pattern reference for token naming, elevation styles, shortcut chips, filter bar, tooltips. Not a visual identity to copy.

## A/B round log

Append one row per pair per round. "Refuted" is a valid and useful outcome; refuted hypotheses are not re-proposed.

| Round | Hypothesis id | Branch | Pick (A/B) | Reason (Aneesh, one line) | Outcome (confirmed / refuted / modified) | Date |
|---|---|---|---|---|---|---|
| 1 | h01 | `ab/r1-h01` | B | Gives live status; tells whether everything is on track or not. | confirmed | 16 Sep 2026 |
| 1 | h02 | `ab/r1-h02` | B | Ordering by health is a good way to diagnose. (Pick went B → A → B the same day; final B.) | confirmed | 16 Sep 2026 |
| 1 | h03 | `ab/r1-h03` | B | Opens on her team's 4 rows under a removable "Product Category ×" chip, so it does not show the long list all the time and she can still filter. | confirmed | 16 Sep 2026 |
| 1 | h04 | `ab/r1-h04` | B | A nice small detail that shows the status. | confirmed | 16 Sep 2026 |
| 1 | h05 | `ab/r1-h05` | A | Likes to see the team first. | refuted — not re-proposed; any later team-sheet addition keeps the org chart first | 16 Sep 2026 |
| 2 | h33 (S-5) | `ab/r2-h33` | B | Answers what the team is owed and owes inside the sheet it already opens; the org chart stays first. | confirmed | 16 Sep 2026 |
| 2 | h06 | `ab/r2-h06` | B | Blockers stop work, so they belong at the top of both lists. (Reached `main` early through PR #2, before the pick was logged.) | confirmed | 16 Sep 2026 |
| 2 | h11 | `ab/r2-h11` | B | The limit is read where the forecast is read, for P1 and P3 only, and only turns amber when a scenario breaches it; never on the Launch target card. | confirmed | 16 Sep 2026 |
| 2 | h10 | `ab/r2-h10` | B | The slipping teams are visible from every page without opening the Overview. | confirmed | 16 Sep 2026 |
| 2 | h08 | `ab/r2-h08` | B | The sheet opens on the team manager's own work, so the first preview answers her own question. | confirmed | 16 Sep 2026 |
| 3 | h07 | `ab/r3-h07` | B | The counts answer "how many are at risk?" before any click, and one click filters; the dropdown hid both. | confirmed | 17 Sep 2026 |
| 3 | h09 | `ab/r3-h09` | B | The sheet answers as the inputs change; a scenario no longer needs a fourth click. | confirmed | 17 Sep 2026 |
| 3 | h12 | `ab/r3-h12` | B | One header per waiting team turns 41 rows into 12 readable groups without changing a single row. Grouped by the team that waits; grouping by the team that owes would be a new hypothesis, not a reversal. | confirmed | 17 Sep 2026 |
| 3 | h13 | `ab/r3-h13` | B | A team manager sees her own problem first, which is the moment she has to say it once. | confirmed | 17 Sep 2026 |
| 3 | h14 | `ab/r3-h14` | B | The same list as the Inbox, now spelled the same way; no icon to decode. | confirmed | 17 Sep 2026 |
| 4 | h15 | `ab/r4-h15` | B | The link says how many signals are hidden and where they are; the arrow said neither. | confirmed | 17 Sep 2026 |
| 4 | h17 | `ab/r4-h17` | B | The advertised date is now on the board the phases are read against; the hard stop stays off it. | confirmed | 17 Sep 2026 |
| 4 | h18 | `ab/r4-h18` | B | A flagged row reads as flagged from the word, not only from a six-pixel dot; no colour was added, the frozen values are reused. | confirmed | 17 Sep 2026 |
| 4 | h20 | `ab/r4-h20` | B | The column now uses the product's own word for what it counts. | confirmed | 17 Sep 2026 |
| 4 | h26 | `ab/r4-h26` | B | A team manager sees her own team's week first, the default that already worked for Deliverables. | confirmed | 17 Sep 2026 |
| 5 | h19 | `ab/r5-h19` | B | The control now reads like the rest of the sheet; the stored value is untouched. | confirmed | 17 Sep 2026 |
| 5 | h21 | `ab/r5-h21` | B | A search result can be judged before it is opened, and a team name now finds its work. | confirmed | 17 Sep 2026 |
| 5 | h22 | `ab/r5-h22` | B | The capacity page shows who is slipping next to who is loaded, which is what chasing needs. | confirmed | 17 Sep 2026 |
| 5 | h23 | `ab/r5-h23` | B | The numbers leadership comes for are no longer smaller than table text. | confirmed | 17 Sep 2026 |
| 5 | h24 | `ab/r5-h24` | B | One key per view for a check-in that walks all six, and the chip on the tab teaches it. | confirmed | 17 Sep 2026 |

Round 5 was judged 17 Sep 2026 from the live branches and `docs/ui-review/rounds/r5/pairs/`, against `ui-improvements` (main plus rounds 3 and 4). Aneesh's verdict was "the changes look good"; the one-line reasons above were drafted by Claude at his request, the picks are his. Rounds 3, 4 and 5 (fifteen changes) are assembled on `ui-improvements` and reach `main` by one pull request. With round 5 the backlog's score-7 and score-6 hypotheses are exhausted; the next improvement pass starts with a fresh `/ui-improve` on the new baseline.

Round 4 was judged 17 Sep 2026 from the live branches and `docs/ui-review/rounds/r4/pairs/`, against `ui-improvements` (main plus round 3) because round 3 had not yet reached `main`. Aneesh's verdict was "the changes look good"; the one-line reasons above were drafted by Claude at his request, the picks are his. Rounds 3 and 4 are assembled together on `ui-improvements` and reach `main` by one pull request.

Round 3 was judged 17 Sep 2026 from the live branches and `docs/ui-review/rounds/r3/pairs/`. Aneesh's verdict was "the changes look good"; the one-line reasons above were drafted by Claude at his request, the picks are his. The five confirmed changes are assembled on `ui-improvements` on top of `main` and reach `main` by one pull request.

Round 2 was judged 16 Sep 2026 from the live branches and the side-by-side stills in `docs/ui-review/rounds/r2/pairs/`. Aneesh's verdict was "they are all better"; the one-line reasons above were drafted by Claude at his request, the picks are his. Confirmed changes from both rounds are assembled on `ui-improvements`.

**16 Sep 2026, later the same day:** Aneesh merged `preview/all-rounds` (a viewing branch stacking all nine confirmed changes on `main`) into `main` through PR #3, after PR #1 (docs handoff) and PR #2 (h06). `main` therefore carries every confirmed change from rounds 1 and 2, and `ui-improvements` was reset to `main`. Future accepted changes stack on `ui-improvements` again and reach `main` by pull request.

Round 1 was judged from side-by-side screenshots under S4-r1 (`docs/ui-review/rounds/r1/pairs/`). Confirmed changes h01, h03, h04 (and h02) are assembled on `ui-improvements`.
