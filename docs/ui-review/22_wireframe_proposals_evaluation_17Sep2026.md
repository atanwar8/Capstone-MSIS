# Ripple — evaluation of the 16 Sep wireframe proposals

**Subject:** `Ripple_Wireframe_Review_16Sep2026.pptx` (Aryan): 12 screens, 20 proposed additions marked with dashed boxes on live screenshots, one question per screen for the sponsors, feedback due 18 Sep.
**Reviewer:** Claude Code, acting as UX designer, UX analyst and product designer, on Aneesh's request. **Date:** 17 Sep 2026.
**Status:** TEAM REVIEW. Nothing here is sponsor-approved. All data is synthetic. Sponsor quotes are referenced by meeting date only; names stay out of the repository.

**What was checked against.** The three persona documents (`02_…`, `03_…`), `DECISIONS.md` (D1–D4, S1–S4, and the 16 Sep hard-stop rule), the 15 Sep review (R-01…R-29), the changes confirmed in A/B rounds 1–5, the data bundle (`ripple.bundle.json`), and the design brief the frontend was built from: a shadcn/ui "operations dashboard with a service status board and an incident list". That brief is the spine every proposal is measured against: does it feed the status board, the incident list, or neither?

---

## 1. Verdict at a glance

Data readiness: **Exists** = the bundle already carries it · **Derivable** = computable from what exists · **Needs data** = a data-package decision (Aneesh's workstream) before it can be honest.

| # | Screen · proposal | Persona | Evidence | Data | Placement as drawn | Verdict |
|---|---|---|---|---|---|---|
| P1 | S1 · Leadership summary strip on the Overview | P3 | Strong (core question §5.4) | Derivable; "what changed" needs data | Rethink: duplicates the metric row above it; puts the hard stop on the landing view | **Build with changes**: fold into the existing four cards; no hard stop; keep the "what changed" link |
| P2 | S2 · Budget impact of each decision | P3, P1 | Strong (11 Sep) | Derivable | Move: drawn over Team readiness | **Build with changes**: inside the Resource plan card and the Inbox decision row |
| P3 | S2 · Target and hard-stop markers on Delivery pace | P1, P3 | Moderate | Exists | Rethink: the axis already ends at the target; hard stop on the landing view | **Defer**: target only, and only once the axis can extend past it |
| P4 | S3 · Launch guardrail (buffer bar) | P1 | Strong (§3.4) | Exists, incl. the 10 % buffer policy | Move: drawn on the page; belongs inside the What-if sheet | **Build with changes** |
| P5 | S3 · Ask Ripple (chat beside What-if) | P1 | Strong (4 Sep) | Needs the AI layer (Phase 4) | Right area, wrong container: a card among cards | **Design now, build in Phase 4**: a mode of the What-if sheet, answers computed and labelled |
| P6 | S4 · Target and hard-stop lines on the timeline board | P1, P3 | Moderate | Exists | Target: shipped (h17). Hard stop: against the 16 Sep rule | **Target done · hard stop don't** |
| P7 | S4 · Testing broken out by team on the board | P1 | Strong (28 Aug pain) | Exists | Rethink: popover table → expand the phase card in place | **Build with changes** |
| P8 | S5 · Sign-offs on each gate | P1 | Strong (11 Sep) | **Needs data** (no required-signer model) | Right | **Build after the data decision** |
| P9 | S6 · Team map | P3, P1 | Moderate (sponsor delight) | Exists (21–24 cross-team links) | Move: a toggle with the table, not beside it | **Build with changes** |
| P10 | S6 · Contract-change alert | P2, P1 | Strong (28 Aug; fixture built for it) | Exists (HO-0015, v1/v2) | Move: Inbox item + inline row expansion | **Build now** (it is review R-09 with a design) |
| P11 | S7 · Since last check-in | P3, P1 | Strong (§5.4; PowerPoint replacement) | Partly derivable; true deltas **need data** | Move: a check-in summary sheet, not the top of Deliverables | **Build the derivable version now; full version after the data decision** |
| P12 | S8 · Log a resource change | P2 | Strongest in the persona set (28 Aug) | Exists (availability, `CAPACITY_LOST` reason) | Move: into the update form and the team sheet | **Build with changes**: suggest the re-forecast, manager confirms |
| P13 | S8 · Over-capacity warning | P2, P1 | Strong (11 Sep "siren") | Derivable | Right, but the suggestion leans on the R-04 split | **Build with changes** |
| P14 | S9 · Availability in the grid | P2 | Strong | Exists (6 kinds present) | Right | **Build now** |
| P15 | S9 · Where the hours go (person sheet) | P2 | Strong (11 Sep) | Derivable | Right, minus the rate | **Build with changes**: no rates for P2 |
| P16 | S10 · Skill level, leave, free hours on org cards | P2 | Strong (28 Aug) | Exists | Right | **Build now** |
| P17 | S10 · Person card → offer hours / plan cover | P2 | Strong (11 Sep) | Exists (assignments) | Right (side sheet) | **Build the card now; the actions after P18** |
| P18 | S11 · Resource plan requested per team | P1, P2 | Strong (11 Sep) | Exists (allocations per project·team) | Move: chips into the node cards | **Build with changes** |
| P19 | S11 · Budget rolls up, leadership signs off | P1, P3 | Strong (11 Sep) | Exists (`budget()`, decisions inbox) | Right | **Build now** (mostly wiring) |
| P20 | S12 · Impact notifications | P2, P1, P3 | Strong (28 Aug; `ack_state` in the model) | Exists for ack/dispute; the event feed is new | Right (Inbox) | **Build with changes**: severity routing |

Count: 5 build now, 10 build with changes, 3 wait on a data decision, 1 defer, 1 don't (the hard stop on first-line surfaces, which appears inside P1, P3 and P6).

---

## 2. Cross-cutting findings

These matter more than any single proposal.

### 2.1 The hard stop is drawn on three first-line surfaces

P1 (Overview strip: "Hard-stop buffer 21 days"), P3 (Delivery pace chart: "Hard stop May 14") and P6 (timeline board: "Hard stop May 14") all put the privileged constraint on screens a sponsor sees first. Invariant I-09 permits it for P1 and P3, but Aneesh's decision of 16 Sep (recorded with h11) is explicit: the hard stop is kept "in the back pocket" and must not appear on the Launch target card, "the first thing on screen in any demo". The same reasoning covers the strip below that card, the chart under it, and the board one tab away. The persona-switcher makes every screen a P2 screen one click later. Round 2 already put the limit where a decision is made, inside the What-if sheet, amber only when a scenario breaches it. Recommendation: keep it there (P4 improves that spot), and take it off P1, P3 and P6 before the deck goes to the sponsors.

### 2.2 Several "proposed" items are already built

Rounds 1–5 (all confirmed, on `ui-improvements`, partly on `main`) shipped: the computed launch forecast on the Launch target card (h01), the target line on the timeline board (h17), computed status on both ends of every dependency (h04) and the grouped dependency table (h12), the team's owes/owed list in the team sheet (h33), the limit inside the What-if forecast card (h11), blocked-first signals (h06), and the status filter chips with counts (h07). The deck's S1 "Launch status · On track · Forecast Apr 23 = target" and S4 "Target Apr 23" line are now live. Before the deck goes out, refresh the screenshots from `ui-improvements` and move those items from dashed to solid, or the sponsors will approve work that already exists and the team loses credit for it.

### 2.3 Four proposals are designs for agreed defects, not new scope

P8 sign-offs and P10 the contract alert are review R-09 (approvals, disputes and the unagreed contract are never rendered); P4 the guardrail is R-08 (threatened gates and the hard-stop comparison in What-if); P12's structured reason is R-14 (the sponsor-described update shape). These should be presented as "how we will fix what the review found", which is stronger than "new ideas", and they should not wait for sponsor approval of the wireframe to start.

### 2.4 Three proposals need a data-package decision before they can be honest

- **P8 sign-offs:** the bundle has 50 approvals with kinds and outcomes, but no notion of which roles must sign a given gate. "QA signed, Security pending" needs a `gate_signoff` structure (gate, role, signer, state). Today only three of eleven gates have any approval record.
- **P11 since last check-in:** the bundle has one snapshot and no history. "Forecast Feb 26 → Mar 10 (+12 days)" is derivable only as forecast versus planned end; a true week-over-week delta needs stored check-in snapshots. This is the S-2 item Aneesh parked on 16 Sep for exactly this reason.
- **P20 notifications and P12 resource-change events** need an event feed. The app already keeps an activity log for user actions; extending it to system-raised events is feasible in the frontend, but the shape (who is notified, on what, with what acknowledgement) is a model decision.

Everything else is wiring over data that exists: availability kinds (PTO, LEAVE, TRAINING, ONBOARDING, PARTIAL_ALLOCATION, OTHER), skill levels (EXPERT to AWARE), consumer acknowledgement states (47 acknowledged, 3 pending, 1 disputed), handoff versions with one changed-but-unagreed contract, allocations per project and team, and the demo role rates.

### 2.5 Decision rights leak in two places

- P15 shows a team manager "Cost to Project B: 10h × $60 (junior rate)". Under `03_…` §2 the team manager decides staffing and has no budget rights; rates and cost belong to the program manager and leadership. Show hours to P2, cost to P1/P3.
- P5's chat shows "Apply" as the primary action. Applying a forecast is P1's authority (the What-if sheet already enforces it). The chat must inherit the same gate, and its options must be real scenario objects produced by the same engine, never free text.

### 2.6 Design language and the original brief

The wireframes are drawn light on white with navy filled buttons and red dashed edges. That is fine for a proposal deck, but none of it survives into the build: D1 fixes the dark theme, the palette is frozen, the primary action is white on dark, and "changed" states are amber, not red (red means blocked). Two specific mappings: the team map's dashed red edge becomes dashed amber to match "Review required"; the chat's navy "Apply" becomes the standard white primary.

Against the brief the frontend was built from, a status board plus an incident list, the proposals sort cleanly. Board: P1, P4, P6, P7, P9, P14, P16, P18. List: P2, P8, P10, P11, P13, P20. Neither: P5 (a third interaction paradigm, conversational) and P15/P17 (a person-level detail surface). The two "neither" groups are the ones that need their own container rather than a card dropped into an existing view; that is why the placement verdicts for P5, P15 and P17 say "sheet", the pattern D3 already endorsed.

### 2.7 Density on the Overview

As drawn, the Overview would gain a summary strip, a budget panel and two chart markers on top of the four metric cards, the readiness table, the action queue, the chart and the resource card. The landing view is P3's whole product; every addition competes with the answer P3 came for. The recommendation throughout is to absorb, not add: the strip into the cards, the budget panel into the Resource plan card and the Inbox, the check-in summary behind one link.

---

## 3. Screen by screen

### Screen 1 · Overview — P1 Leadership summary strip

What it does: a second row under the metrics with status vs target, hard-stop buffer, blocked/at-risk counts, labour estimate with pending decisions, and a "What changed since your last view (3)" link.

Assessment. The persona need is real: P3 opens Ripple to answer "on track or not, and why, and what changed" (§5.4). But the strip repeats what is already on screen: the Launch target card now reads "Computed forecast Apr 23 · on target" (h01); the Action queue header says "9 delivery signals"; the Resource plan card carries the labour figure. A second row of the same facts halves the space for the readiness table, which is P1's core table. And the hard-stop buffer is on the landing view (see 2.1).

Recommendation. No second strip. Put "2 blocked · 7 at risk" into the Delivery progress card's detail line; keep the labour figure where it is and add "+1 decision pending (+$7,200)" beneath it (that is P2 done right); keep the hard stop out. The one element worth its own place is "What changed since your last view": make it a link on the Overview that opens the check-in summary (P11), because that is P3's second question and nothing answers it today.

Answer to the sponsor question ("should leadership land here or on a separate read-only view?"): the same page. A separate view splits the product into two truths. The Overview should simply behave read-only for P3, which is review R-07 and must be fixed regardless.

### Screen 2 · Delivery pace and budget — P2 budget impact, P3 chart markers

P2 is a good idea in the wrong place. The wireframe covers the readiness table with a card that recomputes the labour total if a pending decision is approved ($402,814 → $410,014, +1.8 %). The number is derivable now: the decision cost already exists ($7,200 from hours × rate × weeks in the What-if sheet) and `budget()` gives the base. Put the two lines inside the Resource plan card ("Pending decisions +$7,200 · if approved $410,014") and repeat the "if approved" total on the Inbox decision row, where leadership actually approves. "Compare options" belongs in the What-if sheet, where options are made. "Send to leadership" duplicates "Request decision", which exists.

P3 adds little as drawn: the chart's x-axis ends on Apr 23, which is the target, so a target marker sits on the right edge. It becomes useful only when the axis extends past the target to show a forecast that overshoots, which is the early-warning case the chart exists for (and review R-26's overlapping lines should be fixed first). The hard-stop marker is ruled out by 2.1.

