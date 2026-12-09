> **Archived 30 Sep 2026 — planning notes, not requirements.** Working prompts and a validation note from 19–21 Sep 2026, moved here from `Claude outputs/`. Superseded by the decision logs; see `docs/archive/README.md`.

# 25 - UI validation against the 18 Sep sync (full transcript)

**Date:** 19 Sep 2026. **Author:** Claude (Cowork), for Aneesh.
**Purpose:** validate the 20 wireframe proposals in `Ripple_Wireframe_Review_16Sep2026.pptx` against (a) what Claude Code has built on branch `Annesh-proposed-changes-development` and (b) what the sponsors said on 18 Sep, and list the UI adjustments that follow.

**Sources and authority**
- `FA26CAP Grainger Capstone Team - Recurring Weekly Sync.docx` - the **full** Teams transcript, 18 Sep 2026, 43m 55s. This supersedes the partial transcript that `claude/24_sponsor_direction_change_18Sep2026.md` was written from (that file covered roughly 00:00-01:05 and 39:26-43:48 only). Every item below sourced to a timestamp is CONFIRMED sponsor evidence.
- `FA26CAP_TeamGrainger_MeetingMinutes_W4 1.docx` - team-authored minutes, not yet sponsor-corrected. Used only where the transcript is silent; marked MINUTES.
- Repo `Capstone-MSIS`, branch `Annesh-proposed-changes-development` at commit `5a39ecd` (18 Sep 13:27), 42 commits ahead of `origin/main`, nothing pushed. Read: `CLAUDE.md`, `docs/ui-review/DECISIONS.md`, `22_wireframe_proposals_evaluation_17Sep2026.md`, `deck-status/README.md`, `build/s1..s5/README.md`, the 21 build screenshots, `src/model.js`, `src/App.tsx`, `src/Builder.tsx`, `src/Panels.tsx`, `src/PersonSheet.tsx`.
- Sponsor names appear here because this is a project document, not the repository. They must not enter the repo (CLAUDE.md).

---

## 1. What is actually built (corrects the stale status page)

`docs/ui-review/deck-status/README.md` still says "13 of 20 built". The git log and `build/s5/README.md` show slice 5 landed on 18 Sep (P8, P12, P13, P15, P17), so the true count is **18 of 20**. P3 is deferred (axis ends at the target); P5 Ask Ripple waits on the language layer. The hard stop is on no first-line surface, by the 16 Sep decision. The deck-status page and its 22 pictures predate slice 5 and should be regenerated before anyone reads them as current.

Build state, verified against the screenshots:

| # | Proposal | Built as | Where |
|---|---|---|---|
| P1 | Leadership summary | Folded in: "14 of 39 complete · 2 blocked · 7 at risk" on the Delivery progress card; no strip; no hard stop | Overview |
| P2 | Budget impact | "Pending decision (1) +$7,200 / If approved $410,014" lines on the Resource plan card and the Inbox decision row | Overview, Inbox |
| P3 | Chart markers | Deferred | - |
| P4 | Launch guardrail | Day bars inside the What-if sheet; target, 10 % buffer, red zone to the limit for P1/P3 only; P2 sees target and buffer only; applying past the limit asks for confirmation, never blocks | What-if sheet |
| P5 | Ask Ripple | Not built (designed as a mode of the What-if sheet) | - |
| P6 | Target line on board | Built (h17); hard-stop line deliberately absent | Timeline |
| P7 | Testing by team | One lane per deliverable inside the phase, striped amber tail where a forecast runs late | Timeline phase detail |
| P8 | Gate sign-offs | Property rows per checkpoint card: signer, team, name, state, date; "Blocked by: contract v2 not re-agreed" as a separate line | Checkpoints |
| P9 | Team map | Table · Map toggle, layered map by handoff depth, dashed amber edge for the unagreed contract, click filters the table | Dependencies |
| P10 | Contract alert | Typed incident cards in Needs attention; the contract card opens into v1/v2 with Notify | Inbox, Dependencies row |
| P11 | Since last check-in | Check-in summary sheet over the 8 real check-in dates, before/now/delta/reason table, "Copy as check-in summary" | Overview link, Deliverables chip |
| P12 | Log a resource change | "Who is away / who covers / dates" in the update form; suggested re-forecast tagged Assumption with the rule in words; manager applies or overrides | Deliverable sheet |
| P13 | Over-capacity warning | Amber box under the allocation input ("180h over what Search has free … 325 % allocated"); Save stays enabled | Team sheet allocation form |
| P14 | Availability in grid | Record once under the name (amber pill), cells say Away or a percentage | Workload |
| P15/P17 | Person sheet | One sheet from a Workload row or an org node: free hours, capacity, availability, hours by deliverable, Offer / Plan cover (both route to the PM) | Workload, Team sheet |
| P16 | Card chips | Availability pill + "Nh free · skill level" line on org nodes | Team sheet |
| P18 | Plan state per team | "No plan yet / Plan requested / Plan in" inside each builder node | New project |
| P19 | Budget roll-up | Resource plan table (team, plan, hours/week, cost), note, Send to leadership → Pending decision in Inbox | New project, Inbox |
| P20 | Impact notifications | Feed with recipient avatars, routing rule, Acknowledge/Dispute, unread count on the bell | Inbox |

