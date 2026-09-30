# 07_CONCEPTUAL_DATA_MODEL — Ripple Data Foundation, Stage 3

**Document:** `07_conceptual_data_model.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Approval state:** TEAM DRAFT for Gate 3 review. **Not sponsor-approved.** Technology-neutral; no database, SQL, data types or physical keys are chosen here.
**Depends on:** `06_domain_glossary.md` v0.1; `08_relationship_catalog.md` v0.1 (R01–R37).

---

## 1. Conceptual ERD (CORE NOW entities only)

Attributes shown are *business-defining* only; Stage 4 supplies the full field list, types and cross-cutting metadata.

```mermaid
erDiagram
    PROGRAM ||--|{ LAUNCH_INITIATIVE : contains
    LAUNCH_INITIATIVE ||--|| LAUNCH_SCOPE : launches
    LAUNCH_SCOPE ||--|{ PRODUCT_READINESS_REQUIREMENT : requires
    TEAM ||--o{ PRODUCT_READINESS_REQUIREMENT : "is responsible for"
    PRODUCT_READINESS_REQUIREMENT }o--o{ COMMITMENT : "is satisfied by"
    LAUNCH_INITIATIVE ||--|{ PHASE : contains
    PHASE ||--o{ COMMITMENT : contains
    PHASE ||--o{ MILESTONE : contains
    TEAM ||--o{ COMMITMENT : owns
    COMMITMENT ||--o{ COMMITMENT_CONSUMER : "is consumed via"
    TEAM ||--o{ COMMITMENT_CONSUMER : consumes
    COMMITMENT ||--|{ ACCEPTANCE_CRITERION : has
    MILESTONE ||--o{ ACCEPTANCE_CRITERION : has
    COMMITMENT }o--o{ MILESTONE : feeds
    COMMITMENT ||--o{ DEPENDENCY : "precedes (as predecessor)"
    COMMITMENT ||--o{ DEPENDENCY : "succeeds (as successor)"
    DEPENDENCY ||--o| HANDOFF : carries
    TEAM ||--o{ HANDOFF : provides
    TEAM ||--o{ HANDOFF : receives
    COMMITMENT ||--o{ PROGRESS_UPDATE : has
    COMMITMENT ||--o{ IMPEDIMENT : "is affected by"
    DEPENDENCY |o--o{ IMPEDIMENT : causes
    PROGRESS_UPDATE |o--o| IMPEDIMENT : raises
    TEAM ||--o{ RESOURCE : has
    RESOURCE ||--o{ ASSIGNMENT : "is assigned via"
    COMMITMENT ||--o{ ASSIGNMENT : "is staffed via"
    RESOURCE ||--o{ AVAILABILITY_PERIOD : has
    RESOURCE ||--o{ RESOURCE_SKILL : has
    SKILL ||--o{ RESOURCE_SKILL : "is held via"
    USER |o--o| RESOURCE : "may be"
    USER ||--o{ ROLE_ASSIGNMENT : holds
    PROJECT_ROLE ||--o{ ROLE_ASSIGNMENT : "is held via"
    TEAM |o--o{ ROLE_ASSIGNMENT : scopes
    LAUNCH_INITIATIVE ||--o{ ROLE_ASSIGNMENT : "is scoped to"
    APPLICATION_PERSONA ||--|{ PROJECT_ROLE : "is implied by"
    ROLE_ASSIGNMENT ||--o{ APPROVAL : makes
    ROLE_ASSIGNMENT ||--o{ VALIDATION_RECORD : makes
    ASSUMPTION ||--o{ VALIDATION_RECORD : has
    ASSUMPTION |o--o| ASSUMPTION : supersedes
    SOURCE_REFERENCE ||--o{ ASSUMPTION : "is cited by"

    PROGRAM { string name  string portfolio_ref_RESERVE }
    LAUNCH_INITIATIVE { string name  string state }
    LAUNCH_SCOPE { string family_ref  string channel_ref  string state }
    PRODUCT_READINESS_REQUIREMENT { enum domain  string acceptance_condition  string state }
    PHASE { string name  int order  date planned_start  date planned_end }
    MILESTONE { enum kind_GATE_EVENT  date planned_date  string state }
    TEAM { string name  string capability  string working_calendar_attrs }
    COMMITMENT { string outcome  date planned_start  date planned_end  string state  string parent_ref_one_level }
    COMMITMENT_CONSUMER { string ack_state }
    ACCEPTANCE_CRITERION { string condition  string state }
    DEPENDENCY { enum type  string required_predecessor_state  string state }
    HANDOFF { enum kind  string description  string version  string state }
    PROGRESS_UPDATE { datetime as_of  number done  number total  string unit  date forecast_completion  enum reason_code }
    IMPEDIMENT { enum kind_BLOCKER_RISK  string description  string state }
    RESOURCE { string display_ref  enum seniority }
    ASSIGNMENT { date from  date to  number effort_fraction }
    AVAILABILITY_PERIOD { date from  date to  number availability_fraction  enum reason }
    SKILL { string name }
    RESOURCE_SKILL { enum level }
    USER { string account_ref }
    PROJECT_ROLE { enum role_type }
    APPLICATION_PERSONA { enum persona_P1_P2_P3 }
    ROLE_ASSIGNMENT { date from  date to }
    APPROVAL { enum object_type  string object_ref  enum outcome  string rationale  datetime as_of }
    ASSUMPTION { string statement  string rationale  string state }
    VALIDATION_RECORD { enum verdict  string note  datetime as_of }
    SOURCE_REFERENCE { enum type  string locator  date date }
```

Not drawn to keep the diagram legible: **CONSTRAINT** (applies to Launch, Phase or Commitment — R32), **STATUS_HISTORY** (attached to every governed entity — R37), and SOURCE_REFERENCE's links to Handoff, Constraint and entered values (R36). They are conceptually attached to every box.

---

## 2. State models (only where a lifecycle is justified)

States are **entered** or **approved** conditions. On-track / off-track is **derived** and is never a state on any entity.

### 2.1 Launch Initiative
`PLANNED → ACTIVE → LIVE → CLOSED`, with `CANCELLED` reachable from PLANNED or ACTIVE.
- PLANNED → ACTIVE requires Gate G1 (Milestone kind GATE) PASSED.
- ACTIVE → LIVE requires the go/no-go Approval and the go-live EVENT milestone reached.
- LIVE → CLOSED requires G6 PASSED (or waived).

### 2.2 Commitment
`DRAFT → PROPOSED → ACCEPTED → IN_PROGRESS → DELIVERED → CLOSED`, with `CANCELLED` reachable from any non-terminal state.
- DRAFT: P1 placeholder from a scope section (H-1).
- PROPOSED: owning team has stated window, criteria, consumers.
- ACCEPTED: Approval by P1 recorded **and** ≥1 Acceptance Criterion **and** (≥1 Commitment Consumer **or** ≥1 feeds-Milestone link).
- IN_PROGRESS: first Progress Update recorded.
- DELIVERED: owning team declares complete; all criteria MET or WAIVED.
- CLOSED: every consumer acknowledged receipt (ack_state = RECEIVED) or P1 waives.
- Why no AT_RISK / LATE state: those are derived from the latest Progress Update's forecast against the planned window and Constraints (Pt2 32:56 "derived from the core input data"). Storing them would let a team "curate" status.

### 2.3 Milestone (kind GATE)
`PLANNED → OPEN → PASSED | FAILED | WAIVED`.
- OPEN when all feeding commitments are DELIVERED or the planned date is reached.
- PASSED requires every Acceptance Criterion MET and every required Approval APPROVED or QUALIFIED; one REJECTED Approval by a role with Agree/veto → FAILED.
- WAIVED requires an Approval by P1 with rationale; the waiver is visible to P3.
Kind EVENT has only `PLANNED → REACHED`.

### 2.4 Dependency
`DECLARED → ACKNOWLEDGED → CONFIRMED → SATISFIED`, with `REJECTED` from DECLARED or ACKNOWLEDGED.
- DECLARED by successor's team manager (Pt2 32:56 "I have to put that in").
- ACKNOWLEDGED by predecessor's team manager — the missing step behind "no team letting the other team know" (Pt2 39:53).
- CONFIRMED by P1 into the dependency register.
- SATISFIED when the predecessor reaches the required state.

### 2.5 Handoff
`PROPOSED → AGREED → CHANGED → RETIRED`. A CHANGED handoff creates a new version and notifies (later) the receiving team — the engineering-manager sponsor's contract-change failure (Pt2 38:27) is a Handoff moving to CHANGED without the receiver's acknowledgement; the model makes that visible as a Handoff whose receiver has not re-agreed.

### 2.6 Impediment
`OPEN → ESCALATED → RESOLVED | ACCEPTED`. ESCALATED creates an Approval request to P1 (or P3 if a Constraint is threatened).

### 2.7 Assumption
`STATED → UNDER_REVIEW → VALIDATED | REJECTED | QUALIFIED`, plus `SUPERSEDED` when R34 is set. Transitions out of UNDER_REVIEW are made only by a Validation Record.

### 2.8 Product-Readiness Requirement
`DEFINED → COMMITTED → SATISFIED | WAIVED`. COMMITTED when ≥1 satisfying commitment is ACCEPTED; SATISFIED when all satisfying commitments are DELIVERED and the domain gate is PASSED.

Entities with **no** state model (challenged and rejected): Program, Phase (PLANNED/ACTIVE/COMPLETE is derived from its commitments and gates), Team, Resource, Skill, User, Role Assignment (has from/to only), Approval, Validation Record, Progress Update, Source Reference, Status History (all append-only records).

---

## 3. Model invariants

| # | Invariant | Enforced by | Sponsor / brief basis |
|---|---|---|---|
| I-01 | Every Commitment has exactly one owning Team | R10 | Phase Brief §7.3; Stage 7 "duplicate ownership" |
| I-02 | A Commitment cannot become ACCEPTED without ≥1 Acceptance Criterion and (≥1 Consumer or ≥1 feeding Milestone) | §2.2 | Stage 7 "commitment with no acceptance criterion" |
| I-03 | Commitment Consumer team ≠ owning team | R11 | logic |
| I-04 | Dependency predecessor ≠ successor; no cycle among schedule-bearing dependencies | R15 | Stage 7 "dependency cycle" |
| I-05 | Handoff.from_team = predecessor owner and Handoff.to_team = successor owner of its Dependency | R16, R17 | The engineering-manager sponsor Pt2 38:27 |
| I-06 | Every GATE Milestone has ≥1 feeding Commitment and ≥1 Acceptance Criterion | R13, R14 | Stage 7 "milestone with no readiness commitments" |
| I-07 | Every Product-Readiness Requirement has exactly one responsible Team, and that Team owns ≥1 satisfying Commitment before the requirement is COMMITTED | R05, R06 | Stage 7 "requirement with no responsible team" |
| I-08 | Every Launch has exactly one Launch Scope, ≥1 Phase, ≥1 GATE, ≥1 TARGET_DATE Constraint and ≥1 HARD_STOP Constraint; HARD_STOP ≥ TARGET_DATE | R03, R07, R32 | 4 Sep hard-stop guidance |
| I-09 | A HARD_STOP Constraint carries visibility PRIVILEGED unless an Approval by P1 sets it to ALL | R32 | Q4 open — the invariant holds either answer |
| I-10 | A Commitment's planned window lies inside its Phase's window unless an Approval records an exception | R08 | Stage 7 "contradictory phase dates" |
| I-11 | No Commitment may be a sub-commitment of a sub-commitment (one level only); a parent Commitment's owner is the converging team (e.g., T8) and each child's owner is the contributing team | Commitment.parent_ref | Stage 2 T8 per-team test shape; keeps the model above task level |
| I-12 | Progress Update: done ≤ total; as-of strictly increasing per commitment; the latest update is the only one read for derived status | R18 | Pt2 24:00 |
| I-13 | Derived status values are never written to a baseline field; they are computed, or written only to result records with source type DERIVED | §2.2, R37 | Pt2 32:56; Phase Brief §7.4 |
| I-14 | Sum of Assignment effort fractions for one Resource on any day ≤ that day's Availability fraction | R22, R24 | Stage 7 "resource assigned beyond availability" |
| I-15 | A Resource may be assigned only to Commitments owned by its Team | R23 | **Challenged — Q5** |
| I-16 | Every Approval is made under an active Role Assignment whose role holds the corresponding right in the Stage 1 decision-rights matrix | R30, R31 | Stage 1 §2 |
| I-17 | Every entered baseline value cites ≥1 Source Reference; sponsor-typed references must carry a locator | R36 | Stage 7 "record whose source is ambiguous"; Gate 4 |
| I-18 | An Assumption's state changes only through a Validation Record; superseded assumptions are retained | R34, R35 | Phase Brief Stage 8 "do not silently rewrite" |
| I-19 | Status History is append-only and records changed-by, as-of and source | R37 | P1 trust need |
| I-20 | No entity holds product attributes, prices, quantities, assets or taxonomy nodes; Launch Scope holds references only | Launch Scope, Requirement | Gate 0 §4; PIM tripwire |
| I-21 | Nothing in the model references a Jira issue, ticket, story or test case | glossary | Pt2 23:41 |
| I-22 | Loading a different Program, Launch, Scope, Team set or Phase set requires only new rows, never new entity types or fields | whole model | Aug 28 minutes §5 "modular"; Gate 4 |

---

## 4. Explicit tests the brief required

| Test | How the model answers |
|---|---|
| **Commitment-centred** | Commitment is the only entity that Phases contain, Teams own, Consumers rely on, Dependencies connect, Milestones are fed by, Resources are assigned to, and Progress/Impediments report on. Removing it collapses the model; no other entity has more than four inbound relationship types |
| **Multiple consumers** | COMMITMENT_CONSUMER link entity with per-consumer acknowledgement (R11); C-05 and C-07 are the fixtures |
| **Inter-team handoffs** | HANDOFF attached to a Dependency with provider/receiver teams and versioned state (R16, R17, §2.5); INTERFACE_CONTRACT is a kind, so the Q12 answer changes row counts, not schema |
| **Acceptance criteria** | ACCEPTANCE_CRITERION with exactly one parent (Commitment or Gate Milestone), state, and gating role in §2.2/§2.3 |
| **Stage gates** | MILESTONE kind GATE with criteria, feeding commitments and Approvals; FAILED on a veto Approval (§2.3) |
| **Resources / skills / calendars** | RESOURCE (seniority), RESOURCE_SKILL (domain familiarity as skill), AVAILABILITY_PERIOD (PTO), ASSIGNMENT with effort fraction; I-14 over-assignment invariant. Nothing computes with them yet — deliberately |
| **Product-readiness requirements** | PRODUCT_READINESS_REQUIREMENT bridges Launch Scope → Team → Commitment (R04–R06) without any product attribute (I-20) |
| **Provenance** | SOURCE_REFERENCE cited by assumptions, handoffs, constraints and entered values (R36, I-17); STATUS_HISTORY on every governed entity (R37) |
| **Assumptions** | ASSUMPTION with supersession chain (R34) supporting many values (R33) |
| **Validation records** | VALIDATION_RECORD as the only mutator of Assumption state (I-18), made under a Role Assignment (R31) |

---

## 5. Core / later / excluded boundary

| CORE NOW (29) | RESERVE (2 + seams) | EXCLUDE |
|---|---|---|
| Program, Launch Initiative, Launch Scope, Phase, Milestone, Team, Application Persona, Project Role, User, Role Assignment, Resource, Skill, Resource Skill, Availability Period, Commitment, Commitment Consumer, Acceptance Criterion, Dependency, Handoff, Approval, Constraint, Progress Update, Impediment, Assignment, Product-Readiness Requirement, Source Reference, Assumption, Validation Record, Status History | Portfolio (nullable `portfolio_ref` on Program); Deliverable (1:n outputs per commitment); Dependency types beyond FINISH_TO_START; Launch Wave and Market/Region (one nullable reference each on Launch Scope if ever justified); result/derived-status records (Stage 4+, separate from baseline); scenario/what-if, mitigation, notification, AI-text entities (**not even reserved as tables** — Phase Brief §7.6 forbids speculative tables; the seam is STATUS_HISTORY's source type and I-13) | Organization Unit; Calendar as entity; Issue; Channel and Product Family as entities; Data Owner as entity; Audit Metadata as entity; derived status as an entered entity; any product attribute, SKU, price, quantity, asset, taxonomy node, supplier, order; any Jira/work-item reference |

**Free-text-blob check (Gate 3):** every place where the earlier artifacts used prose — "consumers", "depends on", "blocker: X", "approved by", "assumption" — is now a relationship (R11, R15, R19–R21, R30, R33). Remaining free-text fields are descriptive only (outcome, rationale, note, description) and never carry a relationship.

---

## 6. Unresolved questions (Stage 3)

| # | Question | Blocks | Proposed default until answered |
|---|---|---|---|
| S3-Q1 | Is a thin PROGRAM entity acceptable, or should Launch Initiative be the top of the v1 hierarchy with Program reserved like Portfolio? | Stage 4 key strategy | Keep thin Program (modularity) |
| S3-Q2 | Should INTERFACE_CONTRACT remain a Handoff kind, or become its own entity if sponsors answer Q12 delivery-shaped? | Stage 4 | Handoff kind |
| S3-Q3 | Is one level of Commitment parent/child (for converging test sub-commitments) acceptable, or should per-team testing be separate peer commitments feeding G4 with no parent? | I-11; Stage 5 C-25 shape | One level, converging owner T8 |
| S3-Q4 | Merge of Blocker and Risk into IMPEDIMENT with a kind — acceptable, or do sponsors expect a separate risk register with likelihood/impact (the case lists "risk prediction")? | Stage 4 fields | Merged; likelihood/impact are RESERVE fields |
| S3-Q5 | May a Resource be assigned to another team's commitment (loaned engineer)? I-15 currently forbids it | I-15 | Forbid in v1; note as edge case for Stage 5 |
| S3-Q6 | Is Deliverable needed now for any commitment in C-01–C-33? Author's check found none with >1 distinct output | RESERVE decision | Reserve |
| S3-Q7 | Should Approval and the Stage 1 "decision/escalation record" stay merged? | Stage 4 | Merged |
| S3-Q8 | Hard-stop visibility (Stage 1 Q4) — still open; model holds either answer via Constraint.visibility | none | PRIVILEGED |
| S3-Q9 | Should Team carry working-calendar attributes, or is Availability Period on resources sufficient for Stage 5's "team calendars"? | Stage 4 fields | Both; team attrs minimal |
| S3-Q10 | Do Gate 1 and Gate 2 get recorded in `00_phase_scope_and_decisions.md` before Gate 3? | Record integrity | Required — see G3.14 |

None of these requires a sponsor answer to proceed to Stage 4 except S3-Q2 (only if the answer is "own entity", which is a small addition) and S3-Q5 (fixture design only).

---

## 7. Gate 3 checklist

Gate 3 (Phase Brief): *every entity must have a distinct business purpose; every relationship must have a stated cardinality and rationale; the model must not rely on free-text blobs where a relationship is required.*

| # | Check | Status |
|---|---|---|
| G3.1 | Every CORE NOW entity passes the four-question challenge in `06_…` §0 and states what it is *not* | ☐ Team |
| G3.2 | Every RESERVE and EXCLUDE decision has a stated reason and, for RESERVE, a named seam | ☐ |
| G3.3 | Every relationship R01–R37 has both verbs, cardinality, optionality, ownership, archive behaviour, invariant and example | ☐ Confirmed by author |
| G3.4 | All ten relationship examples required by the Phase Brief are covered (`08_…` §"tested") | ☐ Confirmed by author |
| G3.5 | Commitment-centred, multi-consumer, handoff, criteria, gate, resource/skill/calendar, readiness-requirement, provenance, assumption and validation tests are explicitly answered (§4) | ☐ |
| G3.6 | No relationship is carried in free text; descriptive fields carry no relationships (§5) | ☐ |
| G3.7 | State models exist only where entered/approved transitions exist; derived status is never a state (§2, I-13) | ☐ |
| G3.8 | I-20 / I-21: no product attributes, prices, quantities, assets, taxonomy, supplier, order or Jira references anywhere | ☐ Confirmed by author |
| G3.9 | I-22: a different program/launch/scope/team set loads as rows only | ☐ Team reasoning check |
| G3.10 | No speculative what-if, mitigation, notification or AI tables were created (§5) | ☐ Confirmed by author |
| G3.11 | No database, SQL, physical keys or data types selected | ☐ Confirmed by author |
| G3.12 | The Q12 seam (Interface Contract) and hard-stop visibility are held open by design, not decided (S3-Q2, S3-Q8) | ☐ |
| G3.13 | All four team members can trace: Launch → Scope → Requirement → Team → Commitment → Dependency/Handoff → Gate → Approval, and Commitment → Progress Update → derived status | ☐ Team |
| G3.14 | Gate 1 and Gate 2 outcomes recorded in `00_phase_scope_and_decisions.md` before Gate 3 is recorded | ☐ Workstream owner |
| G3.15 | Gate 3 outcome recorded with the 29/2/10 boundary and answers or defaults for S3-Q1–Q10 | ☐ After review |

**Stop.** Stage 4 (logical model and data dictionary) starts only after G3.1–G3.15 are checked or waived. G3.14 should not be waived a third time: three unrecorded gates would leave Stage 4 with no approval trail to cite.