Answer to the sponsor question ("labour estimate, or planned vs approved budget?"): for this proof of concept, labour estimate plus pending decisions. Planned versus approved budget needs a budget object with an approval state in the data model; propose it as a Phase 2 model item, not a screen.

### Screen 3 · What-if — P4 Launch guardrail, P5 Ask Ripple

P4 is right and well evidenced (P1: "does the current plan still land before the hard stop with buffer intact?", §3.4). The bundle even carries a 10 % schedule-buffer policy, which the bar could show as the point where the buffer is consumed. Two changes: place it inside the What-if sheet above the impact list, P1 and P3 only, replacing the single limit line from h11 with the bar; and answer the sponsor's "prevent you from exceeding" with a confirmation, not a hard block, because relief from the hard stop is leadership's decision (§5.3) and the tool should route a request, not refuse the program manager.

P5 is the largest proposal in the deck and the sponsors asked for it directly (a mix of GUI and chat, 4 Sep). Three design points decide whether it strengthens or undermines trust:

1. Answers must be computed, not composed. "3 Search deliverables slip 7 days, launch holds at Apr 23" must come from the same `simulate` call the form uses, and the options ("add support · est. $7,200") must be real scenario objects the user can open in the form. The persona documents are precise about this: P1 must be able to tell a team-entered fact from a derived value from an AI interpretation (§3.10). Every chat answer needs a small "computed from the current plan" line and a link to the numbers.
2. Same authority gate as the form: "Apply" only for P1, "Request decision" for everyone else. The wireframe's footer says this; the buttons must enforce it.
3. Container: not a card on the page beside the sheet. Make it a mode of the What-if sheet ("Form" and "Ask" tabs) so the visualisation and the conversation share one surface and one state. A chat panel that floats over the Overview competes with the readiness table for the same eyes.

