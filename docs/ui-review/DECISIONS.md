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

## 17 Sep 2026 — wireframe build: branch, data join, design lab round 0

- **Branch.** All wireframe-build work lives on `Annesh-proposed-changes-development` (spelling as Aneesh requested), created from `ui-improvements` (`main` plus rounds 3–5). Nothing from it is pushed to `main` until Aneesh says so.
- **DP-1 (proposed by Claude, pending Aneesh).** The PKG-0002 history collections (`status_history`, `progress_updates`, `role_assignments`, `users`, `approvals` with approver, `commitment_consumers`) are joined to the frontend's PKG-0001 bundle by record id (`ripple-ui/tools/derive-history.mjs` → `src/data/ripple.history.json`) instead of migrating the bundle. Verified 17 Sep: every shared record carries the same id, dates and states in both packages; only the eight intra-team handoffs (AM-24) and the launch naming differ. See `23_pkg0002_readiness_and_build_plan_17Sep2026.md` §2 for DP-2…DP-4 (naming, test-exit names, dropping the eight handoffs). *Closed 28 Sep 2026 as superseded; see the 28 Sep entry.*
- **P8, P11, P20/P12 are unblocked by PKG-0002** (gate signers from `GATE_APPROVER` role assignments plus `GATE_OUTCOME` approvals; the check-in trail and the state history; the event feed). They are built with the rest.
- **Design lab, round 0.** Before any proposal is built, ten element families are rendered in two or three styles over real records (`ripple-ui/src/DesignLab.tsx`, opened with `?lab`; captures in `docs/ui-review/lab/r0/`, catalogue and pick form in its README). Judged under S4-r1 (screenshots, Aneesh decides). Picks are logged in the table below when made; Claude's recommendations are in the README and are not picks.
- **Hard stop rule reaffirmed.** The internal limit appears in one lab family only (F04, the What-if sheet, P1 and P3) and on no first-line surface.