---

## 2. What the sponsors actually said, with timestamps

Only statements that bear on the UI. Speaker and time from the transcript.

**Overall.** Sponsor A 9:07 "It looks great." Sponsor B 9:11 "It looks solid to me as well." Sponsor C 11:42 "it looks really good … I'm pleased with the progress." Sponsor A 41:49 "a very, very well thought out wireframe … your biggest challenge is getting the data modeling correct when we talk about hours, allocations, ERDs." Sponsor A 43:27 "those wireframes are probably the most professional I've seen."

**Standalone, no integrations.** Sponsor A 13:18 "there's no source of truth for this except for ServiceNow. I wouldn't worry about integrations. I'd focus on building a standalone platform." Sponsor A 22:44 "just pretend you're isolated. This whole POC is isolated." Sponsor B 10:59 accepts "10 or 20 teams or whatever in your database" for the POC.

**No universal junior/senior multiplier; inputs drive outputs.** Sponsor A 14:24 "if it's a variable that can be configured, it doesn't matter." Sponsor C 15:36 "it really depends … I don't know that having an exact answer would be helpful … the number of hours allotted" is the better unit. Sponsor A 17:37 "You're focused on outputs … really it's inputs. What is the skill level of the engineer? What is the work? What is their hourly rate? What is the estimated hours?" Sponsor A 19:39 "the manager needs to put in how many hours they're going to allocate, either weekly or total … you could make an assumption senior engineers are 1.5 to 2.5x as fast as junior. I'd be okay if you made those assumptions … and state them … because then those can just be changed."

**Budget = rate × hours; not for teams.** Sponsor C 17:11 "what you would calculate an hourly rate of a software engineer at a level 2 and at a level 3, and then the number of hours times by their hourly pay is the budget impact." Sponsor A 17:15 "That's the formula." Sponsor B 30:04-30:30 "same goes with budget … budgeting is not something that the teams are really concerned about … budgeting … means nothing to the engineers in Grainger." Sponsor B 28:44-29:45: budget and hard-stop target dates are "purely stuff that the portfolio manager of the overall project should be able to only see, that the program manager should be able to see."

**Hard stop and buffers hidden from teams.** Sponsor B 29:45 "individual teams shouldn't be able to see the buffer periods … because that's what teams will then do … end up taking actual times."

**Flag, don't refuse.** Aneesh 20:27 asked whether the tool should refuse an over-capacity change. Sponsor A 21:04 "I wouldn't think it would refuse it. I think it would flag it and let me choose what to do. My staff engineer can take on reasonably more projects than my senior, even if it looks like he's over capacity."

**Upstream date moves: differential + notify, not auto-move.** Aneesh 21:09 asked whether a committed date should move automatically when an upstream team slips. Sponsor A 21:48 "If the EM changes the date, it's going to take us an extra 2 weeks. It can do the differential analysis on the delivery and it can notify the PM."

**ERD shape.** Sponsor A 23:16 "a project entity, a team entity, the team entity has personnel entities and manager relationships. The PM creates a project, the PM can then staff teams … then the EM staff people onto the projects from their team."

