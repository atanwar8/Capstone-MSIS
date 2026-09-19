# Slice 6 plan - correction pass after the 18 Sep sync

**Status:** written 19 Sep 2026 for Aneesh, approved in full the same day and built as commits `c6-01` to `c6-12` on `Annesh-proposed-changes-development` (see `README.md` beside this file). The questions for Aneesh in section F were settled by taking the recommended option in each case: the untracked folder at the repo root was left alone and every commit used explicit paths (F1); a team manager sees a "Team hours" card in the Overview slot (F2); the blended team rate went in now (F3); the cover factor is changed at the point of use only, with no persisted settings block (F4); applying a scenario keeps the ripple write and notifies the owners (F5); the Workload state line was built (F6); the deck-status pictures were overwritten in place (F7). Three small follow-up commits landed during the picture check: an icon from the app's own table on the team-hours card, session notifications sorting above the recorded history, and the over-capacity warning staying on the card after Save.

The text below is the plan as approved, unchanged.

## Context

The wireframe build closed on 18 Sep at commit `5a39ecd` on `Annesh-proposed-changes-development` with 18 of 20 proposals built (P3 deferred, P5 waiting on the language layer). The team presented the 16 Sep deck at the 18 Sep sync. The sponsors accepted the wireframes as a foundation and asked the team to stop expanding UI detail and put the ERD and data structures first. This plan is therefore a correction pass over what exists: who sees cost, how the person and workload surfaces are worded, one stated assumption made changeable, and the two places where the build still blocks or stays silent when the sponsors asked for a flag and a notification. No new views, no new proposals.

Evidence labels used throughout: CONFIRMED (transcript, 18 Sep, by timestamp and role), MINUTES (team minutes only), TEAM DECISION (`docs/ui-review/DECISIONS.md`), INFERENCE (my reading).

## Pre-flight: branch state (read this first)

- Branch `Annesh-proposed-changes-development`, HEAD `5a39ecd`, 42 commits ahead of `origin/main`; `main` untouched; nothing pushed. Matches the prompt.
- **The tree is not strictly clean.** `git status` shows one untracked directory at the repo root, `Claude outputs/`, holding two markdown files written today: `25_ui_validation_after_18Sep_sync.md` (18:06) and a copy of `claude_code_planning_prompt_19Sep2026.md` (18:17). No tracked file is modified. Neither file contains a sponsor name (grep count 0 in both; the tracked tree also has 0 hits). Neither file is mine. There is also a zero-byte `.git/index.lock.stale-cowork-19sep` left by another session; it does not block git.
- I did not move, delete or ignore anything. Every commit in section E will be made with explicit paths so the folder can never be swept into the branch. Question F1 asks where you want it.

All timestamps quoted in the prompt were checked against the transcript and hold, with two small corrections: the "10 or 20 teams in your database" phrase is in the engineer sponsor's 10:19 paragraph, with 10:59 being the "fairly decent assumption for the POC" line; and the "two projects within the realm of this system ... only have 20 hours to allocate" passage runs 37:28 to 38:47 (engineer sponsor), not from 38:06, which is a one-word reply from our presenter.

## A. Verification results

Click paths assume the persona menu at the top right; "P2" below means a team manager persona such as the Search or Experience manager.