Answer to the sponsor question ("beside the what-if, or the main way to start?"): beside, as a mode. For a known change the form is faster (three fields); chat earns its place for open questions ("what if Product Data needs another week?") and for explaining a result in words. Roadmap-wise this is the November item; design it now so the form and the engine are built to serve it.

### Screen 4 · Timeline — P6 deadline lines, P7 testing by team

P6: the target line shipped on 17 Sep (h17) and should be shown as built. The hard-stop line: see 2.1; the board is one tab from the landing view and a routine demo surface.

P7 addresses a pain the sponsors stated twice: testing appears as one bar, so the late team hides. The data is there: the integration phase contains one test-exit deliverable per team (T3 to T7) plus the security and resilience checks. The wireframe shows a popover table; the better construction is to expand the phase card in place into one lane per team, keeping the board's own grammar (cards with windows and status). The phase detail list under the board already lists the phase's deliverables, so half the work exists.

Answer to the sponsor question ("open on phases or team lanes?"): phases, with the current phase auto-expanded. Ten cards are readable; forty lanes are not (Miller), and the point of the board is the shape of the launch, not the roster.

### Screen 5 · Checkpoints — P8 sign-offs on each gate

Right idea, right placement (a chip on the card, expanding to the list), wrong data assumption. The bundle's approvals have a kind and an outcome but no signer role, and no gate declares which roles it needs. Without that, "QA signed, Security pending" is invented. This needs a `gate_signoff` structure in the data package (gate, required role, signer, state, date). One more point: the wireframe lists "Reliability · contract v2" as a third sign-off. That is a handoff problem, not an approval; mixing the two in one list will confuse the reader. Show the changed contract as a "Blocked by" line under the sign-offs.

