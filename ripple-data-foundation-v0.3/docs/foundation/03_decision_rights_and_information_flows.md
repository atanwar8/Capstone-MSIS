# 03_DECISION_RIGHTS_AND_INFORMATION_FLOWS — Ripple Data Foundation, Stage 1

**Document:** `03_decision_rights_and_information_flows.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Approval state:** TEAM DRAFT for Gate 1 review. **Not sponsor-approved.**
**Depends on:** `02_role_based_proto_personas.md` v0.1 (personas P1–P3, reserved roles, assumptions A1.1–A4.1). Labels follow `00_phase_scope_and_decisions.md` §1.

Personas: **P1** Program Manager (Launch Coordinator) · **P2** Team Manager · **P3** Leadership Consumer.
Project roles referenced: **LSO** Launch Scope Owner (product manager) · **GA** Gate Approver.

---

## 1. Persona comparison matrix

| Dimension | P1 Program Manager | P2 Team Manager | P3 Leadership Consumer |
|---|---|---|---|
| Primary evidence | Pt2 14:29ff, 32:56, 39:53; 4 Sep hard-stop passage | Pt2 3:59, 24:00, 29:25, 32:56 | Pt2 32:56; 4 Sep hard-stop passage |
| Unit of concern | Launch, milestone, gate, commitment network | Own team's commitments and resources | Launch and gates |
| Cadence | Every check-in (weekly–monthly) + events | Before each check-in + events | Milestone reviews + escalations |
| Enters data | Plan-level objects; hard stop; escalations | Commitments, capacity, resources, progress, blockers, dependencies | None |
| Owns records | Plan, milestones, gates, dates, dependency register (steward) | Team, its commitments, resources, progress history | Hard-stop *decision* |
| Approves | Commitment acceptance (counter-party); confirmed dependencies; gate outcomes; re-baselines | Team-side commitment acceptance; gate sign-off if GA | Hard stop; re-baselined target date |
| Sees hard stop | Yes (privileged holder) | **OPEN** | Yes (originator) |
| Core question | "What moves the launch date, and who owes what?" | "What do I owe, what am I owed, whom do I hurt if I slip?" | "On track or not, and why?" |
| Pain the data model must remove | Hand-reconciling blockers into the timeline; chasing teams | Being told late; being blamed for a shared phase | Curated green |
| Level of detail | Commitment/milestone | One record per commitment | Launch/gate |
| Trust need | Provenance of every date change | Own entries are attributed to the team; reasons are structured | Colour traces to inputs in one step |
| Failure consequence | Hard stop breached unnoticed | Downstream plans against stale dates | Late leadership decision |
| Why distinct | Cross-team authority + privileged constraint | Sole entry point for team facts; one-owner invariant | Read-only; off-system decision authority |

**Why each affects the data model (Gate 1 requirement).**
- P1 forces: launch-level constraints (target date, hard stop) as first-class objects with a *visibility* attribute; a dependency register with a *confirmed* state distinct from *declared*; launch/gate status history.
- P2 forces: one-owning-team invariant on commitments; structured progress (measure + forecast date) and structured blockers rather than free text; capacity/availability and resource seniority records; dependency *declaration* and *acknowledgement* as separate events.
- P3 forces: derived status that is computed, never entered; a reason/provenance link on every derived status; a decision record type for off-system leadership decisions.

---

## 2. Decision-rights matrix (RAPID-style)

Vocabulary: **D** Decide · **A** Agree (narrow veto) · **R** Recommend · **I** Input · **P** Perform. RAPID is used only as a labelling grammar; it is EXTERNAL RESEARCH (Bain; Rogers & Blenko 2006), not a claim about Grainger governance.

| Decision | P1 | P2 (owning team) | P2 (other teams) | P3 | LSO | GA | Label |
|---|---|---|---|---|---|---|---|
| Define launch scope / readiness requirements | R | I | I | A | **D** | I | TEAM PROPOSAL |
| Set communicated target date | **D** | I | I | A | I | — | CONFIRMED that P1-tier holds it (4 Sep); A for P3 is INFERENCE |
| Set / change hard stop | R, P (records) | — | — | **D** | — | — | CONFIRMED source; recording is A1.2 |
| Who may see hard stop | **D** | — | — | I | — | — | OPEN (§7 Q4) |
| Define phases, milestones, gates | **D** | I | I | I | I | I | INFERENCE |
| Assign scope section / planned window to a team | **D** | I | — | — | I | — | CONFIRMED practice (Pt2 3:59) |
| Accept commitment (date, LOE, acceptance conditions) | A | **D** | I (consumers) | — | — | — | CONFIRMED that team decides allocation (Pt2 3:59); A for P1 is INFERENCE |
| Staff the commitment (count, seniority) | I | **D** | — | — | — | — | CONFIRMED (Pt2 3:59, 32:56) |
| Declare outgoing dependency | I | **D** | A (acknowledge) | — | — | — | INFERENCE from Pt2 32:56 |
| Confirm dependency in register | **D** | I | I | — | — | — | INFERENCE |
| Report progress / forecast / blocker | I | **D**, P | — | — | — | — | CONFIRMED (Pt2 24:00) |
| Classify blocker vs risk | I | **D** | — | — | — | — | INFERENCE |
| Declare team status | — (derived) | — (derived) | — | — | — | — | CONFIRMED principle: derived from entry |
| Declare launch / gate status | **D** (from derived) | I | I | I | — | A | INFERENCE |
| Pass a readiness gate | R | I | I | — | I | **A**/D per domain | TEAM PROPOSAL (A2.4) |
| Escalate | **D** | R | R | I | — | — | INFERENCE |
| Re-baseline plan (future: choose scenario) | R | I | I | **D** | — | — | INFERENCE from "cannot exceed … hard stop" (4 Sep) |
| Access model (who uses Ripple) | — | — | — | — | — | — | **Team Grainger decides** (Pt2 30:22; Charter v2.0) — not a persona right |

Cells marked "—" mean no role. A row with no CONFIRMED label is a sponsor-validation item.

---

## 3. Create / Read / Update / Approve matrix for core data

Objects are the *candidate* core concepts from Phase Brief Stage 3 that this stage's personas touch; this is not an entity inventory. **C** create · **R** read · **U** update · **A** approve · **(d)** derived, never written by a user · **?** open.

| Object | P1 | P2 own team | P2 other | P3 | LSO | GA |
|---|---|---|---|---|---|---|
| Launch Initiative (name, scope ref, channel) | C R U | R | R | R | A | R |
| Launch Scope / Product-Readiness Requirement | C R U (on behalf) | R | R | R | **A** | R |
| Target date | C R U | R | R | R A | R | R |
| Hard stop | C R U (privileged) | **?** | **?** | R **A** | — | — |
| Phase / Milestone / Gate | C R U | R | R | R | R | R (A on gate outcome) |
| Team | C R U | R U (own attributes) | R | — | — | — |
| Resource, seniority, calendar/availability | R | C R U | — | — | — | — |
| Capacity statement | R | C R U | R **?** | — | — | — |
| Commitment (owner, outcome, window, acceptance conditions) | C (placeholder) R U A | C R U **A** (accept) | R (if consumer) | — (rolled up) | I only | R |
| Commitment Consumer link | C R U | C R U | R **A** (acknowledge) | — | — | — |
| Dependency (declared → confirmed) | R U **A** (confirm) | C R U | R **A** (acknowledge) | — | — | — |
| Handoff / Interface contract | R | C R U (offering side) | R A (receiving side) | — | — | — |
| Progress update (measure + forecast) | R | **C** R | R | — | — | — |
| Blocker / Risk | R U (escalation state) | **C** R U | R | R (escalated only) | — | — |
| Team status | R (d) | R (d) | R (d) | — | — | — |
| Launch / Gate status | R (d) → A (declare) | R (d) | R (d) | R (d) | R (d) | A (gate) |
| Escalation / Decision record | C R U | C (raise) R | — | R **A** | — | — |
| Assumption / Validation record | C R U | C R | R | — | — | — |
| Status history / provenance | R | R | R | R | R | R |

**Invariants this matrix implies** (to be tested in Stage 3):
1. A commitment has exactly one owning team, and only that team's P2 creates progress against it.
2. Status objects have no Create/Update cell for any persona — they are derived.
3. The hard stop has at least one persona whose Read is undetermined; the model needs a visibility attribute regardless of the answer.
4. Every Approve cell corresponds to a decision row in §2; no approval exists without a decision.

---

## 4. Information-flow map

Flows are *information events*, not screens or notifications logic (deferred). Solid arrows = v1 flows; dashed = deferred (computation/notification) shown only to prove the seam exists.

```mermaid
flowchart LR
    P3[P3 Leadership] -- "hard stop, priorities, relief decisions (off-system)" --> P1
    LSO["Launch Scope Owner<br/>(project role)"] -- launch scope, readiness requirements --> P1
    P1[P1 Program Manager] -- scope section, planned window, LOE ask --> P2A[P2 Team Manager A]
    P1 -- scope section, planned window, LOE ask --> P2B[P2 Team Manager B]
    P2A -- commitment acceptance / counter-proposal --> P1
    P2A -- progress, forecast, blocker --> P1
    P2A -- dependency declared on B --> P2B
    P2B -- acknowledgement / handoff terms --> P2A
    P2A -- resource change event --> P1
    P2A -. "impact on B's start (deferred computation)" .-> P2B
    P1 -- confirmed dependency register, plan, target date --> P2A
    P1 -- confirmed dependency register, plan, target date --> P2B
    P2B -- gate evidence --> GA["Gate Approver<br/>(project role, often a P2)"]
    GA -- sign-off / veto --> P1
    P1 -- derived launch & gate status, escalations --> P3