1. **CONFIRMED.** `ripple-ui/src/App.tsx:1401-1447` renders the Overview "Resource plan" card (labour figure at 1409, pending-decision and if-approved lines at 1426-1440) for every persona; there is no `me.role` check in the card or its parent `metrics` block (1052). Path: P2, Overview, the card to the right of Delivery pace. Contradicts 30:04-30:30 and 28:44-29:45 (engineer sponsor).
2. **CONFIRMED.** `ripple-ui/src/Builder.tsx:254` (Cost column head), `289-291` (per-team cost), `309-312` ("Indicative labour, teams in so far" total) render for every persona; only the hours input is gated by `own` at 260. Path: P2, New project, drop a team, Resource plan panel. The hours/week input for P2 is right and stays (32:25, engineering-manager sponsor).
3. **CONFIRMED, reachable by P2.** The What-if sheet opens for every persona from `App.tsx:1010`; in `ripple-ui/src/Panels.tsx` the "Resource option" head (1185), the Hourly rate field (1198-1206), the "Estimated additional cost" total (1217-1219) and "Request decision" (1231-1244) have no persona gate. Only "Apply forecast" (1247, P1) and the hard stop (1030-1035, not P2) are gated. The Inbox decision row `App.tsx:878-887` then shows the cost and the if-approved total to every persona, because the decision list (855-870) is not gated either.
4. **CONFIRMED pattern.** `ripple-ui/src/PersonSheet.tsx:91` `canSeeCost = me.role !== "P2"`, applied at 179, 203-207, 218 and 229-233, with the note "Team managers see hours only". This is the pattern for items 1 to 3.
5. **CONFIRMED.** `ripple-ui/src/model.js:1316` `COVER_FACTOR` is a module constant; `coverSuggestion` (1317-1335) reads it with a `?? 0.25` fallback and no caller can pass a different value. The rule sentence (1329-1331, "junior covering a senior: 50% of 9 working days") is good and stays. 19:39 (engineering-manager sponsor) accepts a stated assumption on the condition that it can be changed.
6. **CONFIRMED.** `PersonSheet.tsx:65-79` builds one row per bundle assignment resolved to a commitment; the table (172-228) is Deliverable, Hours, Cost, Share. 36:16-36:37 asks for hours by project. The header badge (124-130, "Nh free · N% load") already answers 33:24 and stays first. Data limit (INFERENCE from the code): person-level assignments exist only for the baseline launch (`M.ASSIGNMENTS`, keyed by commitment); a project created in the builder carries team-level hours only (`state.allocations`, `model.js:209-228`), so a second project can be named on the person sheet but its hours cannot be attributed to a person until the data package models allocation per person per project.
7. **PARTLY.** The warning (`Panels.tsx:256-268`) is amber, explains the overrun, and the Save button (241) stays enabled. But the submit handler at 216-222 refuses any figure above `cap.free + old` with a toast ("Choose between 0 and N hours") and returns without saving; the code comment at 243-247 says so. The flag half of 21:04 is met, the "let me choose what to do" half is not. There is no line naming the levers of 33:58.
8. **CONFIRMED gap.** The record vocabulary (`model.js:630-636`, `availabilityWord` 1035-1041) is the only availability language. The person sheet's Availability fact (`PersonSheet.tsx:148-153`) reads "Full week" or the record word; the Workload row line (`App.tsx:2135-2145`) appears only when a record touches the week. No surface says Assigned or Unassigned (34:39-35:09). A three-state word can be derived at render without touching the record: away at fraction 0 gives the record word (PTO, Leave, Training ...); assigned hours above zero give "Assigned"; otherwise "Unassigned". The split behind it needs item 6.
9. **PARTLY.** No product surface says "AI", "Ripple suggests" or "recommends" (grep over App, Panels, Builder, PersonSheet, Notifications, Attention, Checkin, TimelineBoard, TeamMap; DesignLab excluded). The guardrail (`Panels.tsx:902-960`) is titled "Launch guardrail" and reports buffer days; the capacity warning states hours; notifications and the contract alert carry a "rule" sentence (`model.js:1004-1017`). The only recommendation wording is the P12 block: `Panels.tsx:562` "Suggested re-forecast", 580 "Apply the suggested date", 586 "see a suggested re-forecast". Handled inside c6-05.
10. **CONFIRMED stale.** `docs/ui-review/deck-status/README.md:7` says "Score: 13 of 20 built"; its rows still show P8 as "Not built" (`s05-checkpoints-not-built.png`), P12/P13 as not built (`s08-deliverable-detail-not-built.png`) and the person sheet as missing (`s09b-workload-person-sheet-missing.png`). Slice 5 landed after it (commits `1c7b71c`, `98a65e8`, `d5885e8`, `5a39ecd`).

Already compliant, no change:

- **P4** launch guardrail: `Panels.tsx:1030-1035` reads the HARD_STOP record only when the persona is not P2; `Guardrail` (902-960) draws the limit and red zone only when it is passed one; applying past the limit opens a confirmation dialog (1247, 1258-1276), never a block. Matches 28:44-29:45 and 21:04.
- **P1** leadership summary: counts live in the Delivery progress card (`App.tsx:1052-1090`); no HARD_STOP read anywhere in `App.tsx`. No hard stop on the landing view.
- **P6** timeline: `ripple-ui/src/TimelineBoard.tsx:405-409` draws the TARGET_DATE constraint only.
- **P18/P19** flow: the team manager enters hours for their own team (`Builder.tsx:260-282`), the program manager requests plans (293) and sends the roll-up with a note (313-318), leadership approves in the Inbox (`App.tsx:892-895`, note at `Builder.tsx:328-340`). Matches 23:16 and 32:25. Only the cost visibility (item 2) needs a change.
- **P20 routing rule: compliant for the events it covers, PARTLY against 21:48.** `model.js:977-1019` routes to the affected managers always and to the program manager on a gate move, a contract change, a dispute, a severity-3 blocker, or a forecast slip that feeds a gate (995-1001). 21:48 asks for the program manager to be told of a team manager's date change with the differential, without the gate condition. Also, a check-in saved in the session (`Panels.tsx:625-650`) writes the forecast but raises no notification; only `Attention.tsx:73` and `PersonSheet.tsx:95` write to `state.notifications`. So the feed shows the recorded history but cannot show a live slip in the demo. See c6-10.
- **P13**: PARTLY, see item 7 and c6-06.

## B. Change list

Every change is **Touchable** under CLAUDE.md: copy, gating, a small component from existing primitives, or an interaction inside an existing view. None adds, merges or removes a view or sheet. Costs are build plus pictures plus notes.

### c6-01 Overview: the Resource plan card is for P1 and P3; P2 sees its own team's hours in the same place

- **Evidence.** CONFIRMED 30:04-30:30 and 28:44-29:45 (engineer sponsor): budget means nothing to the teams and is for the program or portfolio manager and leadership. CONFIRMED 17:11 (cybersecurity sponsor) and 17:15 (engineering-manager sponsor): the figure itself, rate times hours, is right for P1 and P3 and stays.
- **Surface.** `ripple-ui/src/App.tsx:1401-1447`.
- **Construction.** The card's own `big-number` and `budget-line` rows (property rows, design-lab F02 C); `M.capacity(me.id, state)` (`model.js:209-228`), which already exists for the team sheet.
- **Before.** P1, P2, P3 all see "Resource plan · $402,814 · Pending decision (1) +$7,200 · If approved ..." with the next checkpoint line.
- **After.** P1 and P3: unchanged. P2: the same card slot reads "Team hours · Nh of Mh this week" as the big number, one line "Free · Nh / week", and the same "Next checkpoint" line; no money anywhere. A P2 whose id is not a functional team in this project (none in the demo) gets the checkpoint line only.
- **Cost.** 2 h. Independent.

### c6-02 New project: Cost column and labour total for P1 and P3 only

- **Evidence.** CONFIRMED 32:25 (engineering-manager sponsor): the team manager enters hours per team per project; CONFIRMED 31:36-32:00 our presenter said the budget would be removed from that screen for teams; CONFIRMED 30:04-30:30.
- **Surface.** `ripple-ui/src/Builder.tsx:254, 289-291, 309-312`.
- **Construction.** The `canSeeCost` pattern from `PersonSheet.tsx:91`; the Table stays.
- **Before.** P2 sees Team, Plan, Hours/week (editable for their team), Cost, and the labour total.
- **After.** P2 sees Team, Plan, Hours/week and the plan-state column; the total line reads "Hours stated, teams in so far · Nh / week". P1 and P3 unchanged. The "Waiting on ..." and "program manager sends the plan" notes unchanged.
- **Cost.** 1 h. Independent.

### c6-03 What-if: P2 states hours and weeks, never rate or cost; the Inbox row hides cost from P2