**Multi-project scope.** Sponsor B 24:01-25:58: portfolio managers (SPMs) triage competing initiatives manually today; "Consider a single project as its entity … Don't consider 3 projects at the same time for the same team, at least right now." Then Sponsor B 38:06-38:47: "I'm only talking about two projects within the realm of this system … you already have three people from the product category team … if that same team is getting looped into project B … they only have 20 hours to allocate." Sponsor A 34:39 "they're assigned to one or more projects." Reading: external portfolio contention is out; a person's hours split across projects **inside Ripple** is in. Two projects is the demo case.

**Access: who can edit, not who can see.** Sponsor C 26:55 "you only care about people being able to edit something that isn't theirs to edit … people seeing it isn't a problem. The problem becomes, say one manager wants another team to do something, so then they change their data." Sponsor C 28:17 "big picture understanding is helpful for everyone to have, but then maybe some of the smaller details aren't necessary for everyone." Sponsor A 31:09 "this is more scope to like engineering managers, project managers, portfolio managers, leadership. I don't think engineers would ever use this … if I see someone else's inputs, it's not as big of a deal. Should I be able to add it in other teams? Probably not." 31:29 "can they see mine? Sure."

**Resource plan on a new project.** Sponsor A 32:25 "if it's 40 hours a week for four weeks, it's going to be 160 hours on the resource plan … I'll enter my estimates and it can propose it for me if it has data or suggestion, I can override it … from a team level per resource per project." Aryan 31:36-32:00 told them he would remove the budget from that screen.

**Person card: booking first.** Sponsor A 33:24 "If I can tell I've got someone committed for the next four weeks at 40 hours, I shouldn't staff them. Otherwise, I'd have to adjust him to 20 or 10 or 30 … what lever do I pull." Sponsor A 33:58 "the flag is nice for me to realize. Let me either override or manipulate or scenario plan. What happens if I put someone else on it? What happens if I cut them to half?"

**Ternary availability; allocation per project, nothing finer.** Sponsor A 34:39-35:09 "an engineer has three states … assigned to one or more projects at some allocation, they're unassigned … or they're on PTO." Sponsor A 36:16-36:37 "I don't care what those hours are doing hour by hour in the project, but if I don't know where the 20 hours of allocation are, what project that's assigned to, how do I know where to assign them next? … 40 hours is 100% … If 20 is going to project A and 20 is going to project B, there you go … It's an individual's hours allocation against the project is all that we're modeling here, nothing more." Sponsor B 37:09 "The only driver for this is for the manager to know who's available. That's all … It's not reporting." Sponsor B 38:47-39:18 on the PTO grid: "the grid looks good for the PTOs and stuff, but is it something that we want before some of the core functionality? Answers no."

**One resource change, one model; AI over the model.** Sponsor A 40:05-41:13 "If I have to reassign them or take them off or if they go on PTO, it's all the same. Their hours are then directed towards a different allocation … it's not that you're deploying different AIs." Sponsor A 42:09 "if you want the system to flag certain issues, I don't even see that as AI … That's just a business logic flag."

**Not answered on the call** (the deck asked, the sponsors did not respond): Q1 leadership landing page, Q3 chat placement, Q4 phases vs lanes, Q5 who signs which gate, Q6 table vs map (Aryan asked "I'm not sure if you would like that", no reply), Q7 weekly summary replacing the tracker, Q8 check-in fields. Q2, Q9, Q10, Q11, Q12 were answered indirectly as above. These seven stay OPEN; the sponsors' overall acceptance covers the built versions as a foundation, not as individually approved designs.

**Open item not about UI.** Sponsor C 11:42 asked for the tech-stack choice and its justification; Aryan answered "Python and React" (12:06); Sponsor C said "maybe we'll get to it later" and it never came back. Prepare a one-paragraph justification for the next update.

---

## 3. Proposal-by-proposal verdict after 18 Sep