```

**Reading the map.** Every arrow into P1 is either a *fact owned by someone else* (P2, LSO, P3) or a *sign-off*. P1 originates only plan structure and dates. This is the evidence-backed shape: sponsors described team managers as the people who "put that in" (Pt2 32:56) and the program manager as the person who walks trackers and chases (Pt2 14:29ff, 39:53). A data model in which P1 enters team facts would reproduce the current failure.

**The engineering-manager sponsor's data-contract pain (Pt2 37:07)** appears as the P2↔P2 handoff-terms arrow. It is provenance-flagged in Gate 0 as team-originated ("interface contracts"); the persona work confirms only that *two team managers, not the program manager, are the parties to it*. Whether an interface contract is a distinct object or an attribute of a dependency is a Stage 3 question.

---

## 5. Check-in workflow map

### 5.1 Current state (CONFIRMED SPONSOR GUIDANCE, pre-Ripple)

| Step | Actor | Evidence |
|---|---|---|
| 1. Program manager opens Excel/PowerPoint tracker built from tribal knowledge | P1 | Pt2 14:29ff (the engineering-manager sponsor); 22:36 (the engineer sponsor) |
| 2. Walks each team: "you were to complete by this date — what's it looking like?" | P1 → P2 | Pt2 24:00 |
| 3. Team manager answers with count + forecast date, plus blocker; may start explaining root cause | P2 | Pt2 24:00, 39:53 |
| 4. Program manager cuts to "what will it take, how long now" | P1 | Pt2 39:53 |
| 5. Entry sets the green/red light — which "never goes red" | P1 (curated) | Pt2 14:29ff, 24:00 |
| 6. Blockers noted in the spreadsheet | P1 | Pt2 24:00 |
| 7. After the meeting, blockers "somehow referenced back into the timeline" by hand | P1 | Pt2 24:00 |
| 8. Shared phases (testing) appear as one line; program manager later chases every team to find the laggard | P1 → all P2 | Pt2 39:53 |
| 9. Resource changes (PTO, junior substitution) are raised verbally or "remembered"; dependents learn late | P2 | Pt2 29:25; 4 Sep opening passage |

### 5.2 Proposed check-in data workflow (TEAM PROPOSAL — describes *data events and responsibilities only*; no UI, no computation)

| Phase | Event | Actor | Data touched |
|---|---|---|---|
| **Before** | Each team updates progress, forecast, blockers on its commitments | P2 | Progress update; Blocker |
| Before | Any resource or dependency change since last check-in is recorded as an event with a structured reason | P2 | Resource assignment; Dependency; Status history |
| Before | Program manager reviews derived team statuses and the delta since last check-in | P1 | (d) status; history |
| **During** | Agenda = commitments whose derived status or forecast changed, plus open blockers — not a walk of every line | P1 | (d) |
| During | For each: owning team states what it will take and when; consumers confirm impact on them | P2 owner, P2 consumers | Commitment; Dependency |
| During | Decisions taken are recorded as decision/escalation records with the deciding role | P1 | Decision record |
| During | Gate items: evidence status reviewed; approver sign-off recorded | GA, P1 | Gate; Approval |
| **After** | No manual reconciliation step: the plan already reflects the entries made before and during | — | — |
| After | Leadership view refreshes from the same data; escalations routed | P3 | (d) |
| After | Items owed by each team until next check-in are the open commitments and blockers on record — "what each team owes after every check-in" (Aug 28 minutes §4) | P2 | Commitment |

**What this changes in the data model:** the check-in is not an entity; it is a *timestamp against which status history is read*. The model needs event timestamps and history on commitments, dependencies and resources, and a decision-record type. It does **not** need a "meeting" table in v1 (INFERENCE; challengeable at Stage 3).

---

## 6. Differences that matter to Ripple: program vs project vs product vs team manager

External research (PMI-derived summaries; TechTarget; Planview — EXTERNAL RESEARCH) distinguishes the three "P" roles by scope: project = one project's schedule and budget; program = coordinating related projects and their interdependencies for combined benefit; portfolio = selecting and prioritising programs and projects against strategy and capacity. Sponsors used all three words plus "product manager" without defining them (4 Sep list; Pt2 26:03). The differences that actually change Ripple's data model:

| Difference | Program Mgr | Project / Launch Mgr | Product Mgr | Team Mgr | Model consequence |
|---|---|---|---|---|---|
| Owns the *plan structure* (phases, milestones, gates) | Yes (cross-team) | Yes (one launch) | No | No | In a one-launch fixture these coincide → merged into P1 |
| Owns *what* is launched (scope, readiness requirements) | No | No | **Yes** | No | LSO project role with Approve on scope objects |
| Holds a constraint hidden from teams (hard stop) | Yes ("portfolio managers and the overall project managers", 4 Sep) | Possibly | No | No | Visibility attribute on constraints |
| Owns commitments and enters team facts | No | No | No | **Yes** | One-owner invariant; P2 sole writer of team facts |
| Approves a readiness domain | No | No | Sometimes (product data) | Yes if GA | GA is a role assignment, not a persona |
| Cross-launch prioritisation | Portfolio only | No | No | No | Portfolio seam; out of v1 |
| Cadence | Every check-in | Every check-in | Milestones | Every check-in + events | Same cadence for P1/P2 → no persona split on cadence |

**Conclusion:** program vs project manager differ by *hierarchy level*, not by decision type, so they are one persona in a one-launch fixture and two *project roles* in the model. Product manager differs by *data ownership* (scope), so it is a project role with approval rights now and a persona candidate later. Team manager differs on every axis and is the persona the model is built around.

---

## 7. Recommended smallest v1 persona set — TEAM PROPOSAL

**Three application personas:**

| # | Persona | Instances in fixture | Distinct because |
|---|---|---|---|
| P1 | Program Manager (Launch Coordinator) | 1 | Cross-team plan authority; privileged hard stop; escalation |
| P2 | Team Manager | 8–10 (one per team) | Sole entry point for team facts; commitment ownership |
| P3 | Leadership Consumer | 1 | Read-only; originates hard stop |

**Three project roles carried in the model, not as personas:** Launch Scope Owner (product manager), Gate Approver, Cutover Lead / planning-team member. **One reserved persona:** Portfolio Manager.

This satisfies the Phase Brief Stage 5 planning range of "three to four application personas" at its lower bound, and the Gate 1 test that no persona exists to fill a slide. The 4 Sep sponsor list of seven roles maps onto it as: portfolio (reserved) · project (P1) · product (LSO role) · engineering / security / business-systems (P2 specialisations, security often also GA) · executive leadership (P3).

**Why not four.** A fourth persona would be Launch Scope Owner. Adding it now would require deciding, without sponsor evidence, that product managers maintain readiness requirements inside a delivery-coordination tool. That is exactly the anti-PIM tripwire in `00_phase_scope_and_decisions.md` §6. Keep it as a role until Q6 is answered.

**Access-model recommendation to defend (delegated decision, Pt2 30:22):** managers and the program function, not every engineer. Rationale: the granularity rule makes engineer-level entry inconsistent with commitment-level data; the sponsors' own example of a data-entry event is a team manager (Pt2 29:25).

---

## 8. Questions for sponsor validation

Route via Client Manager (Aryan) with needed-by dates aligned to RAID dependency 2 (18 Sep) and 3 (25 Sep).

| # | Question | Assumption tested | Needed by |
|---|---|---|---|
| Q1 | For a launch of ~8–10 teams, is one person both program manager and project/launch manager? If two, what does the program manager decide that the launch manager cannot? Does a portfolio manager ever act on a single launch's dates? | A1.1, A1.5 | 18 Sep |
| Q2 | Who sets a team's commitment date — the team manager, the program manager, or negotiated? Can the program manager overrule? | A1.3 | 18 Sep |
| Q3 | Is the internal hard stop ever written down in a tool today, or only known? Who originates it — leadership, portfolio, or the program manager? | A1.2, A3.2 | 18 Sep |
| Q4 | Should team managers be able to see the hard stop in Ripple, or only the advertised target date? | OPEN (Gate 0 carry-over) | 18 Sep |
| Q5 | Should a team manager see every team's commitment state, or only teams it depends on / is depended on by? Is any engineer-level entry expected? | A2.2, A2.3 | 25 Sep |
| Q6 | In an e-commerce product-family launch at Grainger, does a product/category manager own the launch scope and the readiness requirements, and would they maintain them in a tool like Ripple, or hand them to the program manager? | A4.1 | 25 Sep |
| Q7 | Do engineering, security and business-systems managers differ in what they enter or approve, or only in which team they speak for? | A2.1 | 25 Sep |
| Q8 | Which readiness domains have a formal sign-off (security? QA/release? reliability?), and is the signer the team manager or someone else? | A2.4 | 25 Sep |
| Q9 | Is "N of M complete + forecast date + blocker" the right shape for a commitment update, or do teams report differently? | A2.5 | 25 Sep |
| Q10 | What does leadership actually look at today, and how often? Is "10→15 weeks is red" a real rule or an illustration? | A3.1, A3.3 | 25 Sep |
| Q11 | Whose pain point is testing visibility vs security — please confirm the transcript reading (the engineering-manager sponsor: security; the cybersecurity sponsor: testing) | §0.3 conflict | Next sync |
| Q12 | When you say "product launch," do you picture the teams as the systems that call each other on a product page (the engineering-manager sponsor, 28 Aug), or as readiness functions (product data, pricing, content, availability, search…)? Both? | §0.4 tension; feeds Gate 2 weighting | 18 Sep |

---

## 9. Gate 1 checklist

Gate 1 (Phase Brief): *the team must be able to explain why each persona is distinct and how the persona affects the data model; no persona may exist only to fill a presentation slide.*

| # | Check | Status |
|---|---|---|
| G1.1 | Each of P1, P2, P3 is distinct on at least one of: decision rights, information needs, cadence, data ownership (see §1 "Why distinct") | ☐ Team confirms |
| G1.2 | Each persona has a stated data-model consequence (§1) | ☐ |
| G1.3 | Application persona, project role, functional team, resource, stakeholder are defined and used consistently (`02_…` §1) | ☐ |
| G1.4 | The 8–10 teams yield one persona instantiated 8–10 times, not 8–10 personas | ☐ |
| G1.5 | Product manager's disposition (project role, not persona) is stated with a reversal condition | ☐ |
| G1.6 | Portfolio manager's disposition (reserved) is stated with an extension seam | ☐ |
| G1.7 | Every decision-rights row without a CONFIRMED label appears in the sponsor questions (§8) | ☐ |
| G1.8 | Hard-stop holder and visibility are recorded as OPEN, not silently decided | ☐ |
| G1.9 | No Grainger-specific practice is asserted beyond transcript/minutes evidence; the two minutes documents are treated as unconfirmed | ☐ |
| G1.10 | The the cybersecurity and engineering-manager sponsors pain-point conflict and the delivery-shaped vs readiness-shaped tension are preserved, not reconciled | ☐ |
| G1.11 | No ERD, data dictionary, synthetic records, what-if logic, UI or code was produced in this stage | ☐ Confirmed by author |
| G1.12 | All four team members can explain P1–P3 and why the product manager is a role | ☐ Team |
| G1.13 | Gate 1 outcome recorded in `00_phase_scope_and_decisions.md` (new section) with any superseded assumptions marked | ☐ After review |

**Stop.** Stage 2 (launch lifecycle and team topology) does not begin until G1.1–G1.13 are checked or explicitly waived by the workstream owner, and Q12 has at least a working answer, because the team topology depends on it.