- **Evidence.** CONFIRMED 30:04-30:30; CONFIRMED 17:37 (inputs drive the output; the manager gives hours). TEAM DECISION: decision requests are approved by leadership in the Inbox (slice 2, P2 lines).
- **Surface.** `ripple-ui/src/Panels.tsx:1185-1244`; `ripple-ui/src/App.tsx:878-887`.
- **Construction.** `canSeeCost`; the existing `form-grid` and `cost-total` blocks.
- **Before.** P2 opens What-if, scrolls to "Resource option", sees Hours / week, Hourly rate, Weeks and "Estimated additional cost $N"; in the Inbox every persona reads "$7,200 estimated additional cost · if approved $410,014" on the row.
- **After.** P2: "Resource option" shows Hours / week and Weeks and a line "Nh of additional support over W weeks"; the request still raises a Pending decision whose cost is computed at the team's demo rate (c6-04) so P1 and P3 see a figure. Inbox row for P2: name, who asked, state; the cost fragment is P1/P3 only. P1 and P3 unchanged. P3 remains read-only.
- **Cost.** 2 h. Build after c6-04.

### c6-04 One table of demo rates; the new-project cost derives from the seniority of the people in each team

- **Evidence.** CONFIRMED 17:11, 17:15, 17:37: rate per level times hours, derived from inputs, never a fixed average. CONFIRMED 19:39: assumptions are acceptable when stated and changeable.
- **Surface.** `ripple-ui/src/model.js:230` (`rates`, module-private), `231-240` (`budget()` uses a flat 90 for builder projects), `1285-1301` (`planRollup` rate = 90); `ripple-ui/src/PersonSheet.tsx:52` duplicates the table as `RATES`.
- **Construction.** Export `RATES` from `model.js`; add `teamRate(teamId)`, the mean of the members' seniority rates (unit resources at 100, as `budget()` already does); `planRollup` and `budget()` use it per team; PersonSheet imports the export. No visual change beyond the numbers.
- **Before.** The roll-up and any builder project price every team at $90 an hour whatever its people; the person sheet prices by seniority. Two tables that can drift.
- **After.** P1 and P3 see a roll-up priced per team from its people; the rate note under the total reads "at each team's demo blended rate". P2 sees no cost (c6-02). One exported table is the single place the assumption lives and the one line the register cites (D2).
- **Cost.** 2 h. Independent; c6-03 uses it. Hold this one if you want the demo numbers frozen (F3).

### c6-05 Resource change: the cover factor is a value the manager can change at the point of use; the block says "rule", not "suggested"

- **Evidence.** CONFIRMED 19:39 ("state them ... those can just be changed"), 14:24 ("if it's a variable that can be configured, it doesn't matter"), 42:09 (a flag from the system is business logic, not AI).
- **Surface.** `ripple-ui/src/model.js:1316-1335`; `ripple-ui/src/Panels.tsx:557-587`.
- **Construction.** `coverSuggestion` takes an optional factor argument; the block shows the factor as a small number Input inside the rule sentence ("[50] % of 9 working days") next to the existing Assumption tag, enabled only for the owning team manager because the form is theirs (`disabled` prop already flows in); the default stays in `COVER_FACTOR`. Copy: "Suggested re-forecast" becomes "Re-forecast by rule", "Apply the suggested date" becomes "Apply this date", "see a suggested re-forecast" becomes "to see the re-forecast the rule gives". The tag reads "Assumption · editable".
- **Before.** The factor is fixed; the block reads as a suggestion.
- **After.** P2 (owner) can change the percentage and watch the date move before applying; P1 and P3 see the value and the rule, read-only. Nothing is persisted beyond the update the manager saves, so no one changes a global assumption from a deliverable form (F4 asks whether you want a persisted default as well).
- **Cost.** 2 h. Independent.

### c6-06 Over-capacity: the overrun saves, the warning stays, and one line names the levers

