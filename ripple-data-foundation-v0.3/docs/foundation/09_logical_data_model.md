# 09_LOGICAL_DATA_MODEL — Ripple Data Foundation, Stage 4

**Document:** `09_logical_data_model.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Stage:** 4 — Logical data model and data dictionary
**Approval state:** TEAM DRAFT for Gate 4 review. **Not sponsor-approved.** Technology-neutral: no database product, DDL, physical keys, indexes, migrations or application code are chosen or written here.
**Depends on:** `06_domain_glossary.md` v0.1 (29 CORE NOW entities); `07_conceptual_data_model.md` v0.1 (ERD, state models §2, invariants I-01–I-22, questions S3-Q1–Q10); `08_relationship_catalog.md` v0.1 (R01–R37); `00_phase_scope_and_decisions.md` v0.1 (Gate 0).
**Companions:** `10_data_dictionary.md` (every field, 15 attributes each); `11_business_and_validation_rules.md` (field-level and cross-record validation catalog).

---

## 0. Preflight

### 0.1 Approval trail found in the record on 9 Sep 2026

| Item | State |
|---|---|
| Gate 0 — product-family launch, ~8–10 teams | TEAM DECISION, recorded in `00_phase_scope_and_decisions.md` §2 |
| Gate 1, Gate 2, Gate 3 | Stage 1–3 files are in Project Knowledge, all still headed TEAM DRAFT. **No Gate 1, 2 or 3 record exists in `00_phase_scope_and_decisions.md`** (its latest version predates the Stage 1–3 files). G3.14 warned that a third unrecorded gate would leave Stage 4 "with no approval trail to cite". That is now the situation. This stage proceeds on the workstream owner's instruction that the Stage 3 model is approved — **TEAM DECISION by instruction, unrecorded** — and the Gate 4 checklist (§10) makes writing the three missing gate records a blocking item, not a waivable one. |
| Stage 3 questions S3-Q1–Q10 | No answers in the record. The **proposed defaults** in `07_…` §6 are adopted here and each is restated where it shapes a field (§1.3). Every such default is a TEAM PROPOSAL, reversible by a row or field change, never by a schema change. |
| Sponsor answers to Q1–Q12 / S2-Q1–Q10 | None. Q4 (hard-stop visibility) and Q12 (delivery- vs readiness-shaped) remain open; both are held as data values, not structure. |
| Sponsor communication of any kind since 4 Sep | None in the record. |
| Prior chat context | This session has only the Project Knowledge files; the Stage 3 chat transcript itself is not available here. Anything decided in that chat but not written to a project file is not reflected below. |

### 0.2 Controlling evidence used in this stage

Unchanged from Stage 3: commitment-level rule and the "N of M by date + blocker" shape (Pt2 23:41–24:41); seniority/domain knowledge drives duration (Pt2 32:56); dependencies entered by team managers (Pt2 32:56); PTO/junior substitution (Pt2 29:25); target date vs hard stop (4 Sep, the engineer sponsor); QA ≥ build (Pt2 18:04); "data only as good as inputs → structured data points" (Pt2 32:56); modular, not hardcoded, persistence and multi-user access (Aug 28 minutes §5); status "derived from the core input data" (Pt2 32:56). Phase Brief §7.4 (entered / assumed / derived separation), §7.6 (extension seams, no speculative tables), Stage 4 required fields and cross-cutting metadata list, Gate 4 test.

### 0.3 What "logical, technology-neutral, normalized" means here

- **Logical:** entities, fields, keys, references, allowed values and rules — no storage decisions. Types are abstract (§4).
- **Normalized:** every many-to-many in `08_…` becomes a link entity; no field stores a list; no field stores a value derivable from another record unless a rule requires the redundancy and says so (there are two such cases, both flagged: §1.3 items 4 and 7).
- **Reusable model, specific fixture:** T1–T10, L0–L9, G0–G6 and C-01–C-33 appear only as *examples*. Nothing below names them as allowed values.

---

## 1. Logical entity model

### 1.1 Entity inventory (36 logical entities from 29 conceptual)

| # | Logical entity | Conceptual origin | Kind | Header profile (§3) | Notes |
|---|---|---|---|---|---|
| E01 | PROGRAM | Program | Governed | G | `portfolio_ref` nullable seam (R02) |
| E02 | LAUNCH_INITIATIVE | Launch Initiative | Governed | G | State model §2.1 of `07_…` |
| E03 | LAUNCH_SCOPE | Launch Scope | Governed, reference-only | G | Holds references, never product attributes (I-20) |
| E04 | READINESS_DOMAIN | *(new — reference list)* | Reference | R | Normalizes the 11-value `domain` enum of Product-Readiness Requirement into loadable reference data so a launch with different readiness domains needs rows, not a schema change (Gate 4) |
| E05 | PRODUCT_READINESS_REQUIREMENT | Product-Readiness Requirement | Governed | G | |
| E06 | REQUIREMENT_COMMITMENT | *(new — link)* | Link | L | Resolves R06 (0..* : 0..*) |
| E07 | PHASE | Phase | Governed | G | No state (derived) |
| E08 | MILESTONE | Milestone | Governed | G | kind GATE / EVENT |
| E09 | TEAM | Team | Governed | G | Working-calendar attributes minimal (S3-Q9 default) |
| E10 | APPLICATION_PERSONA | Application Persona | Reference (closed) | R | P1/P2/P3 fixed — bound to the decision-rights matrix |
| E11 | PROJECT_ROLE | Project Role | Reference (closed) | R | Six codes; each maps to one persona (R28) |
| E12 | USER | User | Governed | G | Account only; persona derived via role assignments |
| E13 | ROLE_ASSIGNMENT | Role Assignment | Governed, effective-dated | G+E | Scope: program / launch / team / milestone by role type |
| E14 | RESOURCE | Resource | Governed | G | Optional 1:1 to USER (R29) |
| E15 | SKILL | Skill | Reference (open) | R | Loadable list |
| E16 | RESOURCE_SKILL | Resource Skill | Link | L | Level from closed enum |
| E17 | AVAILABILITY_PERIOD | Availability Period | Governed, effective-dated | G+E | Append-only by rule |
| E18 | COMMITMENT | Commitment | Governed | G | One-level parent (I-11) |
| E19 | COMMITMENT_CONSUMER | Commitment Consumer | Link, governed | L+state | Acknowledgement state |
| E20 | COMMITMENT_MILESTONE | *(new — link)* | Link | L | Resolves R14 "feeds" (0..* : 0..*) |
| E21 | ACCEPTANCE_CRITERION | Acceptance Criterion | Governed | G | Exclusive parent: commitment XOR milestone |
| E22 | DEPENDENCY | Dependency | Governed | G | Link-shaped but carries its own lifecycle, so modeled as a governed entity |
| E23 | HANDOFF | Handoff | Governed, versioned | G | One record per version; teams derived, not stored (§1.3 item 4) |
| E24 | ASSIGNMENT | Assignment | Link, effective-dated | L+E | |
| E25 | PROGRESS_UPDATE | Progress Update | Append-only record | A | |
| E26 | IMPEDIMENT | Impediment | Governed | G | kind BLOCKER / RISK; likelihood/impact RESERVE fields |
| E27 | APPROVAL | Approval | Append-only record | A | Polymorphic target (§2.4) |
| E28 | CONSTRAINT | Constraint | Governed, effective-dated | G+E | Polymorphic target; `visibility` |
| E29 | SOURCE_REFERENCE | Source Reference | Reference, append-only | A | |
| E30 | RECORD_SOURCE | *(new — link)* | Link | L | Resolves R36 "cited by any entered value"; entity/field-level citation |
| E31 | ASSUMPTION | Assumption | Governed | G | Supersession chain (R34) |
| E32 | RECORD_ASSUMPTION | *(new — link)* | Link | L | Resolves R33 "supports any governed value" |
| E33 | VALIDATION_RECORD | Validation Record | Append-only record | A | Target: assumption or governed record |
| E34 | STATUS_HISTORY | Status History | Append-only record | A | Polymorphic; `source_type` carries the DERIVED seam (I-13) |
| E35 | ENUMERATION_VALUE | *(new — reference)* | Reference | R | Optional: lets closed enumerations be shipped as data with labels; **the codes themselves stay fixed** (§5.0) |
| E36 | DATA_PACKAGE | *(new — envelope)* | Envelope | — | One record per interchange package: origin declaration, schema version, seed. Exists so that "this is synthetic" is a *package-level* assertion checkable before any row is read (Gate 4 second test) |

Counts: 29 conceptual → 29 carried 1:1, plus 4 link resolutions (E06, E20, E30, E32), 2 reference normalizations (E04, E35), 1 envelope (E36) = **36**. No new *business* concept has been introduced; every addition is a normalization or a provenance mechanism. RESERVE entities (Portfolio, Deliverable) remain unbuilt; their seams are `PROGRAM.portfolio_ref` and `COMMITMENT.outcome_description` respectively.

### 1.2 Logical ERD (references only; fields in `10_…`)

```mermaid
erDiagram
    DATA_PACKAGE ||--o{ PROGRAM : "packages"
    PROGRAM ||--|{ LAUNCH_INITIATIVE : "program_id"
    LAUNCH_INITIATIVE ||--|| LAUNCH_SCOPE : "launch_id (unique)"
    LAUNCH_SCOPE ||--|{ PRODUCT_READINESS_REQUIREMENT : "launch_scope_id"
    READINESS_DOMAIN ||--o{ PRODUCT_READINESS_REQUIREMENT : "domain_code"
    TEAM ||--o{ PRODUCT_READINESS_REQUIREMENT : "responsible_team_id"
    PRODUCT_READINESS_REQUIREMENT ||--o{ REQUIREMENT_COMMITMENT : "requirement_id"
    COMMITMENT ||--o{ REQUIREMENT_COMMITMENT : "commitment_id"
    LAUNCH_INITIATIVE ||--|{ PHASE : "launch_id"
    PHASE ||--o{ COMMITMENT : "phase_id"
    PHASE ||--o{ MILESTONE : "phase_id"
    TEAM ||--o{ COMMITMENT : "owner_team_id"
    COMMITMENT |o--o{ COMMITMENT : "parent_commitment_id"
    COMMITMENT ||--o{ COMMITMENT_CONSUMER : "commitment_id"
    TEAM ||--o{ COMMITMENT_CONSUMER : "consumer_team_id"
    COMMITMENT ||--o{ COMMITMENT_MILESTONE : "commitment_id"
    MILESTONE ||--o{ COMMITMENT_MILESTONE : "milestone_id"
    COMMITMENT |o--o{ ACCEPTANCE_CRITERION : "commitment_id (XOR)"
    MILESTONE |o--o{ ACCEPTANCE_CRITERION : "milestone_id (XOR)"
    COMMITMENT ||--o{ DEPENDENCY : "predecessor_commitment_id"
    COMMITMENT ||--o{ DEPENDENCY : "successor_commitment_id"
    DEPENDENCY ||--o{ HANDOFF : "dependency_id (one ACTIVE version)"
    HANDOFF |o--o| HANDOFF : "previous_version_id"
    COMMITMENT ||--o{ PROGRESS_UPDATE : "commitment_id"
    COMMITMENT ||--o{ IMPEDIMENT : "commitment_id"
    DEPENDENCY |o--o{ IMPEDIMENT : "caused_by_dependency_id"
    PROGRESS_UPDATE |o--o| IMPEDIMENT : "raised_in_update_id"
    TEAM ||--o{ RESOURCE : "team_id"
    USER |o--o| RESOURCE : "user_id (unique)"
    RESOURCE ||--o{ ASSIGNMENT : "resource_id"
    COMMITMENT ||--o{ ASSIGNMENT : "commitment_id"
    RESOURCE ||--o{ AVAILABILITY_PERIOD : "resource_id"
    RESOURCE ||--o{ RESOURCE_SKILL : "resource_id"
    SKILL ||--o{ RESOURCE_SKILL : "skill_id"
    USER ||--o{ ROLE_ASSIGNMENT : "user_id"
    PROJECT_ROLE ||--o{ ROLE_ASSIGNMENT : "role_code"
    APPLICATION_PERSONA ||--|{ PROJECT_ROLE : "persona_code"
    PROGRAM ||--o{ ROLE_ASSIGNMENT : "program_id"
    LAUNCH_INITIATIVE |o--o{ ROLE_ASSIGNMENT : "launch_id"
    TEAM |o--o{ ROLE_ASSIGNMENT : "team_id"
    MILESTONE |o--o{ ROLE_ASSIGNMENT : "milestone_id (GATE_APPROVER)"
    ROLE_ASSIGNMENT ||--o{ APPROVAL : "approver_role_assignment_id"
    ROLE_ASSIGNMENT ||--o{ VALIDATION_RECORD : "validator_role_assignment_id"
    ASSUMPTION ||--o{ VALIDATION_RECORD : "target (ASSUMPTION)"
    ASSUMPTION |o--o| ASSUMPTION : "supersedes_assumption_id"
    ASSUMPTION ||--o{ RECORD_ASSUMPTION : "assumption_id"
    SOURCE_REFERENCE ||--o{ RECORD_SOURCE : "source_ref_id"
```

Polymorphic targets (entity_type + entity_id pairs), not drawable as single lines: APPROVAL → {MILESTONE, COMMITMENT, LAUNCH_SCOPE, CONSTRAINT, DEPENDENCY, IMPEDIMENT}; CONSTRAINT → {LAUNCH_INITIATIVE, PHASE, COMMITMENT}; RECORD_SOURCE, RECORD_ASSUMPTION, STATUS_HISTORY, VALIDATION_RECORD → any governed entity. §2.4 explains why polymorphism is accepted here and how it is validated.

### 1.3 Translation decisions (conceptual → logical) and the trade-off in each

| # | Decision | Alternative rejected | Why | Status |
|---|---|---|---|---|
| 1 | Every M:N in `08_…` becomes a link entity with its own stable ID **and** a natural-key uniqueness rule (e.g., REQUIREMENT_COMMITMENT unique on requirement_id + commitment_id) | Composite-key-only links | Stable IDs let STATUS_HISTORY, RECORD_SOURCE and VALIDATION_RECORD point at a link row the same way they point at any record (Gate 6 tracing) | TEAM PROPOSAL |
| 2 | READINESS_DOMAIN is an **open reference list** loaded as data, seeded with the 11 Stage 2 domains | Closed enumeration | A different launch (or the eight-team fallback in `05_…` §2.2) may need fewer or different domains; Gate 4 forbids a schema change for that. Codes still validate against the loaded list, so free text is impossible | TEAM PROPOSAL |
| 3 | APPLICATION_PERSONA and PROJECT_ROLE are **closed** reference lists (codes fixed by this document) | Open lists | Their codes are bound to the Stage 1 decision-rights matrix (I-16) and to rules in `11_…`; a new role would need a new rule, which *is* a model change and should be a gate decision, not a data load | TEAM PROPOSAL |
| 4 | HANDOFF does **not** store `from_team_id` / `to_team_id`; they are derived through `dependency_id → predecessor/successor commitment → owner_team_id` | Store both (as R17 conceptually does) | Storing them makes I-05 an equality check on redundant data; deriving them makes I-05 true by construction. R17 is preserved as a *derived* relationship. Seam: if S3-Q2 resolves to a standalone INTERFACE_CONTRACT entity, that entity would carry teams because it could exist without a dependency | TEAM PROPOSAL (S3-Q2 default "kind of Handoff") |
| 5 | HANDOFF is **one record per version** with `previous_version_id`; state CHANGED lives on the superseded record, and the new version starts at PROPOSED until the receiver re-agrees | Single record with a version counter and mutable text | The engineering-manager sponsor's failure (Pt2 38:27) is a receiver working against an old version; that is only visible if the old version still exists as a record | TEAM PROPOSAL |
| 6 | ACCEPTANCE_CRITERION has two nullable references (`commitment_id`, `milestone_id`) with an XOR rule | Polymorphic parent_type + parent_id | Only two parents exist now and both are referentially checkable; XOR keeps the reference strong. If Deliverable (RESERVE) is ever built it becomes a third nullable reference — one field, no schema restructuring | TEAM PROPOSAL |
| 7 | IMPEDIMENT may carry `blocking_team_id` **only when** `caused_by_dependency_id` is null | Always store, or never store | When a dependency is set, the blocking team is derivable (R20) and must not be stored; when the blocker is a team with no scheduled dependency, or external (supplier data, C-14 fixture), the field is the only place to say so. The conditional rule is in `11_…` V-IMP-03 | TEAM PROPOSAL |
| 8 | DEPENDENCY carries `schedule_bearing` (boolean, default true) | Treat all dependencies as schedule-bearing | I-04 says "no cycle among *schedule-bearing* dependencies", which implies non-schedule-bearing ones exist (e.g., informational). Without the flag the cycle rule cannot be scoped | TEAM PROPOSAL — sponsors should confirm whether informational dependencies are real (S4-Q3) |
| 9 | ROLE_ASSIGNMENT gains an optional `milestone_id` scope for GATE_APPROVER | A separate MILESTONE_APPROVER link | R26's own example ("GATE_APPROVER of G2a") needs a milestone scope; a fourth scope field on the existing entity is smaller than a new entity, and `04_…` §3 gate approvers become derivable from role assignments rather than a stored list on MILESTONE | TEAM PROPOSAL |
| 10 | ROLE_ASSIGNMENT is scoped to **program** (required) with launch / team / milestone optional by role type | Scope to launch only (as `07_…` ERD shows) | R26 says P1 is program-scoped; the ERD shows launch-scoped. Both are kept: program is the outer scope, launch narrows it. Rule table in `11_…` V-RA-02 | TEAM PROPOSAL — resolves an internal inconsistency between `07_…` ERD and `08_…` R26 |
| 11 | Provenance is a **link** (RECORD_SOURCE with optional `field_name`), not a `source_ref_id` column on every entity | One source column per entity | A record may cite several sources, and a single *field* (a date) may have a different source from the record (Stage 7 "record whose source is ambiguous"). One column cannot express either | TEAM PROPOSAL |
| 12 | Derived status has **no field anywhere** in the baseline; the only seam is STATUS_HISTORY.source_type = DERIVED plus a reserved, unbuilt result-record family | Nullable `derived_status` on COMMITMENT | I-13; Phase Brief §7.6 forbids speculative tables; a nullable column is the most common way curated status creeps back in | TEAM DECISION carried from Stage 3 |
| 13 | DATA_PACKAGE envelope with `data_origin` | Rely on per-record `synthetic_flag` only | Per-record flags can be individually wrong; a package-level declaration plus the rule "no record may claim non-synthetic origin unless the package permits it" gives a single checkable gate against embedded Grainger claims | TEAM PROPOSAL |
| 14 | Team working calendar = `working_week_pattern` only; no team calendar-exception entity | Add TEAM_NON_WORKING_DAY | Stage 3 excluded Calendar as an entity; Stage 5 "team calendars" can be met by resource AVAILABILITY_PERIOD rows plus a launch-level non-working-day *assumption*. Revisit at Stage 5 (S4-Q5) | TEAM PROPOSAL (S3-Q9 default) |
| 15 | IMPEDIMENT keeps `likelihood_code` and `impact_code` as optional RESERVE fields with no v1 rule | Omit until sponsors answer S3-Q4 | Adding two nullable fields now avoids a schema change if sponsors expect a risk register; they are marked RESERVE and must be null in the golden baseline unless Stage 5 decides otherwise | TEAM PROPOSAL (S3-Q4 default) |

---

## 2. Primary / reference key strategy

### 2.1 Identifier form

Every record has one **stable, immutable, human-readable identifier** of the form `<PREFIX>-<SEQ>` where PREFIX is the entity's fixed 2–4-letter code (§2.2) and SEQ is a zero-padded integer or a short deterministic token. Examples: `CMT-0005`, `TM-02`, `DEP-0017`. Pattern (technology-neutral): `^[A-Z]{2,4}-[A-Z0-9]{2,8}$`.

| Property | Rule | Rationale |
|---|---|---|
| Stable | Never changes after first assignment, even if the record is archived or its display name changes | Phase Brief §7.6 "stable identifiers"; Gate 6 traceability |
| Deterministic | Assigned by the authoring rule of the fixture (Stage 5 generation parameters), not by a database sequence | Phase Brief Stage 5 "deterministic identifiers"; two generations with the same seed yield the same IDs |
| Unique within a package | Uniqueness is guaranteed per DATA_PACKAGE; cross-package uniqueness is achieved by the package identifier as an outer namespace | Allows two launches to be authored independently and loaded together (Gate 4: "a new project, different teams, and a different product launch") |
| Human-readable | Prefix identifies the entity type on sight | Sponsors and teammates trace milestone → commitment → team without a lookup (Gate 5: "reviewable without reading raw JSON") |
| Meaningless beyond type | SEQ carries no ordering, phase, team or date semantics | Prevents `CMT-L2-T2-03`-style keys that break when a commitment moves phase or owner |

**Rejected alternative — UUIDs.** They are collision-safe across packages but unreadable, non-deterministic unless name-based, and useless in a spreadsheet review. If a later physical design wants UUIDs it can add a surrogate; the logical ID above remains the business key. **Rejected alternative — natural keys** (e.g., team name): names are display data, editable, and the same synthetic team name may recur across packages.

### 2.2 Prefix register

| Entity | Prefix | Entity | Prefix | Entity | Prefix |
|---|---|---|---|---|---|
| DATA_PACKAGE | PKG | PROGRAM | PRG | LAUNCH_INITIATIVE | LI |
| LAUNCH_SCOPE | LS | READINESS_DOMAIN | *(code, no prefix)* | PRODUCT_READINESS_REQUIREMENT | RQ |
| REQUIREMENT_COMMITMENT | RQC | PHASE | PH | MILESTONE | MS |
| TEAM | TM | APPLICATION_PERSONA | *(code P1–P3)* | PROJECT_ROLE | *(code)* |
| USER | USR | ROLE_ASSIGNMENT | RA | RESOURCE | RS |
| SKILL | SK | RESOURCE_SKILL | RSK | AVAILABILITY_PERIOD | AV |
| COMMITMENT | CMT | COMMITMENT_CONSUMER | CC | COMMITMENT_MILESTONE | CM |
| ACCEPTANCE_CRITERION | AC | DEPENDENCY | DEP | HANDOFF | HO |
| ASSIGNMENT | ASG | PROGRESS_UPDATE | PU | IMPEDIMENT | IMP |
| APPROVAL | APR | CONSTRAINT | CN | SOURCE_REFERENCE | SRC |
| RECORD_SOURCE | RSR | ASSUMPTION | ASM | RECORD_ASSUMPTION | RAS |
| VALIDATION_RECORD | VR | STATUS_HISTORY | SH | ENUMERATION_VALUE | *(enum + code)* |

Stage 2's C-01…C-33, T1…T10, L0…L9, G0…G6 are *planning labels*; the fixture will map them to CMT-, TM-, PH-, MS- identifiers in Stage 5 and keep the label in `display_name` or `planning_label` so the mapping is visible.

### 2.3 Reference behaviour

| Rule | Statement |
|---|---|
| K-01 | A reference field holds exactly one identifier of exactly one target entity type; the type is fixed by the field definition (except the polymorphic pairs in §2.4). |
| K-02 | Every reference must resolve within the same package (or to a reference-data entity shipped with it). An unresolved reference is a load failure, not a warning (Stage 7 structural check). |
| K-03 | References are never null when the field is Required; when Optional, null means "no relationship", never "unknown". "Unknown" is expressed by an ASSUMPTION link, not by a sentinel value. |
| K-04 | No reference field stores more than one ID. Multiplicity is always a link entity. |
| K-05 | Archiving: no record is physically deleted from a package. Governed records carry `archived_at`; append-only records are never archived. Archive behaviour in `08_…` ("cannot be archived while…") becomes rules in `11_…` group V-ARC. |
| K-06 | Reference-data codes (persona, role, readiness domain, enumeration values) are referenced by **code**, not by prefixed ID, because codes are the stable public vocabulary and appear in rules. |
| K-07 | Cross-package references are not permitted in v1. If two launches share a team, the team is loaded once in a package that contains both launches. (Seam: `DATA_PACKAGE.parent_package_id`, RESERVE, null in v1.) |

### 2.4 Polymorphic references — accepted, bounded, validated

Five entities point at "any governed record": APPROVAL (bounded to six types), CONSTRAINT (three types), RECORD_SOURCE, RECORD_ASSUMPTION, STATUS_HISTORY, VALIDATION_RECORD (any governed entity). Each carries `target_entity_type` (closed enumeration `ENTITY_TYPE`, §5) and `target_record_id`. The trade-off is explicit: a polymorphic pair cannot be enforced by a plain reference; it is enforced by rule V-POLY-01 (type ∈ allowed set for that entity) and V-POLY-02 (the ID must resolve in the collection named by the type). The alternative — one link entity per (source, target) pair — would add roughly 30 link entities with no business meaning, and every future governed entity would need five more. The bounded, rule-checked pair is the smaller defensible design.

---

## 3. Cross-cutting field profiles

The Phase Brief lists candidate cross-cutting metadata. Each item was evaluated; the disposition is below. Fields are defined once here and inherited by every entity of the matching profile; `10_…` lists only entity-specific fields plus profile exceptions.

### 3.1 Evaluation of the brief's candidate metadata

| Candidate | Disposition | Where |
|---|---|---|
| stable ID | Adopted — `<entity>_id` | all |
| display name | Adopted where a human names the thing (G profile); not on links or append-only records | G |
| description | Adopted, optional, on G profile | G |
| status | Adopted **only** on entities with a state model in `07_…` §2 (as `state_code`); not a generic field | per entity |
| source type / source reference | **Not** a column; replaced by RECORD_SOURCE links (§1.3 item 11) | E30 |
| synthetic flag | Adopted on every record **and** at package level | all + E36 |
| assumption ID | **Not** a column; replaced by RECORD_ASSUMPTION links | E32 |
| validation status / validated by / at | On ASSUMPTION as derived-from-latest-VALIDATION_RECORD *display*; stored only on VALIDATION_RECORD. Entered values are validated by VALIDATION_RECORD rows targeting the record; no per-record column | E31, E33 |
| created by / at | Adopted on all profiles except pure reference lists | G, L, A |
| updated by / at | Adopted on G and L; **absent** on A (append-only records are never updated — that is what makes them evidence) | G, L |
| effective from / to | Adopted only where the business meaning is dated: ROLE_ASSIGNMENT, ASSIGNMENT, AVAILABILITY_PERIOD, CONSTRAINT (`effective_from` only) | E13, E17, E24, E28 |
| version / revision | `revision_no` on G and L (increments per update, mirrored in STATUS_HISTORY); HANDOFF additionally has business versioning (§1.3 item 5) | G, L |

### 3.2 Profile G — governed record header

| Field | Type | Req | Class | Notes |
|---|---|---|---|---|
| `<entity>_id` | IDENTIFIER | R | SYSTEM | §2 |
| `display_name` | TEXT(120) | R | ENTERED | Human label; not unique |
| `description` | LONGTEXT | O | ENTERED | Descriptive only; may never carry a relationship (Gate 3 free-text rule) |
| `synthetic_flag` | BOOLEAN | R | SYSTEM | Must be `true` while `DATA_PACKAGE.data_origin = SYNTHETIC` |
| `created_by_user_id` | REF(USER) | R | SYSTEM | The acting user; for fixture authoring, a designated AUTHOR user |
| `created_at` | TIMESTAMP | R | SYSTEM | |
| `updated_by_user_id` | REF(USER) | R | SYSTEM | Equals created_by until first update |
| `updated_at` | TIMESTAMP | R | SYSTEM | ≥ created_at |
| `revision_no` | INTEGER | R | SYSTEM | Starts at 1 |
| `archived_at` | TIMESTAMP | O | SYSTEM | Null = active |

### 3.3 Profile L — link record header

`<entity>_id`, `synthetic_flag`, `created_by_user_id`, `created_at`, `updated_by_user_id`, `updated_at`, `revision_no`, `archived_at` — as G, **without** `display_name` and `description`.

### 3.4 Profile A — append-only record header

`<entity>_id`, `synthetic_flag`, `created_by_user_id`, `created_at`. No update, revision or archive fields. A correction is a new record that references the one it corrects (`corrects_record_id`, present on PROGRESS_UPDATE, APPROVAL and VALIDATION_RECORD).

### 3.5 Profile R — reference list

`code` (natural key, `^[A-Z][A-Z0-9_]{1,39}$`), `label` TEXT(80), `description` LONGTEXT optional, `sort_order` INTEGER, `active_flag` BOOLEAN, `list_kind` = CLOSED | OPEN. Closed lists (§5.0) may only be changed by a gate decision; open lists may be loaded per package.

### 3.6 Profile E — effective-dating extension

`effective_from` DATE (R), `effective_to` DATE (O; null = open-ended; must be ≥ effective_from). Used by E13, E17, E24; E28 uses `effective_from` only, because a superseded constraint is archived and replaced, never end-dated in place (its history is the evidence).

---

## 4. Abstract type system

| Type | Meaning | Interchange form (CSV / JSON) |
|---|---|---|
| IDENTIFIER | Stable record ID, §2.1 pattern | string |
| CODE(list) | A value from a named closed or open list | string, upper-case |
| REF(entity) | An IDENTIFIER of the named entity | string |
| TEXT(n) | Single-line text up to n characters, no line breaks | string |
| LONGTEXT | Multi-line descriptive text; never structured data | string |
| BOOLEAN | true / false | `true` / `false` literal |
| INTEGER | Whole number | number |
| DECIMAL(p,s) | Fixed-precision number; fractions use DECIMAL(4,3) in [0,1] | number |
| DATE | Calendar date, no time zone | ISO 8601 `YYYY-MM-DD` |
| TIMESTAMP | Instant with zone | ISO 8601 with `Z` (UTC) |
| LABEL | Free label with a pattern restriction (e.g., planning label `^[A-Z]{1,3}-?[0-9A-Za-z]{1,6}$`) | string |

No list, map or JSON-blob type exists at the logical level. If a field seems to need one, the model is missing a link entity.

---

## 5. Enumeration and reference-data catalog

### 5.0 Closed vs open

**Closed** lists are part of the model: their codes appear in rules (`11_…`) and state transitions (`07_…` §2). Changing one is a Gate decision. **Open** lists are reference data loaded with a package; adding a value is a data change. Both may be shipped through ENUMERATION_VALUE (E35) so that labels, descriptions and sort order travel with the data; for closed lists only `label`/`description` may vary per package, never the code set.

### 5.1 Closed enumerations

| List | Codes | Used by | Source |
|---|---|---|---|
| LAUNCH_STATE | PLANNED, ACTIVE, LIVE, CLOSED, CANCELLED | E02 | `07_…` §2.1 |
| SCOPE_STATE | DRAFT, APPROVED | E03 | `06_…` Launch Scope lifecycle |
| REQUIREMENT_STATE | DEFINED, COMMITTED, SATISFIED, WAIVED | E05 | `07_…` §2.8 |
| MILESTONE_KIND | GATE, EVENT | E08 | `06_…` |
| GATE_STATE | PLANNED, OPEN, PASSED, FAILED, WAIVED | E08 (kind GATE) | `07_…` §2.3 |
| EVENT_STATE | PLANNED, REACHED | E08 (kind EVENT) | `07_…` §2.3 |
| WORKING_WEEK_PATTERN | MON_FRI, MON_SAT, SUN_THU, CUSTOM | E09 | TEAM PROPOSAL; CUSTOM requires an ASSUMPTION link (S4-Q5) |
| PERSONA_CODE | P1, P2, P3 | E10, E11 | Stage 1 §7 |
| ROLE_CODE | PROGRAM_MANAGER, TEAM_MANAGER, LEADERSHIP, LAUNCH_SCOPE_OWNER, GATE_APPROVER, CUTOVER_LEAD | E11, E13 | `06_…` Project Role; Stage 1 §7 |
| ROLE_SCOPE_TYPE | PROGRAM, LAUNCH, TEAM, MILESTONE | E11 | §1.3 items 9–10 |
| SENIORITY | JUNIOR, MID, SENIOR, LEAD | E14 | Pt2 32:56 "seniority" (CONFIRMED concept; the four bands are TEAM PROPOSAL) |
| SKILL_LEVEL | AWARE, WORKING, PROFICIENT, EXPERT | E16 | TEAM PROPOSAL; "domain familiarity" (Pt2 32:56) is expressed as a SKILL at a level |
| AVAILABILITY_REASON | PTO, PARTIAL_ALLOCATION, LEAVE, TRAINING, ONBOARDING, OTHER | E17 | Pt2 29:25 (PTO CONFIRMED); rest TEAM PROPOSAL |
| COMMITMENT_STATE | DRAFT, PROPOSED, ACCEPTED, IN_PROGRESS, DELIVERED, CLOSED, CANCELLED | E18, E22 (`required_predecessor_state`) | `07_…` §2.2 |
| CONSUMER_ACK_STATE | PENDING, ACKNOWLEDGED, RECEIVED, DISPUTED | E19 | `07_…` §2.2 CLOSED rule (RECEIVED); DISPUTED is TEAM PROPOSAL so a consumer can object rather than silently not acknowledge |
| CRITERION_STATE | OPEN, MET, NOT_MET, WAIVED | E21 | `06_…` |
| DEPENDENCY_TYPE | FINISH_TO_START *(others RESERVE: START_TO_START, FINISH_TO_FINISH)* | E22 | `06_…`; RESERVE codes are listed so their later addition is a code addition, not a rename |
| DEPENDENCY_STATE | DECLARED, ACKNOWLEDGED, CONFIRMED, SATISFIED, REJECTED | E22 | `07_…` §2.4 |
| HANDOFF_KIND | ARTIFACT, READINESS_STATE, INTERFACE_CONTRACT | E23 | `06_…`; Q12 seam |
| HANDOFF_STATE | PROPOSED, AGREED, CHANGED, RETIRED | E23 | `07_…` §2.5 |
| PROGRESS_REASON | ON_PLAN, SCOPE_GREW, CAPACITY_LOST, DEPENDENCY_LATE, QUALITY_REWORK, EXTERNAL_INPUT_LATE, ESTIMATE_REVISED, OTHER | E25 | Pt2 24:00 / 39:53 "what will it take"; the code set is TEAM PROPOSAL — sponsor validation item S4-Q2 |
| MEASURE_UNIT | ITEM, ATTRIBUTE_GROUP, ASSET_SET, RULE, SERVICE, TEST_SUITE, CHECKLIST_ITEM, PERCENT, OTHER | E25 | The engineer sponsor's "15 of 20" (Pt2 24:00); unit list TEAM PROPOSAL |
| IMPEDIMENT_KIND | BLOCKER, RISK | E26 | `06_…` |
| IMPEDIMENT_STATE | OPEN, ESCALATED, RESOLVED, ACCEPTED | E26 | `07_…` §2.6 |
| LIKELIHOOD / IMPACT | LOW, MEDIUM, HIGH *(RESERVE)* | E26 | S3-Q4 default |
| APPROVAL_OBJECT_TYPE | MILESTONE, COMMITMENT, LAUNCH_SCOPE, CONSTRAINT, DEPENDENCY, IMPEDIMENT | E27 | R30 + `07_…` §2.6 (escalation) |
| APPROVAL_KIND | GATE_OUTCOME, COMMITMENT_ACCEPTANCE, SCOPE_APPROVAL, CONSTRAINT_APPROVAL, DEPENDENCY_CONFIRMATION, ESCALATION_DECISION, WAIVER, PHASE_WINDOW_EXCEPTION, VISIBILITY_CHANGE, REBASELINE | E27 | Stage 1 §2 decision rows; I-09, I-10 |
| APPROVAL_OUTCOME | PENDING, APPROVED, REJECTED, WAIVED, QUALIFIED | E27 | `06_…`; PENDING added for escalation requests |
| CONSTRAINT_KIND | TARGET_DATE, HARD_STOP, BUFFER_POLICY, QA_NOT_SHORTER_THAN_BUILD, OTHER | E28 | `06_…` |
| CONSTRAINT_TARGET_TYPE | LAUNCH_INITIATIVE, PHASE, COMMITMENT | E28 | R32 |
| VISIBILITY | ALL, PRIVILEGED | E28 | I-09; Q4 open |
| SOURCE_TYPE | SPONSOR_TRANSCRIPT, SPONSOR_MINUTES, SPONSOR_WRITTEN, CASE_DOCUMENT, TEAM_DECISION, TEAM_DESIGN_CHOICE, EXTERNAL_RESEARCH, SYNTHETIC_RULE | E29 | `06_…` + SPONSOR_WRITTEN and CASE_DOCUMENT added to cover the source classes in the project instructions |
| ASSUMPTION_CATEGORY | SCOPE, DURATION, CAPACITY, DEPENDENCY, EXTERNAL_INPUT, DATA_AVAILABILITY, GOVERNANCE, OTHER | E31 | TEAM PROPOSAL; groups the assumption register for Stage 5 |
| ASSUMPTION_STATE | STATED, UNDER_REVIEW, VALIDATED, REJECTED, QUALIFIED, SUPERSEDED | E31 | `07_…` §2.7 |
| VALIDATION_TARGET_TYPE | ASSUMPTION, RECORD | E33 | R35; `06_…` ("assumption or governed value") |
| VALIDATION_VERDICT | VALIDATED, REJECTED, QUALIFIED | E33 | R35 |
| HISTORY_SOURCE_TYPE | ENTERED, IMPORTED, DERIVED, SYSTEM | E34 | I-13 seam |
| ENTITY_TYPE | one code per governed/link entity in §1.1 | E30, E32, E33, E34 | §2.4 |
| DATA_ORIGIN | SYNTHETIC, SPONSOR_PROVIDED, MIXED | E36 | §1.3 item 13; only SYNTHETIC is permitted in this phase (CONFIRMED: no Grainger data) |
| PROGRAM_STATE | ACTIVE, CLOSED | E01 | `06_…` |

### 5.2 Open reference lists

| List | Seed values (fixture) | Loadable per package | Notes |
|---|---|---|---|
| READINESS_DOMAIN (E04) | PRODUCT_DATA, CONTENT, PRICING, AVAILABILITY, SEARCH, EXPERIENCE, PLATFORM, QA, RELIABILITY, SECURITY, ANALYTICS | Yes | Seeds are Stage 2 domains (`06_…` Product-Readiness Requirement); a launch may load a subset or additions |
| SKILL (E15) | Authored at Stage 5 | Yes | Domain familiarity entries (e.g., "search-platform configuration") are skills, not a separate list |
| CHANNEL / FAMILY references | Not lists — `LAUNCH_SCOPE.channel_ref`, `family_ref` are labels | — | Making them lists would be the first step toward a catalog (PIM tripwire) |

---

## 6. Ownership and stewardship matrix

Owner = the role that may create and change the record (from Stage 1 §3 CRUA); Steward = the role accountable for its correctness and provenance. "P2-own" = the Team Manager of the owning/responsible team. Sensitivity classes are defined in `10_…` §0.

| Entity | Owner (C/U) | Steward | Approve / countersign | Read | Default sensitivity |
|---|---|---|---|---|---|
| DATA_PACKAGE | Fixture author (Stage 5–6) | Workstream owner | Team at Gate 6 | All | S0 |
| PROGRAM, LAUNCH_INITIATIVE, PHASE, MILESTONE | P1 | P1 | LSO approves scope-bearing changes; GA approves gate outcomes | All | S0 |
| LAUNCH_SCOPE, PRODUCT_READINESS_REQUIREMENT | P1 on behalf of LSO (Stage 1 §3) | LSO | LSO (Decide) | All | S0 |
| READINESS_DOMAIN, SKILL, ENUMERATION_VALUE | Fixture author / P1 | Workstream owner | Gate decision for closed lists | All | S0 |
| APPLICATION_PERSONA, PROJECT_ROLE | Model (closed) | Workstream owner | Gate decision | All | S0 |
| TEAM | P1 (create); P2-own (own attributes) | P2-own | — | All | S0 |
| USER | Administrator (delegated — Pt2 30:22) | P1 | — | P1; self | **S3** |
| ROLE_ASSIGNMENT | P1 | P1 | — | P1; the user | S1 |
| RESOURCE, RESOURCE_SKILL, AVAILABILITY_PERIOD | P2-own | P2-own | — | P1; P2-own | **S3** for RESOURCE.display_ref/user link; S1 otherwise |
| COMMITMENT | P1 (DRAFT placeholder); P2-own thereafter | P2-own | P1 countersigns ACCEPTED | All; P3 rolled-up | S0 |
| COMMITMENT_CONSUMER | Owner P2 or consumer P2 | Consumer P2 (ack) | Consumer acknowledges | Both teams; P1 | S0 |
| REQUIREMENT_COMMITMENT, COMMITMENT_MILESTONE | P1 | P1 | — | All | S0 |
| ACCEPTANCE_CRITERION | P2-own (commitment); P1 (gate) | P2-own / P1 | P1 countersigns commitment criteria | All | S0 |
| DEPENDENCY | Successor's P2 (declare) | P1 (register) | Predecessor's P2 acknowledges; P1 confirms | Both teams; P1 | S0 |
| HANDOFF | Provider P2 | Provider P2 | Receiver P2 agrees | Both teams; P1 | S0 |
| ASSIGNMENT | P2-own | P2-own | — | P1; P2-own | S1 |
| PROGRESS_UPDATE | P2-own only (I-12; Stage 1 invariant 1) | P2-own | — | All | S0 |
| IMPEDIMENT | P2-own; P1 changes escalation state | P2-own | P1 / P3 decide escalations via APPROVAL | All; P3 escalated only | S0 |
| APPROVAL | The approving role, under its ROLE_ASSIGNMENT | P1 | — | All | S0; **S2** when the target is a PRIVILEGED constraint |
| CONSTRAINT | P1 (records); P3 decides HARD_STOP | P1 | P3 (HARD_STOP, REBASELINE) | ALL-visibility rows: all; PRIVILEGED rows: P1, P3 (+P2 pending Q4) | **S2** for HARD_STOP |
| SOURCE_REFERENCE, RECORD_SOURCE | Author of the cited record | Workstream owner | — | All | S0 |
| ASSUMPTION, RECORD_ASSUMPTION | P1 / fixture author; P2 may create | Workstream owner | Sponsor via VALIDATION_RECORD | All | S0 |
| VALIDATION_RECORD | Sponsor or reviewer under ROLE_ASSIGNMENT | Workstream owner | — | All | S0 |
| STATUS_HISTORY | System on behalf of the acting user | P1 | — | All (PRIVILEGED rows follow the target's visibility) | inherits |

Every Owner cell traces to a C or U cell in Stage 1 §3; every Approve cell traces to a D/A cell in Stage 1 §2. Rows whose Stage 1 basis was INFERENCE (dependency confirmation, escalation, gate pass) inherit that label and are sponsor-validation items.

---

## 7. Provenance and assumption model

### 7.1 Classification of every field (the "class" column in `10_…`)

| Class | Meaning | Who may write | Must cite |
|---|---|---|---|
| ENTERED | A business fact a persona would type into Ripple (or the fixture author types on their behalf) | Owner per §6 | ≥1 RECORD_SOURCE at record level (I-17); field-level citation when the field's source differs from the record's |
| IMPORTED | Loaded from another system or file rather than typed | Loader | RECORD_SOURCE with type IMPORT locator; **none permitted in this phase** (no integrations — CONFIRMED). Class exists so the seam is named, not because it is used |
| ASSUMED | A value chosen by modeling rule or belief, not observed | Fixture author / P1 | ≥1 RECORD_ASSUMPTION; the ASSUMPTION itself cites a SOURCE_REFERENCE |
| REFERENCE | A code from a closed or open list | Model / loader | Package-level source |
| SYSTEM | Written by the system (IDs, timestamps, revision, synthetic flag) | System | None |
| FUTURE_DERIVED | A value that a later computation will produce | **Nobody in this phase** — the class is documented so that no baseline field is ever given it; it exists only in the reserved result-record family and in STATUS_HISTORY.source_type = DERIVED | n/a |

In the golden baseline every planned date, duration, effort fraction, seniority and availability value is **ASSUMED** (it comes from a Stage 5 rule), while names, outcomes, acceptance conditions, owners and consumers are **ENTERED** (authored facts of the synthetic launch). The distinction is what Phase Brief §7.4 requires and what Stage 7's "entered, assumed and future-derived data mixed together" test will look for.

### 7.2 Provenance chain

```
value (record.field)
  └─ RECORD_SOURCE ──► SOURCE_REFERENCE {type, locator, date}     [what evidence backs it]
  └─ RECORD_ASSUMPTION ──► ASSUMPTION {statement, state}           [what belief it rests on]
                              └─ RECORD_SOURCE ──► SOURCE_REFERENCE  [what the belief cites]
                              └─ VALIDATION_RECORD {verdict, by, at} [what a sponsor said]
                              └─ supersedes_assumption_id           [what it replaced]
  └─ STATUS_HISTORY {old, new, by, at, source_type}                 [how it changed]
```

### 7.3 Rules that make provenance load-bearing (full statements in `11_…` group V-PROV)

| Rule | Effect |
|---|---|
| P-01 Every governed record has ≥1 RECORD_SOURCE with `field_name` null (record-level source) | No record of ambiguous origin |
| P-02 A SOURCE_REFERENCE of any SPONSOR_* type must have a non-null `locator` (timestamp, page, section) | Sponsor claims are checkable |
| P-03 A record whose only sources are SPONSOR_* types must still carry `synthetic_flag = true` unless `DATA_PACKAGE.data_origin ≠ SYNTHETIC` | A sponsor *statement* about practice is evidence for a *design choice*, not Grainger data |
| P-04 `synthetic_flag = false` is a load failure while `data_origin = SYNTHETIC` | The Gate 4 second test, mechanically |
| P-05 Every ASSUMED-class field with a non-null value has ≥1 RECORD_ASSUMPTION at record or field level | No unexplained numbers (Stage 7 "unsupported numeric assumptions") |
| P-06 An ASSUMPTION's `state` may change only through a VALIDATION_RECORD; SUPERSEDED requires a successor with `supersedes_assumption_id` set | I-18; Stage 8 "do not silently rewrite" |
| P-07 No field in any entity has class FUTURE_DERIVED | I-13 |
| P-08 `display_name`, `description`, `outcome_description`, `rationale`, `note` may not contain an identifier pattern (`^[A-Z]{2,4}-[A-Z0-9]{2,8}$`) that resolves to a record, unless the same relationship exists as a reference or link | Free-text-hides-a-relationship check (Gate 3, Stage 7) |
| P-09 No text field may contain any string from a package-level **prohibited-terms list** (real employee names, sponsor names, internal system names, real team names) | Operationalizes "no imitation of Grainger names" (Phase Brief Stage 5); the list is maintained by the workstream owner, not shipped in the package |

---

## 8. Proposed interchange structure

### 8.1 CSV (one file per logical entity)

| Rule | Statement |
|---|---|
| C-01 | One file per entity in §1.1, named `<entity_lower_snake>.csv`; e.g., `commitments.csv`, `commitment_consumers.csv`, `record_sources.csv`. Reference lists ship as `ref_readiness_domains.csv`, `ref_skills.csv`, `ref_enumeration_values.csv`; closed lists ship as `ref_application_personas.csv`, `ref_project_roles.csv`. The package envelope ships as `data_package.csv` (one row). |
| C-02 | UTF-8, comma-separated, RFC 4180 quoting; header row = logical field names exactly as in `10_…`; column order = dictionary order. |
| C-03 | Empty cell = null. The literal strings `NULL`, `N/A`, `TBD`, `?` are load failures (they are the free-text way "unknown" creeps in — K-03). |
| C-04 | Booleans `true` / `false`; dates `YYYY-MM-DD`; timestamps ISO 8601 UTC with `Z`; decimals with `.`; no thousands separators. |
| C-05 | One row per record. No repeating groups, no delimiter-separated lists in a cell. Multiplicity is another file. |
| C-06 | Load order (topological): data_package → ref lists → program → launch_initiative → launch_scope → team → user → resource → skill/resource_skill → availability_period → project_role/role_assignment → phase → milestone → product_readiness_requirement → commitment → requirement_commitment, commitment_consumer, commitment_milestone, acceptance_criterion → dependency → handoff → assignment → constraint → progress_update → impediment → approval → source_reference → record_source → assumption → record_assumption → validation_record → status_history. `parent_commitment_id` and `supersedes_assumption_id` are self-references resolved after their own file loads. |
| C-07 | Human-readable companion: Stage 6's `baseline_launch_overview.md` is narrative, not data; nothing in it is loadable. |

The Phase Brief Stage 6 file list (`teams.csv`, `roles.csv`, `users_or_resources.csv`, …) is reconciled to this entity set as follows: `roles.csv` → `ref_project_roles.csv` + `role_assignments.csv`; `users_or_resources.csv` → `users.csv` + `resources.csv` (they are distinct entities, R29); `calendars.csv` → `availability_periods.csv` + `TEAM.working_week_pattern`; `constraints.csv`, `status_updates.csv` (→ `progress_updates.csv`), `blockers.csv` (→ `impediments.csv`) map directly; three files the brief did not list are required by the model: `handoffs.csv`, `approvals.csv`, `record_sources.csv` / `record_assumptions.csv`. The brief said "do not create a table merely because it appears in this list"; the reverse also holds.

### 8.2 Canonical JSON package

One document per DATA_PACKAGE. **Flat collections keyed by entity, references by ID** — not a nested hierarchy. Nesting (program → launch → phase → commitment) would duplicate every multi-parent record (a commitment feeding two milestones, a team owning commitments in three phases) and would encode one navigation path as *the* structure; the normalized shape stores each fact once and lets any hierarchy be a view.

```json
{
  "package": {
    "package_id": "PKG-0001",
    "schema_version": "ripple-logical-0.1",
    "data_origin": "SYNTHETIC",
    "synthetic_flag": true,
    "generated_at": "2026-10-01T00:00:00Z",
    "generation_seed": 20261001,
    "authoring_rule_set_ref": "12_synthetic_universe_specification.md v0.1",
    "parent_package_id": null,
    "description": "Golden baseline: one product-family launch, ten teams. No Grainger data."
  },
  "reference_data": {
    "application_personas": [ { "code": "P1", "label": "Program Manager (Launch Coordinator)", "list_kind": "CLOSED", "sort_order": 1, "active_flag": true } ],
    "project_roles":        [ { "code": "TEAM_MANAGER", "label": "Team Manager", "persona_code": "P2", "scope_type": "TEAM", "list_kind": "CLOSED", "sort_order": 2, "active_flag": true } ],
    "readiness_domains":    [ { "code": "PRODUCT_DATA", "label": "Product data readiness", "list_kind": "OPEN", "sort_order": 1, "active_flag": true } ],
    "skills":               [ { "skill_id": "SK-004", "code": "SEARCH_PLATFORM_CONFIG", "label": "Search-platform configuration", "list_kind": "OPEN", "sort_order": 4, "active_flag": true } ],
    "enumeration_values":   [ { "enumeration": "PROGRESS_REASON", "code": "DEPENDENCY_LATE", "label": "Waiting on a dependency", "sort_order": 4, "active_flag": true } ]
  },
  "records": {
    "programs": [],
    "launch_initiatives": [],
    "launch_scopes": [],
    "product_readiness_requirements": [],
    "requirement_commitments": [],
    "phases": [],
    "milestones": [],
    "teams": [],
    "users": [],
    "role_assignments": [],
    "resources": [],
    "resource_skills": [],
    "availability_periods": [],
    "commitments": [
      {
        "commitment_id": "CMT-0005",
        "planning_label": "C-05",
        "display_name": "Required-attribute completeness for channel",
        "description": null,
        "outcome_description": "Every member of the launch family carries 100 % of the channel-required attribute set, validated and approved in the product-data source system.",
        "phase_id": "PH-02",
        "owner_team_id": "TM-02",
        "parent_commitment_id": null,
        "planned_start": "2026-10-13",
        "planned_end": "2026-11-07",
        "planned_effort_value": 12.0,
        "planned_effort_unit_code": "PERSON_WEEK",
        "state_code": "ACCEPTED",
        "synthetic_flag": true,
        "created_by_user_id": "USR-000",
        "created_at": "2026-10-01T00:00:00Z",
        "updated_by_user_id": "USR-000",
        "updated_at": "2026-10-01T00:00:00Z",
        "revision_no": 1,
        "archived_at": null
      }
    ],
    "commitment_consumers": [
      { "commitment_consumer_id": "CC-0011", "commitment_id": "CMT-0005", "consumer_team_id": "TM-06", "ack_state_code": "ACKNOWLEDGED", "purpose": "Indexable attribute set for facet configuration", "synthetic_flag": true, "created_by_user_id": "USR-000", "created_at": "2026-10-01T00:00:00Z", "updated_by_user_id": "USR-000", "updated_at": "2026-10-01T00:00:00Z", "revision_no": 1, "archived_at": null }
    ],
    "commitment_milestones": [],
    "acceptance_criteria": [],
    "dependencies": [],
    "handoffs": [],
    "assignments": [],
    "constraints": [
      { "constraint_id": "CN-0002", "display_name": "Internal hard stop", "description": null, "kind_code": "HARD_STOP", "target_entity_type": "LAUNCH_INITIATIVE", "target_record_id": "LI-0001", "date_value": "2026-12-31", "numeric_value": null, "numeric_unit_code": null, "visibility_code": "PRIVILEGED", "rationale": "Synthetic: hard stop set ~4 weeks after target date per assumption ASM-0003", "effective_from": "2026-10-01", "synthetic_flag": true, "created_by_user_id": "USR-000", "created_at": "2026-10-01T00:00:00Z", "updated_by_user_id": "USR-000", "updated_at": "2026-10-01T00:00:00Z", "revision_no": 1, "archived_at": null }
    ],
    "progress_updates": [],
    "impediments": [],
    "approvals": [],
    "source_references": [
      { "source_ref_id": "SRC-0007", "source_type_code": "SPONSOR_TRANSCRIPT", "title": "FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx", "locator": "38:27–38:48, the engineering-manager sponsor", "source_date": "2026-08-28", "note": "Interface-contract change cascading across teams", "synthetic_flag": true, "created_by_user_id": "USR-000", "created_at": "2026-10-01T00:00:00Z" }
    ],
    "record_sources": [
      { "record_source_id": "RSR-0031", "target_entity_type": "COMMITMENT", "target_record_id": "CMT-0022", "field_name": null, "source_ref_id": "SRC-0007", "note": "Commitment shape motivated by sponsor pain point; the commitment itself is synthetic", "synthetic_flag": true, "created_by_user_id": "USR-000", "created_at": "2026-10-01T00:00:00Z", "updated_by_user_id": "USR-000", "updated_at": "2026-10-01T00:00:00Z", "revision_no": 1, "archived_at": null }
    ],
    "assumptions": [],
    "record_assumptions": [],
    "validation_records": [],
    "status_history": []
  }
}
```

Every example value above is illustrative of *shape*; the dates, IDs and effort figures are not Stage 5 decisions.

### 8.3 Equivalence rule

The CSV set and the JSON package must be **losslessly convertible in both directions** with no information held in only one form. A schema document (`schemas/baseline_project.schema.json`, Stage 6 per Phase Brief §9) will formalize the JSON; it must be generated *from* `10_…`, never hand-maintained separately.

---

## 9. Open decisions raised by Stage 4

| # | Question | Field(s) affected | Default adopted | Owner / needed by |
|---|---|---|---|---|
| S4-Q1 | Gate 1, 2 and 3 records do not exist in `00_phase_scope_and_decisions.md`. Stage 4 cites an unrecorded approval trail. | none (governance) | Proceeded on instruction | Workstream owner — **before Gate 4 is recorded** |
| S4-Q2 | Is the PROGRESS_REASON code set the right structured vocabulary for "what will it take" (Pt2 39:53)? | E25.reason_code | Eight codes + OTHER; OTHER requires `narrative` | Sponsor (Q9 follow-on) — 25 Sep |
| S4-Q3 | Do non-schedule-bearing (informational) dependencies exist in practice, or is every declared dependency schedule-bearing? | E22.schedule_bearing | true by default; flag retained | Sponsor — 25 Sep |
| S4-Q4 | Should `planned_effort_value/unit` exist on COMMITMENT (the "expected LOE" of H-1, Pt2 3:59), or is effort represented only through ASSIGNMENT fractions? | E18 | Kept, optional, ASSUMED class | Team at Gate 4 |
| S4-Q5 | Team non-working days: `working_week_pattern` only (this stage) vs a calendar-exception record | E09 | Pattern only; launch-level holidays as an ASSUMPTION | Stage 5 |
| S4-Q6 | Should CONSUMER_ACK_STATE include DISPUTED? | E19 | Included | Team at Gate 4 |
| S4-Q7 | Persona-level read rights on PRIVILEGED constraints for P2 (Stage 1 Q4) — the model holds either answer; the *rule* V-CN-05 needs the answer to be finished | E28.visibility | PRIVILEGED = P1, P3 only | Sponsor — 18 Sep |
| S4-Q8 | Should VALIDATION_RECORD target only ASSUMPTION (R35) or also any governed RECORD (`06_…`)? | E33.target_type | Both, per glossary | Team at Gate 4 |
| S4-Q9 | Is the sensitivity class S3 (PERSONAL) on USER and RESOURCE identifiers acceptable even though all fixture values are synthetic? | `10_…` §0 | Yes — class follows the *kind* of data, so a future non-synthetic load inherits the control | Team at Gate 4 |
| S4-Q10 | The 4 Sep minutes and `transcript-grainger-2.docx` are the only sources for the hard-stop concept; neither is sponsor-confirmed minutes. Should HARD_STOP remain a required constraint kind (I-08) or become optional until confirmed? | E28, V-LI-03 | Required, per I-08 | Aryan — next sync |

---

## 10. Gate 4 checklist

Gate 4 (Phase Brief): *the model must allow a new project, different teams, and a different product launch to be loaded without schema changes; it must also prevent unsupported Grainger claims from being embedded as data.*

| # | Check | Evidence | Status |
|---|---|---|---|
| G4.1 | Every CORE NOW entity in `06_…` §3 (29) maps to exactly one logical entity; additions are only links, reference normalizations or the package envelope (§1.1) | §1.1 table | ☐ Confirmed by author |
| G4.2 | Every relationship R01–R37 is realized as a reference field or link entity, or explicitly derived (R17) | `10_…` §2 per-entity "realizes" line | ☐ Confirmed by author |
| G4.3 | Every field carries all 15 required attributes (directly or by profile inheritance with the exception stated) | `10_…` | ☐ Team spot-check ≥3 entities |
| G4.4 | No field is a list, delimited string, JSON blob or free text carrying a relationship (§4; P-08) | `10_…`; `11_…` V-PROV-08 | ☐ |
| G4.5 | No field has class FUTURE_DERIVED; no derived-status field exists (I-13; P-07) | §7.1 | ☐ Confirmed by author |
| G4.6 | **Extensibility test A** — a second program, launch, scope, phase set and team set can be expressed as rows only: walk through with a hypothetical 6-team single-SKU launch and a 12-team category launch | §1.3 items 2–3; §2.1 package namespace | ☐ Team reasoning check |
| G4.7 | **Extensibility test B** — readiness domains, skills, and enumeration labels differ per package without a code change; closed codes are the only fixed vocabulary and each is bound to a rule | §5.0–5.2 | ☐ |
| G4.8 | **Anti-embedding test** — P-01…P-09 together make it impossible to load a record that (a) has no source, (b) claims sponsor evidence without a locator, (c) claims non-synthetic origin in a SYNTHETIC package, or (d) carries a prohibited real name | §7.3; `11_…` V-PROV | ☐ |
| G4.9 | Sensitivity classes assigned to every field; HARD_STOP is S2; user and resource identity fields are S3 | `10_…` §0 and per field | ☐ |
| G4.10 | Stewardship matrix rows each trace to a Stage 1 §2/§3 cell, with INFERENCE-based rows flagged for sponsor validation | §6 | ☐ |
| G4.11 | Stage 3 defaults (S3-Q1–Q10) are applied as stated and each is reversible without schema change | §1.3 | ☐ |
| G4.12 | No DDL, migrations, physical types, indexes, application code, what-if tables, AI tables or bulk data produced | this file, `10_…`, `11_…` | ☐ Confirmed by author |
| G4.13 | CSV and JSON forms are lossless equivalents; load order resolves every reference (C-06) | §8 | ☐ |
| G4.14 | All 15 Stage 4 translation decisions (§1.3) are labelled TEAM PROPOSAL / TEAM DECISION with the rejected alternative stated | §1.3 | ☐ |
| G4.15 | The RESERVE seams (Portfolio, Deliverable, extra dependency types, likelihood/impact, parent package) are nullable fields or listed codes — not tables | §1.1, §5.1 | ☐ |
| G4.16 | **Gate 1, Gate 2 and Gate 3 outcomes are written to `00_phase_scope_and_decisions.md` before Gate 4 is recorded** (S4-Q1) | `00_…` | ☐ **Blocking — not waivable** |
| G4.17 | Gate 4 outcome recorded with answers or defaults for S4-Q1–Q10 and the 36-entity count | `00_…` | ☐ After review |

**Stop.** Stage 5 (synthetic universe specification) starts only after G4.1–G4.17 are checked, with G4.16 satisfied rather than waived. Stage 5 will consume: the entity list (§1.1), the prefix register (§2.2), the closed enumerations (§5.1), the ASSUMED-class field list (`10_…`), and the load order (§8.1) — nothing else in this document needs to change for Stage 5 to begin.

---

## 11. Session handoff

- **Completed:** logical entity model (36 entities), key strategy, cross-cutting profiles, abstract types, enumeration catalog, stewardship matrix, provenance model and rules, CSV/JSON interchange, S4 open decisions, Gate 4 checklist. Companions: `10_data_dictionary.md`, `11_business_and_validation_rules.md`.
- **Changed in the record:** three new files. No prior file edited. `00_phase_scope_and_decisions.md` still lacks Gate 1–3 records.
- **Deviations from `07_…` made explicit:** Handoff teams derived not stored (item 4); handoff per version (5); role-assignment scope broadened (9–10); READINESS_DOMAIN as data (2); DATA_PACKAGE envelope (13); `schedule_bearing` (8); `blocking_team_id` conditional (7).
- **Open:** S4-Q1–Q10; all earlier sponsor questions; Q4 and Q12 still held as data values.
- **Not created:** DDL, migrations, physical schema, code, what-if/AI tables, synthetic rows.