Answer to the sponsor question ("QA and Security everywhere, or per gate?"): make it per gate and make it data. Sensible defaults for the demo: QA and Security on the build and release gates, the domain owner (product data, content, pricing) on the readiness gates. The sponsors' 11 Sep remark ("almost every team… will need QA sign-off and security, even if it's just pipeline verification") suggests the rule is nearly universal but not quite.

### Screen 6 · Dependencies — P9 team map, P10 contract-change alert

P9. The sponsors praised the "orb with arrows", so the map has narrative value, and a hub-and-spoke picture of fourteen teams does show at a glance who everyone depends on (Product Data and Product Category are the hubs). It is not a working surface: 41 links are not legible as lines, and the grouped table (h12) with status on both ends (h04) already answers "who waits on whom, and is it late?". Build it as a toggle ("Table · Map") with the table as default, and let a click on a node filter the table to that team. Line weight by handoff count is good; the dashed edge for a changed contract should be amber, not red. The charter asks for "dependency and blocker views", not a graph (D4 note in R-12), so this is a presentation choice, not a requirement.

Answer to the sponsor question ("table, map, or both side by side?"): both, toggled. At 1,440 px the two cannot share a row legibly.

P10 is the strongest "build now" in the deck. The fixture was designed to expose exactly this case (HO-0015: a contract changed to version 2 without the receiver re-agreeing), the review lists its absence as R-09, and the bundle carries both versions, the disputing consumer and the blocked deliverable. The alert's content is right: what changed, who has not re-agreed, what it blocks, compare v1 and v2. Placement: it belongs in the Inbox's "Needs attention" list as a typed item (contract, dispute, approval, gate), and as an inline expansion of the "Review required" row in the Dependencies table. In a frontend-only build, "Notify" writes an impact notification (P20) and an activity entry; that is enough to demonstrate the loop.