- **Evidence.** CONFIRMED 21:04 ("I wouldn't think it would refuse it. I think it would flag it and let me choose what to do"), 33:58 ("override or manipulate or scenario plan ... cut them to half"). MINUTES: warnings and manager choice rather than blocking.
- **Surface.** `ripple-ui/src/Panels.tsx:216-231` (the refusal), `256-268` (the warning).
- **Construction.** Remove the `> cap.free + old` branch of the guard (keep `< 0`); the activity line becomes "{team} allocation updated · Nh over free capacity" when it exceeds; the existing `capacity-warning` gains one closing sentence: "Your call: reduce the hours, cut a person to half in their sheet, move the work in What-if, or ask the program manager." Plain text, no new controls, no dialog.
- **Before.** P2 types an overrun, sees the amber warning, clicks Save, gets a toast refusing it; nothing saved.
- **After.** P2 saves it; the warning remains on the card as the team's standing state; the activity log carries the overrun. P1 and P3 unchanged (they cannot edit the form). The demo now shows the flag and the choice.
- **Cost.** 1.5 h. Independent.

### c6-07 Person sheet: hours by project first, deliverables as the detail beneath

- **Evidence.** CONFIRMED 36:16-36:37 ("what project that's assigned to ... 20 to project A and 20 to project B ... nothing more"), 37:09 (engineer sponsor: the only driver is who is available), 33:24 (booking first; the badge stays first).
- **Surface.** `ripple-ui/src/PersonSheet.tsx:164-228`.
- **Construction.** The same shadcn Table (design-lab F08 B). A project row per project the person's team is in (`state.projects` filtered by the functional team), bold, with the project's hours and share; the deliverable rows sit under their project row in the existing muted `person-item` style. A builder project shows "Team-level plan: Nh / week for {team} · not yet assigned to people". The Free row stays last.
- **Before.** "Where the hours go" lists deliverables only; no project is named.
- **After.** All personas: "Product launch · 32h · 80%" then its deliverables, then any other project the team is in, then "Free · 8h". Cost column still P1/P3 only.
- **Cost.** 3 h. Independent; c6-08 uses the grouping.

### c6-08 Person sheet: the Availability fact reads as one of three states plus the split

- **Evidence.** CONFIRMED 34:39-35:09 (assigned to one or more projects at some allocation, unassigned, or PTO).
- **Surface.** `ripple-ui/src/PersonSheet.tsx:148-153`; helper `personState(person, dates, rows)` beside `personCapacity` in `model.js:1391`.
- **Construction.** The existing `team-facts` cell; the label changes from "Availability" to "State".
- **Before.** "Availability · Full week" or "Availability · PTO".
- **After.** "State · Assigned · 32h across 1 project", "State · Unassigned · 40h free", or "State · PTO · 8-19 Mar" (record word preserved for Leave, Training, Onboarding, Part-time). The record itself is untouched.
- **Cost.** 1 h. After c6-07.

### c6-09 Workload row: the same state word under every person

- **Evidence.** As c6-08; 37:09 (who is available is the one question the grid answers).
- **Surface.** `ripple-ui/src/App.tsx:2135-2145` (`person-avail` line, currently only when a record touches the week).
- **Construction.** The same `person-avail` small line, now on every row: "Assigned · 32h of 40h", "Unassigned · 40h free", or the record line as today.
- **Before.** Most rows show name and title only; the Total column carries the numbers.
- **After.** Every row carries the state word; rows grow by one line of small text. This is the one change that adds density to a dense grid, so it is listed separately for you to hold if you prefer (F6).
- **Cost.** 1.5 h. After c6-08.

### c6-10 A forecast slip saved in the session notifies the program manager and the affected owners with the differential