| # | Built? | 18 Sep evidence | Verdict | Action |
|---|---|---|---|---|
| P1 | Yes | Q1 not asked; Sponsor B 29:45 hard stop off team views (already so) | **Keep** | none |
| P2 | Yes | Sponsor C 17:11 / Sponsor A 17:15 rate × hours; Sponsor B 30:04 not for teams | **Keep, gate to P1/P3** | hide the Resource plan card and the pending-decision cost from P2 |
| P3 | No | none | **Stays deferred** | none |
| P4 | Yes | Sponsor B 29:45; Sponsor A 21:04 flag don't refuse | **Keep as built** (P2 sees target+buffer only; confirmation not block) | none |
| P5 | No | Sponsor A 42:09 AI emergent over the model; no answer on placement | **Stays Phase 4** | none now |
| P6 | Yes | Sponsor B 29:45 | **Keep** (no hard-stop line) | none |
| P7 | Yes | Q4 not asked | **Keep** | none |
| P8 | Yes | Q5 not asked; Aryan described a different checkpoint idea (who is assigned, who can be switched; opening walkthrough from 1:09) with no reply | **Keep, OPEN on signer rule** | none; ask Q5 by email |
| P9 | Yes | Q6 asked, no reply | **Keep, OPEN** | none |
| P10 | Yes | Sponsor A 21:48 notify the PM on a change | **Keep** | none |
| P11 | Yes | Q7 not asked | **Keep** | none |
| P12 | Yes | Sponsor A 19:39 assumptions ok if stated and configurable; 40:05 one allocation change | **Keep, make the factor configurable, re-word** | see §4.2 |
| P13 | Yes | Sponsor A 21:04 verbatim | **Keep as built** (Save stays enabled) | add the "what lever" options line, §4.4 |
| P14 | Yes | Sponsor A 34:39 three states; Sponsor B 38:47 grid is fine but not before core | **Keep, simplify the wording to the three states** | §4.3 |
| P15/17 | Yes | Sponsor A 36:16 per project, not per deliverable; 33:24 booking first | **Adjust**: group hours by project, then deliverable | §4.3 |
| P16 | Yes | Sponsor A 33:24 | **Keep** | none |
| P18 | Yes | Sponsor A 23:16 PM staffs teams, EM staffs people; 32:25 | **Keep** | none |
| P19 | Yes | Sponsor A 32:25 hours per team per project; Aryan 32:00 remove budget; Sponsor B 30:04 | **Keep hours, gate cost to P1/P3** | §4.1 |
| P20 | Yes | Sponsor A 21:48; Sponsor C 28:17 | **Keep** | none |

Nothing built on 18 Sep contradicts the sponsors. The adjustments are all about **who sees cost**, **how the person and workload surfaces are worded**, and **making the one stated assumption configurable**.

---

## 4. UI adjustments that follow from the call

Ordered by how directly a sponsor said it. Each is inside CLAUDE.md's touchable list (copy, gating, small components); none adds a view.

### 4.1 Cost is visible to team managers in two places - hide it (Sponsor B 30:04, 28:44)