### Screen 7 · Deliverables — P11 since last check-in

This is the single most persuasive idea in the deck for the sponsors' stated goal of replacing PowerPoint: a list of what moved since the last check-in with "Copy as check-in summary". It answers P3's second question (§5.4) and gives P1 the agenda the check-in workflow describes (`03_…` §5.2: the agenda is what changed, not a walk of every line).

Two cautions. First, the data: the bundle has one snapshot and no history, so the honest version today is "changes versus plan, updated since <date>", built from `latest_update.as_of`, forecast versus planned end, and the structured reason codes that already exist (`DEPENDENCY_LATE`, `CAPACITY_LOST`, `ESTIMATE_REVISED`, `EXTERNAL_INPUT_LATE`). A true "Feb 26 → Mar 10" delta needs stored check-in snapshots, which is Aneesh's S-2 decision. Second, placement: the wireframe pins it above the Deliverables table. It serves P3 from the Overview and P1 from Deliverables, so make it a sheet ("Check-in summary") with a check-in date picker, opened from a link in both places. That also gives "Copy as check-in summary" a natural home.

Answer to the sponsor question ("would a weekly summary replace the tracker?"): yes, provided reasons stay structured (they are) and the summary can be copied out. That is the replacement moment.

### Screen 8 · Deliverable detail — P12 log a resource change, P13 over-capacity warning

P12 has the best evidence of any proposal: the resource-change event (a senior on PTO, a junior backfill, plus two weeks) is the sponsors' own worked example, and the personas make it the P2 event that must reach the dependent manager and the program manager. The data supports it: availability records with reasons, and the `CAPACITY_LOST` reason code on updates. One correction: the wireframe computes "Forecast Mar 10 → Mar 24 (+2 weeks, adjusted for seniority)". That is a model assumption, not a fact, and the team manager owns the forecast (§4.3). Present the re-forecast as a suggestion with its rule shown ("junior backfill: +2 weeks, assumption"), and let the manager confirm or edit before it saves. Placement: inside the deliverable sheet's update form ("Reason: capacity lost → log the change") and in the team sheet's capacity card, not a card floating on the page. Notifications go through P20.