- **Evidence.** CONFIRMED 21:48 ("it can do the differential analysis on the delivery and it can notify the PM"), 28:17 (cybersecurity sponsor: big picture for everyone, smaller details not for everyone; a slip with its downstream effect is the big picture, a progress-only update is not). Deck question 12 is answered by these two.
- **Surface.** `ripple-ui/src/model.js:995-1017` (`eventRecipients`: the program manager on every forecast slip with delta above zero, rule text "the program manager because a forecast slipped"); `ripple-ui/src/Panels.tsx:625-650` (the check-in save).
- **Construction.** The existing app-notification shape (`PersonSheet.tsx:93-116`) and the P20 feed (design-lab F10 B). On save, when the forecast moved later, run `RippleImpact.simulate(p.data, c.id, form.forecast)` before the write and push one notification: title "{label} {name} forecast moved", detail "Forecast 12 Mar → 19 Mar (+7 days) · 3 downstream deliverables · launch 23 Apr → 30 Apr", recipients from `eventRecipients`. Nothing stored but the notification (I-13 holds: status is still computed).
- **Before.** P2 saves a later forecast; the deliverable changes status; the bell does not move; P1 finds out by looking. The feed lists only bundle history.
- **After.** P1 sees the item with the differential and the rule; downstream managers see it with Acknowledge / Dispute; P3 reads it. Recorded history events now also route to P1 on every slip, so P1's "Recipient is me" list grows by the non-gate slips in the fixture.
- **Cost.** 3 h. Independent of c6-01 to c6-09; c6-11 reuses its notification builder.

### c6-11 What-if "Apply forecast" tells every affected owner what moved and by how much