| Family | Feeds | Pick (Aneesh) | Reason (one line) | Date |
|---|---|---|---|---|
| F01 Attention items | P10, P13, P20 | C (round 1: Linear filter bar + shadcn Table) | A dense table with a filter bar reads like the Deliverables tab; the type chip and the team column answer the question without opening a row. | 17 Sep 2026 |
| F02 Metadata chips | P14, P16, P18 | C (round 1: Linear property rows) | One row per fact with the label spelled out: nothing to decode, and it is the construction the person sheet already needs. | 17 Sep 2026 |
| F03 Gate sign-offs | P8 | A (round 2: Linear property rows in the card) | Who has not signed is readable on the card itself, in the same row construction picked for F02. | 17 Sep 2026 |
| F04 Launch guardrail | P4 | C (round 2: dashboard-4 status-board day bars) | The buffer is a position between target and limit, and the day bars show that position in the status board's own idiom. | 17 Sep 2026 |
| F05 Change display | P11, P2 | B (round 3: check-in table on shadcn Table) | A check-in is a long list read top to bottom, and a table gives every change the same columns; the same construction as F01. | 17 Sep 2026 |
| F06 Team map | P9 | A (round 3: layered flow, the builder's layout) | Rows by handoff depth read like the plan and match the builder the sponsors already know. | 17 Sep 2026 |
| F07 Team lanes | P7 | A (round 4: the board's own bars, one lane per deliverable) | A late team is late on the board's own day scale, which a table beneath the card cannot show. | 17 Sep 2026 |
| F08 Person sheet | P15, P17 | B (round 4: shadcn Table of assignments) | Deliverable, hours and share in one table with the facts as a header badge; the same grammar as the Workload grid the sheet opens from. | 17 Sep 2026 |
| F09 Mode switches | P5, P9 | A (round 5: shadcn ToggleGroup, outline) | Two named modes with the pressed one filled; nothing to read as navigation. | 17 Sep 2026 |
| F10 Routing note | P20 | B (round 5: recipient avatars + HoverCard) | The recipients are visible on the row as faces and the rule is one hover away, so the list stays short. | 17 Sep 2026 |

Round 0 (hand-drawn variants) was set aside on 17 Sep 2026 at Aneesh's request ("very Claude design like"); from round 1 every variant is shadcn/ui component code arranged in Linear Design System patterns, judged two families per round (`docs/ui-review/lab/r1/`, `r2/` …). The one-line reasons above are drafted by Claude at Aneesh's standing request; the picks are his.

**Design lab complete, 17 Sep 2026.** All ten families were picked over rounds 1–5 (F01 C, F02 C, F03 A, F04 C, F05 B, F06 A, F07 A, F08 B, F09 A, F10 B). The chosen constructions are the production components for the wireframe build in `23_pkg0002_readiness_and_build_plan_17Sep2026.md` §4; the lab page (`?lab`) stays as the catalogue.

**Slice 1 built and judged in place, 17 Sep 2026.** P14, P16 and P10 were built in the design-lab constructions, then Aneesh asked for alternatives on the real screens (`docs/ui-review/build/s1-options/`). Picks: **P10** incident cards (one card per item, the dashboard-4 incident list; the contract card opens beneath its title) instead of the table with an in-row detail (Aneesh first answered "split pane", then corrected to the cards with the picture); **P14** the availability record once under the person's name, cells say "Away" or a percentage; **P16** only the availability as an amber label pill, free hours and skill level as one muted line. These override the design-lab constructions for those three surfaces; the reasons are Aneesh's own ("label only the PTO pill … make the PTO yellow").

**Slice 2 built, 17 Sep 2026** (`docs/ui-review/build/s2/`): P2 pending-decision lines on the Resource plan card and the decision row; P4 the launch guardrail as status-board day bars inside the What-if sheet (F04 C; the internal limit and the red zone for P1/P3 only; applying past the limit asks for confirmation, never blocks); P20 the notification feed with its routing rule in the Inbox (F10 B) and an unread count on the bell. Awaiting Aneesh's screenshot check. *Checked 28 Sep 2026; see the 28 Sep entry.*

**Slice 3 built, 17 Sep 2026** (`docs/ui-review/build/s3/`): P18 the plan state inside each builder node; P19 the resource plan roll-up with a note and "Send to leadership", which raises a Pending decision in the Inbox; P11 the check-in summary sheet over the package's eight real check-in dates, with "Copy as check-in summary". The builder draft is now kept in app state, because the P18/P19 flow runs across personas and a persona switch used to wipe the canvas. Awaiting Aneesh's screenshot check. *Checked 28 Sep 2026; see the 28 Sep entry.*

**Slice 4 built, 17 Sep 2026** (`docs/ui-review/build/s4/`): P1 folded into the Delivery progress card (counts, no strip, no hard stop); P9 the Table · Map toggle on Dependencies with the layered map and click-to-filter; P7 team lanes on the phase detail, with the striped tail where a team's forecast runs past its planned end. This completes every proposal in the build plan except P5 "Ask Ripple" (designed, waits on the language layer), P3 (deferred) and the hard stop on first-line surfaces (not built, by decision). Awaiting Aneesh's screenshot check. *Checked 28 Sep 2026; see the 28 Sep entry.*

**Slice 5 built, 18 Sep 2026** (`docs/ui-review/build/s5/`): P8 gate sign-offs on the checkpoint cards, P15 and P17 as one person sheet with two entry points, P12 the resource-change block with a suggested re-forecast marked as an assumption, P13 the over-capacity warning on the allocation form. This closes the build at 18 of 20; P3 stays deferred and P5 waits on the language layer. A real defect was found and fixed on the way: the person sheet counted a full week of hours for any assignment touching the week, reading 500 % load for someone on PTO; hours are now counted day by day and the working-week rule is shared with the Workload grid. Awaiting Aneesh's screenshot check. *Checked 28 Sep 2026; see the 28 Sep entry.*

**Slice 6 built, 19 Sep 2026** (`docs/ui-review/build/s6/`, plan approved by Aneesh the same day in `PLAN.md`): a correction pass after the 18 Sep sponsor sync, where the wireframes were accepted as a foundation and the team was asked to put the ERD and data structures before further UI detail. Twelve Touchable changes, no new views: cost on the Overview card, the new-project roll-up, the What-if resource option and the Inbox row is for the program manager and leadership, with a team manager seeing hours instead (engineer sponsor, 18 Sep, 30:04-30:30 and 28:44-29:45); one exported table of demo rates and a blended team rate for team-level plans (cybersecurity sponsor 17:11, engineering-manager sponsor 17:15 and 17:37); the cover factor editable at the point of use and the re-forecast block worded as a rule, not a suggestion (19:39, 14:24, 42:09); an over-capacity request saves with its warning and the levers named (21:04, 33:58); the person sheet lists hours by project first and carries a three-state fact, and the Workload grid carries the same word (36:16-36:37, 34:39-35:09, 37:09); a forecast slip saved in the session and an applied scenario both raise notifications with the differential, and the program manager is told of every slip (21:48, 26:55, 27:15, 28:17). The routing rule of the 17 Sep evaluation (program manager only on gate-feeding slips) is superseded by 21:48. The deck-status page was regenerated at 18 of 20. The seven deck questions the sponsors did not answer stay open; nothing built is recorded as sponsor-approved. Awaiting Aneesh's screenshot check.

**Slice 6 judged live, 21 Sep 2026, Aneesh.** Each open question was put as two or three alternatives built in place and captured (`docs/ui-review/build/s6-options/`), then picked one at a time. Same table shape as rounds 1 to 5.

| Change | Pick | Reason (Aneesh, one line) | Outcome | Date |
|---|---|---|---|---|
| c6-01 Overview card for a team manager | a · keep the Team hours card | Picked the recommended option over a full-row chart (`q1a` / `q1b`). | confirmed | 21 Sep 2026 |
| c6-02 New-project roll-up gating | keep | No change asked. | confirmed | 21 Sep 2026 |
| c6-03 What-if resource option and Inbox row | keep | No change asked. | confirmed | 21 Sep 2026 |
| c6-04 Pricing of a team-level plan | d · price by the people named | Quoted the engineering-manager sponsor's formula, hourly rate times hours per person summed over the people on the project, and asked for the best outcome; picked per-person pricing over the plain mean, the flat mid rate and the hours-weighted mean (`q2a` / `q2b` / `q2c`). | modified: `c6-04 fix:` the plan names people, priced per person; the blended-rate assumption is withdrawn for any plan that names people | 21 Sep 2026 |
| c6-05 Cover factor | a · at the point of use | Picked the recommended option over a persisted Assumptions card on the Activity tab (`q3a` / `q3b`). | confirmed | 21 Sep 2026 |
| c6-06 Over-capacity saves | keep | No change asked. | confirmed | 21 Sep 2026 |
| c6-07 Person sheet by project | keep | No change asked. | confirmed | 21 Sep 2026 |
| c6-08 State fact | keep | No change asked. | confirmed | 21 Sep 2026 |
| c6-09 Workload state line | a · keep on every row | Picked the recommended option over the record-only grid (`q5a` / `q5b`). | confirmed | 21 Sep 2026 |
| c6-10 Slip notification | a · every slip | Picked the recommended option; gate-feeding only is identical in this fixture (39 of 40 deliverables feed a gate) and a three-day threshold was declined (`q6a` / `q6b` / `q6c`). | confirmed | 21 Sep 2026 |
| c6-11 Apply notifies owners | a · move and notify, with a design fix | "Move and notify but I want better design. The current design look like there are some spacing or some alignment issues"; then "the Acknowledge, Dispute buttons ... the boxes seem to overlap" (`q4a` / `q4b`). | modified: `c6-11 fix:` fixed columns for recipients and actions, separate buttons; a second `c6-11 fix:` for a manager of two functional teams not receiving the second team's notifications | 21 Sep 2026 |
| c6-12 Docs and deck-status | keep | No change asked. | confirmed | 21 Sep 2026 |

**TEAM DECISION (Aneesh, 21 Sep 2026) on the P20 routing rule.** The rule logged on 17 Sep sent forecast slips to the program manager only when the deliverable feeds a gate. Since c6-10 the program manager is told of every forecast slip, with the differential. Evidence: the engineering-manager sponsor, 18 Sep, 21:48, "it can do the differential analysis on the delivery and it can notify the PM". Decision: keep every slip. In the current fixture the two rules give the same list because 39 of 40 deliverables feed a gate. Whether a threshold in days should apply is OPEN with the sponsors (follow-up email, question on slips).

**TEAM DECISION (Aneesh, 21 Sep 2026) on pricing a plan.** c6-04 had introduced a blended team rate (the plain mean of the members' seniority rates, not weighted by hours) as a team assumption with no sponsor evidence, feeding a figure leadership sees. Decision: withdraw it in favour of the sponsor's own formula. A plan now names people and is priced person by person at the demo rate for their seniority (`c6-04 fix:`); the blended rate remains only as the fallback for a plan saved before this change that carries hours and no people, and for a scenario support request, where no person is named. Both fallbacks are recorded in the assumption register lines.

## 28 Sep 2026 — backend golden rules D01–D12 approved; the data source moves to fourteen teams

**TEAM DECISION (Aneesh, 28 Sep 2026).** The twelve rules in `docs/backend-w4-w5/decisions.md`, drafted from the W4 and W5 sponsor syncs and the ERD v2, are approved as written and are the golden rules for the database, the backend and the frontend integration. D05 is amended: beyond materializing the fourteen functional teams in the backend, the data foundation package itself is re-authored with fourteen teams, modeled the way the ten were, with the ten legacy team IDs kept in an import mapping and the ten-team package kept unchanged as history. The build runs on branch `codex/w4-w5-data-foundation` in the order of `docs/backend-w4-w5/implementation-plan.md`; nothing reaches `main` without review. This is the team's approval for the synthetic proof of concept, not sponsor sign-off.

**TEAM DECISION (Aneesh, 28 Sep 2026) on the details and screens of Stages 2 and 3.** Put one at a time, each with a recommended option; Aneesh took the recommended option every time. The answers are recorded in `docs/backend-w4-w5/decisions.md`: Q1–Q8 stay as built; Q9 (new-project go-live gate signed by the program manager with QA and Security, mirroring the launch), Q10 (an optional note under Dispute and Decline) and Q11 (the per-scenario ramp-up curve that D04 and D12 require) are to be built; the Stage 3 screen changes U1–U10 are accepted; finding F1 is corrected in the data (the three Reliability windows end on Thursdays) and F2 goes to change control as a drafted note.

**DP-1 to DP-4 closed as superseded (Aneesh, 28 Sep 2026).** DP-1 said to migrate the frontend when the next package landed. PKG-0003 has landed, and the connected app reads it through the backend's lossless import (golden rule D10), which keeps every handoff and the package's own names. The offline design build keeps the record-id join unchanged, as tooling only.

**Slices 2–5 screenshot check recorded (Aneesh, 28 Sep 2026).** Slices 2–5 are accepted. Slice 6, judged live on 21 Sep, changed parts of them after the 18 Sep sponsor sync, and Stage 3 connected them to the backend.

## 29 Sep 2026 — finding a deliverable by its code

**TEAM DECISION (Aneesh, 29 Sep 2026)**, asked while testing the connected app ("make the search box also match codes … minute changes that will make the UI more intuitive"). Touchable changes only, in the existing design language; no view added.
- **Deliverables search** finds a deliverable by its code, typed loosely: "C-5", "c05" and "c 5" all find C-05; "C-25" finds C-25.1 to C-25.5; "C-1" does not find C-10. The placeholder reads "Name, code or team…". The rule lives once in `ripple-ui/src/search.js`, with 14 checks in `tests/search.test.mjs`.
- **An empty search explains itself.** A team manager's list opens on their own team (h03), so a code of another team's work would read as "no match". The message now names what the filters hide ("C-05 … is hidden by the filters above") with one-click "Show it"; an unknown code gives the project's code range; filters with no search give "Nothing matches the filters above. Show all".
- **⌘K palette:** each deliverable row shows its code, in the Deliverables list's grey, and is found by it.
- **What-if dropdown:** the code before each name, and the list in code order (the Timeline's natural sort).


## 29 Sep 2026 — round 6: W4–W5 gaps, the design pass and the intuitiveness pass

**TEAM DECISION (Aneesh, 29 Sep 2026).** Every change below was judged from before-and-after screenshots of the connected app (same person, same steps, synthetic data) and merged onto `codex/w4-w5-data-foundation` only after his pick; each was put with a recommended option, and he took it every time. Standing instructions from the same day: "follow the design language for everything", and "think it from the perspective of users … how intuitive the user interactions should be".

| Item | Change | Pick | Commit |
|---|---|---|---|
| h34 | Over-capacity options in the hours form, counting the hours being typed | accept | `4fd7c7c` |
| h35 | Each person's weekly free hours beside their name while staffing | accept | `3a686c5` |
| h36 | Budget card: forecast against the approved budget, and the outcome | accept | `2346403` |
| h37 | What-if shows the working-day date when a weekend or holiday is typed | accept | `be25aff` |
| Design pass | This week's additions restyled with Ripple's own patterns (text actions, notes, quoted notes) | accept | `87b48dd` |
| h38 (B) | "Why these dates move" from the server's preview | accept | `9d8160b` |
| h39 (C) | The assumptions list on the Activity tab | accept | `a63cb94` |
| h40 (D) | Cost lines in the budget card, entered by the program manager | accept | `10da1f7` |
| h41 | What-if: each moved date's reason in its own row, once; checkpoints listed | accept | `6a59a6c` |
| h42 | Resource change: the sentence explains, labelled fields ask; a refused ramp-up names the week. Reverses the design pass's in-sentence controls here; c6-05's single inline number stays the pattern for one value | accept | `93c70a3` |
| h43 | Over-capacity options that do what they say ("Switch to Aisha", a server-confirmed "Book 10h / week") | accept | `4f35502` |
| h44 | A flagged person in a resource plan reads as one state | accept | `e736184` |
| h45 | The program manager removes a cost line after "Remove this line?"; clearer form labels | accept | `84f5b78` |
| h46 | The assumptions card in the reader's words, with what a change affects | accept | `48ec8e5` |
| h47 | Leadership reads a decision's if-approved total against the approved budget | accept | `1b5aa6b` |
| h48 | The Inbox note says where it goes for either answer | accept | `9f3f5a8` |
| h49 | No client name in the product ("Synthetic workspace"); each page names its own project and kind | accept | `b8ec967` |
| h50 | The assumptions editor asks for the ramp-up the way the resource change does | accept | `7b5838b` |

Found and left open: the global 39 px minimum height on inputs and selects (from the first build) makes compact controls render at 39 px; stacked recipient initials in Inbox rows read like one word. Neither is changed yet.

## 30 Sep 2026 — round 7: the open items' screen changes

**TEAM DECISION (Aneesh, 30 Sep 2026).** Asked to close every open item from 29 Sep. The three screen changes were built as branches, judged from before-and-after screenshots of the connected app (same person, same steps, synthetic data) and merged onto `codex/open-items-30sep` after his pick; he took the recommended option each time. The data and document items of the same day are recorded in `docs/backend-w4-w5/decisions.md` ("Open items closed").

| Item | Change | Pick | Commit |
|---|---|---|---|
| h51 | Compact controls (plan-row hours, Inbox note, inline cover factor) keep their declared height under the global 39 px field floor; measured 39 → 30 px beside 30–31 px buttons | accept | `f847eee` |
| h52 | Inbox recipients read as separate circles with their initials inside, like the "+N" chip, instead of running together | accept | `d5fcbe9` |
| h53 | Import people (a team's own manager, beside "Add a person") or teams (the program manager, beside "New team") from a CSV file; every row checked with the form's rules, nothing added until all are ready. Two entry points chosen when the first design turned out to conflict with D06/D11 | accept | `25500cc` |


## 1 Oct 2026 — Aryan's role views: integration and the improvement plan (Aneesh)

Aryan's branch `codex/role-views-polish` (29 Sep: a sign-in page, a team manager page, a leadership page, the Deliverables tab as a board, a person profile with a month calendar, an add-person form) was merged with `main` and connected to the Ripple service on 1 Oct (`docs/role-views/README.md`). The scope check against the charter v3.2, the sponsor decks (4, 11, 16, 25 Sep) and the personas, and the plan built on these decisions, are in `docs/role-views/PLAN.md`. Each decision below is a **TEAM DECISION** by Aneesh; none is sponsor-approved.

| # | Question | Decision | Consequence |
|---|---|---|---|
| RV1 | How to treat Aryan's views | **Improve them in place; replace nothing major.** | Every change is a hypothesis on his screens, in Ripple's own patterns, shown as a before-and-after of the connected app and judged by Aneesh. |
| RV2 | The Deliverables board | **Keep the board.** | A scope change against the charter's "no boards and no cards moving across a screen" and the approved screen 7 (one list): the change-request draft is in `docs/backend-w4-w5/charter-raid-change-note.md`; Aneesh files it for the sponsors' change control. The approved table is not restored; the board is improved (plan round 10). |
| RV3 | The sign-in page | **Keep it, with the demo passwords.** | Always labelled a demo rule (D11); not authentication. The marquee of signals is A/B tested (RV9). |
| RV4 | Where the team manager and leadership pages live | **Standalone, as built, restyled to the tokens.** | The pages keep their own top bar and account menu; the top bar takes the workspace's values (h55). "Anyone views everything" is served by links into the workspace's sheets and a team switcher for a manager of two teams (h61). |
| RV5 | A person on the team page | **Aryan's profile dialog stays; the hour-by-hour column goes; the month calendar is the date picker for time off.** | Charter: no hour-by-hour reporting. The 25 Sep "PTO grid deferred" line is respected: no PTO reporting is built on the calendar. |
| RV6 | The leadership page | **Every section stays; the typed budget amount goes.** | Leadership approves the program manager's request in the Decisions rows (F14); "what changed since last check-in" is added (h68). |
| RV7 | Approve and Send back on the board | **Removed.** | The charter has no delivery review; a deliverable closes through its team's check-in and the receiving teams' receipts (D08, D09). |
| RV8 | The offline build's own calculations | **Fixed to the golden rules** (D02 demand on days away and no overlapping periods; D03 exact equality, no "used" wording; D09 completion needs closed deliverables and passed gates). | RF1–RF3 in the plan; both modes give the same answer. |
| RV9 | The sign-in marquee | **A/B: with and without.** | h72. |
| RV10 | Round size | **3–5 hypotheses per round, as `/ab-round` does.** | Rounds 8–11 in the plan; round 8 is the alignment pass plus the decided removals and rule fixes. |

Also decided the same day, before the plan (recorded in `docs/backend-w4-w5/decisions.md`, "Role views connected"): merge `main` into Aryan's branch itself; connect the views to the service where it has an endpoint; show what it cannot do yet disabled with the reason; apply only already-decided rule fixes (the "Synthetic workspace" label, h49; texts read from the data).

## 1 Oct 2026 — round 8: Aryan's role views in Ripple's language

**TEAM DECISION (Aneesh, 1 Oct 2026).** The four hypotheses of `docs/role-views/PLAN.md` round 8 were built as branches from `codex/role-views-polish`, judged from before-and-after screenshots of the connected app (same person, same steps, the changed regions boxed; `docs/ui-review/rounds/r8/`), and merged after his pick; he took the recommended option each time. The removals and rule fixes he had already decided (RV6–RV8) were built as plain commits and shown for the record.

| Item | Change | Pick | Commit |
|---|---|---|---|
| h54 | Every colour and font size in `roles.css` is one `index.css` uses (40 colours and 28/34 px mapped to the nearest workspace value; text tints the workspace's own); the program manager's at-risk sidebar dots and bell count are no longer greyed by the role views' stylesheet; no `!important` outside reduced motion | accept | `99fc55d` |
| h55 | The role views' top bar, buttons, page and section heads, eyebrow and the board card's status word take the workspace's measured values (top bar, brand, marker, `[data-slot="button"]`, h1, the card-head h3, `.eyebrow`, `Status`) | accept | `4573650` |
| h56 | People on the team page in the sponsors' three words, Assigned · Unassigned · Away, in the Workload grid's tones; over capacity is an amber flag after the hours, not a state; a fully booked person is not red (D02). A phone-width follow-up keeps the cards inside a 390 px screen | accept | `7c68511`, `4b3420b` |
| h57 | The team's "Hours assigned" tile reads "20h of 80h", the Workload grid's form, with an amber flag only when over, instead of "25% load" | accept | `5b1d02f` |
| X1 · X2 · X3 | Approve / Send back removed from the board (RV7); the typed budget amount removed from leadership (RV6); the hour-by-hour calendar column removed (charter) | decided | `0f45702`, `f84022d`, `e7ad284` |
| RF1 · RF2 · RF3 | The offline build follows D02 (planned hours stay on a day away; no overlapping periods), D03 (exact verdict; "planned", never "used"), D09 (complete = closed and passed) | decided | `675d1a9`, `292353a`, `3696925` |

Where the build departed from the plan's wording, measured first: h54 changed only the custom properties whose values are outside `index.css` (the surfaces `#141414` and `#1a1a1a` already are) and only the two font sizes outside it (the workspace itself uses half sizes); h55 kept Aryan's availability pills (they carry availability words, not statuses) and gave `.rv-btn` the workspace's values instead of rewriting 29 buttons; h57 uses the grid's "20h of 80h" because the team sheet's own words differ ("allocated", "Available capacity") and the next tile already shows the free hours. Open, not from this round: the connected leadership page is 85 px wider than a 390 px screen (the project picker in its top bar).

## 1–2 Oct 2026 — round 9: the team manager's questions, on Aryan's page

**TEAM DECISION (Aneesh, 1 Oct 2026).** The five hypotheses of `docs/role-views/PLAN.md` round 9 were built as branches from `codex/role-views-polish`, judged from before-and-after pictures of the connected app (`docs/ui-review/rounds/r9/`), and merged after his pick; he took the recommended option each time. The phone-width defect left open by round 8 was fixed in the same round.

| Item | Change | Pick | Commit |
|---|---|---|---|
| h58 | "Needs you" answers a notice as the Inbox does: acknowledge (the tick) or **Dispute**, with the Inbox's optional note sent with either answer (F4, Q10, D12) | accept | `61c7260` |
| h59 | A deliverable on the team page opens its check-in (**Record check-in**, the workspace's sheet); Start and Mark delivered go, since a stage changes through the check-in (D09); Accept stays for a proposal | accept | `5e2ddcf` |
| h60 | Each "Due next" row says what it waits on and whether that has slipped (02 §4.4) | accept | `9a22d1f` |
| h61 | A manager of two teams switches between them in the page head; the address keeps the choice | accept | `38325c0` |
| h62 | Add person confirms in plain words (no animated diagram) and offers "Import people from a file" (h53); two commits, both taken | accept | `bb31464`, `3edf1bd` |
| fix | The connected leadership page fits a 390 px screen with the synthetic marker in view (the marker shortens as the workspace's does, R-01) | accept | `16f0f79` |

## 2 Oct 2026 — Aryan's role views: the visual-polish round (Aneesh)

**TEAM DECISION (Aneesh, 2 Oct 2026).** Asked for the reporting structure to "look really good", for a check of the Add person form, and for anything else visual on the role views. The proposals were put as marked pictures of the screens as they are (`docs/ui-review/rounds/r10/now/`), with the workspace's own org chart as the pattern to reuse, before anything was built. His picks:

| # | Question | Decision | Consequence |
|---|---|---|---|
| RV11 | The reporting structure (the dialog from the profile card and the profile's "Reporting line" tab) | **Rebuild it in the workspace's org chart construction (the team sheet's, picked 17 Sep), and keep Leadership in the chain.** | h74. The leadership node names the leadership people from the role assignments rather than choosing one per team in code (the data holds no team-to-leadership link); the portfolio manager appears where the data names one. The dashed "Works with" box, the disclaimer line and the white focus ring go. |
| RV12 | The person profile's header | **The workspace's sheet-header construction**, left-aligned, about 170 px instead of 300. | h75. The Calendar tab then fits a 900 px screen with "Log time off" on screen. |
| RV13 | The smaller changes | **All four:** the card's title line alone (h77), "Other" weekly hours (h78), card heads without icons (N1), "Remove time off" as a link (N2). | Built with the round. |
| RV14 | Time-off reasons | **A rule fix, not an A/B (as RF1–RF3):** the six reasons of the service and the workspace's form, with the share of the week for part-time and onboarding. | RF4. Today the Add person form saves "Partial" with a share of 0, which the service reads as fully away (D02). |

The round is round 10; the board round becomes 11 and the leadership and sign-in round 12 (`docs/role-views/PLAN.md`). Each item is still shown as a before-and-after pair of the connected app before it merges.

## 2 Oct 2026 — rounds 10 to 12 built on delegation (Aneesh)

**TEAM DECISION (Aneesh, 2 Oct 2026).** "Do not ask me any questions until tomorrow. I want you to build everything and take your recommendation as my answer." Rounds 10, 11 and 12 of `docs/role-views/PLAN.md` are therefore built with the recommended option taken at every pick, each still on its own branch with before-and-after pairs of the connected app (`docs/ui-review/rounds/r10/` onward), so he can reverse any of them on review. The picks below are recorded as **delegated**.

### Round 10 — the reporting structure, the person profile and the forms

| Item | Change | Pick | Commit |
|---|---|---|---|
| h74 | The reporting structure in the workspace's org chart construction, leadership kept in the chain | accept (RV11, his variant) | `ae2745e` |
| h75 | The profile's header as the workspace's sheet header (198 px instead of 322) | accept (RV12) | `0f56260` |
| h77 | A person card shows the title whole, without the level | accept (RV13) | `a68ffb6` |
| h78 | Add person takes any weekly hours from 1 to 40 | accept (RV13) | `7e2fa14` |
| N1 · N2 | Card heads in words; "Remove time off" as a link | decided (RV13) | `8f2182c` |
| RF4 | Time off in the service's six reasons with the share of the week (D02) | decided (RV14) | `3f23ffa` |

### Round 11 — the board (RV2), made readable

| Item | Change | Pick | Commit |
|---|---|---|---|
| h63 | The phase strip runs L0 to L9, the lifecycle's order | accept (delegated) | `ad13cec` |
| h64 | "Health" and "Stage" named apart; "Delivered 7 · 2 at risk" | accept (delegated) | `67718e3` |
| h65 | A card leads with the deliverable's name; the code is the small label | accept (delegated) | `fdbe87f` |
| h66 | "waits on 1" in words; the panel counts the same unfinished ones | accept (delegated) | `8a03232` |
| h67 | One scroll, the column heads kept in view, the panel beside a card far down | accept (delegated) | `177f549` |

### Round 12 — leadership (in place) and the sign-in page

| Item | Change | Pick | Commit |
|---|---|---|---|
| h68 | "What changed since …" under the two answers opens the Overview's check-in summary | accept (delegated) | `95fdc3c` |
| h69 | Decisions read as the Inbox's decision row, with leadership's optional note | accept (delegated) | `6cf4581` |
| h70 | The Budget card in the Overview's words ("under by", "At budget") | accept (delegated) | `f3c5e84` |
| h71 | Delivery pace is the Overview's chart (one component, both pages) | accept (delegated) | `4b620f2` |
| h72 | The sign-in without Aryan's moving column (RV9) | **keep A** (delegated: RV1, replace nothing major Aryan built; B kept on `ab/r12-h72`) | — |
| h73 | The sign-in shows a person as the "Preview as" menu does | accept (delegated) | `c3b40f9` |

With round 12 the plan's rounds are built. Every delegated pick has its before-and-after pair under `docs/ui-review/rounds/r10/` to `r12/` and can be reversed on review.


## UI polish of 16 Oct 2026 (product owner: Aryan; Aneesh has left the team)

Built on `codex/ui-polish` from Aryan's Agentation notes, with the Apple HIG skill, the studio-admin dashboard, Kibo UI (Status, Gantt) and the Apple/Vercel DESIGN.md files as references. Every item is its own commit and can be reverted alone.

| Item | Decision | Commit |
|---|---|---|
| D1 (theme) | **Amended.** Dark stays the default and goes back to the original black palette exactly; the warm tint of 9 Oct is removed. A neutral Apple-style light theme is added behind the toggle. Both themes are generated by `ripple-ui/tools/gen-theme.py`. | `04446ef` |
| Overview | Description paragraph removed (title tooltip); headline cards with badge and one line; "14 teams active · 41 people staffed"; Kibo-style status chips; teams collapsed until opened | `3f4e22c` |
| Workload | Grouped by team with team totals per day and week; people when a team opens | `4c339ff` |
| Dependencies | Collapsible team groups with a summary; flow connector instead of the arrow; handoff pills | `cc3cb8a` |
| Timeline | Shared checkpoints as one list (date, gate, status, sign-off meter, criteria) with a Today divider | `5f03424` |
| Phones | Team progress head stacks; chips scroll sideways | `44ea065` |
| Team map | **Structure change, approved by Aryan:** rebuilt on React Flow (`@xyflow/react` 12.11.6, a new dependency) so the map pans, zooms and lets teams be dragged with their arrows following; layout remembered per browser, Reset layout. Map suggestions 3 (focus a team) and 4 (meaningful edges) are open. | see `git log` |

### Round 13 — the ripple made visible, and a demo that cannot trip (19 Nov 2026; product owner: Aryan)

Built on `codex/ripple-clarity` from `codex/ui-polish` (`eb4e453`), one commit per item; record, screenshots and the A/B checks in `rounds/r13/README.md`; the demo steps in `../demo/php-patch-demo.md`. Item h84 (sidebars for the team manager and employee views) is a structure change Aryan asked for on 19 Nov.

| Item | Change | Pick | Commit |
|---|---|---|---|
| h79 | A Blocked / At-risk team says why under its status | **accepted** (Aryan, 19 Nov: "make these new screens my original") | `2ad4219` |
| h80 | The Overview opens on a one-sentence briefing with the ripple behind a block | **rejected** (Aryan, 19 Nov: "remove"; reverted) | `3308f39`, revert `3350cb9` |
| h81 | The What-if shows the ripple as a trace, with a one-sentence answer | **accepted** (Aryan, 19 Nov: "make these new screens my original") | `1de14ea` |
| h82 | Pointing at a team on the map lights up its ripple downstream | **accepted** (Aryan, 19 Nov: "make these new screens my original") | `74a547b` |
| h83 | A manager of two teams sees every request addressed to them | **accepted** (Aryan, 19 Nov: "make these new screens my original") | `9475055` |
| h84 | Sidebars for the team manager and employee views, one section at a time | **accepted** (Aryan, 19 Nov: "make these new screens my original") | `16889bd` |
| h85 | Attention items says which project it shows and switches in place | **accepted** (Aryan, 19 Nov: "make these new screens my original") | `c06e206` |
| fixes | Newest What-if preview wins; sign-in Filter selects the person it leaves; away-with-hours notification in plain words (D12) | **accepted** (Aryan, 19 Nov: "make these new screens my original") | `f5a89d6`, `553ccd5`, `cbaf990`, `e4549a1` |
| text pass | Aryan's Agentation notes (19 Nov): 24 explanatory lines removed (What-if notes, subtitles, reason lines and day counts; hub, builder, person sheet, Needs attention, Launch timeline, role-view timeline subtitles; "Computed from team updates"; the sidebar "Demo workspace" line). Reason: stacked explanatory text reads as AI-generated. The team manager and employee content fills the page | **accepted** (Aryan) | `17eabea` |
| marker | The top-bar "Synthetic demo data" label is removed. This lifts the AGENTS.md hard constraint ("visible on every screen at every width"); asked first, Aryan chose "Remove it". The brand line "Synthetic workspace" and the sign-in note stay; AGENTS.md amended | **accepted** (Aryan) | this commit |
| reset | Reset demo resets the service (POST /api/demo/reset, PM only) and the browser; the builder skips company holidays; 157 backend demo tests and 395 frontend demo checks (`docs/demo/readiness-report.md`) | **accepted** (Aryan, 19 Nov: "keep demo reset … so we can start the PHP demo again") | `7667352`, `536a9d1`, `668f82f`, `f939532` |
| reset, amended | **Same day, Aryan:** no reset button on the live site ("you don't have to put a reset button … this reset button should be manual"). The button and `POST /api/demo/reset` are removed for everyone; the demo is reset by hand (`python -m app.cli reset-demo --cloud`, Claude Code `/reset-supabase`, `docs/runbooks/reset-supabase.md`). The workspace reports `meta.seeded_at` and each browser clears its own requests and layout when it changes (`ripple-ui/src/reseed.js`), so a manual reset needs no clicks. The offline design build keeps its browser-only reset. The backend suite also runs on Supabase Postgres (throwaway `ripple_test_*` databases) | **accepted** (Aryan, 19 Nov) | this commit |

## Someone is away (decided by Aryan, 19 Nov 2026)

| Item | Change | Pick | Commit |
|---|---|---|---|
| What-if | A two-way switch at the top of the What-if: **Move a date** or **Someone is away** (person, first and last day away, cover found in hours). The answer reads like a date's: "If Lena Fischer is away Nov 23 – Feb 12 with no cover, 5 deliverables move across 4 teams, and go-live slips 68 days, to Mar 17." It is a preview only: no Apply. | **accepted** (Aryan: "I still need the what-if … if someone is to take off, it's future tense") | this commit |
| Go-live card | When a recorded absence moves the forecast, the detail line says so: "Forecast Mar 17 · Lena Fischer away, was Jan 8". | **accepted** (Aryan: "I want to see the downstream effect directly, automatically") | this commit |
| Alert | "Lena Fischer is away: go-live moves to Mar 17" with the hours waiting and what moves, instead of "they stay planned until a manager revises them". | **accepted** | this commit |
| Cover request card | The team manager's staffing request reads "Covering Lena Fischer, who is away that week" when the person covered is away (it said "above 1 FTE" for every request); found clicking through the cover flow. | wording fix | this commit |
| Go-live card and alert, every shortfall (20 Nov 2026) | The same line names why: "Lena Fischer moved off, was Jan 8" when her hours were cut, "Will Hastings double-booked" when booked above his hours; the alert reads "Lena Fischer's hours were cut: go-live moves to …" or "… is double-booked: go-live moves to …". | **accepted** (Aryan: moved off → "their work waits"; over 1 FTE → "both projects share the slip") | this commit |
| What-if person list | People rows for a whole unit ("is_unit" members) are left out of **Someone is away**; only named people can be away. | wording fix | this commit |

## Two projects that share people (decided by Aryan, 20 Nov 2026)

| Item | Change | Pick | Commit |
|---|---|---|---|
| Dependencies report | The grouped rows (h12: two names and an arrow) become a dependency report: "<deliverable> **needed by** <deliverable>", each end with its code, team, the people on it, its scheduled date against the plan, why it moved ("Lena Fischer away · 56 h waiting", "Waits for C-05") and its status; a filter bar (Teams, Status: Late, Blocked, At risk, Waiting on someone; Contains text); a chosen team lists what it is responsible for. The handoff column and its contract review stay. The map's team hover lists what the team owns and who works on each. | **accepted** (Aryan: "dependencies should look like this", with a planning tool's report as the reference) | this commit |
| Move (team page) | A **Move** button beside Edit schedule: from project, to project, dates, hours a week (blank: all); the message says what it does to the project left. | **accepted** ("I'm moving people from the Search refresh to the launch") | this commit |
| What-if: Move someone | A third mode beside Move a date and Someone is away; the answer names both projects. Preview only. | **accepted** | this commit |
| Assistant: Work left by a move | A card above Over 1 FTE: the person moved, the hours waiting on which deliverable, the people who could take them and **Request person**; the team manager's card says "who moved to Product launch". | **accepted** ("why don't you request X person for X hours") | this commit |
| One sign-in row per manager | A manager of two teams is one row naming both ("Rahul Menon · Search and Merchandising"), not two rows with the same name; team rows say "Rahul Menon (also manages Merchandising)". | wording fix ("there are two Rahul Menons") | this commit |
| Progress of delivered work | A delivered deliverable counts 100 % even without a check-in, so a tile never reads "0 %" beside "1 of 10 complete". | wording fix | this commit |

### Round 14 — a cleaner dashboard for the final demo (1 Dec 2026; product owner: Aryan)

Built on `codex/w13-demo` from `main` (`b7b4cc9`), one branch and commit per item; record and A/B screenshots in `rounds/r14/README.md`. Board UI's data table was the table reference; it was not installed (React Aria and TanStack Table beside Radix would be two component systems), the patterns were rebuilt from Ripple's primitives and theme tokens. The lifecycle colours (In progress blue `--t-5b9cff`, Done green `--t-4fcb96`) are new and sit beside the frozen status colours, which are unchanged.

| Item | Change | Pick | Commit |
|---|---|---|---|
| refactor | The Dependencies report moves from App.tsx into `DepsReport.tsx`, unchanged | no visible change | `fb04284` |
| h86 | Dependencies reads like the planning tool's report: one line per link, team icon, code and name; scheduled dates with a red `+Nd` chip; outlined stage lozenges To do / In progress / Done; the "needed by" link red when it makes the dependent start late; an Alert pill naming the cause (Blocked, Lena Fischer away, Waits for C-05, At risk); "Review handoff" as an alert; no subtitle | **accepted** (Aryan, 1 Dec) | `3319bf0` |
| h87 | A phase forecast past its window grows its timeline card to the forecast end, striped, with an amber outline (red when blocked) and "Won't fit · forecast Dec 9 (+5d)"; the board reads the service's computed forecast | **accepted** (Aryan, 1 Dec) | `5b2cf23` |
| h88 | One thing per line: Team progress second lines, the timeline how-to line, "10 phases", the checkpoints subtitle, "None flagged" and the repeated forecast line moved to tooltips or removed | **rejected** (Aryan, 1 Dec); branch `ab/r14-h88` kept | — |
| h89 | The team manager gets Dependencies after Timeline, opened on their own team, read-only for handoffs | **accepted** (Aryan, 1 Dec: "yes, but it should look similar to the Jira one; standardization is key"): it is the same `DepsReport` as the program manager's, so it carries h86's look | `26c1251` |
| consistency | The employee's Dependencies used an older table of its own (upstream / downstream groups, "My team / All in project"). It is now the same report as the program manager's and the team manager's, opened on the employee's team ("Teams: All" for the whole project), read-only for handoffs; `rehearse-ripple.mjs` checks it | **fix** (Aryan, 2 Dec: "Consistency. What happened?") | this commit |
| switch person | One sign-in per role; inside a role, the account menu (the name at the top right, now with an up/down chevron tile) lists the other team managers or employees with a search field and the current one ticked, Board UI's team-menu pattern rebuilt from the shadcn Command list. Picking one signs them in at once (their workspace loads; the page opens on their teams). Changing role still goes through Sign out | **decided** (Aryan, 2 Dec, after a teammate's request in the rehearsal: "keep one sign-in for each role … a dropdown to switch between team managers and between employees") | this commit |
| switch role | The account menu switches to anyone in any role: under **Switch to**, three tabs (Program manager, Team manager, Employee, the sign-in page's roles in its order) over one search list, opened on the role signed in now. Picking someone signs them in at once, through the same path as the sign-in page (their workspace loads; the service still enforces each role's rights, D06). The program manager's menu gets the switcher too. Sign out stays for leaving | **decided** (Aryan, 4 Dec, before the W13 presentation: "I don't want to show the sign-in/sign-out … make that a centralized thing") | this commit |