P13 is the sponsors' "siren" and the data is there (`capacity()`). It fires when a request would exceed 100 %, so it depends on P18's request flow. Placement is right (the team sheet's allocation card, and the builder when a plan is requested). One flag: the wireframe's suggestion "Platform (same manager) has 40h free" comes from the fourteen-team split, where two functional teams share a manager by an alternating rule (review R-04). Until that split is a deliberate record in the data package, suppress cross-team suggestions or they will point at an artefact.

Answer to the sponsor question ("is N of M · forecast · update enough?"): add the structured reason (it exists in the data and is R-14's fix) and, optionally, a confidence flag. Blocker owner is already captured on the impediment record.

### Screen 9 · Workload — P14 availability in the grid, P15 where the hours go

P14 is the cheapest, highest-value item in the deck. Six availability kinds are already in the bundle and the grid shows them as a silent "0h". Label the cells (PTO, Training, Onboarding 50 %, Part-time 50 %, Leave) and the "Off" cells stop looking like data errors. It also fixes the opacity-only "Off" styling the review flagged under R-06. Build it.

P15 is a good P2 surface: a person's week split by deliverable and project, free hours, and a what-if on moving hours. The assignments table already links resources to commitments, so the split is derivable. Two changes: make it a side sheet opened from the person's row (the pattern D3 endorsed), and remove the rate and cost line for P2 (see 2.5). The what-if on moving hours should produce an offer for the program manager, not a direct reassignment, because cross-project allocation is P1's call.

Answer to the sponsor question ("hours per day or per week, and is 8h the default?"): enter per week, display per day. Managers think in weekly capacity (the personas say "20 hours a week for this project"); the daily grid is a view. 8 h is the right default with the per-person fraction from the availability record applied on top, which the data already supports.

### Screen 10 · Teams and people — P16 skill level, leave, free hours; P17 person card

P16: build it. Skill levels (EXPERT, PROFICIENT, WORKING, AWARE), leave records and computed free hours all exist; one chip line per org-chart card is the right amount. Watch the 375 px layout, where the org chart is already cramped, and hide the chips there.

P17: the read side (skills, availability, this week's load, projects) is the same data and can be built now as a side sheet from the org-chart node. The two actions need P18's flow: "Offer hours to a project" writes an assignment and notifies the program manager; "Plan cover for leave" is a small workflow (pick a person, pick dates). Keep both as offers to P1, not silent reassignments.

Answer to the sponsor question ("skills, availability, or current load first?"): availability first (free hours this week and upcoming leave), then skills, then load. The question that opens a person card is "can I move this person", and availability answers it fastest.

### Screen 11 · New project — P18 resource plan per team, P19 budget roll-up and sign-off

Both are mostly wiring. Allocations per project and team already exist and are entered by the team manager in the team sheet; `budget()` already computes a new project's cost from allocations × $90 × weeks; the decisions inbox already has Approve/Decline for leadership. P18 needs a "requested / in" state on the allocation and a request action for the program manager. The chips floating above the nodes will clutter the canvas; put the plan state inside each node card, where "1 upstream · 1 downstream" already sits. The Resource plans panel on the right is fine.

Answer to the sponsor question ("roll up automatically, or PM sets it for leadership?"): roll up automatically from the team managers' plans, let the program manager adjust with a recorded note, and send that to leadership. That is the 11 Sep flow the sponsors described, and the provenance note keeps I-13's spirit: the number traces to inputs.

### Screen 12 · Inbox and roles — P20 impact notifications

Right idea, right home. The data model already has consumer acknowledgement states, including three pending and one disputed in the fixture, so "Acknowledge / Dispute" writes to a field that exists. What is new is the event: something has to raise "Product Data's forecast moved Mar 10 → Mar 17; 3 of your deliverables move +7 days" when an update, a scenario apply, a resource change or a contract change lands. In the frontend build, generate those events from the actions that exist and store them with the activity log; the routing rule is the design decision.

Answer to the sponsor question ("only affected managers, or the PM on every change?"): affected managers always; the program manager when a gate, the target or the buffer moves, or when a dispute is raised; leadership only for decisions. A program manager notified on every change stops reading notifications by the second week (Hick's law applied to attention). Show the routing rule in the notification itself ("sent to both managers and the PM because a gate moved") so the rule is visible, which is the trust need in §3.10.

---

## 4. Build order, after the sponsors reply

**Tier 1 — data exists, fixes a review finding or answers a core question, under a day each.**
P14 availability in the grid · P10 contract-change alert (R-09) · P16 card chips · P19 budget roll-up wiring · P18 plan state on nodes · P20 notifications in the Inbox with the routing rule · P4 guardrail bar inside What-if (R-08) · P2 budget lines in the Resource plan card and decision row.

**Tier 2 — needs a data-package decision from Aneesh first.**
P8 gate sign-offs (required-signer structure) · P11 check-in snapshots (S-2) · P12 re-forecast rule for a resource change (assumption to record) · P13 cross-team suggestions (R-04 split).

**Tier 3 — design decisions or later phases.**
P7 team lanes on the board · P9 team map toggle · P15 and P17 person sheet · P1 folded into the cards · P5 Ask Ripple (Phase 4, design the sheet mode now).

**Don't, as drawn.** The hard stop on the Overview strip, the Delivery pace chart and the timeline board. It stays in the What-if sheet.

---

## 5. Notes on the deck itself

- Refresh the screenshots from `ui-improvements` and mark h01, h04, h07, h11, h12, h17 and h33 as built. Otherwise the sponsors approve proposals that already exist.
- Tag each proposal with its data status (exists · derivable · needs decision) so the sponsors can see cost alongside value; three of the twenty need their input on the model, not the screen.
- The solid/dashed convention is clear. Consider one line per proposal saying where it lives after the build ("inside the What-if sheet", "in the Inbox"), because several are drawn floating on a page they will not occupy.
- Sponsor names in the deck are fine for the deck; they must not enter the repository (CLAUDE.md). This document cites meeting dates only.
- The light-on-white wireframe style is right for a proposal; every built element follows D1 (dark), the frozen palette, white primary actions and amber for "changed".
