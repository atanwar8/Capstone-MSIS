# 06_DOMAIN_GLOSSARY — Ripple Data Foundation, Stage 3

**Document:** `06_domain_glossary.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Stage:** 3 — Domain glossary and conceptual model
**Approval state:** TEAM DRAFT for Gate 3 review. **Not sponsor-approved.**
**Companions:** `07_conceptual_data_model.md` (ERD, state models, invariants, boundary, questions, Gate 3 checklist); `08_relationship_catalog.md`.

---

## 0. Preflight

| Item | State on 9 Sep 2026 |
|---|---|
| Gate 0 (product-family launch, ~8–10 teams) | TEAM DECISION, recorded |
| Gate 1 (P1/P2/P3; LSO and GA roles) and Gate 2 (L0–L9, G0–G6, T1–T10, C-01–C-33, H-1–H-10) | Files in Project Knowledge unchanged, still TEAM DRAFT; **no gate record written**; proceeding on the workstream owner's instruction — **TEAM DECISION by instruction, unrecorded** |
| Sponsor answers to Q1–Q12 / S2-Q1–Q10 | None. Q12 (delivery- vs readiness-shaped) still open → Interface Contract is modeled as a *kind of Handoff*, not its own entity (§2, `HANDOFF`) so either answer fits |
| Controlling sponsor evidence for this stage | Commitment-level rule and the "15 of 20 by date + blocker" shape (Pt2 23:41–24:41); seniority/domain knowledge drives duration (Pt2 32:56); PTO/junior-substitution event (Pt2 29:25); dependencies entered by team managers (Pt2 32:56); target date vs hard stop (4 Sep, the engineer sponsor); QA ≥ dev (Pt2 18:04); data only as good as inputs → enforce structured data points (Pt2 32:56); modular, not hardcoded (Aug 28 minutes §5) |

**Method.** Each candidate concept from Phase Brief Stage 3 was challenged with four questions: Does a persona make a decision about it? Does a sponsor pain point require it? Would removing it force a free-text blob where a relationship is needed? Does anything in v1 consume it? A concept enters CORE NOW only if at least two answers are yes and the fourth is yes.

**Status labels:** **CORE NOW** · **RESERVE** (named seam, not built) · **EXCLUDE** (not an entity in Ripple; may be an attribute or out of scope).

---

## 1. Controlled glossary (alphabetical, business meaning only)

| Term | Business meaning | Status |
|---|---|---|
| Acceptance Criterion | A verifiable condition that must be true for a commitment to count as delivered, or for a gate to pass | CORE NOW |
| Application Persona | A type of Ripple user defined by decisions, data ownership and cadence (P1, P2, P3) | CORE NOW (reference) |
| Approval | A recorded decision by an authorised role on a governed object (gate, commitment acceptance, scope, constraint, dependency confirmation) | CORE NOW |
| Assignment | A resource's planned contribution to one commitment over a period | CORE NOW |
| Assumption | A statement the team or a sponsor treats as true for modeling, awaiting or holding validation | CORE NOW |
| Availability Period | A dated statement of how available a resource is (e.g., PTO, partial allocation) | CORE NOW |
| Blocker | See Impediment | — |
| Calendar | See Availability Period; a team-level working calendar is an attribute set on Team | EXCLUDE as entity |
| Channel | The e-commerce property the family launches on; a named reference on Launch Scope | EXCLUDE as entity (attribute) |
| Commitment | A delivery obligation owned by exactly one team, with an outcome, consumers, acceptance conditions, a planned window and a state; the unit of coordination | CORE NOW |
| Commitment Consumer | The link stating that a team relies on a commitment's outcome, with the consumer's acknowledgement | CORE NOW |
| Constraint | A limit the plan must respect: target date, hard stop, buffer policy, QA-not-shorter-than-build rule; carries visibility | CORE NOW |
| Data Owner / Steward | The role or team accountable for a record; an attribute on governed entities, not an entity | EXCLUDE as entity |
| Deliverable | The concrete output of a commitment; represented by the commitment's outcome fields unless a commitment produces several distinct outputs | RESERVE |
| Dependency | A directed relationship stating that a successor commitment cannot start or finish until a predecessor commitment reaches a stated state | CORE NOW |
| Handoff | The artifact or readiness state passed from one team to another at a dependency; **Interface Contract is a kind of Handoff** | CORE NOW |
| Impediment | Something that stops (BLOCKER) or may stop (RISK) a commitment; raised by the owning team | CORE NOW |
| Issue | Merged into Impediment (BLOCKER) | EXCLUDE |
| Launch Initiative | The project: one cross-functional effort to launch one launch scope by a target date | CORE NOW |
| Launch Scope | The named thing being launched (product family + channel), held as a reference with no product attributes | CORE NOW (reference-only) |
| Launch Wave | A sub-release of the scope; not needed for a single-wave fixture | EXCLUDE |
| Market / Region | Not needed; no sponsor or lifecycle requirement | EXCLUDE |
| Milestone | A dated point in the plan; kind GATE (decision point with approvers) or EVENT (e.g., go-live) | CORE NOW |
| Organization Unit | Hierarchy above Team; no evidence it changes any decision | EXCLUDE |
| Phase | A named span of the lifecycle grouping commitments and milestones (L0–L9) | CORE NOW |
| Portfolio | A collection of programs prioritised together; no decision in a one-launch fixture | RESERVE |
| Product-Readiness Requirement | A condition the launch scope must satisfy in one readiness domain, with a responsible team and state; the bridge from "what is launched" to "what teams commit to" | CORE NOW |
| Program | The coordination container P1 runs; groups launch initiatives that share teams or dates | CORE NOW (thin) |
| Progress Update | A dated statement by the owning team of a commitment's progress measure, forecast date and optional impediment | CORE NOW |
| Project Role | A responsibility within a launch (LSO, Gate Approver, Cutover Lead, Team Manager, Program Manager) assigned to a user | CORE NOW |
| Resource | An individual or capacity unit that can be assigned, with seniority and domain familiarity | CORE NOW |
| Role Assignment | A user holding a project role, optionally scoped to a team, within a launch | CORE NOW |
| Skill | A named capability a resource may have at a level (domain familiarity is a skill) | CORE NOW (thin) |
| Source Reference | Where a fact came from: sponsor transcript locator, team decision, external research, synthetic design choice | CORE NOW |
| Stage Gate | See Milestone (kind GATE) | — |
| Status (derived) | On-track / off-track and similar; **computed, never entered**; not an entity | EXCLUDE as entity |
| Status History | The append-only record of state changes and value changes on governed entities | CORE NOW |
| Team | An internal functional unit that owns commitments and has one manager | CORE NOW |
| User | A Ripple account that can log in and act as a persona | CORE NOW |
| Validation Record | A sponsor's or reviewer's verdict on an assumption or a synthetic value: approve, reject, qualify | CORE NOW |

---

## 2. Entity inventory (challenged)

Format: business meaning · why Ripple needs it · what it is not · synthetic example · evidence/rationale · status · lifecycle.

### Planning hierarchy

**PORTFOLIO** — A set of programs prioritised together. *Needed for:* cross-launch prioritisation only. *Not:* a project. *Example:* "FY Digital Commerce portfolio". *Evidence:* the engineering-manager sponsor mentions "a cross-team project in like a portfolio … in a program" (Pt2 11:54); no decision in v1. **RESERVE.** Seam: Program carries an optional `portfolio_ref`, null in v1.

**PROGRAM** — The coordination container a program manager runs; in v1 it holds one launch initiative. *Needed:* P1's scope is the program (Stage 1); modularity requires Grainger to load "their own teams, project titles, scope" (Aug 28 minutes §5) under a container that is not the fixture. *Not:* the launch itself; not a portfolio. *Example:* "New-family onboarding program". *Rationale:* thin but keeps hierarchy loadable without schema change (Gate 4 test). **CORE NOW (thin).** No lifecycle beyond ACTIVE/CLOSED.

**LAUNCH INITIATIVE** — One project: launch one launch scope by a target date under a hard stop. *Needed:* the unit P1 plans, P3 judges, gates close. *Not:* a program, not a scope. *Example:* "Launch of product family F on channel W". *Evidence:* the whole engagement. **CORE NOW.** Lifecycle in `07_…` §2.1.

**LAUNCH SCOPE** — The named thing being launched: a family reference and channel reference; nothing else. *Needed:* readiness requirements and commitments must point at *what* is launched (Gate 0 §4 "references only"). *Not:* a product record; no attributes, SKUs, prices. *Example:* "Family F (reference id FAM-F), channel W". *Evidence:* Gate 0 §4; anti-PIM tripwire. **CORE NOW (reference-only).** Lifecycle DRAFT → APPROVED (via Approval by LSO at G0).

**PHASE** — A span of the lifecycle grouping commitments and milestones. *Needed:* the plan's shape, the team-to-phase matrix, and the sponsor's dev/QA/prod framing (Pt2 18:04). *Not:* a status. *Example:* L7 Integrated QA & release readiness. **CORE NOW.** Lifecycle PLANNED → ACTIVE → COMPLETE.

**MILESTONE (kind GATE | EVENT)** — A dated point. GATE carries acceptance criteria and approvals; EVENT (e.g., go-live) carries none. *Why merged:* a gate is a milestone with a decision; two entities would duplicate date, phase and status fields. *Not:* a phase; not a commitment. *Example:* G4 Release readiness (GATE); M-Live (EVENT). *Evidence:* Stage 2 gates; X-04 stage-gate. **CORE NOW.** Lifecycle in `07_…` §2.3.

### Organisation and access

**ORGANIZATION UNIT** — Hierarchy above teams. No persona decision depends on it; sponsors described teams, not departments, as the participants. **EXCLUDE.**

**TEAM** — Internal functional unit; owns commitments; has one manager; has a working calendar (attributes). *Needed:* one-owner invariant; padding tripwire; team-level capacity. *Not:* a persona; not a resource pool without members. *Example:* T6 Search & Merchandising. *Evidence:* Pt2 3:59, 32:56. **CORE NOW.**

**APPLICATION PERSONA** — Reference list P1/P2/P3 that drives permissions. *Needed:* CRUA matrix (Stage 1 §3). *Not:* a job title. **CORE NOW (reference).**

**PROJECT ROLE** — LSO, GATE_APPROVER, CUTOVER_LEAD, TEAM_MANAGER, PROGRAM_MANAGER, LEADERSHIP. *Needed:* Approval must record *which authority* decided; Stage 1 §6. *Not:* a persona. **CORE NOW (reference).**

**USER** — A Ripple account. *Needed:* multi-user POC (Aug 28 minutes §5 "persistence and multi-user access"); provenance ("entered by"). *Not:* a resource — a user may not be assigned work; a resource may not log in. *Example:* the manager of T2. **CORE NOW.**

**ROLE ASSIGNMENT** — User × Project Role × Launch (× Team when team-scoped). *Needed:* the same user may be Team Manager of T2 and Gate Approver for G2a; P1 is program-scoped. *Not:* an Assignment of work. **CORE NOW.**

**RESOURCE** — Individual or capacity unit with seniority and skills. *Needed:* "how long they think it will take … a function of seniority or knowledge of the domain" (Pt2 32:56); the PTO/junior event (Pt2 29:25). *Not:* a user. *Example:* "Senior engineer R-07, T7". **CORE NOW.**

**SKILL / RESOURCE SKILL** — Named capability with a level per resource; domain familiarity is modeled as a skill. *Needed:* Stage 5 must retain "seniority, skills, familiarity" for later phases (Phase Brief Stage 8 item 9); Assignment must say what the resource brings. *Not:* an HR competency framework. *Example:* "Search-platform configuration: proficient". **CORE NOW (thin).** Challenge noted: nothing consumes skill levels in v1; kept because adding them later would change Assignment's meaning.

**AVAILABILITY PERIOD** — Resource × from/to × availability fraction × reason. *Needed:* the sponsor's canonical event is PTO (Pt2 29:25); team calendars for later capacity work. *Not:* a shift roster. **CORE NOW.**

**CALENDAR** as an entity — replaced by team working-days attributes and Availability Periods. **EXCLUDE.**

### Delivery and handoff

**COMMITMENT** — The unit of coordination (Phase Brief §7.3). One owning team; outcome; ≥1 consumer or gate; acceptance criteria; planned window; state; dependencies. *Needed:* everything. *Not:* a task, ticket, story or test case (Pt2 23:41). *Example:* C-05 "Required-attribute completeness for channel", owner T2. **CORE NOW.** Lifecycle `07_…` §2.2. **Parent/child:** allowed one level deep only to express per-team test sub-commitments under C-25 (Stage 2 §3 T8); challenged in `07_…` §5 Q3.

**COMMITMENT CONSUMER** — Team × Commitment with acknowledgement state. *Needed:* multi-consumer commitments (C-05, C-07); the consumer's acknowledgement is the "no team letting the other team know" fix (Pt2 39:53). *Not:* a dependency (a consumer may rely on an outcome without a scheduled successor commitment). **CORE NOW.**

**DELIVERABLE** — Distinct output of a commitment. Challenged: every candidate commitment (C-01–C-33) has one outcome; a separate entity would be empty duplication. **RESERVE.** Seam: Commitment.outcome_description now; Deliverable table later if 1:n appears.

**ACCEPTANCE CRITERION** — Verifiable condition on a Commitment **or** a GATE milestone. *Needed:* "meaningful outcome and acceptance condition" (Phase Brief Stage 7); gate evidence (Stage 2 §3). *Not:* a test case. *Example:* "100 % of required channel attributes populated and validated". **CORE NOW.** Lifecycle OPEN → MET / NOT_MET / WAIVED.

**DEPENDENCY** — Predecessor commitment → successor commitment, with type (FINISH_TO_START default; others RESERVE), required predecessor state, and state DECLARED → ACKNOWLEDGED → CONFIRMED → SATISFIED / REJECTED. *Needed:* propagation later; the dependency register P1 stewards now (Stage 1 §2). *Not:* a consumer link. *Example:* C-17 depends on C-05 and C-07. **CORE NOW.**

**HANDOFF (kind ARTIFACT | READINESS_STATE | INTERFACE_CONTRACT)** — What passes at a dependency: from team, to team, description, agreed/versioned flag. *Needed:* H-1–H-10; the engineering-manager sponsor's contract pain (Pt2 38:27) — the single most specific failure mode sponsors gave. *Why not a separate Interface Contract entity:* under the readiness-shaped reading there may be zero contracts; under the delivery-shaped reading many. A kind attribute holds both; Q12 decides how many rows, not the schema. *Not:* the artifact content itself. **CORE NOW.** Lifecycle PROPOSED → AGREED → CHANGED (new version) → RETIRED.

**APPROVAL** — Decision record: object (gate, commitment, scope, constraint, dependency, assumption), approver role assignment, outcome (APPROVED | REJECTED | WAIVED | QUALIFIED), rationale, as-of. *Needed:* every Approve cell in Stage 1 §3; leadership's off-system decisions recorded by P1 (Stage 1 §5). *Not:* a status. *Example:* T10 GA approves G4 with QUALIFIED "one medium finding accepted by P1". **CORE NOW.** Merges the Stage 1 "decision/escalation record": an escalation is an Approval requested from a higher role.

**CONSTRAINT (kind TARGET_DATE | HARD_STOP | BUFFER_POLICY | QA_NOT_SHORTER_THAN_BUILD | OTHER)** — A limit on a launch, phase or commitment, with `visibility` (ALL | PRIVILEGED). *Needed:* the two-date guardrail (4 Sep); QA rule (Pt2 18:04); buffer (Pt2 18:04). *Not:* a milestone (a hard stop is not a planned event). *Example:* HARD_STOP 2026-12-31 PRIVILEGED; TARGET_DATE 2026-12-04 ALL. **CORE NOW.** Visibility answer (Q4) changes a row value, not the schema.

**PROGRESS UPDATE** — Commitment × as-of × measure (done / total, unit) × forecast completion × narrative reason code × optional Impediment. *Needed:* the engineer sponsor's shape (Pt2 24:00); derived status reads the latest update. *Not:* a status; not a comment. **CORE NOW.** Append-only.

**IMPEDIMENT (kind BLOCKER | RISK)** — Raised by owning team against a commitment; may name a blocking team or dependency; state OPEN → ESCALATED → RESOLVED / ACCEPTED. *Why merged:* same owner, same lifecycle, same fields; differ only in whether work has stopped (Stage 1 §4.3 "classify blocker vs risk"). *Not:* the engagement's own RAID log. *Example:* BLOCKER on C-17: "index job cannot run until C-05 complete". **CORE NOW.**

**ASSIGNMENT** — Resource × Commitment × from/to × planned effort fraction. *Needed:* "adding a resource who might be more junior" (Pt2 9:09); over-assignment check (Stage 7). *Not:* a role assignment. **CORE NOW.**

### Product-launch context

**PRODUCT-READINESS REQUIREMENT** — Domain (PRODUCT_DATA | CONTENT | PRICING | AVAILABILITY | SEARCH | EXPERIENCE | PLATFORM | QA | RELIABILITY | SECURITY | ANALYTICS) × responsible team × acceptance condition × state. *Needed:* the bridge between Launch Scope and commitments; guarantees every domain has an owner (Stage 7 adversarial case "requirement with no responsible team"). *Not:* an attribute definition, a spec, a PIM completeness rule — it says *that* data must be complete, never *which* fields. *Example:* "PRODUCT_DATA: family F attribute-complete for channel W — T2". **CORE NOW.** Lifecycle DEFINED → COMMITTED (≥1 commitment) → SATISFIED / WAIVED.

**PRODUCT FAMILY / CATEGORY reference, CHANNEL** — attributes of Launch Scope. **EXCLUDE as entities.** **LAUNCH WAVE, MARKET/REGION** — **EXCLUDE**; no fixture or sponsor need; adding later is one nullable reference on Launch Scope.

### Governance and traceability

**SOURCE REFERENCE** — Type (SPONSOR_TRANSCRIPT | SPONSOR_MINUTES | TEAM_DECISION | TEAM_DESIGN_CHOICE | EXTERNAL_RESEARCH | SYNTHETIC_RULE) × locator × accessed/issued date. *Needed:* Phase Brief §7.4 — entered vs assumed vs derived must never be undifferentiated; Gate 4 must "prevent unsupported Grainger claims from being embedded as data". *Not:* a citation style. **CORE NOW.**

**ASSUMPTION** — Statement × rationale × source reference × state STATED → UNDER_REVIEW → VALIDATED / REJECTED / QUALIFIED × supersedes. *Needed:* sponsors offered to "validate assumptions as the model is developed" (Sep 4 minutes); every synthetic value must trace to a rule or assumption (Phase Brief Stage 5). *Not:* a risk. **CORE NOW.**

**VALIDATION RECORD** — Assumption (or governed value) × validator role assignment × verdict × as-of × note. *Needed:* Stage 8 records sponsor answers as evidence and never rewrites silently. *Not:* an Approval (Approval governs plan objects; Validation governs modeling claims). **CORE NOW.**

**DATA OWNER / STEWARD** — attribute `owning_team` / `steward_role` on governed entities. **EXCLUDE as entity.**

**STATUS HISTORY** — Append-only: entity type, entity id, field, old value, new value, changed by user, as-of, source reference. *Needed:* P1 trust need "see why a date moved" (Stage 1 §3.10); future computation must attach without overwriting baseline (Phase Brief §7.6). **CORE NOW.**

**AUDIT METADATA** — cross-cutting fields (created/updated by/at, version, synthetic flag), not an entity. **EXCLUDE as entity; CORE as fields (Stage 4).**

**DERIVED STATUS** (on-track/off-track, red/green) — computed from Progress Update, Constraint and Dependency; never stored as an entered value. Storing computed results is a Stage 4+ decision about *result* tables, kept separate from baseline. **EXCLUDE as entered entity.**

---

## 3. Counts

CORE NOW entities: Program, Launch Initiative, Launch Scope, Phase, Milestone, Team, Application Persona, Project Role, User, Role Assignment, Resource, Skill, Resource Skill, Availability Period, Commitment, Commitment Consumer, Acceptance Criterion, Dependency, Handoff, Approval, Constraint, Progress Update, Impediment, Assignment, Product-Readiness Requirement, Source Reference, Assumption, Validation Record, Status History — **29**.
RESERVE: Portfolio, Deliverable — 2. EXCLUDE as entities: Organization Unit, Calendar, Issue, Launch Wave, Market/Region, Channel, Product Family, Data Owner, Audit Metadata, Derived Status — 10.
