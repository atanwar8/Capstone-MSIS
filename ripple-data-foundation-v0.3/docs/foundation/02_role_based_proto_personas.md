# 02_ROLE_BASED_PROTO_PERSONAS — Ripple Data Foundation, Stage 1

**Document:** `02_role_based_proto_personas.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Phase:** Data Foundation · **Stage:** 1 — Role-based persona and decision model
**Chat of record:** 30B — Role-Based Proto-Personas
**Approval state:** TEAM DRAFT for Gate 1 review. **Not sponsor-approved.** Every element not tagged CONFIRMED SPONSOR GUIDANCE is a team construction awaiting validation.
**Companion file:** `03_decision_rights_and_information_flows.md` (matrices, flows, check-in workflow, v1 persona recommendation, sponsor questions, Gate 1 checklist).

---

## 0. Preflight

### 0.1 Controlling decisions inherited (not re-derived here)

| Decision | Label | Source |
|---|---|---|
| Domain initiative = **product-family / product-line launch onto an established e-commerce channel**; not a software feature launch; approx. 8–10 internal teams | TEAM DECISION (Gate 0, 9 Sep 2026) | `00_phase_scope_and_decisions.md` §2 |
| No sponsor response has changed the launch interpretation | CONFIRMED absence | `03_INGESTION_AUDIT.md` §"missing" lists no sponsor communication of any kind; none found in Project Knowledge as of 9 Sep 2026 |
| Unit of coordination = **team commitment**, above tasks/tickets/test cases | CONFIRMED SPONSOR GUIDANCE | Transcript Pt2 23:41–24:41 (the engineer sponsor); 39:53 (the engineer sponsor) |
| Access model is the team's to decide and defend | CONFIRMED SPONSOR GUIDANCE | Transcript Pt2 30:22–31:00 (the engineer sponsor); Charter v2.0 stakeholder map ("Team Grainger … owns the … access model") |
| Build against **role-based** personas, not named employees | CONFIRMED SPONSOR GUIDANCE | Sep 4 minutes §"Ways of working, personas"; `transcript-grainger-2.docx` (the cybersecurity and engineering-manager sponsors persona list) |

### 0.2 Evidence used, by authority tier

| Tier | Source | How used |
|---|---|---|
| Raw sponsor transcript | `FA26CAP_TeamGrainger_Meeting_Transcribed-Part_2.docx` (28 Aug, timestamped) | Primary evidence; quoted by timestamp and speaker |
| Raw sponsor transcript | `transcript-grainger-2.docx` (4 Sep; **no timestamps, no speaker labels** in the file) | Primary evidence; cited by passage. Speaker attribution is INFERENCE from context and from the Sep 4 minutes |
| Team-issued minutes | `20260828_Grainger_Capstone_Kickoff_Meeting_Minutes_1.docx`; `FA26CAP_Grainger_Weekly_Sync_Meeting_Minutes_2026-09-04.docx` | Corroboration only; **no evidence of sponsor confirmation of either** |
| Original ask | `MSIS_Fall_2026_Capstone_Case__1_.docx` | Grainger's original framing of the user ("project managers", "leadership") |
| Project control (PROPOSED) | `FA26CAP_Grainger_ProjectCharter.docx` v2.0; `FA26CAP_Grainger_RAIDLog.xlsx` | N1 persona constraint; stakeholder decision rights for the engagement; open dependencies D2/D3 |
| External research | Northeastern / TechTarget / Planview (PMI-derived role definitions); NN/g persona types; Bain RAPID | Generic role and decision-rights vocabulary only. **Never evidence of Grainger practice** |

### 0.3 A conflict preserved, not reconciled

**Whose pain point is testing?** Both minutes documents attribute "security issues" to the cybersecurity sponsor. The transcript records the engineering-manager sponsor saying "Security causes me problems" (Pt2 39:45) and **The cybersecurity sponsor** saying "for me it's testing" (Pt2 39:47). The transcript controls. Consequence for personas: testing visibility (the engineer sponsor, Pt2 39:53) is a cross-cutting program-manager pain, and security sign-off is a gate-approver concern raised by an *engineering* manager, not only by the security sponsor. **OPEN** — owner Aryan, next sync (carried from `00_phase_scope_and_decisions.md` §8).

### 0.4 A second tension the persona work must not paper over

The engineering-manager sponsor's only description of a "product launch or feature launch on grainger.com" is **technology-shaped**: "6 to 10 teams interacting with each other, calling each other" across page content, header/footer, CDN, services and the monolith (Pt2 37:07). Gate 0 chose a *product-family* launch whose complexity comes from *readiness domains*. Both are live. The personas below are written to be valid under either reading; where a persona attribute depends on the reading, it is flagged. This is the "delivery-shaped vs product-readiness weighting" open decision carried to Gate 2.

---

## 1. Vocabulary the rest of this document depends on

These five terms are kept distinct throughout, per Phase Brief §7.1. Collapsing them is the most common way a persona set silently becomes a data model.

| Term | Definition (for Ripple) | Example in the synthetic launch |
|---|---|---|
| **Application persona** | A type of *user of Ripple*, defined by the decisions they make in it, the data they enter/own/approve, and their cadence of use | "Team Manager" |
| **Project role** | A responsibility *within the launch*, held by a person; may or may not use Ripple | "Cutover lead" (Pt2 3:59), "gate approver", "launch scope owner" |
| **Functional team** | An organisational unit that *owns commitments* | "Search & Merchandising" (illustrative; Stage 2 decides) |
| **Resource** | An individual or capacity unit assigned to work, with attributes (seniority, availability, familiarity) | "one senior engineer on PTO weeks 6–7" (Pt2 29:25) |
| **Stakeholder** | Anyone affected by, or governing, the launch, whether or not they use Ripple | Senior leadership that "knows" the hard stop |

**Rule adopted:** a persona is only distinct if at least one of *decision rights, information needs, cadence, or data ownership* differs materially. The eight-to-ten synthetic teams generate **one** application persona (Team Manager), instantiated 8–10 times, not eight-to-ten personas.

---

## 2. Evaluation of the four starting-hypothesis groups

The Phase Brief instructs that the four candidate groups not be accepted automatically. Result of the comparison against evidence:

| Candidate group | Sponsor evidence for a distinct role | Distinctness test result | Disposition |
|---|---|---|---|
| Portfolio **or** Program Manager | "portfolio managers" named in the 4 Sep persona list; hard stop assigned to "portfolio managers and the overall project managers" (the engineer sponsor, 4 Sep); the "program manager" runs check-ins and holds the trackers (the engineering-manager sponsor, Pt2 14:29ff) | Portfolio-level decisions (which launches, cross-launch prioritisation, capacity across programs) **do not exist in a one-launch fixture**. Program-level decisions (cross-team cadence, escalation, hard stop, scenario authority) do | **Split conceptually; instantiate one.** Persona **P1 Program Manager (Launch Coordinator)** holds the privileged tier. *Portfolio Manager* is recorded as a **reserved persona / stakeholder role** with a defined extension seam (multi-launch). — TEAM PROPOSAL |
| Project or Product-Launch Manager | "project manager", "PMs", "project planning team", "cutover lead" (the engineer sponsor, Pt2 3:59); case says "project managers"; "product or project manager … those types of people are using it" (the engineering-manager sponsor, Pt2 26:03) | In a single-launch fixture the *project manager* and the *program manager* are separated only by whether more than one project exists. Their decision rights over **this** launch's plan, dates, gates and commitments are the same set | **Merged into P1 for v1**, with the merge recorded as an assumption. The distinction is preserved as a *project role* attribute (see §6 list of differences) so a two-tier hierarchy can be reinstated without schema change |
| Functional / Team Manager | Strongest evidence of any persona: enters resourcing assumptions, seniority, timelines, dependencies (the engineering-manager sponsor, Pt2 32:56); reports commitment status "15 of 20 … by this date … plus blocker" (the engineer sponsor, Pt2 24:00); PTO/junior-substitution event (the engineering-manager sponsor, Pt2 29:25); decides engineer allocation from a scope section and LOE (the engineer sponsor, Pt2 3:59) | Distinct on all four tests | **P2 Team Manager**. Engineering, security, business-systems, pricing, content, inventory, analytics managers are **specialisations by team**, not personas. One specialisation carries an extra *project role*: **gate approver** (see P2 §"Authority") |
| Executive Sponsor / Leadership Consumer | "senior leadership … would just get a high level status dashboard derived from the core input data … 10 weeks … 15 weeks, it defaults to red" (the engineering-manager sponsor, Pt2 32:56); leadership is the *source* of the hard stop that the program manager keeps "in their back pocket" (the engineer sponsor, 4 Sep) | Distinct on information needs and cadence; **no data entry**; but holds a real off-system decision (the hard stop) | **P3 Leadership Consumer**. Read-only in Ripple. Their one decision (hard stop) enters Ripple through P1 |
| *(not in hypothesis)* Product Manager | Named in the 4 Sep persona list (the cybersecurity and engineering-manager sponsors); "product or project manager" (the engineering-manager sponsor, Pt2 26:03) | Under a product-family launch the product manager plausibly **owns the launch scope and the readiness requirements** — a data-ownership difference. Under the engineering-manager sponsor's delivery-shaped reading the product manager is a scope stakeholder with no Ripple decisions | **Not a v1 application persona. Modeled as a project role: "Launch Scope Owner"**, with Approve rights on Launch Scope and Product-Readiness Requirements, entered into Ripple by P1. Reversal condition stated in §7 |
| *(not in hypothesis)* Individual engineer | The engineer sponsor offered "every single engineer" as one access option (Pt2 30:22) | Below commitment level by the granularity rule | **Excluded from v1.** A *resource*, not a persona |
| *(not in hypothesis)* Project planning team / cutover lead / PMO analyst | The engineer sponsor, Pt2 3:59 | Same decision rights as P1 or none | **Project roles** that may be assigned to P1 users; not personas |

---

## 3. Persona P1 — Program Manager (Launch Coordinator)

**Scope.** Owns the cross-team plan for one launch: the commitment network, milestones and gates, the communicated target date, the privileged internal hard stop, the check-in cadence, escalation, and (in later phases) scenario authority. In v1 the role also carries the project-manager and launch-manager responsibilities for the single modeled launch.

### 3.1 Evidence and confidence

| Claim | Label | Locator |
|---|---|---|
| Runs check-ins from spreadsheets/PowerPoint trackers "dropped by vibes"; green light "never goes red" | CONFIRMED SPONSOR GUIDANCE | Pt2 14:29–16:xx, the engineering-manager sponsor |
| Primary interactor: enters/updates assumptions, resource plans, timelines, dependencies (shared with P2) | CONFIRMED | Pt2 32:56, the engineering-manager sponsor |
| Chases every team on "why is testing not completed" because testing is one line on the plan | CONFIRMED | Pt2 39:53, the engineer sponsor |
| Asks team managers "what's it going to take… how long is it going to be now", not root cause | CONFIRMED | Pt2 39:53, the engineer sponsor |
| Holds a privileged hard stop distinct from the advertised target date; sourced from senior leadership | CONFIRMED (attributed to "portfolio managers and the overall project managers") | `transcript-grainger-2.docx`, the engineer sponsor's hard-stop passage; Sep 4 minutes §"Schedule guardrails" |
| Must use Ripple with no install and no command line | CONFIRMED | Pt2 26:03, the engineering-manager sponsor; Charter v2.0 N1 (Must) |
| Initiates a launch by supplying "a project prompt … a sample timeline" as starting input | CONFIRMED that the team defines the input; the role that supplies it is INFERENCE | `transcript-grainger-2.docx`, starting-inputs passage |
| Is one person for both program and project management in the fixture | TEAM PROPOSAL / ASSUMPTION | §2 above |

**Confidence: HIGH** that the role exists and holds the check-in and hard-stop authority. **MEDIUM** on the program/project merge. **LOW** on whether Grainger separates portfolio from program (no sponsor statement either way beyond the 4 Sep list).

### 3.2 Goals and desired outcomes
- One credible, current picture of every team's commitment state without re-collecting it by hand.
- Know, *before* the meeting, which team's slip changes the launch date or breaches a gate.
- Keep the plan in "standard flowing cadence with no team blocked, no sequencing flipped, and a planned buffer" (the engineer sponsor, Pt2 18:04).
- Never let the advertised date drift silently past the hard stop through accumulated two-day slips (the engineer sponsor, 4 Sep).

### 3.3 Decisions this role makes (inside the launch)
- Sets and revises the launch plan: phases, milestones, gates, planned windows for commitments.
- Sets the communicated target date; records the hard stop; decides who may see the hard stop (**OPEN** — see §7 Q4).
- Accepts or challenges a team's commitment date and its acceptance conditions.
- Confirms cross-team dependencies once both teams have declared them.
- Declares on-track / off-track at the launch and gate level; decides escalation.
- Approves re-baselining of the plan (future: selects a scenario) — deferred logic, but the *authority* is modeled now.

### 3.4 Questions this role must answer
- Which commitments are late, by how much, and which milestone/gate does that move?
- Which team is the one holding up "testing" (or any shared phase)?
- What did each team owe after the last check-in, and is it done?
- Does the current plan still land before the hard stop with buffer intact?
- Which teams are blocked, on whom, since when?

### 3.5 Current workflow and pain points (sponsor-described, pre-Ripple)
- Receives scope from the initiative; notifies team managers of their section, expected timeline, and headcount or level of effort (the engineer sponsor, Pt2 3:59).
- Builds Excel/PowerPoint trackers from "tribal knowledge of how these projects usually go" (the engineer sponsor, Pt2 22:36).
- In check-ins, walks the tracker; blockers are "noted in the spreadsheet and then somehow … referenced back into the timeline" afterwards, by hand (the engineer sponsor, Pt2 24:00).
- Pain: dependencies that surface months in; no view of ripple effects; status that cannot go red; chasing teams individually.

### 3.6 Triggers and frequency of use
- **Scheduled:** every check-in — at least biweekly, sometimes weekly, monthly at most (the engineering-manager sponsor, Pt2 14:29ff).
- **Event-driven:** any team-manager update that changes a date, resource or dependency (the engineering-manager sponsor, Pt2 29:25); any escalation.
- **Initiation:** once per launch, to load the starting inputs.

### 3.7 Data entered, consumed, owned, approved

| Enters | Consumes | Owns / stewards | Approves |
|---|---|---|---|
| Launch initiative record; phases; milestones; gates; target date; hard stop; commitment *placeholders* and planned windows; escalation records; launch-level status | Every team's commitment state, progress, blockers, declared dependencies, capacity statements; derived roll-ups (future) | Launch plan; milestone and gate definitions; target date; hard stop; dependency register (as steward, not declarer); status history at launch level | Commitment dates/acceptance conditions (as counter-party to the owning team); confirmed dependencies; gate outcomes (unless a gate approver role holds Agree); plan re-baselines |

### 3.8 Authority
| Object | Authority | Evidence / label |
|---|---|---|
| Launch scope | **Does not own.** Enters it on behalf of the Launch Scope Owner project role | TEAM PROPOSAL |
| Target date | Decides and communicates | The engineer sponsor, 4 Sep — CONFIRMED that the "advertised" date exists |
| Hard stop | Records; privileged holder; **does not originate** (leadership does) | The engineer sponsor, 4 Sep — CONFIRMED |
| Gates | Convenes; declares outcome; may share Agree with gate approvers | INFERENCE |
| Commitments | Accepts; cannot set a team's date unilaterally | INFERENCE from Pt2 3:59 (team decides allocation) and 39:53 |
| Dependencies | Confirms; stewards the register | INFERENCE |
| Approvals | Requests and records | INFERENCE |
| Status | Declares launch/gate status; team status is derived from team input | The engineering-manager sponsor, Pt2 32:56 (derived executive status) — CONFIRMED for the derivation principle |

### 3.9 Collaboration and handoffs
- **To P2:** scope section, planned window, expected LOE/headcount at initiation; questions at check-ins ("what will it take, how long now").
- **From P2:** commitment acceptance, progress, blockers, dependency declarations, resource-change events.
- **To P3:** derived launch status; escalations that need a leadership decision (e.g., hard-stop relief).
- **From P3:** the hard stop and any change to it; priority calls.
- **With gate approvers (project role, usually a P2 user):** gate evidence in, sign-off out.

### 3.10 Trust and explainability needs
- Must be able to see *why* a date moved (which input, entered by whom, when) — otherwise Ripple becomes a new "vibes" tracker. This is the reason provenance and status history are core-now, not later (Phase Brief §7.6).
- Must be able to distinguish a team-entered fact from a derived value and, later, from an AI interpretation.
- Will not trust a plan that has no buffer or has QA shorter than development (the engineer sponsor, Pt2 18:04).

### 3.11 Expected level of detail
Commitment and milestone level. Explicitly *not* technical root cause (the engineer sponsor, Pt2 39:53).

### 3.12 Access / permission needs
- Read everything in the launch; write plan-level objects; write on behalf of a team only with provenance recorded ("entered by P1 on behalf of team X").
- **Privileged:** the hard stop and any leadership-only constraint (the engineer sponsor, 4 Sep). Whether P2 users can *see* it is OPEN (§7 Q4).
- No installation; browser-grade usability (N1).

### 3.13 Failure consequences
- Launch date drifts past the hard stop unnoticed; leadership learns late.
- A team is blocked because a dependency was declared to the tracker but never to the dependent team.
- Program manager spends the check-in collecting status instead of deciding.

### 3.14 Assumptions for sponsor validation
- A1.1 One person holds program- and project-manager authority for one launch of this size.
- A1.2 The program manager records the hard stop in the tool rather than keeping it entirely off-system.
- A1.3 The program manager accepts commitments but does not set a team's dates unilaterally.
- A1.4 The program manager, not the product manager, is the one who initialises a launch in Ripple.
- A1.5 A portfolio manager, if one exists, would not interact with a single launch at commitment level.

---

## 4. Persona P2 — Team Manager (Functional / Capability Manager)

**Scope.** Manages one functional team that owns commitments in the launch. Instantiated once per synthetic team (8–10). Engineering, security, business-systems, pricing, content, inventory, search, platform, QA, reliability and analytics managers are *specialisations of this persona by team capability*, with identical Ripple decision rights except where a project role adds gate-approval authority.

### 4.1 Evidence and confidence

| Claim | Label | Locator |
|---|---|---|
| Receives scope section, timeline, headcount or LOE; decides "2, maybe 3, maybe 4 engineers" on judgement | CONFIRMED | Pt2 3:59, the engineer sponsor |
| Enters resource plans, timelines, seniority ("how long they think it will take, which is a function of seniority or knowledge of the domain"), dependencies ("if I require the cybersecurity sponsor's team I have to put that in") | CONFIRMED | Pt2 32:56, the engineering-manager sponsor |
| Reports at commitment level: "of my 20 test cases we're done with 15, we'll be done by this date" + blocker; that entry dictates the green light | CONFIRMED | Pt2 24:00, the engineer sponsor |
| Records a resource event (senior on PTO, junior substitute, +2 weeks) that must surface to the dependent team manager, to self, and to the program manager, and must update the data | CONFIRMED | Pt2 29:25, the engineering-manager sponsor |
| Gets asked in kickoffs to do work whose relevance to their system is unclear; downstream understanding arrives later | CONFIRMED | Pt2 44:16, the engineer sponsor |
| Communication gap: teams do not tell each other how long work will take | CONFIRMED | Pt2 39:53, the engineer sponsor |
| Specialisations named by sponsors: engineering, security, business systems managers | CONFIRMED as *named*; that they share one persona is TEAM PROPOSAL | 4 Sep persona list |

**Confidence: HIGH.** This is the best-evidenced persona and the primary source of entered data.

### 4.2 Goals and desired outcomes
- Commit to what the team can actually deliver, with the people it actually has.
- Know early what other teams owe this team, and when.
- Be able to say "I'm causing a problem here" once and have it reach everyone who needs it (the engineering-manager sponsor, Pt2 29:25) — instead of repeating it in every check-in.
- Not be chased for a shared phase (e.g., testing) that the team finished weeks ago (the engineer sponsor, Pt2 39:53).

### 4.3 Decisions this role makes
- Whether to accept a commitment as scoped and windowed, or counter-propose a date/LOE.
- Staffing: how many, which seniority, when (the engineer sponsor, Pt2 3:59).
- Declaring a dependency on another team's commitment (outgoing need) and acknowledging one owed to another team.
- Reporting the team's progress measure, forecast completion date and blockers — the entry that drives status.
- Whether an issue is a blocker (stops the commitment) or a risk (may).
- *(If also a gate approver — project role)* whether gate evidence meets the readiness requirement the team is responsible for.

### 4.4 Questions this role must answer
- What is my team committed to in this launch, by when, for whom?
- What am I waiting on, from whom, and has it slipped?
- If I lose a senior resource for two weeks, whom does that hurt downstream?
- What did I owe after the last check-in?
- Is my capacity statement still true?

### 4.5 Current workflow and pain points (sponsor-described)
- Notified by the project/planning team of a section, timeline and headcount or LOE; allocates engineers from judgement (Pt2 3:59).
- In check-ins, states completion count, forecast date, blocker; program manager writes it into the spreadsheet (Pt2 24:00).
- Pain: told about dependencies late; no visibility that another team's estimate changed; blamed collectively for a shared phase; kickoffs with unclear relevance.

### 4.6 Triggers and frequency of use
- **Scheduled:** before/at each check-in to update commitment state.
- **Event-driven:** a resource change (PTO, substitution, seniority change); discovering a new dependency; a blocker appearing or clearing; receiving a notification that an upstream commitment moved (future).
- **Initiation:** when assigned a scope section — accept/counter-propose.

### 4.7 Data entered, consumed, owned, approved

| Enters | Consumes | Owns / stewards | Approves |
|---|---|---|---|
| Commitment acceptance and counter-proposals; acceptance conditions from the team side; team capacity/availability statements; resource assignments and seniority; progress measure; forecast completion; blockers; risks; outgoing dependency declarations; acknowledgements of incoming dependencies; handoff / interface-contract terms the team offers | Own commitments; upstream commitment state; notifications of upstream change (future); the launch plan and target date; gate requirements the team must meet | The team record; the team's commitments (one owning team per commitment — invariant); the team's resource and calendar records; the team's progress and blocker history | Commitment acceptance on the team side; *(as gate approver only)* readiness sign-off for the requirement assigned to the team |

### 4.8 Authority
| Object | Authority | Label |
|---|---|---|
| Launch scope | None; consulted | INFERENCE |
| Target date / hard stop | None; **visibility of hard stop OPEN** | The engineer sponsor, 4 Sep implies hard stop is *not* advertised to teams — CONFIRMED that it is withheld in current practice |
| Gates | Provides evidence; Agree/veto only if gate approver | TEAM PROPOSAL |
| Commitments (own team) | Accepts, forecasts, reports, declares blockers | CONFIRMED (Pt2 24:00, 32:56) |
| Commitments (other teams) | None; declares dependency on them | INFERENCE |
| Dependencies | Declares outgoing; acknowledges incoming | INFERENCE consistent with Pt2 32:56 |
| Status | Team-level status is *derived from* the team's entry, not chosen from a colour list | CONFIRMED principle (Pt2 24:00; Charter v2.0 "status that cannot be curated") |

### 4.9 Collaboration and handoffs
- **With P1:** accept scope; report; escalate blockers the team cannot clear.
- **With other P2:** declare needs; agree interface/handoff terms (the engineering-manager sponsor's data-contract pain, Pt2 37:07); acknowledge what is owed.
- **To P3:** none directly; visible only through derived roll-ups.
- **With own team (resources):** off-system in v1.

### 4.10 Trust and explainability needs
- Must see that a date change attributed to the team traces to the team's own entry, not to a program-manager edit.
- Must be able to record *why* a forecast moved (resource event, blocker, dependency) in structured form, not free text, so the reason survives into the check-in.
- Needs assurance that entering bad news is safe and visible rather than buried — the cultural pain behind "everything is green."

### 4.11 Expected level of detail
One record per commitment; a progress measure and a date; a blocker if any. Never per-test-case or per-ticket (the engineer sponsor, Pt2 23:41).

### 4.12 Access / permission needs
- Write: own team's commitments, resources, progress, blockers, dependency declarations.
- Read: the launch plan, milestones, gates, target date; other teams' commitment *state* where a dependency exists (minimum) or launch-wide (**OPEN** — §7 Q5).
- No install / CLI (same constraint as P1, by extension — INFERENCE).

### 4.13 Failure consequences
- A resource change is known to the team but not to its consumers → downstream teams plan against a stale date.
- Blocker recorded as prose and lost → the same problem is re-raised at three consecutive check-ins.
- Over-commitment relative to capacity → the launch's buffer is consumed by one team.

### 4.14 Assumptions for sponsor validation
- A2.1 One persona with team-specific specialisations is adequate; no functional manager has *different* Ripple decision rights except gate approvers.
- A2.2 Team managers, not individual engineers, are the only entry point for team data.
- A2.3 Team managers can see other teams' commitment state at least where a dependency exists.
- A2.4 Security (and possibly QA/release, reliability) managers additionally act as gate approvers for their readiness domain.
- A2.5 A team manager's progress measure is a count-plus-date pair (per the engineer sponsor's example), not a percentage or a colour.

---

## 5. Persona P3 — Leadership Consumer (Executive Sponsor / Senior Leadership)

**Scope.** Consumes derived launch health; originates the hard-stop constraint; makes priority and relief decisions off-system that P1 records. Does not edit.

### 5.1 Evidence and confidence

| Claim | Label | Locator |
|---|---|---|
| "Senior leadership … would just get a high level status dashboard derived from the core input data" | CONFIRMED | Pt2 32:56, the engineering-manager sponsor |
| Example rule: 10-week plan becomes 15 weeks → red; "cut and dry" | CONFIRMED as an *example*, not a specification | Pt2 32:56, the engineering-manager sponsor; `03_INGESTION_AUDIT.md` H6 |
| Leadership is the source of the hard stop that program/portfolio managers keep "in their back pockets" | CONFIRMED | `transcript-grainger-2.docx`, the engineer sponsor |
| "leadership who are going to be looking for different levels of understanding versus the program manager versus the engineering or team managers" | CONFIRMED | Pt2 14:29ff, the engineering-manager sponsor |
| Final POC is demoed "to internal stakeholders and leadership" | CONFIRMED | Pt2 0:58, the engineering-manager sponsor |
| Business wants "continuity, not inner workings" from IT | CONFIRMED (as context) | Aug 28 minutes §4; Pt2 3:59 |

**Confidence: HIGH** on read-only consumption. **MEDIUM** on the hard-stop origination (single sponsor statement, untimestamped file).

### 5.2 Goals and desired outcomes
- Know whether the launch is on track, and if not, why and what the plan is (Sergey's framing of the executive question, Pt2 31:06, accepted by the engineering-manager sponsor at 32:56).
- Not be shown a curated green.

### 5.3 Decisions this role makes (off-system, recorded by P1)
- The hard stop and any relief from it.
- Priority between launches (out of v1 scope; portfolio seam).
- Whether to accept a re-baselined target date.

### 5.4 Questions this role must answer
- On track or not? Against the advertised date or the hard stop?
- What changed since last time, and which team/decision caused it?
- What is being asked of leadership?

### 5.5 Current workflow and pain points
- Receives PowerPoint/tracker summaries whose status "never goes red"; learns of slippage late. — INFERENCE from Pt2 14:29ff and 32:56; no leadership sponsor has spoken to the team directly.

### 5.6 Triggers and frequency of use
- Periodic (milestone reviews, monthly at the outside — INFERENCE from the cadence ceiling at Pt2 14:29ff); on escalation.

### 5.7 Data entered, consumed, owned, approved

| Enters | Consumes | Owns | Approves |
|---|---|---|---|
| Nothing (v1) | Derived launch status; milestone/gate status; delta since last view; open escalations | The hard-stop *decision* (not the record) | Hard stop and its changes; re-baselined target date (recorded by P1 with provenance "approved by leadership") |

### 5.8 Authority
Decides hard stop and re-baseline; no authority over commitments or dependencies; status is derived and **not editable by this role** (Charter v2.0 "a status that cannot be curated" — PROPOSED, consistent with Pt2 32:56).

### 5.9 Collaboration and handoffs
Receives from P1; returns decisions to P1. No contact with P2 through Ripple.

### 5.10 Trust and explainability needs
- The colour must be traceable to input data in one step ("derived from the core input data").
- Reason attached to any red (deck slide for 4 Sep proposes this; PROPOSED).

### 5.11 Expected level of detail
Launch, milestone and gate level only.

### 5.12 Access / permission needs
Read-only; possibly a narrower view than P1 (no commitment detail). Whether leadership sees the hard stop in-tool is trivially yes (they set it) — but whether they see *team-level* detail is OPEN.

### 5.13 Failure consequences
Late discovery of a hard-stop breach; decisions made on curated status.

### 5.14 Assumptions for sponsor validation
- A3.1 Leadership consumes only derived views and never edits.
- A3.2 Leadership originates the hard stop; P1 records it.
- A3.3 The 10→15-weeks-is-red rule is an example; the actual rule is target date vs hard stop with buffer, to be defined in a later stage.

---

## 6. Reserved / non-persona roles (recorded so they are not re-invented)

| Name | Type | Why not a v1 persona | Extension seam |
|---|---|---|---|
| Portfolio Manager | Reserved application persona | No cross-launch decisions exist in a one-launch fixture; the only persona-specific right named by sponsors (hard stop) is assigned to P1 in v1 | Planning hierarchy already carries Portfolio → Program → Launch (Stage 3); a Portfolio persona gains Read across launches and Approve on cross-launch priority without schema change |
| Product Manager / Launch Scope Owner | Project role | Owns *what* is launched (scope, readiness requirements) — a data-ownership fact — but under the delivery-shaped reading has no in-launch decision Ripple must support. Entered by P1 on their behalf | Becomes a persona if sponsors say product managers themselves maintain readiness requirements in the tool |
| Gate Approver | Project role (usually held by a P2 user) | Adds an Agree/veto right on one readiness domain; not a different information need or cadence | A `project_role` assignment on a user, not a new persona |
| Cutover Lead / Project Planning Team | Project role | Same rights as P1 for the launch phase they run | Role assignment |
| Individual Engineer | Resource | Below commitment level | Never a persona under the granularity rule unless sponsors reverse it |
| External vendor / SI | Excluded stakeholder | Sponsors excluded (Pt2 14:29) | None |

---

## 7. Assumption register for this stage (consolidated)

| ID | Assumption | Persona | Validation route |
|---|---|---|---|
| A1.1 | One person holds program + project authority for a single launch | P1 | Sponsor Q1 |
| A1.2 | Hard stop is recorded in-tool by P1 | P1 | Sponsor Q3 |
| A1.3 | P1 accepts but does not unilaterally set team dates | P1/P2 | Sponsor Q2 |
| A1.4 | P1 initialises the launch | P1 | Sponsor Q6 |
| A1.5 | Portfolio manager not needed at commitment level | P1 | Sponsor Q1 |
| A2.1 | One Team Manager persona with specialisations | P2 | Sponsor Q7 |
| A2.2 | Team managers are the only team data entry point | P2 | Sponsor Q5 |
| A2.3 | Team managers see dependent teams' state | P2 | Sponsor Q5 |
| A2.4 | Some team managers are gate approvers | P2 | Sponsor Q8 |
| A2.5 | Progress = count + forecast date | P2 | Sponsor Q9 |
| A3.1 | Leadership read-only | P3 | Sponsor Q10 |
| A3.2 | Leadership originates hard stop | P3 | Sponsor Q3 |
| A3.3 | 10→15 rule is illustrative | P3 | Sponsor Q10 |
| A4.1 | Product manager = Launch Scope Owner project role, not persona | — | Sponsor Q6 |

**Reversal conditions.** If sponsors state that product managers maintain readiness requirements themselves, A4.1 flips and a fourth persona (Launch Scope Owner) enters v1. If sponsors state that the hard stop is never written down, A1.2 flips and the hard stop becomes a leadership-only constraint outside the data model. If sponsors state that a portfolio function does intervene on single-launch dates, A1.5 flips and P1 splits into two tiers.

---

## 8. Session handoff

- **Completed:** four candidate groups evaluated; three application personas profiled to the Phase Brief §Stage 1 template; product manager, portfolio manager, gate approver, cutover lead, engineer classified; assumptions consolidated.
- **Changed:** nothing in the project record; this is a new artifact.
- **Open:** all items in `03_decision_rights_and_information_flows.md` §7 (sponsor questions) and §8 (Gate 1 checklist).
- **Not created (by instruction):** ERD, data dictionary, synthetic records, what-if logic, UI, code.
- **Next:** Gate 1 review; then Stage 2 (launch lifecycle and team topology).
