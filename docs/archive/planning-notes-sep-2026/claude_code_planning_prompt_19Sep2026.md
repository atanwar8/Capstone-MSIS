> **Archived 30 Sep 2026 — planning notes, not requirements.** Working prompts and a validation note from 19–21 Sep 2026, moved here from `Claude outputs/`. Superseded by the decision logs; see `docs/archive/README.md`.

# Ripple UI - post-sync planning pass (19 Sep 2026)

## Mode: PLAN ONLY

Enter plan mode and stay there. Do not edit, create, move or delete any file, do not create a branch, do not run a build that writes to `dist/`, until I have read your plan and said "go". Read-only commands (git log, git diff, grep, reading files, `npx tsc --noEmit`, `npm test`) are fine. The deliverable of this session is a plan document, written into the chat, that I will approve, trim or reject item by item.

## What happened since your last session

You closed the wireframe build on 18 Sep at commit `5a39ecd` on `Annesh-proposed-changes-development` (slice 5: P8, P12, P13, P15, P17). The team then presented `Ripple_Wireframe_Review_16Sep2026.pptx` to the sponsors on the 18 Sep weekly sync. I now have the full transcript and the team minutes. The sponsors accepted the wireframes as the foundation and told us to stop expanding UI detail and put the ERD and data structures first. So this session is a **correction pass over what exists**, not a new proposal round. Anything that adds a view, a feature or a proposal is out unless a sponsor asked for it on the call.

## Read first, in this order

1. `CLAUDE.md` at the repo root. Every rule in it still applies: dark theme and palette frozen, improvement not redesign, one variable per change, structure changes need my yes, extensive plain-English code comments, sponsor names never in the repo, synthetic-data marker everywhere, I-09 and I-13 invariants.
2. `docs/ui-review/DECISIONS.md` - all of it, including the design-lab picks (F01-F10) and the slice-1 in-place overrides. Those picks are the construction vocabulary for anything you touch: property rows, incident cards, status-board day bars, shadcn Table for lists, ToggleGroup for modes, HoverCard for routing notes. Do not introduce a new construction where a picked one fits.
3. `docs/ui-review/22_wireframe_proposals_evaluation_17Sep2026.md` and `docs/ui-review/23_pkg0002_readiness_and_build_plan_17Sep2026.md`.
4. `docs/ui-review/build/s1/README.md` through `s5/README.md` and their pictures - this is your own record of what you built and how.
5. `docs/ui-review/deck-status/README.md` - note that it is stale (says 13 of 20; slice 5 made it 18 of 20).
6. The three files I am giving you in `../ripple-sync-18sep/` (outside the repo, deliberately): the full Teams transcript (`FA26CAP Grainger Capstone Team - Recurring Weekly Sync.docx`), the team minutes (`FA26CAP_TeamGrainger_MeetingMinutes_W4 1.docx`) and the deck (`Ripple_Wireframe_Review_16Sep2026.pptx`). Convert them to text with pandoc / python-pptx to read them. **These files name the sponsors. Never copy a name into any file under the repo.** In anything you write for the repo, refer to them as "the engineering-manager sponsor", "the engineer sponsor", "the cybersecurity sponsor", and cite by timestamp ("18 Sep, 21:04").
7. `ripple-ui/src/model.js`, `App.tsx`, `Panels.tsx`, `Builder.tsx`, `PersonSheet.tsx`, `Notifications.tsx`, `Attention.tsx`, `Checkin.tsx`, `TimelineBoard.tsx`, `TeamMap.tsx` - the surfaces the plan will touch.

Then run `git log --oneline origin/main..HEAD` and `git status`, and confirm the branch is at `5a39ecd` with a clean tree before you write anything. If it is not, stop and tell me.

## What the sponsors said that bears on the UI (transcript, 18 Sep)

Treat these as CONFIRMED. Verify each quote against the transcript yourself before relying on it; if a timestamp is off, correct it in your plan.