- **Evidence.** CONFIRMED 21:48; 26:55 and 27:15 (cybersecurity sponsor: the problem is one manager changing another team's data without them knowing); 28:17.
- **Surface.** `ripple-ui/src/Panels.tsx:1063-1078` (`apply` writes the source and every affected downstream forecast with the narrative "Forecast updated from reviewed scenario." and raises nothing).
- **Construction.** The c6-10 builder: one notification per affected deliverable to its owning team and the program manager, detail "Moved by the program manager's scenario · 12 Mar → 19 Mar (+7 days)", Acknowledge / Dispute as today. The ripple write itself is kept, because it is P1's decision right and the demo's core moment; F5 offers the propose-only alternative.
- **Before.** P1 applies; other teams' forecasts move silently; the activity log has one line.
- **After.** P1 applies; each affected P2 has an item they can acknowledge or dispute; P3 reads them. Same sheet, same button.
- **Cost.** 2 h. After c6-10.

### c6-12 Documentation: slice-6 pictures and notes, deck-status regenerated, DECISIONS entry

- **Evidence.** Item 10; CLAUDE.md conventions.
- **Surface.** `docs/ui-review/build/s6/` (new README and pictures), `docs/ui-review/deck-status/` (README to 18 of 20 and the 22 pictures re-captured on the new build; P2 pictures for screens 2, 3, 11, 12 change), `docs/ui-review/DECISIONS.md` (slice-6 entry). Capture scripts already exist in the scratchpad (`shot-deck-status.mjs`, `shot-slice5.mjs`) and will be reused.
- **Wording rule.** Sponsors by role and timestamp only; "accepted as foundation" is the only phrase used for the 18 Sep reception; the seven open deck questions are listed as open.
- **Cost.** 3 h. Last.

Total: about 24 hours over 12 commits.

## C. Explicit non-changes

- **No new proposals or views.** CONFIRMED 41:49-42:31: the data model is the priority; MINUTES: refine, simplify, preserve the core views.
- **No hard stop on any first-line surface** (Overview, Timeline, Checkpoints, Deliverables). CONFIRMED 28:44-29:45; TEAM DECISION 16 Sep (What-if sheet only, P1 and P3).
- **No daily-hours entry.** Deck question 9 is answered by 19:39 and 32:25: weekly or total. The Workload grid stays a daily display; every entry point (allocation form, resource plan, scenario) is already weekly.
- **No further work on the PTO grid** (CONFIRMED 38:47-39:18: not before core functionality). P14 stays as built.
- **No "beach days"** (a team idea from the walkthrough at 1:09; no sponsor evidence; not built).
- **No per-screen AI, no "Ask Ripple"** (CONFIRMED 40:05-41:13, 42:09). P5 stays designed, unbuilt.
- **No blocking interrupts** anywhere (21:04). The P4 confirmation dialog stays because it confirms, it does not block.
- **No persisted Assumptions settings view** in this pass; the cover factor is changed at the point of use (c6-05). A persisted block would be new UI, so it is a question (F4), not a change.
- **No change to the availability record vocabulary.** The three-state word is derived at render (c6-08, c6-09); the record stays as the bundle carries it.
- **No removal of the deliverable rows from the person sheet.** They become the detail under the project rows (c6-07); the click through to the deliverable is the team manager's working path.
- **No change to the What-if guardrail for P2** (target and buffer, no limit); it already matches 28:44-29:45.
- **No person-per-project allocation entry.** 23:16 and 36:37 describe allocation as person x project x hours; the frontend holds person x commitment (bundle) and team x project (app state). Joining them is the ERD, which is the data workstream (D6), not a UI change.
- **No notification for progress-only updates** (28:17); c6-10 fires on a later forecast only.
- **No change to the team count** (10 source teams, 14 functional, 12 in the deck): a data decision already logged in doc 23 §2.5.
- **No change to the frozen palette or theme; nothing added, changed or removed in `ripple-data-foundation-v0.2/`; no new dependencies; strict TypeScript stays off.**
- **No push and nothing to `main`.**

## D. Assumptions to record outside the UI (your register; I will not edit it)

1. **Cover-delay factor.** A person covering another adds a share of the covered working days to the deliverable's forecast: lead or senior away 50%, mid 25%, junior 0%, reduced by the cover's own factor (a mid covering a senior adds 25%). Source: team assumption, stated to the sponsors as a rule the manager can change (19:39). Default lives in `model.js` `COVER_FACTOR`; overridable per use after c6-05. Relation to the 1.5 to 2.5x speed range the engineering-manager sponsor offered at 19:39: the factor is a delay share, not a speed multiplier; 50% of covered days sits at the low end of that range, which is deliberate.
2. **Demo hourly rates by seniority.** Lead 150, Senior 120, Mid 90, Junior 60, unit resources 100 (all US dollars, synthetic). Used for the labour estimate (`budget()`), the person sheet cost, the scenario cost and, after c6-04, the new-project roll-up at each team's blended mean. Not Grainger figures; not from the sponsors.
3. **Buffer policy.** 10% of the plan length, read from the bundle's `BUFFER_POLICY` constraint (visibility ALL) with a code default of 10 when the record is missing (`Panels.tsx:906-907`). Already data-driven; register the value and the fallback.
4. **Capacity unit.** 40 hours a week is 100% for a full-time person (36:37); a functional team's working week comes from `isWorkday` (Reliability works Sunday to Thursday, the rest Monday to Friday). Register the 40 and the working-week exception.
5. **Three-state derivation.** Assigned when any hours fall in the week; Unassigned when none; the availability record word when the person is away at fraction 0 for the day or week in view. Part-time (fraction between 0 and 1) counts as Assigned or Unassigned by hours, with the record shown alongside.
6. **For the ERD, not the register.** Allocation should be modelled as person x project x hours per week (23:16, 36:37), optionally tied to a commitment. The frontend today has two shapes that do not join (item 6 above); the next package should carry the one shape so the person sheet's project rows stop saying "not yet assigned to people".

## E. Build order and branch plan

Branch `Annesh-proposed-changes-development` from `5a39ecd`; no new branch. One change per commit, message `c6-NN: <one-line change> (WF)`, ending with the required Co-Authored-By line. After every commit: `npm run build`, `npm test` (prints `passed: 11`; the tests cover `ripple.logic.js` and `impact.js`, which no change here touches), `npx tsc --noEmit`. Pictures at 1440 wide, device scale 2, per persona where the persona changes what is seen, saved under `docs/ui-review/build/s6/` with the notes in its README. Commits use explicit paths only, so `Claude outputs/` cannot be included. Nothing pushed; `main` untouched.

Order and dependencies:

1. `c6-02` builder cost gating (independent)
2. `c6-01` overview card gating and the P2 team-hours card (independent)
3. `c6-04` one rates table, team blended rate (independent)
4. `c6-03` what-if and inbox cost gating (after c6-04)
5. `c6-05` cover factor editable, P12 wording (independent)
6. `c6-06` overrun saves, levers line (independent)
7. `c6-07` person sheet by project (independent)
8. `c6-08` person sheet state fact (after c6-07)
9. `c6-09` workload state line (after c6-08; hold if you prefer)
10. `c6-10` slip notification with differential (independent)
11. `c6-11` apply notifies affected owners (after c6-10)
12. `c6-12` docs: s6 README and pictures, deck-status regenerated to 18 of 20, DECISIONS slice-6 entry (last)

Verification after "go", per commit: open the app on the built dist, switch persona P1, P2, P3 and click the path named in each block; confirm no dollar figure on any P2 surface (search the rendered DOM for "$" under P2 across Overview, New project, What-if, Inbox); confirm the What-if hard stop still absent for P2; confirm the synthetic marker on every captured picture; confirm the 11 tests and tsc.

## F. Open questions for you (answers change what I build)

1. **The untracked `Claude outputs/` folder at the repo root.** Move it out of the repo (the prompt says the sync files live outside deliberately), or add it to `.gitignore`? Until you say, I commit by explicit path and leave it alone. The zero-byte `.git/index.lock.stale-cowork-19sep` can be deleted whenever you like; I will not touch it.
2. **c6-01, what P2 sees in the card slot.** Recommended: the "Team hours" card from the team's own capacity. Alternative: no card, and the pace chart takes the full row. Say which.
3. **c6-04, change the roll-up numbers now?** The blended team rate moves the P1/P3 roll-up figure away from the flat $90 the 16 Sep deck showed. Go now, or hold until after the next sponsor update so the numbers in the deck stay stable?
4. **c6-05, point-of-use only, or also a persisted default?** A persisted, editable default for the cover factor, the rates and the buffer needs a home. The nearest existing surface is the Roles tab. That is new UI (Structure by CLAUDE.md S3) and I have not planned it; say if you want it proposed.
5. **c6-11, keep the ripple write or make it propose-only?** Recommended: keep P1's apply moving the downstream forecasts, with each owner notified and able to dispute. Alternative, closer to your own question at 21:09: apply writes only the source deliverable and each downstream owner receives the proposed date to accept in their check-in. The alternative changes the demo's central moment and leaves downstream statuses unchanged until each owner acts.
6. **c6-09, the state line on every Workload row.** Go, or hold to keep the grid as dense as it is?
7. **c6-12, overwrite the 22 deck-status pictures in place** (same names, same README) so Aryan's link stays valid, or write a dated second folder?

## G. Open questions for the sponsors (for the follow-up email; no names)

The seven deck questions that did not get an answer on 18 Sep:

1. Overview: should leadership land on the Overview with its summary counts, or on a separate read-only page?
2. What-if: should a plain-English question sit beside the What-if panel, or be the main way a program manager starts a scenario?
3. Timeline: should the board open on phases, or straight on team lanes?
4. Checkpoints: which roles must sign off at each gate: QA and Security everywhere, or does it vary by gate?
5. Dependencies: would you rather work from the table, the team map, or both side by side?
6. Deliverables: would a weekly "what changed since the last check-in" summary replace the tracker you walk through today?
7. Check-in: is "N of M · forecast date · update line" enough for a weekly check-in, or do managers also need a confidence or a blocker owner?

Questions this plan raises:

8. Who may change a stated assumption such as the cover-delay share or the hourly rates: the program manager, leadership, or either?
9. Should the program manager be told of every forecast slip, or only slips beyond a threshold (for example three working days), given that smaller details are not for everyone?
10. When the program manager applies a scenario, should the downstream teams' forecasts move with it and the owners be told, or should each team manager receive the proposed date and accept it in their own check-in?
11. On a new project where people are not yet named, is a team's blended rate (the mean of its members' seniority rates) an acceptable stand-in for the hours times rate formula?
12. For a person split across two projects inside Ripple, is hours per week per project the whole record, or should each allocation also carry start and end dates?
