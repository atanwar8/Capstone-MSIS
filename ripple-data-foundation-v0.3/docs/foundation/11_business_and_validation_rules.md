# 11_BUSINESS_AND_VALIDATION_RULES — Ripple Data Foundation, Stage 4

**Document:** `11_business_and_validation_rules.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Approval state:** TEAM DRAFT for Gate 4 review. **Not sponsor-approved.** Technology-neutral; rules are stated in business terms, not as constraints in any database language.
**Depends on:** `09_logical_data_model.md` v0.1; `10_data_dictionary.md` v0.1; invariants I-01–I-22 and state models in `07_conceptual_data_model.md` v0.1.

---

## 0. How rules are stated

| Column | Meaning |
|---|---|
| ID | Referenced from the Validation column in `10_…` |
| Rule | Business statement; "must" = hard rule |
| Scope | F field · R record · X cross-record · P package |
| When | L at load / authoring (Stage 6–7 checks) · T at a state transition · V at human review (cannot be machine-checked reliably) |
| On failure | FAIL — the package or transition is rejected · WARN — recorded as a Stage 7 finding requiring an explicit, approved limitation |
| Basis | Invariant, relationship, sponsor locator or brief clause |

Rules that need a sponsor answer to be finished are marked **[OPEN: …]**.

---

## 1. Keys, references and polymorphism

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-KEY-01 | Every identifier matches `^[A-Z]{2,4}-[A-Z0-9]{2,8}$` and its prefix matches the entity's registered prefix | F | L | FAIL | `09_…` §2.1–2.2 |
| V-KEY-02 | Identifiers are unique within their entity within the package and never reused after archive | X | L | FAIL | Stage 7 "identifiers unique and stable" |
| V-KEY-03 | Every REF field resolves to a record of the declared entity in the same package | F | L | FAIL | K-02; Stage 7 "every reference resolves" |
| V-POLY-01 | `target_entity_type` is in the allowed set for the citing entity: APPROVAL → APPROVAL_OBJECT_TYPE; CONSTRAINT → CONSTRAINT_TARGET_TYPE; RECORD_SOURCE, RECORD_ASSUMPTION, STATUS_HISTORY, VALIDATION_RECORD → any governed or link entity type | F | L | FAIL | `09_…` §2.4 |
| V-POLY-02 | `target_record_id` resolves in the collection named by `target_entity_type` | X | L | FAIL | `09_…` §2.4 |
| V-REF-01 | Reference-list codes match `^[A-Z][A-Z0-9_]{1,39}$` and are unique within their list | F | L | FAIL | profile R |
| V-REF-02 | A CODE field holds an `active_flag = true` value of its list at the time the record is created or the field changed; inactive codes may persist on existing records | F | L, T | FAIL | profile R |
| V-REF-03 | `list_kind = CLOSED` lists may not gain, lose or rename codes through a data load | P | L | FAIL | `09_…` §5.0 |
| V-ENUM-01 | For every CLOSED enumeration shipped in ENUMERATION_VALUE, the code set equals the set in `09_…` §5.1 exactly | P | L | FAIL | `09_…` §5.0 |

## 2. Package, system and provenance

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-PKG-01 | `schema_version` matches the model version this rule set belongs to | P | L | FAIL | `09_…` §8.3 |
| V-PKG-02 | `data_origin` must be SYNTHETIC in this phase; SPONSOR_PROVIDED and MIXED are rejected | P | L | FAIL | CONFIRMED: no Grainger data (Aug 28; Pt2); Gate 4 |
| V-PKG-03 | `generation_seed` is required when any record cites a SOURCE_REFERENCE of type SYNTHETIC_RULE whose title names a generator rather than a hand-authoring rule | P | L | WARN | Phase Brief Stage 5 "fixed random seed" |
| V-PKG-04 | `parent_package_id` must be null (RESERVE) | P | L | FAIL | K-07 |
| V-SYS-01 | `updated_at ≥ created_at`; `archived_at ≥ created_at` | R | L | FAIL | profile G |
| V-SYS-02 | `revision_no` equals 1 + the number of STATUS_HISTORY rows for the record with `source_type_code ≠ SYSTEM` | X | L | WARN | profile G; I-19 |
| V-SYS-03 | `corrects_record_id` points to an earlier record of the same entity with the same target; the corrected record is not itself a correction of the corrector (no cycle) | X | L | FAIL | profile A |
| V-EFF-01 | `effective_to`, when present, ≥ `effective_from` | R | L | FAIL | profile E |
| V-TXT-01 | Free-text fields contain no resolvable identifier pattern unless the same relationship exists as a REF or link (P-08), and no term from the package's prohibited-terms list (P-09) | F | L | FAIL | Gate 3 free-text rule; Phase Brief Stage 5 "no imitation" |
| V-TXT-02 | `planning_label` matches `^[A-Z]{1,3}-?[0-9A-Za-z]{1,6}$` and is unique within its entity and launch; it carries no meaning any rule reads | F | L | FAIL | `09_…` §2.2 |
| V-PROV-01 | Every governed (G) and link (L) record has ≥1 RECORD_SOURCE with `field_name` null | X | L | FAIL | I-17; P-01 |
| V-PROV-02 | A SOURCE_REFERENCE of type SPONSOR_TRANSCRIPT, SPONSOR_MINUTES, SPONSOR_WRITTEN, CASE_DOCUMENT or EXTERNAL_RESEARCH has a non-null `locator`; EXTERNAL_RESEARCH locators include an access date | R | L | FAIL | P-02; project source discipline |
| V-PROV-03 | A record whose RECORD_SOURCE rows are all SPONSOR_* types still carries `synthetic_flag = true` while `data_origin = SYNTHETIC`; the citation `note` must say the value is synthetic and the source is motivation | X | L | FAIL | P-03 |
| V-PROV-04 | No record may have `synthetic_flag = false` while `data_origin = SYNTHETIC` | X | L | FAIL | P-04; Gate 4 second test |
| V-PROV-05 | Every non-null ASSUMED-class field (list in `10_…` §2) has ≥1 RECORD_ASSUMPTION at field level, or the record has one at record level whose ASSUMPTION `category_code` matches the field's nature (DURATION for dates, CAPACITY for fractions, …) | X | L | FAIL | P-05; Stage 7 "unsupported numeric assumptions" |
| V-PROV-06 | `ASSUMPTION.state_code` changes only by (a) a new VALIDATION_RECORD targeting it (STATED/UNDER_REVIEW → VALIDATED/REJECTED/QUALIFIED) or (b) another assumption's `supersedes_assumption_id` naming it (→ SUPERSEDED); the STATUS_HISTORY row must reference the causing record in `reason_note` | T | T | FAIL | I-18; P-06 |
| V-PROV-07 | No field of any entity has class FUTURE_DERIVED; no field named or meaning status/RAG/on-track exists on a baseline entity | P | V | FAIL | I-13; P-07 |
| V-PROV-08 | = V-TXT-01 first clause, listed here because it is the provenance-side statement of the same check | — | — | — | — |
| V-PROV-09 | The prohibited-terms list is applied at load; the list itself is not shipped inside the package | P | L | FAIL | P-09 |

## 3. Planning hierarchy

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-PRG-01 | PROGRAM may move to CLOSED only when no LAUNCH_INITIATIVE in it is PLANNED, ACTIVE or LIVE | T | T | FAIL | R01 archive behaviour |
| V-PRG-02 | `portfolio_ref` must be null while Portfolio is RESERVE | F | L | FAIL | R02 |
| V-LI-01 | LAUNCH_STATE transitions: PLANNED→ACTIVE, ACTIVE→LIVE, LIVE→CLOSED, PLANNED/ACTIVE→CANCELLED; no others | T | T | FAIL | `07_…` §2.1 |
| V-LI-02 | PLANNED→ACTIVE requires the launch's plan-committed GATE (the gate with `closes_phase_flag` on the lowest-sequence phase that has one) PASSED; ACTIVE→LIVE requires an APPROVAL kind GATE_OUTCOME outcome APPROVED on the go/no-go gate and the EVENT milestone REACHED; LIVE→CLOSED requires the final GATE PASSED or WAIVED | X | T | FAIL | `07_…` §2.1 |
| V-LI-03 | Every LAUNCH_INITIATIVE has ≥1 PHASE, ≥1 MILESTONE of kind GATE, exactly one LAUNCH_SCOPE, ≥1 active CONSTRAINT of kind TARGET_DATE and ≥1 of kind HARD_STOP **[OPEN: S4-Q10 — HARD_STOP requirement rests on the 4 Sep passage only]** | X | L | FAIL | I-08 |
| V-LS-01 | `LAUNCH_SCOPE.launch_id` is unique (one scope per launch) | X | L | FAIL | R03 |
| V-LS-02 | `family_ref`, `family_display_name` and `channel_ref` contain no attribute names, attribute values, SKU lists, prices, quantities, asset names or taxonomy paths — review checks that the scope reads as a *name*, not a spec | F | V | FAIL | I-20; PIM tripwire |
| V-LS-03 | SCOPE_STATE DRAFT→APPROVED requires an APPROVAL (target LAUNCH_SCOPE, kind SCOPE_APPROVAL, outcome APPROVED) whose approver holds LAUNCH_SCOPE_OWNER for that launch | T | T | FAIL | Stage 1 §2 row 1 (TEAM PROPOSAL) |
| V-LS-04 | `launch_wave_ref` and `market_ref` must be null | F | L | FAIL | `06_…` EXCLUDE |
| V-RQ-01 | A PRODUCT_READINESS_REQUIREMENT may enter COMMITTED only when ≥1 REQUIREMENT_COMMITMENT links it to a COMMITMENT in state ≥ ACCEPTED whose `owner_team_id` = `responsible_team_id` | X | T | FAIL | I-07; R06 invariant |
| V-RQ-02 | `acceptance_condition` states a readiness outcome, not a field list, threshold table, price or quantity; reviewer test: "could this be pasted into a PIM as a rule?" — if yes, FAIL | F | V | FAIL | `04_…` §6.2 |
| V-RQ-03 | REQUIREMENT_STATE transitions DEFINED→COMMITTED→SATISFIED / WAIVED; SATISFIED requires every linked commitment DELIVERED or CLOSED and the GATE fed by those commitments PASSED; WAIVED requires an APPROVAL kind WAIVER by P1 with `rationale` | T | T | FAIL | `07_…` §2.8 |
| V-RQ-04 | Every requirement's `responsible_team_id` team owns ≥1 commitment in the same launch (no responsible team without work) | X | L | WARN | Stage 7 "requirement with no responsible team" (extended) |
| V-RQC-01 | The linked commitment's phase belongs to the same launch as the requirement's scope | X | L | FAIL | R06 |
| V-PH-01 | `sequence_no` unique within the launch; gaps allowed | X | L | FAIL | R07 |
| V-PH-02 | `planned_start ≤ planned_end` | R | L | FAIL | Stage 7 "contradictory phase dates" |
| V-PH-03 | Every phase window ends on or before the launch's active HARD_STOP `date_value`; a phase ending after TARGET_DATE is WARN (it is allowed only for post-launch phases) | X | L | FAIL / WARN | I-08 spirit; `04_…` L9 |
| V-MS-01 | `kind_code` is immutable after creation | F | T | FAIL | `06_…` |
| V-MS-02 | `planned_date` lies within its phase's window unless an APPROVAL kind PHASE_WINDOW_EXCEPTION targets the milestone | X | L | FAIL | I-10 (extended to milestones) |
| V-MS-03 | `state_code` ∈ GATE_STATE when kind GATE; ∈ EVENT_STATE when kind EVENT | F | L | FAIL | `07_…` §2.3 |
| V-MS-04 | GATE PLANNED→OPEN when every feeding commitment (E20) is DELIVERED/CLOSED **or** `planned_date` is reached; OPEN→PASSED requires every ACCEPTANCE_CRITERION of the milestone MET or WAIVED **and**, for every GATE_APPROVER role assignment scoped to it, one APPROVAL kind GATE_OUTCOME with outcome APPROVED or QUALIFIED | X | T | FAIL | `07_…` §2.3 |
| V-MS-05 | OPEN→FAILED when any GATE_OUTCOME approval on the gate has outcome REJECTED | X | T | FAIL | `07_…` §2.3 |
| V-MS-06 | OPEN→WAIVED requires an APPROVAL kind WAIVER by PROGRAM_MANAGER with `rationale`; the waiver is readable by P3 (visibility follows the milestone, S0) | X | T | FAIL | `07_…` §2.3 |
| V-MS-07 | At most one milestone per phase has `closes_phase_flag = true`, and it is of kind GATE | X | L | FAIL | R09 invariant |
| V-MS-08 | Every GATE milestone has ≥1 COMMITMENT_MILESTONE row and ≥1 ACCEPTANCE_CRITERION; EVENT milestones have zero criteria | X | L | FAIL | I-06; R13 |

## 4. Organisation, users, roles, resources

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-TM-01 | `working_week_pattern_code = CUSTOM` requires a RECORD_ASSUMPTION at field level describing the pattern | X | L | FAIL | `09_…` §5.1 |
| V-TM-02 | `standard_day_hours` in 1.00–12.00 when present | F | L | FAIL | range sanity |
| V-TM-03 | Every TEAM in a package owns ≥1 COMMITMENT **and** appears as `consumer_team_id` on ≥1 COMMITMENT_CONSUMER or as `responsible_team_id` on ≥1 requirement | X | L | WARN | Team-padding tripwire (`00_…` §6) |
| V-TM-04 | Every TEAM has exactly one active TEAM_MANAGER role assignment on every date on which it owns a non-terminal commitment | X | L | FAIL | `06_…` Team "has one manager" |
| V-PR-01 | `persona_code` mapping is fixed: PROGRAM_MANAGER→P1; TEAM_MANAGER, LAUNCH_SCOPE_OWNER, GATE_APPROVER, CUTOVER_LEAD→P2; LEADERSHIP→P3 | F | L | FAIL | R28; Stage 1 §7 **[OPEN: Q6 — LSO may become a persona]** |
| V-PR-02 | `scope_type_code` mapping is fixed: PROGRAM_MANAGER, LEADERSHIP→PROGRAM; LAUNCH_SCOPE_OWNER, CUTOVER_LEAD→LAUNCH; TEAM_MANAGER→TEAM; GATE_APPROVER→MILESTONE | F | L | FAIL | `09_…` §1.3 items 9–10 |
| V-USR-01 | `account_ref` matches its pattern, contains no `@`, and no prohibited term | F | L | FAIL | S3 handling; P-09 |
| V-USR-02 | A USER with `active_flag = false` holds no ROLE_ASSIGNMENT active on any date after deactivation | X | L, T | FAIL | access model |
| V-USR-03 | Exactly one USER per package has `is_author_account_flag = true`; it holds no ROLE_ASSIGNMENT and is the `created_by_user_id` of every fixture-authored record | X | L | FAIL | provenance of authoring |
| V-RA-01 | (reserved — numbering kept aligned with `10_…`) | — | — | — | — |
| V-RA-02 | Scope fields present exactly as `PROJECT_ROLE.scope_type_code` requires: PROGRAM → launch/team/milestone null; LAUNCH → launch set, team/milestone null; TEAM → launch and team set, milestone null; MILESTONE → launch and milestone set, team null. `launch_id`, when set, belongs to `program_id`; `milestone_id`, when set, belongs to `launch_id` | X | L | FAIL | `09_…` §1.3 items 9–10 |
| V-RA-03 | At most one active TEAM_MANAGER assignment per team on any date | X | L, T | FAIL | R26 invariant |
| V-RA-04 | A GATE_APPROVER assignment's milestone is of kind GATE | X | L | FAIL | `06_…` |
| V-RA-05 | At most one active LAUNCH_SCOPE_OWNER per launch on any date; at most one active PROGRAM_MANAGER per program on any date **[OPEN: Q1 — may be two people]** | X | L, T | FAIL / WARN | R26 invariant; Stage 1 A1.1 |
| V-RA-06 | A user may hold several roles concurrently (e.g., TEAM_MANAGER and GATE_APPROVER); no rule forbids it | — | — | — | Stage 1 §7; `05_…` §1.3 |
| V-RS-01 | `RESOURCE.user_id` is unique when not null; the linked user is active | X | L | FAIL | R29 |
| V-RS-02 | `base_capacity_fraction` in 0.000–1.000; a value of 0 requires a RECORD_ASSUMPTION explaining why the resource exists | F, X | L | FAIL / WARN | I-14 basis |
| V-RS-03 | `is_capacity_unit_flag = true` requires `user_id` null | R | L | FAIL | `06_…` Resource vs User |
| V-AV-01 | AVAILABILITY_PERIOD rows for one resource do not overlap; `effective_to` required | X | L | FAIL | R24 invariant |
| V-AV-02 | `availability_fraction` in 0.000–1.000 | F | L | FAIL | — |
| V-AV-03 | AVAILABILITY_PERIOD rows are never updated in place; a correction archives the row and creates a new one | T | T | FAIL | R24 "append-only" |

## 5. Commitments, consumers, criteria, milestones links

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-CMT-01 | Exactly one `owner_team_id`; the field is never null and never a list | F | L | FAIL | I-01; Stage 7 "missing owner", "duplicate ownership" |
| V-CMT-02 | A commitment whose `parent_commitment_id` is set must reference a commitment whose own `parent_commitment_id` is null (depth ≤ 1) | X | L | FAIL | I-11 |
| V-CMT-03 | A child commitment's `owner_team_id` ≠ its parent's `owner_team_id`; a parent has ≥2 children | X | L | FAIL / WARN | I-11 (converging shape) **[OPEN: S3-Q3]** |
| V-CMT-04 | `outcome_description` and `display_name` describe a team-level outcome; reviewer tests: (a) would this be one Jira ticket? (b) does it name an individual? (c) is it a test case? Any "yes" = FAIL | F | V | FAIL | Pt2 23:41; I-21; task-creep tripwire |
| V-CMT-05 | `planned_start ≤ planned_end` | R | L | FAIL | — |
| V-CMT-06 | The commitment window lies inside its phase window unless an APPROVAL kind PHASE_WINDOW_EXCEPTION targets the commitment | X | L | FAIL | I-10 |
| V-CMT-07 | Where a CONSTRAINT kind QA_NOT_SHORTER_THAN_BUILD applies to the launch (or the commitment), every commitment identified as validating another (a child of a converging test parent, or a commitment whose linked requirement domain is QA) has a window length ≥ `numeric_value` × the length of the commitment(s) it validates, as declared by DEPENDENCY rows with `rationale` naming validation | X | L | FAIL | Pt2 18:04 (CONFIRMED rule); **[OPEN: S2-Q8 — rule vs rule of thumb sets FAIL vs WARN]** |
| V-CMT-08 | `planned_effort_unit_code` is set iff `planned_effort_value` is set | R | L | FAIL | — |
| V-CMT-09 | COMMITMENT_STATE transitions: DRAFT→PROPOSED→ACCEPTED→IN_PROGRESS→DELIVERED→CLOSED; any non-terminal→CANCELLED; no backwards transition without an APPROVAL kind REBASELINE | T | T | FAIL | `07_…` §2.2 |
| V-CMT-10 | →ACCEPTED requires: ≥1 ACCEPTANCE_CRITERION; (≥1 COMMITMENT_CONSUMER or ≥1 COMMITMENT_MILESTONE); an APPROVAL kind COMMITMENT_ACCEPTANCE outcome APPROVED by PROGRAM_MANAGER; the acting role in STATUS_HISTORY is the owning TEAM_MANAGER | X | T | FAIL | I-02; Stage 1 §2 "accept commitment" |
| V-CMT-11 | →DELIVERED requires every criterion of the commitment MET or WAIVED and ≥1 PROGRESS_UPDATE with `measure_done = measure_total` | X | T | FAIL | `07_…` §2.2 |
| V-CMT-12 | →CLOSED requires every COMMITMENT_CONSUMER `ack_state_code = RECEIVED`, or an APPROVAL kind WAIVER by PROGRAM_MANAGER naming the unacknowledged consumers in `rationale` | X | T | FAIL | `07_…` §2.2 |
| V-CMT-13 | →IN_PROGRESS occurs when the first PROGRESS_UPDATE is recorded; the STATUS_HISTORY row's `reason_note` names that update | X | T | FAIL | `07_…` §2.2 |
| V-CMT-14 | A commitment in state ≥ ACCEPTED satisfies ≥1 requirement (E06) **or** its `outcome_description` states a delivery-shaped outcome that a reviewer accepts as launch-significant (e.g., a test plan) | X | V | WARN | R06 optionality; §7.3 "significance" |
| V-CC-01 | `consumer_team_id ≠ COMMITMENT.owner_team_id`; each (commitment, team) pair at most once | X | L | FAIL | I-03; R11 |
| V-CC-02 | CONSUMER_ACK_STATE transitions PENDING→ACKNOWLEDGED→RECEIVED; PENDING/ACKNOWLEDGED→DISPUTED→ACKNOWLEDGED; acting role must be the consumer team's TEAM_MANAGER; DISPUTED requires `reason_note` in STATUS_HISTORY | T | T | FAIL | `07_…` §2.2; Pt2 39:53 |
| V-CM-01 | Commitment and milestone belong to the same launch | X | L | FAIL | R14 |
| V-CM-02 | `COMMITMENT.planned_end ≤ MILESTONE.planned_date` for every feeding link, unless a PHASE_WINDOW_EXCEPTION approval targets the commitment | X | L | WARN | readiness basis of gates |
| V-AC-01 | Exactly one of `commitment_id`, `milestone_id` is non-null | R | L | FAIL | R12/R13 "exactly one parent" |
| V-AC-02 | When `milestone_id` is set, that milestone is of kind GATE | X | L | FAIL | R13 |
| V-AC-03 | `condition_text` states a verifiable condition, not a procedure; reviewer test: "is this a test case or a checklist step?" = FAIL | F | V | FAIL | `06_…` "not a test case" |
| V-AC-04 | CRITERION_STATE OPEN→MET/NOT_MET by the parent's owner (commitment: TEAM_MANAGER of owner; gate: the GATE_APPROVER); →WAIVED requires an APPROVAL kind WAIVER by PROGRAM_MANAGER with `rationale` | T | T | FAIL | `06_…`; Stage 1 §2 |

## 6. Dependencies and handoffs

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-DEP-01 | `predecessor_commitment_id ≠ successor_commitment_id` | R | L | FAIL | I-04; Stage 7 |
| V-DEP-02 | Both commitments belong to the same launch (cross-launch dependencies are RESERVE with the Portfolio seam) | X | L | FAIL | K-07 |
| V-DEP-03 | `type_code` must be FINISH_TO_START in v1 | F | L | FAIL | `06_…` RESERVE types |
| V-DEP-04 | `required_predecessor_state_code` ∈ {DELIVERED, CLOSED} | F | L | FAIL | R15 invariant |
| V-DEP-05 | `lag_days ≥ 0`; a non-zero lag requires a field-level RECORD_ASSUMPTION | F, X | L | FAIL | — |
| V-DEP-06 | The directed graph of DEPENDENCY rows with `schedule_bearing_flag = true` and state ≠ REJECTED contains no cycle | X | L | FAIL | I-04; Stage 7 "dependency cycle" |
| V-DEP-07 | DEPENDENCY_STATE transitions and acting roles: DECLARED (by successor's TEAM_MANAGER) → ACKNOWLEDGED (by predecessor's TEAM_MANAGER) → CONFIRMED (by PROGRAM_MANAGER, with APPROVAL kind DEPENDENCY_CONFIRMATION) → SATISFIED (system, per V-DEP-08); DECLARED/ACKNOWLEDGED → REJECTED (by predecessor's TEAM_MANAGER or PROGRAM_MANAGER with `reason_note`) | T | T | FAIL | `07_…` §2.4; Pt2 32:56, 39:53 |
| V-DEP-08 | →SATISFIED iff the predecessor's `state_code` reaches `required_predecessor_state_code`; the successor may not enter IN_PROGRESS while any CONFIRMED schedule-bearing FINISH_TO_START dependency is unsatisfied unless an APPROVAL kind PHASE_WINDOW_EXCEPTION targets the successor | X | T | FAIL / WARN | R15; `07_…` §2.4 |
| V-DEP-09 | A successor's `planned_start` ≥ every CONFIRMED schedule-bearing predecessor's `planned_end` + `lag_days` (baseline consistency; not propagation) | X | L | WARN | Stage 7 "hard stop earlier than required predecessor completion" (baseline form) |
| V-DEP-10 | Every commitment with `planned_start` after the launch's first phase and no incoming CONFIRMED dependency and no COMMITMENT_CONSUMER as consumer is reported for review (possible missing dependency) | X | V | WARN | Stage 5 topology plan |
| V-HO-01 | `version_no` = 1 when `previous_version_id` is null; otherwise = previous version's `version_no` + 1 | X | L | FAIL | `09_…` §1.3 item 5 |
| V-HO-02 | `previous_version_id` references a HANDOFF of the same `dependency_id` in state CHANGED or RETIRED | X | L | FAIL | `07_…` §2.5 |
| V-HO-03 | At most one HANDOFF per dependency in state PROPOSED or AGREED; transitions PROPOSED→AGREED (by receiver's TEAM_MANAGER, recorded in STATUS_HISTORY), AGREED→CHANGED (by provider's TEAM_MANAGER; a new version row in PROPOSED must exist in the same transaction), AGREED/CHANGED→RETIRED (when the dependency is SATISFIED or REJECTED) | X | T | FAIL | `07_…` §2.5; Pt2 38:27 |
| V-HO-04 | Provider and receiver are derived (predecessor owner, successor owner) and therefore always distinct by V-DEP-01 + V-CC-01; no stored team fields exist on HANDOFF | — | — | — | I-05 by construction |
| V-HO-05 | `terms_summary` is a summary; it may not contain schema fragments, field lists, endpoint definitions or payload examples (reviewer check) | F | V | FAIL | `06_…` "not the artifact content" |

## 7. Assignments and capacity

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-ASG-01 | The commitment's `owner_team_id` equals the resource's `team_id` **[OPEN: S3-Q5 — loaned resources; default forbid]** | X | L | FAIL | I-15 |
| V-ASG-02 | Assignment window lies inside the commitment's planned window | X | L | FAIL | R22 invariant |
| V-ASG-03 | For every resource and every working day (per its team's `working_week_pattern_code`), Σ `effort_fraction` over assignments active that day ≤ `base_capacity_fraction` × the `availability_fraction` of any AVAILABILITY_PERIOD covering that day (1.000 if none) | X | L | FAIL | I-14; Stage 7 "assigned beyond availability" |
| V-ASG-04 | Overlapping assignments of the same resource to the same commitment are forbidden | X | L | FAIL | uniqueness |
| V-ASG-05 | A commitment in state ≥ ACCEPTED with zero assignments is reported (staffing not stated) | X | V | WARN | Pt2 3:59 (team decides staffing) |

## 8. Progress, impediments, approvals, constraints

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-PU-01 | A PROGRESS_UPDATE may target only a commitment in state ACCEPTED, IN_PROGRESS or DELIVERED | X | L, T | FAIL | `07_…` §2.2 |
| V-PU-02 | `as_of` strictly greater than every earlier update's `as_of` for the same commitment | X | L | FAIL | I-12 |
| V-PU-03 | `0 ≤ measure_done ≤ measure_total`; `measure_total > 0`; `measure_unit_code` constant across a commitment's updates unless `reason_code = SCOPE_GREW` or ESTIMATE_REVISED with `narrative` | R, X | L | FAIL | I-12; Pt2 24:00 |
| V-PU-04 | `forecast_completion_date` is never null; "don't know" is expressed by `reason_code` (e.g., DEPENDENCY_LATE) plus `narrative`, never by a null or a sentinel | F | L | FAIL | K-03; "structured data points" (Pt2 32:56) |
| V-PU-05 | `reported_by_role_assignment_id` is a TEAM_MANAGER assignment for the commitment's owner team, active at `as_of` | X | L | FAIL | Stage 1 invariant 1; I-12 |
| V-PU-06 | Updates are never modified; a correction is a new update with `corrects_record_id` and a later `as_of` | T | T | FAIL | profile A |
| V-IMP-01 | An IMPEDIMENT of kind BLOCKER in state OPEN or ESCALATED requires the commitment's latest PROGRESS_UPDATE `reason_code ≠ ON_PLAN` | X | L | WARN | R19 invariant |
| V-IMP-02 | `caused_by_dependency_id`, when set, references a dependency whose `successor_commitment_id` = this impediment's `commitment_id` | X | L | FAIL | R20 |
| V-IMP-03 | `blocking_team_id` is null when `caused_by_dependency_id` is set; when set, ≠ the commitment's owner team | X | L | FAIL | `09_…` §1.3 item 7 |
| V-IMP-04 | `external_cause_flag = true` requires a RECORD_ASSUMPTION whose ASSUMPTION `category_code = EXTERNAL_INPUT`, and `caused_by_dependency_id` and `blocking_team_id` both null | X | L | FAIL | C-14 fixture; S2-Q9 |
| V-IMP-05 | `raised_in_update_id`, when set, references an update of the same commitment with `as_of` ≤ `raised_on` end of day | X | L | FAIL | R21 |
| V-IMP-06 | `target_resolution_date ≥ raised_on` | R | L | FAIL | — |
| V-IMP-07 | IMPEDIMENT_STATE transitions OPEN→ESCALATED (creates an APPROVAL kind ESCALATION_DECISION outcome PENDING targeting the impediment, by PROGRAM_MANAGER or, when a PRIVILEGED constraint is threatened, LEADERSHIP) → RESOLVED / ACCEPTED (the pending approval must be APPROVED/QUALIFIED/REJECTED first); OPEN→RESOLVED by the owning TEAM_MANAGER | T | T | FAIL | `07_…` §2.6 |
| V-IMP-08 | `likelihood_code` and `impact_code` must be null (RESERVE) | F | L | FAIL | S3-Q4 default |
| V-APR-01 | `kind_code` allowed per `target_entity_type`: MILESTONE → GATE_OUTCOME, WAIVER, PHASE_WINDOW_EXCEPTION; COMMITMENT → COMMITMENT_ACCEPTANCE, WAIVER, PHASE_WINDOW_EXCEPTION, REBASELINE; LAUNCH_SCOPE → SCOPE_APPROVAL; CONSTRAINT → CONSTRAINT_APPROVAL, VISIBILITY_CHANGE, REBASELINE; DEPENDENCY → DEPENDENCY_CONFIRMATION; IMPEDIMENT → ESCALATION_DECISION | R | L | FAIL | R30 |
| V-APR-02 | The approver's `role_code` holds the right for that kind per Stage 1 §2: GATE_OUTCOME → GATE_APPROVER scoped to that milestone (or PROGRAM_MANAGER for the go/no-go gate); COMMITMENT_ACCEPTANCE → PROGRAM_MANAGER; SCOPE_APPROVAL → LAUNCH_SCOPE_OWNER; CONSTRAINT_APPROVAL for HARD_STOP and REBASELINE → LEADERSHIP; other CONSTRAINT_APPROVAL and VISIBILITY_CHANGE → PROGRAM_MANAGER; DEPENDENCY_CONFIRMATION → PROGRAM_MANAGER; ESCALATION_DECISION → PROGRAM_MANAGER or LEADERSHIP; WAIVER, PHASE_WINDOW_EXCEPTION → PROGRAM_MANAGER | X | L | FAIL | I-16 **[rows whose Stage 1 basis is INFERENCE are sponsor-validation items]** |
| V-APR-03 | The role assignment is active at `as_of` and its scope contains the target (milestone match for GATE_APPROVER; launch match otherwise) | X | L | FAIL | R31 |
| V-APR-04 | `rationale` required when outcome ∈ {REJECTED, QUALIFIED, WAIVED}; outcome PENDING allowed only for kind ESCALATION_DECISION and must be followed by a correcting approval | R, X | L | FAIL | `06_…` Approval |
| V-CN-01 | At most one active (non-archived) CONSTRAINT per (target, kind) for kinds TARGET_DATE and HARD_STOP; a change archives the old row and creates a new one with CONSTRAINT_APPROVAL / REBASELINE approval | X | L, T | FAIL | I-08; Stage 1 "re-baseline" |
| V-CN-02 | TARGET_DATE and HARD_STOP may target only LAUNCH_INITIATIVE; BUFFER_POLICY and QA_NOT_SHORTER_THAN_BUILD may target LAUNCH_INITIATIVE, PHASE or COMMITMENT | R | L | FAIL | R32 |
| V-CN-03 | For a launch, active HARD_STOP `date_value` ≥ active TARGET_DATE `date_value`; the go-live EVENT milestone's `planned_date` ≤ TARGET_DATE | X | L | FAIL | I-08; 4 Sep guidance |
| V-CN-04 | `numeric_value` and `numeric_unit_code` required for BUFFER_POLICY (PERCENT or DAYS) and QA_NOT_SHORTER_THAN_BUILD (RATIO ≥ 1.000); `date_value` required for TARGET_DATE and HARD_STOP; exactly one of the two groups is populated | R | L | FAIL | `06_…`; Pt2 18:04 |
| V-CN-05 | A HARD_STOP has `visibility_code = PRIVILEGED` unless an APPROVAL kind VISIBILITY_CHANGE by PROGRAM_MANAGER targets it; readers of a PRIVILEGED row, its approvals and its history are PROGRAM_MANAGER and LEADERSHIP **[OPEN: Q4 — whether TEAM_MANAGER is added]** | X | L, read | FAIL | I-09 |
| V-CN-06 | A CONSTRAINT's `date_value` is immutable; date changes are new rows (V-CN-01) so the history is a sequence of records, not overwritten values | F | T | FAIL | P1 trust need ("why a date moved") |

## 9. Provenance links, assumptions, validation, history

| ID | Rule | Scope | When | On failure | Basis |
|---|---|---|---|---|---|
| V-RSR-01 | `field_name`, when set, names a field of the target entity as listed in `10_…` | X | L | FAIL | — |
| V-RAS-01 | as V-RSR-01 for RECORD_ASSUMPTION | X | L | FAIL | — |
| V-RAS-02 | A new RECORD_ASSUMPTION may not reference an ASSUMPTION in state REJECTED or SUPERSEDED; existing links to superseded assumptions are retained for history | X | L, T | FAIL | I-18 |
| V-ASM-01 | `ASSUMPTION.state_code` changes only per V-PROV-06 | T | T | FAIL | P-06 |
| V-ASM-02 | `supersedes_assumption_id` ≠ self; the supersession chain has no cycle; the superseded assumption's state becomes SUPERSEDED and its VALIDATION_RECORDs are retained | X | L, T | FAIL | R34 |
| V-ASM-03 | Every ASSUMPTION has ≥1 RECORD_SOURCE (its basis) and ≥1 RECORD_ASSUMPTION referencing it (an assumption that supports nothing is reported) | X | L | FAIL / WARN | R33, R36 |
| V-VR-01 | `target_entity_type` is set iff `target_type_code = RECORD`; when ASSUMPTION, `target_record_id` resolves in ASSUMPTION | R, X | L | FAIL | R35 |
| V-VR-02 | `validator_role_assignment_id` is active at `as_of`; sponsor validators are represented by a LEADERSHIP or a package-designated reviewer role assignment, never by name | X | L | FAIL | P-09; Stage 8 |
| V-VR-03 | `note` required when verdict ∈ {QUALIFIED, REJECTED} | R | L | FAIL | R35 |
| V-VR-04 | The latest (by `as_of`) VALIDATION_RECORD for an assumption determines its displayed validation state; earlier records are never deleted | X | — | — | R35 |
| V-SH-01 | `field_name` names a field of the target entity, or `state_code` | X | L | FAIL | — |
| V-SH-02 | `acting_role_assignment_id` is required for every state transition and every change to an ASSUMED-class field; it must be active at `changed_at` and hold the right named in the transition rule | X | L, T | FAIL | I-16, I-19 |
| V-SH-03 | `changed_at` is non-decreasing per target record | X | L | FAIL | append-only |
| V-SH-04 | `source_type_code = DERIVED` rows may not target any entity in this model (result records do not yet exist); IMPORTED rows may not appear while `data_origin = SYNTHETIC` | X | L | FAIL | I-13; P-07; no-integration constraint |
| V-SH-05 | Every state transition on an entity with a state model writes exactly one STATUS_HISTORY row with `field_name = state_code` | X | T | FAIL | R37 |

## 10. Archive behaviour (conceptual, from `08_…`)

| ID | Rule | On failure |
|---|---|---|
| V-ARC-01 | PROGRAM cannot be archived while any launch in it is PLANNED/ACTIVE/LIVE | FAIL |
| V-ARC-02 | LAUNCH_INITIATIVE archive archives its scope, requirements, phases, milestones, commitments and all links in the same transaction; append-only records are never archived | FAIL |
| V-ARC-03 | TEAM cannot be archived while it owns a non-terminal commitment, is responsible for a non-terminal requirement, or has a resource with an active assignment | FAIL |
| V-ARC-04 | COMMITMENT archive (only from CANCELLED or CLOSED) archives its consumers, criteria, links and dependencies; a dependency archived this way moves to REJECTED with `reason_note` | FAIL |
| V-ARC-05 | SOURCE_REFERENCE, ASSUMPTION (SUPERSEDED, not archived), VALIDATION_RECORD, STATUS_HISTORY, PROGRESS_UPDATE, APPROVAL are never archived or deleted | FAIL |

---

## 11. Rule coverage against the Stage 7 adversarial cases

| Stage 7 case | Rule(s) |
|---|---|
| Missing owner | V-CMT-01 |
| Orphan dependency | V-KEY-03, V-DEP-02 |
| Dependency cycle | V-DEP-06 |
| Contradictory phase dates | V-PH-02, V-PH-03, V-CMT-06, V-MS-02 |
| Milestone with no readiness commitments | V-MS-08 |
| Duplicate ownership | V-CMT-01 (single REF field; V-KEY-01 forbids composite values) |
| Resource assigned beyond availability | V-ASG-03 |
| Commitment with no acceptance criterion | V-CMT-10, V-MS-08 |
| Requirement with no responsible team | `responsible_team_id` required; V-RQ-01, V-RQ-04 |
| Hard stop earlier than required predecessor completion | V-CN-03, V-PH-03, V-DEP-09 |
| Free-text field instead of a relationship | V-TXT-01 / V-PROV-08 |
| Record whose source is ambiguous | V-PROV-01, V-PROV-02 |
| Team or entity hardcoded to the first fixture | V-REF-03 / V-ENUM-01 (only closed codes are fixed); Gate 4 test G4.6 |
| Entered, assumed, derived mixed | V-PROV-05, V-PROV-07, V-SH-04 |
| Invented Grainger facts | V-PKG-02, V-PROV-03, V-PROV-04, V-PROV-09 |
| Task-level duplication | V-CMT-04, V-AC-03 |
| Product-catalog creep | V-LS-02, V-RQ-02, V-HO-05 |

Rules marked V (human review) — V-LS-02, V-RQ-02, V-CMT-04, V-CMT-14, V-AC-03, V-HO-05, V-DEP-10, V-ASG-05, V-PROV-07 — cannot be automated reliably and are listed so Stage 7 assigns them to a reviewer rather than assuming a script covers them.