- **Overall acceptance.** 9:07 "It looks great." 9:11 "It looks solid to me as well." 11:42 "it looks really good, I'm pleased with the progress." 41:49 "a very, very well thought out wireframe ... your biggest challenge is getting the data modeling correct." 43:27 "probably the most professional I've seen."
- **Stop expanding UI; model first.** 41:49-43:02. The minutes (§4, §5, §6) say the same: refine the Week 4 wireframes, simplify lower-priority details, preserve the core views.
- **Standalone, no integrations.** 13:18, 22:44. Seeded teams and people are fine (10:59).
- **Budget = hourly rate × hours, derived from inputs, never a fixed average.** 17:11 (cybersecurity sponsor), 17:15 "That's the formula", 17:37 "inputs will drive the output".
- **Budget and internal buffers are for the program/portfolio manager and leadership only.** 28:44-29:45 (engineer sponsor): teams must not see buffer periods "because that's what teams will then do"; 30:04-30:30 "budgeting ... means nothing to the engineers".
- **No universal junior-vs-senior multiplier.** 14:24, 15:36, 17:37. But 19:39: a stated assumption in the range "1.5 to 2.5x as fast" is acceptable **if it is stated and can be changed** ("those can just be changed").
- **Flag, never refuse.** 21:04 "I wouldn't think it would refuse it. I think it would flag it and let me choose what to do. My staff engineer can take on reasonably more projects than my senior, even if it looks like he's over capacity."
- **Upstream slip: differential analysis and notify the PM; do not move committed dates on their own.** 21:48.
- **ERD shape.** 23:16: project, team, personnel, manager relationships; PM creates the project and staffs teams; the team manager staffs people from their team.
- **Multi-project.** 24:01-25:58: keep external portfolio contention out, "don't consider 3 projects at the same time for the same team, at least right now"; but 34:39 "assigned to one or more projects" and 38:06-38:47 a second project inside Ripple drawing on the same team is the demo case ("they only have 20 hours to allocate"). Read the two together: one or two projects **inside Ripple**, nothing outside it.
- **Access is about editing, not seeing.** 26:55, 27:15, 28:17, 31:09 ("this is more scope to engineering managers, project managers, portfolio managers, leadership. I don't think engineers would ever use this"), 31:29 ("can they see mine? Sure").
- **Resource plan on a new project.** 32:25: the team manager enters hours per team per project ("40 hours a week for four weeks, 160 hours"); the tool may propose, the manager overrides. Our presenter told them the budget would be removed from that screen (31:36-32:00).
- **Person card: booking first.** 33:24 "If I can tell I've got someone committed for the next four weeks at 40 hours, I shouldn't staff them." 33:58: the flag is there so the manager can "override or manipulate or scenario plan".
- **Three states; allocation per project and nothing finer.** 34:39-35:09 assigned (to one or more projects at some allocation) / unassigned / PTO. 36:16-36:37 "I don't care what those hours are doing hour by hour ... 40 hours is 100% ... 20 to project A and 20 to project B ... an individual's hours allocation against the project is all that we're modeling here, nothing more." 37:09 (engineer sponsor) "The only driver for this is for the manager to know who's available. That's all. It's not reporting." 38:47-39:18: the PTO grid "looks good" but is not wanted before core functionality.
- **One resource change, one model; AI is a layer, flags are business logic.** 40:05-41:13, 42:09-42:31 "if the system's putting the flag up, that's just a business logic flag."
- **Not answered on the call:** deck questions 1 (leadership landing), 3 (chat placement), 4 (phases vs lanes), 5 (who signs which gate), 6 (table vs map; asked at 8:xx in the walkthrough, no reply), 7 (weekly summary replacing the tracker), 8 (check-in fields). These stay OPEN. Do not treat any built version of them as sponsor-approved in a repo doc; "accepted as foundation" is the honest phrase.

## What I already know is built (verify, do not trust me)

18 of 20 proposals are on the branch. P3 deferred, P5 not built. The hard stop is on no first-line surface. My reading of the screenshots and code found these gaps between the build and the 18 Sep guidance; confirm or refute each one with a file:line citation before it goes in the plan:

1. `App.tsx:1401` the Overview **Resource plan** card ($402,814 + pending decision + if approved) renders for every persona, including P2. Contradicts 30:04 and 28:44.
2. `Builder.tsx:250-311` the New-project **Resource plan** table shows the **Cost** column and the "Indicative labour, teams in so far" total to P2. Same contradiction. Hours/week for P2 is correct and must stay (32:25).
3. `Panels.tsx:1185-1244` the What-if **Resource option** shows a cost; check whether P2 can reach it.
4. `PersonSheet.tsx` gates cost to P1/P3 correctly (lines 22-23, 205, 230-232). Use it as the pattern for 1-3.
5. `model.js:1316` `COVER_FACTOR = { LEAD: 0.5, SENIOR: 0.5, MID: 0.25, JUNIOR: 0 }` is a constant. 19:39 requires stated **and configurable**. The rule text in the P12 block ("junior covering a senior: 50% of 9 working days") is good and stays.
6. `PersonSheet.tsx` "Where the hours go" lists hours **by deliverable**. 36:16 wants hours **by project**. The header badge ("0h free · 100% load") already answers 33:24 and must stay first.
7. `Panels.tsx:241-261` the over-capacity warning is amber and Save stays enabled. That is exactly 21:04. Nothing to fix; there may be room for one line naming the levers from 33:58 (reduce hours, cut to half, move the work, ask the PM).
8. The availability vocabulary on Workload and the person sheet (PTO, LEAVE, TRAINING, ONBOARDING, PARTIAL_ALLOCATION, OTHER) is the record; 34:39 describes a person in three states. Check whether the summary lines can read as one of the three states plus the split without changing the record.
9. Copy audit: any computed flag (guardrail, over-capacity, contract alert, notifications, action queue) that says "AI", "Ripple suggests" or "recommends" should say "computed" or "rule" (42:09). "Ask Ripple" and recommendation language are reserved for the unbuilt language layer.
10. `docs/ui-review/deck-status/README.md` and its 22 pictures are stale (13 of 20). Regenerating them is docs work, allowed after "go".

Also confirm, and record in the plan as "already compliant, no change": P4 (limit for P1/P3 only, confirmation not block), P1 (no hard stop on landing), P6 (no hard-stop line on the board), P20 routing rule (21:48, 28:17), P13 non-blocking (21:04), P18/P19 flow (23:16, 32:25).

## What the plan must contain

Write it as `docs/ui-review/build/s6/PLAN.md` content, shown to me in chat, not yet written to disk. Structure:

**A. Verification results.** One line per item 1-10 above: CONFIRMED / REFUTED / PARTLY, with file:line and, where useful, the persona and the click path to see it.

**B. Change list.** For every change you propose, one block with: id (`c6-01` ...), the sponsor evidence (timestamp, role), the surface and file:line, the construction you will reuse from the design-lab picks or the existing component set, what a P1, P2 and P3 user sees before and after, cost in hours, and a classification: **Touchable** (copy, gating, small component, interaction: you may build after "go") or **Structure** (adds, merges or removes a view or sheet: needs a separate yes from me per item, per CLAUDE.md S3). I expect everything here to be Touchable; if you think something needs Structure, say why.

**C. Explicit non-changes.** A list of things you considered and are not doing, each with the reason. At minimum: no new proposals; no hard stop on any first-line surface; no daily-hours entry (the deck's question 9 is answered by 19:39 and 32:25: weekly or total); no further work on the PTO grid (38:47); no "beach days" (a team idea from the walkthrough with no sponsor evidence); no per-screen AI; no blocking interrupts; no change to the frozen palette; nothing in `ripple-data-foundation-v0.2/`.

**D. Assumptions that must be recorded outside the UI.** Anything the plan turns into a configurable value (the cover factor, the 10% buffer, the demo rates) needs a line in the data package's assumption register. That register is my workstream; list what I need to add so I can do it. Do not edit it yourself.

**E. Build order and branch plan.** Follow CLAUDE.md conventions: work on `Annesh-proposed-changes-development`, one change per commit, message `c6-NN: <one-line change> (WF)`, pictures and notes under `docs/ui-review/build/s6/`, build + 11 tests + `tsc --noEmit` green after each commit. Nothing pushed, nothing to `main`. Say which changes are independent and which depend on another.

**F. Open questions for me.** Only questions whose answer changes what you build. Anything you can answer from the repo or the transcript, answer yourself and cite it.

**G. Open questions for the sponsors.** The seven unanswered deck questions plus anything the plan surfaces, phrased for the follow-up email. No names.

## Ground rules for the plan itself

- Measure, don't guess: every claim about the current build cites file:line or a screenshot path; every claim about sponsor intent cites a timestamp and a role.
- Keep CONFIRMED (transcript), MINUTES (team minutes only), TEAM DECISION (DECISIONS.md), and INFERENCE (your judgement) visibly separate.
- Same product, one thing better. If a change would not be recognisable as the same screen to someone who saw it on 18 Sep, it is a redesign and does not belong here.
- Write in plain corporate English, longer flowing sentences, no clipped one-liners, no em dashes (use a plain hyphen with spaces), and no wording that implies sponsor approval of anything they did not explicitly approve.
- When the plan is on screen, stop and wait. I will reply with picks per item ("c6-01 go, c6-04 hold, c6-06 change: ...") and only then do you leave plan mode.