- `App.tsx:1401` the Overview **Resource plan** card ($402,814, pending decision, if approved) renders for every persona. Gate it to P1/P3. For P2 either drop the card or replace it with a non-money card (e.g. the team's own allocation vs capacity), so the grid does not leave a hole.
- `Builder.tsx:250-300` the **Resource plan** table's **Cost** column and the "Indicative labour, teams in so far" total render for P2. Keep Plan and Hours/week for P2 (that is what Sponsor A asked a team manager to enter, 32:25); show Cost only for P1/P3.
- Verify the What-if **Resource option** cost (`Panels.tsx:1219`) is not reachable by P2; `PersonSheet.tsx` already gates cost correctly and can be the pattern.
- Consequence for the demo script: the persona switch now demonstrates Sponsor C's rule (26:55) live - same screen, cost appears and disappears.

### 4.2 P12 re-forecast: keep, but make the factor a stated, editable assumption (Sponsor A 19:39, 14:24)

- `model.js:1316` `COVER_FACTOR = { LEAD: 0.5, SENIOR: 0.5, MID: 0.25, JUNIOR: 0 }` is a constant. Sponsor A offered "1.5 to 2.5x as fast" as an acceptable stated assumption; +50 % of covered days is at the low edge of that range, so the number is defensible, but "can be configured" was his condition. Add a small **Assumptions** block (persona menu or the What-if sheet foot) listing the factor, the 10 % buffer, the demo rates, each editable in session state. No new view.
- Wording: the block currently says "junior covering a senior: 50 % of 9 working days". Keep it; add "assumption, editable" and the source ("stated by the team, not from Grainger").
- Record the factor in the data package's assumption register (ASM) before the next sync; Sponsor A asked that assumptions be stated.

### 4.3 Person sheet and Workload: allocation per project first, deliverable second (Sponsor A 36:16, 34:39; Sponsor B 37:09)

- `PersonSheet.tsx` "Where the hours go" lists hours **by deliverable**. Sponsor A's unit is hours **by project** ("20 to project A and 20 to project B"). Add a project grouping row above the deliverables (Product launch · 40h; Project B · 0h), keep the deliverable rows as detail under it. The header badge "0h free · 100 % load" already answers the "booking first" question (33:24) and should stay first.
- The three-state language: "Assigned / Unassigned / PTO" is how Sponsor A described a person. The availability pill vocabulary (PTO, LEAVE, TRAINING, ONBOARDING, PARTIAL_ALLOCATION, OTHER) can stay as the record, but the summary line on the person sheet and the Workload row should read as one of the three states plus the split (e.g. "Assigned · 20h Product launch · 20h free").
- Do **not** add the daily-hours entry the deck's Q9 asked about. Sponsor A's unit is weekly or total (19:39, 32:25). The daily grid stays as a display; the entry points (allocation form, resource plan) are already weekly. Sponsor B 38:47 ranks the PTO grid below core functionality, so no further work on the grid.

### 4.4 Over-capacity warning: keep non-blocking, add the levers (Sponsor A 21:04, 33:58)

- `Panels.tsx:241-261` the warning is amber and Save stays enabled. That is exactly Sponsor A's ask. Add one line under the warning naming the levers he listed: reduce the hours, cut the person to half, move the work (What-if), ask the PM. The last two can be links to surfaces that exist.

### 4.5 Upstream slip: confirm the differential-and-notify path is what the demo shows (Sponsor A 21:48)

- Already true: What-if previews, only P1 applies, P20 notifies with Acknowledge/Dispute. No change. Make sure the demo script walks it in that order and never shows a date moving on its own.

### 4.6 Copy that says "AI" where the sponsors would say "business logic" (Sponsor A 42:09)

- Check labels on the guardrail, the over-capacity warning, the contract alert and the notifications feed for the words "AI" or "Ripple suggests". Flags computed from data should say "computed" or "rule". Reserve "Ask Ripple" and any recommendation language for the language layer.

### 4.7 Housekeeping in the repo

- Regenerate `docs/ui-review/deck-status/` (README and pictures) so it reads 18 of 20; it is the page Aryan reads.
- `main` is 42 commits behind the working branch; nothing from slices 1-5 is pushed. Per CLAUDE.md, accepted work reaches Aryan by PR from `ui-improvements`. Decide when.
- Team count: the sponsors accepted seeded teams (Sponsor B 10:59) but the 10 / 14 / 12 mismatch (`claude/23` §2.5, `24` §4) was not raised on the call. It now blocks the ERD, which the sponsors made the priority. This is a data decision, not a UI one.
- A stray `.git/index.lock` created by a read-only git call on 19 Sep was renamed to `.git/index.lock.stale-cowork-19sep`; delete it when convenient.

---

## 5. What not to do

- No more proposals. Sponsor A 41:49-43:02 and the minutes (§4, §5) ask the team to stop expanding UI detail. Everything in §4 is a correction to what exists.
- No hard stop on any first-line surface; no budget on any P2 surface (Sponsor B 29:45, 30:04).
- No blocking interrupts anywhere (Sponsor A 21:04).
- No universal seniority multiplier presented as fact (Sponsor A 17:37, Sponsor C 15:36).
- No "beach days" (Aryan, opening walkthrough from 1:09): a team idea with no sponsor evidence; not built, keep it that way.
- No per-screen AI features (Sponsor A 40:50).

---

## 6. Status of doc 24

`claude/24_sponsor_direction_change_18Sep2026.md` §2 listed eight points as "MINUTES only, pending sponsor confirmation" because its transcript was partial. All eight are now CONFIRMED from the full transcript with the timestamps in §2 above. Doc 24 §3 (what supersedes doc 23) stands. Doc 24 §4 open items stand.
