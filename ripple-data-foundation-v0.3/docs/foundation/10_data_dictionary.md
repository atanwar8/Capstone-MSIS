# 10_DATA_DICTIONARY — Ripple Data Foundation, Stage 4

**Document:** `10_data_dictionary.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Approval state:** TEAM DRAFT for Gate 4 review. **Not sponsor-approved.** Technology-neutral.
**Depends on:** `09_logical_data_model.md` v0.1 (entities E01–E36, profiles G/L/A/R/E, types §4, enumerations §5, stewardship §6, provenance §7). Validation rule IDs (V-…) are defined in `11_business_and_validation_rules.md`.

---

## 0. How to read this dictionary

### 0.1 The fifteen attributes and where each lives

| # | Required attribute (Stage 4 prompt) | Where stated |
|---|---|---|
| 1 | Logical name | column **Field** |
| 2 | Definition | column **Definition** |
| 3 | Type | column **Type** (`09_…` §4) |
| 4 | Required / optional | column **Req** — R required, O optional, C conditional (rule named in Validation) |
| 5 | Allowed values | column **Allowed / target** — enumeration name (`09_…` §5), target entity for REF, pattern or range |
| 6 | Identifier / reference behaviour | column **Type** (IDENTIFIER / REF / CODE) plus `09_…` §2.3 K-01…K-07; per-field exceptions in Validation |
| 7 | Owner / steward | entity header line (**Owner / Steward**); a field-level override is shown as "Owner: …" in Validation |
| 8 | Entered / imported / assumed / future-derived | column **Class** — ENT, IMP, ASM, REF, SYS (FUTURE_DERIVED never appears — P-07) |
| 9 | Provenance requirement | entity header line (**Provenance**) per `09_…` §7.3; field-level override in Validation. Default: ENT → record-level RECORD_SOURCE (P-01); ASM → RECORD_ASSUMPTION (P-05); REF/SYS → none |
| 10 | Validation rule | column **Validation** — rule IDs from `11_…`; "—" = only the type and allowed-values check |
| 11 | Sensitivity | column **Sens** — §0.2 |
| 12 | Synthetic example | column **Example** — illustrative only; not a Stage 5 value |
| 13 | Null behaviour | column **Null** — NN not nullable; **NR** null means "no relationship / not applicable"; **NU** null forbidden as "unknown" (must use an ASSUMPTION link instead, K-03); **NA** null until a stated event |
| 14 | History / effective-date requirement | column **Hist** — **H** every change writes STATUS_HISTORY; **I** immutable after creation (change = archive + new record); **E** effective-dated (profile E); **N** no history (append-only record or reference data) |
| 15 | Sponsor-validation need | column **SV** — **Y** sponsors must validate meaning or range; **R** range only; **N** no |

### 0.2 Sensitivity classes

| Class | Meaning | Handling rule |
|---|---|---|
| S0 | Synthetic-open: generic plan data; safe in any deck | none |
| S1 | Internal: capacity, effort and staffing detail; safe within the team and sponsors | not in public artifacts |
| S2 | Privileged: values whose visibility is decision-controlled (HARD_STOP and related approvals/history) | read gated by `visibility_code` and persona (V-CN-05) |
| S3 | Personal-class: identifies or could identify an individual (user handles, resource labels, user↔resource links). All fixture values are synthetic; the class exists so that a future non-synthetic load inherits the control (S4-Q9) | never real names in this phase (P-09); minimum read set |

### 0.3 Profile fields — full attribute set, stated once

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `<entity>_id` | Stable, deterministic, human-readable identifier of the record (`09_…` §2) | IDENTIFIER | R | `^[A-Z]{2,4}-[A-Z0-9]{2,8}$`, prefix per entity | SYS | V-KEY-01, 02 | S0 | `CMT-0005` | NN | I | N |
| `display_name` | Human label a persona uses to refer to the record | TEXT(120) | R (G) | free; P-08, P-09 | ENT | V-TXT-01 | S0 | `Required-attribute completeness for channel` | NN | H | N |
| `description` | Descriptive prose; may never carry a relationship | LONGTEXT | O | free; P-08, P-09 | ENT | V-TXT-01 | S0 | — | NR | H | N |
| `synthetic_flag` | Declares the record a synthetic construct, not observed data | BOOLEAN | R | true/false | SYS | V-PROV-04 | S0 | `true` | NN | I | N |
| `created_by_user_id` | User (or fixture AUTHOR user) who created the record | REF(USER) | R | USER | SYS | V-KEY-03 | S3 | `USR-000` | NN | I | N |
| `created_at` | Creation instant | TIMESTAMP | R | ISO 8601 UTC | SYS | — | S0 | `2026-10-01T00:00:00Z` | NN | I | N |
| `updated_by_user_id` | User who made the latest revision | REF(USER) | R (G, L) | USER | SYS | V-KEY-03 | S3 | `USR-012` | NN | H | N |
| `updated_at` | Instant of latest revision | TIMESTAMP | R (G, L) | ≥ created_at | SYS | V-SYS-01 | S0 | `2026-10-14T09:30:00Z` | NN | H | N |
| `revision_no` | Count of revisions, starting at 1 | INTEGER | R (G, L) | ≥ 1 | SYS | V-SYS-02 | S0 | `3` | NN | H | N |
| `archived_at` | Instant the record was archived; null = active | TIMESTAMP | O (G, L) | ≥ created_at | SYS | V-ARC-* | S0 | — | NR | H | N |
| `effective_from` | First date the record applies | DATE | R (E) | ISO date | ENT/ASM (per entity) | V-EFF-01 | per entity | `2026-10-06` | NN | E | per entity |
| `effective_to` | Last date the record applies; null = open-ended | DATE | O (E) | ≥ effective_from | ENT/ASM | V-EFF-01 | per entity | `2026-11-28` | NR | E | per entity |
| `corrects_record_id` | (Profile A only) The earlier append-only record this one corrects | REF(same entity) | O | same entity | SYS | V-SYS-03 | S0 | `PU-0040` | NR | N | N |
| `code` | (Profile R) Natural key of a reference value | CODE | R | `^[A-Z][A-Z0-9_]{1,39}$` | REF | V-REF-01 | S0 | `PRODUCT_DATA` | NN | I | N |
| `label` | (Profile R) Display label | TEXT(80) | R | free | REF | — | S0 | `Product data readiness` | NN | N | N |
| `sort_order` | (Profile R) Display order | INTEGER | R | ≥ 0 | REF | — | S0 | `1` | NN | N | N |
| `active_flag` | (Profile R) Whether the value may be assigned to new records | BOOLEAN | R | — | REF | V-REF-02 | S0 | `true` | NN | N | N |
| `list_kind` | (Profile R) CLOSED (model-bound) or OPEN (loadable) | CODE | R | CLOSED, OPEN | REF | V-REF-03 | S0 | `OPEN` | NN | I | N |

Owner/steward for profile fields: SYS fields — system; ENT profile fields — the entity's owner. Provenance: profile SYS fields need none; `display_name`/`description` inherit the record-level source.

---

## 1. Entity-by-entity dictionary

Header line format: **Profile** · **Realizes** (relationships from `08_…`) · **Owner / Steward** (`09_…` §6) · **Provenance** default · **Uniqueness**.

### E36 DATA_PACKAGE
Profile: envelope (`package_id`, no G header) · Realizes: — · Owner / Steward: fixture author / workstream owner · Provenance: `authoring_rule_set_ref` is the package-level source · Uniqueness: `package_id`.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `package_id` | Identifier of the interchange package; outer namespace for all record IDs | IDENTIFIER | R | PKG- | SYS | V-KEY-01 | S0 | `PKG-0001` | NN | I | N |
| `schema_version` | Version of the logical model the package conforms to | TEXT(40) | R | `ripple-logical-<major.minor>` | SYS | V-PKG-01 | S0 | `ripple-logical-0.1` | NN | I | N |
| `data_origin` | Declared origin of every record in the package | CODE | R | DATA_ORIGIN | SYS | V-PKG-02 (must be SYNTHETIC in this phase) | S0 | `SYNTHETIC` | NN | I | N |
| `synthetic_flag` | Package-level synthetic declaration | BOOLEAN | R | must be true when origin SYNTHETIC | SYS | V-PROV-04 | S0 | `true` | NN | I | N |
| `generated_at` | Instant the package was produced | TIMESTAMP | R | — | SYS | — | S0 | `2026-10-01T00:00:00Z` | NN | I | N |
| `generation_seed` | Fixed seed used by any generation rule | INTEGER | O | ≥ 0 | SYS | V-PKG-03 (required once generation, not hand-authoring, is used) | S0 | `20261001` | NA | I | N |
| `authoring_rule_set_ref` | Document and version whose rules produced the package | TEXT(200) | R | — | SYS | — | S0 | `12_synthetic_universe_specification.md v0.1` | NN | I | N |
| `parent_package_id` | RESERVE: package this one extends (cross-package references) | REF(DATA_PACKAGE) | O | null in v1 | SYS | V-PKG-04 (must be null) | S0 | — | NR | I | N |
| `description` | What the package represents | LONGTEXT | O | P-09 | ENT | V-TXT-01 | S0 | `Golden baseline …` | NR | I | N |

### E01 PROGRAM
Profile: G · Realizes: R01 (parent of Launch), R02 (Portfolio seam) · Owner / Steward: P1 / P1 · Provenance: record-level source (SYNTHETIC_RULE or TEAM_DESIGN_CHOICE) · Uniqueness: `program_id`; `display_name` unique within package.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `program_id` | — | IDENTIFIER | R | PRG- | SYS | — | S0 | `PRG-0001` | NN | I | N |
| `state_code` | Whether the program is coordinating live launches | CODE | R | PROGRAM_STATE | ENT | V-PRG-01 | S0 | `ACTIVE` | NN | H | N |
| `portfolio_ref` | RESERVE seam: label of the portfolio the program belongs to; no v1 logic reads it | LABEL | O | free label; null in v1 | ENT | V-PRG-02 (must be null while Portfolio is RESERVE) | S0 | — | NR | H | N |

### E02 LAUNCH_INITIATIVE
Profile: G · Realizes: R01 (child), R03 (via LAUNCH_SCOPE.launch_id), R07 (parent of Phase), R32 (constraint target) · Owner / Steward: P1 / P1; LSO approves scope-bearing change · Provenance: record-level source · Uniqueness: `launch_id`; `display_name` unique within program.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `launch_id` | — | IDENTIFIER | R | LI- | SYS | — | S0 | `LI-0001` | NN | I | N |
| `program_id` | Program that coordinates this launch | REF(PROGRAM) | R | PROGRAM | ENT | V-KEY-03 | S0 | `PRG-0001` | NN | I | N |
| `state_code` | Lifecycle state (`07_…` §2.1) | CODE | R | LAUNCH_STATE | ENT | V-LI-01 (transitions), V-LI-02 (gate preconditions) | S0 | `ACTIVE` | NN | H | N |
| `planning_label` | Short label used in planning artifacts (e.g., "Launch F"); carries no semantics | LABEL | O | pattern `09_…` §4 | ENT | V-TXT-02 | S0 | `LAUNCH-F` | NR | H | N |

Constraint-related invariant I-08 (≥1 TARGET_DATE and ≥1 HARD_STOP per launch) is rule V-LI-03 on CONSTRAINT rows, not a field here.

### E03 LAUNCH_SCOPE
Profile: G · Realizes: R03 (1:1 with Launch via unique `launch_id`), R04 (parent of Requirement), R30 (approval target) · Owner / Steward: P1 on behalf of LSO / LSO · Provenance: record-level source; `family_ref` must additionally cite the ASSUMPTION that defines the synthetic family (Stage 5) · Uniqueness: `launch_scope_id`; `launch_id` unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `launch_scope_id` | — | IDENTIFIER | R | LS- | SYS | — | S0 | `LS-0001` | NN | I | N |
| `launch_id` | The launch this scope is launched by | REF(LAUNCH_INITIATIVE) | R | unique | ENT | V-KEY-03, V-LS-01 | S0 | `LI-0001` | NN | I | N |
| `family_ref` | Reference label naming the product family being launched; **no product attributes** (I-20) | LABEL | R | free label; P-09 | ENT | V-LS-02 (no attribute-like content), V-TXT-01 | S0 | `FAM-F` | NN | H | **Y** (meaning of "family") |
| `family_display_name` | Human name of the synthetic family | TEXT(120) | R | P-09 | ENT | V-TXT-01 | S0 | `Family F industrial fasteners (synthetic)` | NN | H | N |
| `channel_ref` | Reference label naming the e-commerce channel | LABEL | R | free label | ENT | V-TXT-01 | S0 | `CHANNEL-W` | NN | H | N |
| `state_code` | DRAFT until approved at G0 by the LSO | CODE | R | SCOPE_STATE | ENT | V-LS-03 (APPROVED requires an APPROVAL of kind SCOPE_APPROVAL, outcome APPROVED, by LAUNCH_SCOPE_OWNER) | S0 | `APPROVED` | NN | H | N |
| `launch_wave_ref` | RESERVE seam (EXCLUDE in v1): must be null | LABEL | O | null | ENT | V-LS-04 | S0 | — | NR | H | N |
| `market_ref` | RESERVE seam (EXCLUDE in v1): must be null | LABEL | O | null | ENT | V-LS-04 | S0 | — | NR | H | N |

### E04 READINESS_DOMAIN (reference, OPEN)
Profile: R · Realizes: normalizes the domain attribute of R04/R05 · Owner / Steward: fixture author or P1 / workstream owner · Provenance: package-level · Uniqueness: `code` within package. Fields: profile R only (`code`, `label`, `description`, `sort_order`, `active_flag`, `list_kind = OPEN`). Seeds in `09_…` §5.2. **SV: Y** — sponsors must validate that the seeded eleven domains are the right readiness decomposition (S2-Q1).

### E05 PRODUCT_READINESS_REQUIREMENT
Profile: G · Realizes: R04 (child), R05 (responsible team), R06 (via E06) · Owner / Steward: P1 on behalf of LSO / LSO · Provenance: record-level source; `acceptance_condition` cites the Stage 2 domain evidence or a SYNTHETIC_RULE · Uniqueness: `requirement_id`; (`launch_scope_id`, `domain_code`, `responsible_team_id`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `requirement_id` | — | IDENTIFIER | R | RQ- | SYS | — | S0 | `RQ-0001` | NN | I | N |
| `launch_scope_id` | Scope the requirement applies to | REF(LAUNCH_SCOPE) | R | — | ENT | V-KEY-03 | S0 | `LS-0001` | NN | I | N |
| `domain_code` | Readiness domain | CODE | R | READINESS_DOMAIN (active) | REF | V-REF-02 | S0 | `PRODUCT_DATA` | NN | H | Y |
| `responsible_team_id` | The one team accountable for satisfying it (I-07) | REF(TEAM) | R | — | ENT | V-KEY-03, V-RQ-01 (team owns ≥1 satisfying commitment before COMMITTED) | S0 | `TM-02` | NN | H | Y |
| `acceptance_condition` | What must be true for the domain to be ready — states *that*, never *which fields* (anti-PIM) | LONGTEXT | R | P-08; V-RQ-02 | ENT | V-RQ-02 (no attribute names, prices, quantities) | S0 | `Every family member carries the channel-required attribute set, validated and approved` | NN | H | Y |
| `state_code` | `07_…` §2.8 | CODE | R | REQUIREMENT_STATE | ENT | V-RQ-03 (transitions; SATISFIED requires all satisfying commitments DELIVERED and the domain gate PASSED) | S0 | `COMMITTED` | NN | H | N |

### E06 REQUIREMENT_COMMITMENT (link)
Profile: L · Realizes: R06 · Owner / Steward: P1 / P1 · Provenance: record-level source · Uniqueness: (`requirement_id`, `commitment_id`).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `requirement_commitment_id` | — | IDENTIFIER | R | RQC- | SYS | — | S0 | `RQC-0003` | NN | I | N |
| `requirement_id` | — | REF(E05) | R | — | ENT | V-KEY-03 | S0 | `RQ-0001` | NN | I | N |
| `commitment_id` | A commitment whose delivery contributes to satisfying the requirement | REF(COMMITMENT) | R | — | ENT | V-KEY-03, V-RQC-01 (commitment's launch = requirement's launch) | S0 | `CMT-0005` | NN | I | N |

### E07 PHASE
Profile: G · Realizes: R07 (child), R08/R09 (parent of Commitment/Milestone), R32 (constraint target) · Owner / Steward: P1 / P1 · Provenance: record-level source; planned dates cite a Stage 5 duration ASSUMPTION · Uniqueness: `phase_id`; (`launch_id`, `sequence_no`) unique; (`launch_id`, `display_name`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `phase_id` | — | IDENTIFIER | R | PH- | SYS | — | S0 | `PH-02` | NN | I | N |
| `launch_id` | — | REF(LAUNCH_INITIATIVE) | R | — | ENT | V-KEY-03 | S0 | `LI-0001` | NN | I | N |
| `planning_label` | Planning label (e.g., L2); no semantics | LABEL | O | — | ENT | V-TXT-02 | S0 | `L2` | NR | H | N |
| `sequence_no` | Ordinal position in the launch's phase list; ordering only, not precedence (phases may overlap) | INTEGER | R | ≥ 0, unique per launch | ENT | V-PH-01 | S0 | `2` | NN | H | N |
| `planned_start` | Planned first day of the phase window | DATE | R | — | ASM | V-PH-02 (≤ planned_end), V-PH-03 (inside launch constraints) | S0 | `2026-10-13` | NN | H | R |
| `planned_end` | Planned last day of the phase window | DATE | R | ≥ planned_start | ASM | V-PH-02 | S0 | `2026-11-14` | NN | H | R |

No `state_code`: phase progress is derived from its commitments and gates (`07_…` §2, rejected state model).

### E08 MILESTONE
Profile: G · Realizes: R09 (child), R13 (criteria parent when GATE), R14 (via E20), R30 (approval target), scope of GATE_APPROVER role assignments · Owner / Steward: P1 / P1; GA approves gate outcome · Provenance: record-level source; planned date cites a Stage 5 ASSUMPTION · Uniqueness: `milestone_id`; (`phase_id`, `display_name`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `milestone_id` | — | IDENTIFIER | R | MS- | SYS | — | S0 | `MS-G4` | NN | I | N |
| `phase_id` | Phase the milestone belongs to | REF(PHASE) | R | — | ENT | V-KEY-03 | S0 | `PH-07` | NN | H | N |
| `planning_label` | e.g., G4, M-LIVE | LABEL | O | — | ENT | V-TXT-02 | S0 | `G4` | NR | H | N |
| `kind_code` | GATE (decision point with criteria and approvers) or EVENT | CODE | R | MILESTONE_KIND | ENT | V-MS-01 (kind immutable) | S0 | `GATE` | NN | I | N |
| `planned_date` | Planned date of the gate decision or event | DATE | R | within phase window unless exception approval | ASM | V-MS-02 | S0 | `2026-12-01` | NN | H | R |
| `state_code` | GATE_STATE when kind GATE; EVENT_STATE when kind EVENT | CODE | R | by kind | ENT | V-MS-03 (list by kind), V-MS-04 (PASSED preconditions), V-MS-05 (FAILED on veto), V-MS-06 (WAIVED needs P1 approval) | S0 | `OPEN` | NN | H | N |
| `closes_phase_flag` | Whether passing this gate is the exit condition of its phase | BOOLEAN | R | — | ENT | V-MS-07 (at most one closing gate per phase) | S0 | `true` | NN | H | N |

Approver roles are **not** stored on the milestone; they are ROLE_ASSIGNMENT rows with `role_code = GATE_APPROVER` and `milestone_id` set (`09_…` §1.3 item 9). I-06 (≥1 feeding commitment, ≥1 criterion for a GATE) is V-MS-08 over E20/E21.

### E09 TEAM
Profile: G · Realizes: R05, R10, R11 (consumer side), R17 (derived), R23, R27 · Owner / Steward: P1 creates; P2-own maintains attributes / P2-own · Provenance: record-level source (SYNTHETIC_RULE for synthetic teams) · Uniqueness: `team_id`; `display_name` unique within package.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `team_id` | — | IDENTIFIER | R | TM- | SYS | — | S0 | `TM-06` | NN | I | N |
| `planning_label` | e.g., T6 | LABEL | O | — | ENT | V-TXT-02 | S0 | `T6` | NR | H | N |
| `capability_summary` | One-sentence statement of what the team is accountable for in launches | TEXT(240) | R | P-08, P-09 | ENT | V-TXT-01 | S0 | `Taxonomy placement, facets, synonyms, index inclusion, merchandising rules` | NN | H | Y (S2-Q1) |
| `working_week_pattern_code` | Default working-day pattern of the team | CODE | R | WORKING_WEEK_PATTERN | ASM | V-TM-01 (CUSTOM requires a RECORD_ASSUMPTION) | S0 | `MON_FRI` | NN | H | R |
| `standard_day_hours` | Nominal working hours per working day; the unit behind effort and availability fractions | DECIMAL(4,2) | O | 1.00–12.00 | ASM | V-TM-02 | S1 | `8.00` | NR | H | R |

Manager is derived: the ROLE_ASSIGNMENT with `role_code = TEAM_MANAGER` and this `team_id` active at the date of interest (at most one — V-RA-03). Team "participates in launch" is derived from R10 (deliberately absent relationship, `08_…`).

### E10 APPLICATION_PERSONA (reference, CLOSED)
Profile: R · Realizes: R28 (parent) · Owner / Steward: model / workstream owner · Uniqueness: `code`. Fields: profile R with `list_kind = CLOSED`; codes P1, P2, P3 fixed. **SV: Y** (Stage 1 Q1, Q5).

### E11 PROJECT_ROLE (reference, CLOSED)
Profile: R · Realizes: R26 (parent), R28 (child) · Owner / Steward: model / workstream owner · Uniqueness: `code`.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `code` | Role code | CODE | R | ROLE_CODE | REF | V-REF-01 | S0 | `GATE_APPROVER` | NN | I | Y |
| `persona_code` | The one persona this role implies (R28) | CODE | R | PERSONA_CODE | REF | V-PR-01 (fixed mapping: PROGRAM_MANAGER→P1; TEAM_MANAGER, LAUNCH_SCOPE_OWNER, GATE_APPROVER, CUTOVER_LEAD→P2; LEADERSHIP→P3) | S0 | `P2` | NN | I | Y (Q6 — LSO persona vs role) |
| `scope_type_code` | What a role assignment of this role must be scoped to | CODE | R | ROLE_SCOPE_TYPE | REF | V-PR-02 (fixed: PROGRAM_MANAGER, LEADERSHIP→PROGRAM; LAUNCH_SCOPE_OWNER, CUTOVER_LEAD→LAUNCH; TEAM_MANAGER→TEAM; GATE_APPROVER→MILESTONE) | S0 | `MILESTONE` | NN | I | N |

### E12 USER
Profile: G (with `display_name` = account display name) · Realizes: R26 (holder), R29 (via RESOURCE.user_id), authorship on every record · Owner / Steward: administrator (delegated decision, Pt2 30:22) / P1 · Provenance: record-level source (SYNTHETIC_RULE) · Uniqueness: `user_id`; `account_ref` unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `user_id` | — | IDENTIFIER | R | USR- | SYS | — | S3 | `USR-012` | NN | I | N |
| `account_ref` | Synthetic login handle; **never** an email address or real name | TEXT(60) | R | `^[a-z0-9_.-]{3,60}$`; P-09 | ENT | V-USR-01 (no `@`, no prohibited terms) | S3 | `tm.productdata` | NN | H | N |
| `active_flag` | Whether the account may act | BOOLEAN | R | — | ENT | V-USR-02 (inactive users may hold no active role assignment) | S1 | `true` | NN | H | N |
| `is_author_account_flag` | Marks the fixture-authoring pseudo-user (USR-000) that creates baseline records | BOOLEAN | R | — | SYS | V-USR-03 (exactly one per package; may not hold role assignments) | S0 | `false` | NN | I | N |

Persona is **derived** from active role assignments (R28); no `persona_code` on USER.

### E13 ROLE_ASSIGNMENT
Profile: L + E (link header without `display_name`/`description`, plus effective dates; every change writes STATUS_HISTORY) · Realizes: R26, R27, plus program / launch / milestone scope (`09_…` §1.3 items 9–10), R31 (approver), validator on R35 · Owner / Steward: P1 / P1 · Provenance: record-level source · Uniqueness: `role_assignment_id`; no two overlapping-active rows for the same (`user_id`, `role_code`, scope tuple).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `role_assignment_id` | — | IDENTIFIER | R | RA- | SYS | — | S1 | `RA-0021` | NN | I | N |
| `user_id` | The user holding the role | REF(USER) | R | active user | ENT | V-KEY-03, V-USR-02 | S3 | `USR-012` | NN | I | N |
| `role_code` | The role held | CODE | R | ROLE_CODE | REF | V-REF-02 | S1 | `GATE_APPROVER` | NN | I | N |
| `program_id` | Outer scope: always required | REF(PROGRAM) | R | — | ENT | V-KEY-03 | S1 | `PRG-0001` | NN | I | N |
| `launch_id` | Launch scope; required when role scope is LAUNCH, TEAM or MILESTONE | REF(LAUNCH_INITIATIVE) | C | belongs to program | ENT | V-RA-02 | S1 | `LI-0001` | NR | I | N |
| `team_id` | Team scope; required iff role scope is TEAM | REF(TEAM) | C | — | ENT | V-RA-02, V-RA-03 (≤1 active TEAM_MANAGER per team) | S1 | — | NR | I | N |
| `milestone_id` | Gate scope; required iff role scope is MILESTONE | REF(MILESTONE) | C | kind GATE | ENT | V-RA-02, V-RA-04 (milestone kind GATE) | S1 | `MS-G2A` | NR | I | N |
| `effective_from` / `effective_to` | Period the assignment is active | DATE | R / O | profile E | ENT | V-EFF-01, V-RA-05 (≤1 active LAUNCH_SCOPE_OWNER per launch) | S1 | `2026-10-01` / — | NN / NR | E | N |

### E14 RESOURCE
Profile: G (`display_name` = synthetic label, e.g., "Senior engineer R-07") · Realizes: R22 (via ASSIGNMENT), R23, R24, R25, R29 · Owner / Steward: P2-own / P2-own · Provenance: record-level source; `seniority_code` and `base_capacity_fraction` cite Stage 5 ASSUMPTIONs · Uniqueness: `resource_id`; `user_id` unique when not null.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `resource_id` | — | IDENTIFIER | R | RS- | SYS | — | S3 | `RS-0007` | NN | I | N |
| `team_id` | Home team (R23) | REF(TEAM) | R | — | ENT | V-KEY-03 | S1 | `TM-07` | NN | H | N |
| `user_id` | The user account this resource can log in as, if any (R29) | REF(USER) | O | unique | ENT | V-KEY-03, V-RS-01 | S3 | `USR-019` | NR | H | N |
| `seniority_code` | Experience band; drives later duration reasoning (Pt2 32:56) | CODE | R | SENIORITY | ASM | V-REF-02 | S1 | `SENIOR` | NN | H | **Y** (bands) |
| `base_capacity_fraction` | Fraction of a standard day the resource is nominally available to launch work before availability periods apply | DECIMAL(4,3) | R | 0.000–1.000 | ASM | V-RS-02 | S1 | `1.000` | NN | H | R |
| `is_capacity_unit_flag` | true when the record represents a capacity unit (e.g., "2 FTE contract pool") rather than an individual | BOOLEAN | R | — | ENT | V-RS-03 (capacity units may not have `user_id`) | S1 | `false` | NN | I | Y |

### E15 SKILL (reference, OPEN)
Profile: R plus `skill_id` (SK-) so RESOURCE_SKILL can reference by ID · Realizes: R25 (parent) · Owner / Steward: P2 / workstream owner · Uniqueness: `skill_id`; `code` unique within package. **SV: R** — the skill list itself is fixture design; sponsors validate only that "domain familiarity as a skill" is the right representation (Stage 8 item 9).

### E16 RESOURCE_SKILL (link)
Profile: L · Realizes: R25 · Owner / Steward: P2-own / P2-own · Provenance: record-level ASSUMPTION (levels are synthetic choices) · Uniqueness: (`resource_id`, `skill_id`).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `resource_skill_id` | — | IDENTIFIER | R | RSK- | SYS | — | S1 | `RSK-0031` | NN | I | N |
| `resource_id` | — | REF(RESOURCE) | R | — | ASM | V-KEY-03 | S1 | `RS-0007` | NN | I | N |
| `skill_id` | — | REF(SKILL) | R | active | ASM | V-REF-02 | S1 | `SK-004` | NN | I | N |
| `level_code` | Proficiency level | CODE | R | SKILL_LEVEL | ASM | V-REF-02 | S1 | `PROFICIENT` | NN | H | Y (levels) |

### E17 AVAILABILITY_PERIOD
Profile: L + E (append-only by rule: corrections archive and re-create) · Realizes: R24 · Owner / Steward: P2-own / P2-own · Provenance: record-level ASSUMPTION or ENTERED event (a PTO event is entered; fixture PTO is assumed) · Uniqueness: `availability_period_id`; periods for one resource must not overlap (V-AV-01).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `availability_period_id` | — | IDENTIFIER | R | AV- | SYS | — | S1 | `AV-0012` | NN | I | N |
| `resource_id` | — | REF(RESOURCE) | R | — | ENT | V-KEY-03 | S1 | `RS-0007` | NN | I | N |
| `effective_from` / `effective_to` | Period covered; `effective_to` required here (a period must end) | DATE | R / R | profile E | ENT/ASM | V-EFF-01, V-AV-01 | S1 | `2026-11-09` / `2026-11-20` | NN / NN | E | N |
| `availability_fraction` | Fraction of base capacity available during the period (0 = fully unavailable) | DECIMAL(4,3) | R | 0.000–1.000 | ENT/ASM | V-AV-02 | S1 | `0.000` | NN | I | R |
| `reason_code` | Why availability differs from base | CODE | R | AVAILABILITY_REASON | ENT | V-REF-02; OTHER requires `description` | S1 | `PTO` | NN | I | Y (list) |
| `description` | Optional note | LONGTEXT | O | P-08, P-09 | ENT | V-TXT-01 | S1 | — | NR | I | N |

### E18 COMMITMENT
Profile: G · Realizes: R06 (via E06), R08, R10, R11 (via E19), R12, R14 (via E20), R15 (both ends), R18, R19, R22 (via E24), R30 (approval target), R32 (constraint target), I-11 (parent) · Owner / Steward: P1 creates DRAFT placeholder; P2-own thereafter / P2-own; P1 countersigns ACCEPTED · Provenance: record-level source; `planned_*` and `planned_effort_*` cite Stage 5 ASSUMPTIONs · Uniqueness: `commitment_id`; (`owner_team_id`, `display_name`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `commitment_id` | — | IDENTIFIER | R | CMT- | SYS | — | S0 | `CMT-0005` | NN | I | N |
| `planning_label` | e.g., C-05 | LABEL | O | — | ENT | V-TXT-02 | S0 | `C-05` | NR | H | N |
| `phase_id` | Phase containing the commitment (R08) | REF(PHASE) | R | same launch as owner's role scope | ENT | V-KEY-03 | S0 | `PH-02` | NN | H | N |
| `owner_team_id` | The **one** owning team (I-01) | REF(TEAM) | R | — | ENT | V-KEY-03, V-CMT-01 | S0 | `TM-02` | NN | H | N |
| `parent_commitment_id` | Converging parent (one level only, I-11); null for top-level commitments | REF(COMMITMENT) | O | parent must have null parent | ENT | V-CMT-02 (depth ≤ 1), V-CMT-03 (child owner ≠ parent owner) | S0 | — | NR | H | Y (S3-Q3) |
| `outcome_description` | The deliverable/outcome in one paragraph; the Deliverable seam (RESERVE) | LONGTEXT | R | P-08, P-09; V-CMT-04 | ENT | V-CMT-04 (must not read as a task, ticket or test case — checked by review, not machine) | S0 | `Every family member carries 100 % of the channel-required attribute set …` | NN | H | Y (granularity) |
| `planned_start` | Planned start of the commitment window | DATE | R | within phase window unless PHASE_WINDOW_EXCEPTION approval (I-10) | ASM | V-CMT-05, V-CMT-06 | S0 | `2026-10-13` | NN | H | R |
| `planned_end` | Planned end of the commitment window | DATE | R | ≥ planned_start | ASM | V-CMT-05, V-CMT-06, V-CMT-07 (QA rule where a QA_NOT_SHORTER_THAN_BUILD constraint applies) | S0 | `2026-11-07` | NN | H | R |
| `planned_effort_value` | Expected level of effort asked of the team (H-1 "expected LOE"); optional | DECIMAL(8,2) | O | > 0 | ASM | V-CMT-08 (unit required when value set) | S1 | `12.00` | NR | H | Y (S4-Q4) |
| `planned_effort_unit_code` | Unit of `planned_effort_value` | CODE | C | PERSON_DAY, PERSON_WEEK | ASM | V-CMT-08 | S1 | `PERSON_WEEK` | NR | H | N |
| `state_code` | `07_…` §2.2 | CODE | R | COMMITMENT_STATE | ENT | V-CMT-09 (transitions), V-CMT-10 (ACCEPTED preconditions = I-02), V-CMT-11 (DELIVERED: all criteria MET/WAIVED), V-CMT-12 (CLOSED: all consumers RECEIVED or P1 waiver) | S0 | `ACCEPTED` | NN | H | N |

No `derived_status`, `rag`, `on_track` or similar field exists and none may be added (I-13, P-07).

### E19 COMMITMENT_CONSUMER (link with state)
Profile: L · Realizes: R11 · Owner / Steward: owner P2 or consumer P2 creates / consumer P2 acknowledges · Provenance: record-level source · Uniqueness: (`commitment_id`, `consumer_team_id`).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `commitment_consumer_id` | — | IDENTIFIER | R | CC- | SYS | — | S0 | `CC-0011` | NN | I | N |
| `commitment_id` | — | REF(COMMITMENT) | R | — | ENT | V-KEY-03 | S0 | `CMT-0005` | NN | I | N |
| `consumer_team_id` | Team relying on the outcome; ≠ owner (I-03) | REF(TEAM) | R | — | ENT | V-KEY-03, V-CC-01 | S0 | `TM-06` | NN | I | N |
| `purpose` | Why the consumer needs it (one line) | TEXT(240) | O | P-08 | ENT | V-TXT-01 | S0 | `Indexable attribute set for facet configuration` | NR | H | N |
| `ack_state_code` | Consumer's acknowledgement state | CODE | R | CONSUMER_ACK_STATE | ENT | V-CC-02 (transitions; DISPUTED requires `description`-equivalent note in STATUS_HISTORY) | S0 | `ACKNOWLEDGED` | NN | H | Y (S4-Q6) |

### E20 COMMITMENT_MILESTONE (link)
Profile: L · Realizes: R14 · Owner / Steward: P1 / P1 · Provenance: record-level source · Uniqueness: (`commitment_id`, `milestone_id`).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `commitment_milestone_id` | — | IDENTIFIER | R | CM- | SYS | — | S0 | `CM-0018` | NN | I | N |
| `commitment_id` | Feeding commitment | REF(COMMITMENT) | R | — | ENT | V-KEY-03 | S0 | `CMT-0017` | NN | I | N |
| `milestone_id` | Milestone fed | REF(MILESTONE) | R | — | ENT | V-KEY-03, V-CM-01 (same launch), V-CM-02 (commitment planned_end ≤ milestone planned_date unless exception) | S0 | `MS-G3A` | NN | I | N |

### E21 ACCEPTANCE_CRITERION
Profile: G (`display_name` = short title) · Realizes: R12, R13 (exclusive) · Owner / Steward: P2-own for commitment criteria (P1 countersigns); P1 for gate criteria / same · Provenance: record-level source · Uniqueness: `criterion_id`; (`parent`, `display_name`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `criterion_id` | — | IDENTIFIER | R | AC- | SYS | — | S0 | `AC-0009` | NN | I | N |
| `commitment_id` | Parent when the criterion belongs to a commitment | REF(COMMITMENT) | C | XOR with milestone_id | ENT | V-AC-01 (exactly one parent) | S0 | `CMT-0005` | NR | I | N |
| `milestone_id` | Parent when the criterion belongs to a GATE milestone | REF(MILESTONE) | C | kind GATE; XOR | ENT | V-AC-01, V-AC-02 (kind GATE) | S0 | — | NR | I | N |
| `condition_text` | The verifiable condition; states what must be true, never a test case | LONGTEXT | R | P-08, P-09; anti-task check | ENT | V-AC-03 | S0 | `100 % of required channel attributes populated and validated` | NN | H | Y (granularity) |
| `evidence_expected` | What an approver would look at to judge it (artifact or state name, not content) | TEXT(240) | O | P-08 | ENT | V-TXT-01 | S0 | `Completeness report from the product-data system` | NR | H | N |
| `state_code` | OPEN → MET / NOT_MET / WAIVED | CODE | R | CRITERION_STATE | ENT | V-AC-04 (WAIVED requires WAIVER approval) | S0 | `OPEN` | NN | H | N |

### E22 DEPENDENCY
Profile: G (`display_name` optional short title) · Realizes: R15, R16 (parent of Handoff), R20 (cause of Impediment), R30 (approval target: DEPENDENCY_CONFIRMATION) · Owner / Steward: successor's P2 declares / P1 stewards the register; predecessor's P2 acknowledges; P1 confirms · Provenance: record-level source (a synthetic dependency cites the Stage 2 flow it realizes, e.g., X-18) · Uniqueness: `dependency_id`; (`predecessor_commitment_id`, `successor_commitment_id`, `type_code`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `dependency_id` | — | IDENTIFIER | R | DEP- | SYS | — | S0 | `DEP-0017` | NN | I | N |
| `predecessor_commitment_id` | Commitment that must reach the required state first | REF(COMMITMENT) | R | ≠ successor | ENT | V-KEY-03, V-DEP-01 | S0 | `CMT-0005` | NN | I | N |
| `successor_commitment_id` | Commitment that waits | REF(COMMITMENT) | R | ≠ predecessor | ENT | V-KEY-03, V-DEP-01, V-DEP-02 (same launch) | S0 | `CMT-0017` | NN | I | N |
| `type_code` | Precedence type | CODE | R | DEPENDENCY_TYPE (FINISH_TO_START only active in v1) | ENT | V-DEP-03 (RESERVE codes rejected in v1) | S0 | `FINISH_TO_START` | NN | I | N |
| `required_predecessor_state_code` | Predecessor state that satisfies the dependency | CODE | R | COMMITMENT_STATE ∈ {DELIVERED, CLOSED}; default DELIVERED | ENT | V-DEP-04 | S0 | `DELIVERED` | NN | H | Y |
| `lag_days` | Minimum calendar days between predecessor satisfaction and successor start; 0 = none | INTEGER | R | ≥ 0; default 0 | ASM | V-DEP-05 | S0 | `0` | NN | H | R |
| `schedule_bearing_flag` | Whether the dependency constrains dates (true) or is informational (false) | BOOLEAN | R | default true | ENT | V-DEP-06 (no cycle among true rows = I-04) | S0 | `true` | NN | H | Y (S4-Q3) |
| `state_code` | `07_…` §2.4 | CODE | R | DEPENDENCY_STATE | ENT | V-DEP-07 (transitions and acting roles), V-DEP-08 (SATISFIED iff predecessor at required state) | S0 | `CONFIRMED` | NN | H | N |
| `rationale` | Why the successor needs the predecessor (one line) | TEXT(240) | O | P-08 | ENT | V-TXT-01 | S0 | `Index job requires classified attributes` | NR | H | N |

### E23 HANDOFF (one record per version)
Profile: G · Realizes: R16, R17 (derived — provider = predecessor owner, receiver = successor owner) · Owner / Steward: provider P2 / provider P2; receiver P2 agrees · Provenance: record-level source; INTERFACE_CONTRACT rows cite SRC for Pt2 38:27 as *motivation*, never as content · Uniqueness: `handoff_id`; (`dependency_id`, `version_no`) unique; at most one row per dependency in state PROPOSED or AGREED (V-HO-03).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `handoff_id` | — | IDENTIFIER | R | HO- | SYS | — | S0 | `HO-0005` | NN | I | N |
| `dependency_id` | The dependency at which the handoff passes | REF(DEPENDENCY) | R | — | ENT | V-KEY-03 | S0 | `DEP-0017` | NN | I | N |
| `kind_code` | ARTIFACT, READINESS_STATE or INTERFACE_CONTRACT | CODE | R | HANDOFF_KIND | ENT | V-REF-02 | S0 | `READINESS_STATE` | NN | I | Y (Q12) |
| `version_no` | Business version of the handoff terms; 1 for the first | INTEGER | R | ≥ 1; = previous + 1 | ENT | V-HO-01 | S0 | `2` | NN | I | N |
| `previous_version_id` | The version this one replaces; null for version 1 | REF(HANDOFF) | C | same dependency | ENT | V-HO-02 | S0 | `HO-0004` | NR | I | N |
| `terms_summary` | What is passed and any agreed conditions — a summary, never the artifact content | LONGTEXT | R | P-08, P-09 | ENT | V-TXT-01 | S0 | `Classified attribute set for family F, complete to channel standard` | NN | I | N |
| `state_code` | `07_…` §2.5 | CODE | R | HANDOFF_STATE | ENT | V-HO-03 (transitions; CHANGED requires a successor version; receiver agreement recorded in STATUS_HISTORY by the receiver's P2) | S0 | `AGREED` | NN | H | N |

### E24 ASSIGNMENT (link + E)
Profile: L + E · Realizes: R22; I-14, I-15 · Owner / Steward: P2-own / P2-own · Provenance: record-level ASSUMPTION · Uniqueness: `assignment_id`; overlapping rows for the same (`resource_id`, `commitment_id`) forbidden.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `assignment_id` | — | IDENTIFIER | R | ASG- | SYS | — | S1 | `ASG-0044` | NN | I | N |
| `resource_id` | — | REF(RESOURCE) | R | — | ASM | V-KEY-03 | S1 | `RS-0007` | NN | I | N |
| `commitment_id` | — | REF(COMMITMENT) | R | owned by resource's team (I-15, S3-Q5 default) | ASM | V-KEY-03, V-ASG-01 | S1 | `CMT-0019` | NN | I | N |
| `effective_from` / `effective_to` | Assignment window; both required; must lie inside the commitment window | DATE | R / R | profile E | ASM | V-EFF-01, V-ASG-02 | S1 | `2026-11-03` / `2026-11-28` | NN / NN | E | R |
| `effort_fraction` | Fraction of the resource's available capacity planned on this commitment per working day | DECIMAL(4,3) | R | 0.001–1.000 | ASM | V-ASG-03 (per-day sum ≤ availability = I-14) | S1 | `0.500` | NN | H | R |

### E25 PROGRESS_UPDATE (append-only)
Profile: A · Realizes: R18, R21 (via IMPEDIMENT.raised_in_update_id) · Owner / Steward: P2-own only / P2-own · Provenance: ENTERED by the owning team; fixture rows cite a SYNTHETIC_RULE · Uniqueness: `progress_update_id`; (`commitment_id`, `as_of`) unique and strictly increasing (I-12).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `progress_update_id` | — | IDENTIFIER | R | PU- | SYS | — | S0 | `PU-0041` | NN | I | N |
| `commitment_id` | — | REF(COMMITMENT) | R | state ≥ ACCEPTED | ENT | V-KEY-03, V-PU-01 | S0 | `CMT-0005` | NN | I | N |
| `as_of` | Instant the statement is true as of | TIMESTAMP | R | > previous as_of for same commitment | ENT | V-PU-02 | S0 | `2026-10-27T17:00:00Z` | NN | I | N |
| `measure_done` | Units complete ("15 of 20") | DECIMAL(10,2) | R | 0 ≤ done ≤ total | ENT | V-PU-03 | S0 | `7` | NN | I | Y (Q9 shape) |
| `measure_total` | Units in scope | DECIMAL(10,2) | R | > 0 | ENT | V-PU-03 | S0 | `9` | NN | I | Y |
| `measure_unit_code` | What is being counted | CODE | R | MEASURE_UNIT | ENT | V-REF-02; OTHER requires `narrative` | S0 | `ATTRIBUTE_GROUP` | NN | I | Y (list) |
| `forecast_completion_date` | Owning team's current forecast of delivery | DATE | R | — | ENT | V-PU-04 (never null: "unknown" is a REASON, not a null) | S0 | `2026-11-10` | NN (NU) | I | N |
| `reason_code` | Structured reason for the forecast / variance | CODE | R | PROGRESS_REASON | ENT | V-REF-02; OTHER requires `narrative` | S0 | `DEPENDENCY_LATE` | NN | I | Y (S4-Q2) |
| `narrative` | Free explanation; descriptive only | LONGTEXT | O | P-08, P-09 | ENT | V-TXT-01 | S0 | `Two attribute groups await supplier data (see ASM-0011)` | NR | I | N |
| `reported_by_role_assignment_id` | The TEAM_MANAGER assignment under which the update was made | REF(ROLE_ASSIGNMENT) | R | role TEAM_MANAGER, team = owner team, active at as_of | ENT | V-PU-05 | S1 | `RA-0007` | NN | I | N |

### E26 IMPEDIMENT
Profile: G (`display_name` = short title) · Realizes: R19, R20, R21, R30 (ESCALATION_DECISION target) · Owner / Steward: P2-own raises; P1 changes escalation state / P2-own · Provenance: record-level source · Uniqueness: `impediment_id`.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `impediment_id` | — | IDENTIFIER | R | IMP- | SYS | — | S0 | `IMP-0003` | NN | I | N |
| `commitment_id` | Affected commitment | REF(COMMITMENT) | R | — | ENT | V-KEY-03 | S0 | `CMT-0017` | NN | I | N |
| `kind_code` | BLOCKER (work stopped) or RISK (may stop) | CODE | R | IMPEDIMENT_KIND | ENT | V-IMP-01 (BLOCKER implies latest update reason ≠ ON_PLAN) | S0 | `BLOCKER` | NN | H | Y (S3-Q4) |
| `caused_by_dependency_id` | Dependency whose predecessor is the cause (R20) | REF(DEPENDENCY) | O | successor = this commitment | ENT | V-IMP-02 | S0 | `DEP-0017` | NR | H | N |
| `blocking_team_id` | Team responsible for the cause when **no** dependency expresses it; must be null when `caused_by_dependency_id` is set | REF(TEAM) | C | ≠ owner team | ENT | V-IMP-03 | S0 | — | NR | H | N |
| `external_cause_flag` | true when the cause lies outside the modeled network (e.g., supplier data — C-14 fixture) | BOOLEAN | R | default false | ENT | V-IMP-04 (true requires a RECORD_ASSUMPTION of category EXTERNAL_INPUT) | S0 | `false` | NN | H | Y (S2-Q9) |
| `raised_in_update_id` | Progress update that raised it (R21) | REF(PROGRESS_UPDATE) | O | same commitment | ENT | V-IMP-05 | S0 | `PU-0041` | NR | I | N |
| `raised_on` | Date raised | DATE | R | — | ENT | — | S0 | `2026-10-27` | NN | I | N |
| `target_resolution_date` | Owning team's expected resolution date | DATE | O | ≥ raised_on | ENT | V-IMP-06 | S0 | `2026-11-05` | NR | H | N |
| `state_code` | `07_…` §2.6 | CODE | R | IMPEDIMENT_STATE | ENT | V-IMP-07 (ESCALATED requires an APPROVAL of kind ESCALATION_DECISION with outcome PENDING) | S0 | `OPEN` | NN | H | N |
| `likelihood_code` | RESERVE (RISK only) | CODE | O | LIKELIHOOD; null in v1 | ASM | V-IMP-08 | S0 | — | NR | H | Y (S3-Q4) |
| `impact_code` | RESERVE (RISK only) | CODE | O | IMPACT; null in v1 | ASM | V-IMP-08 | S0 | — | NR | H | Y |

### E27 APPROVAL (append-only)
Profile: A · Realizes: R30, R31; the Stage 1 "decision/escalation record" (S3-Q7 merged) · Owner / Steward: the approving role under its ROLE_ASSIGNMENT / P1 · Provenance: ENTERED; `rationale` is the evidence · Uniqueness: `approval_id`.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `approval_id` | — | IDENTIFIER | R | APR- | SYS | — | S0 | `APR-0012` | NN | I | N |
| `target_entity_type` | Governed object type | CODE | R | APPROVAL_OBJECT_TYPE | ENT | V-POLY-01 | S0 | `MILESTONE` | NN | I | N |
| `target_record_id` | The object | IDENTIFIER | R | resolves in that collection | ENT | V-POLY-02 | S0 | `MS-G4` | NN | I | N |
| `kind_code` | Which decision this is | CODE | R | APPROVAL_KIND | ENT | V-APR-01 (kind allowed for target type), V-APR-02 (approver role holds the right in Stage 1 §2 = I-16) | S0 | `GATE_OUTCOME` | NN | I | Y (rows labelled INFERENCE in Stage 1 §2) |
| `approver_role_assignment_id` | Role assignment under which the decision was made (R31) | REF(ROLE_ASSIGNMENT) | R | active at as_of | ENT | V-APR-02, V-APR-03 | S1 | `RA-0031` | NN | I | N |
| `outcome_code` | Decision | CODE | R | APPROVAL_OUTCOME | ENT | V-APR-04 (QUALIFIED and REJECTED require `rationale`; PENDING only for ESCALATION_DECISION) | S0 | `QUALIFIED` | NN | I | N |
| `rationale` | Reason / conditions | LONGTEXT | C | P-08, P-09 | ENT | V-APR-04 | S0 / **S2** when target is a PRIVILEGED constraint | `One medium security finding accepted by P1` | NA | I | N |
| `as_of` | Instant of decision | TIMESTAMP | R | — | ENT | — | S0 | `2026-12-01T16:00:00Z` | NN | I | N |
| `corrects_record_id` | Earlier approval this supersedes | REF(APPROVAL) | O | same target | SYS | V-SYS-03 | S0 | — | NR | N | N |

### E28 CONSTRAINT
Profile: G + `effective_from` · Realizes: R32, R30 (CONSTRAINT_APPROVAL / REBASELINE / VISIBILITY_CHANGE targets), I-08, I-09 · Owner / Steward: P1 records / P1; P3 decides HARD_STOP and REBASELINE · Provenance: record-level source; HARD_STOP rows cite the 4 Sep passage as the *concept's* source and a Stage 5 ASSUMPTION for the *date* · Uniqueness: `constraint_id`; at most one active row per (`target`, `kind_code`) for TARGET_DATE and HARD_STOP (V-CN-01).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `constraint_id` | — | IDENTIFIER | R | CN- | SYS | — | S0 | `CN-0002` | NN | I | N |
| `kind_code` | Kind of limit | CODE | R | CONSTRAINT_KIND | ENT | V-CN-01 | S0 | `HARD_STOP` | NN | I | Y (S4-Q10) |
| `target_entity_type` | LAUNCH_INITIATIVE, PHASE or COMMITMENT | CODE | R | CONSTRAINT_TARGET_TYPE | ENT | V-POLY-01, V-CN-02 (TARGET_DATE/HARD_STOP only on LAUNCH_INITIATIVE) | S0 | `LAUNCH_INITIATIVE` | NN | I | N |
| `target_record_id` | — | IDENTIFIER | R | resolves | ENT | V-POLY-02 | S0 | `LI-0001` | NN | I | N |
| `date_value` | The date, for date-kind constraints | DATE | C | required for TARGET_DATE, HARD_STOP | ASM | V-CN-03 (HARD_STOP ≥ TARGET_DATE = I-08) | S0 / **S2** (HARD_STOP) | `2026-12-31` | NA | I (change = archive + new row) | R |
| `numeric_value` | The number, for policy-kind constraints (buffer %, QA ratio) | DECIMAL(8,3) | C | required for BUFFER_POLICY, QA_NOT_SHORTER_THAN_BUILD | ASM | V-CN-04 | S0 | `1.000` | NA | I | R (S2-Q8) |
| `numeric_unit_code` | Unit of `numeric_value` | CODE | C | PERCENT, RATIO, DAYS | ASM | V-CN-04 | S0 | `RATIO` | NA | I | N |
| `visibility_code` | Who may read it (I-09) | CODE | R | VISIBILITY; HARD_STOP defaults PRIVILEGED | ENT | V-CN-05 (ALL on a HARD_STOP requires a VISIBILITY_CHANGE approval by P1) | S0 | `PRIVILEGED` | NN | H | **Y** (Q4) |
| `rationale` | Why the constraint exists / was set | LONGTEXT | O | P-08, P-09 | ENT | V-TXT-01 | inherits | `Synthetic hard stop per ASM-0003` | NR | I | N |
| `effective_from` | Date the constraint took effect | DATE | R | — | ENT | V-EFF-01 | S0 | `2026-10-01` | NN | I | N |

### E29 SOURCE_REFERENCE (append-only reference)
Profile: A (with `synthetic_flag` meaning "this citation record is part of a synthetic package", not "the source is synthetic") · Realizes: R36 (via E30) · Owner / Steward: author of the citing record / workstream owner · Provenance: self · Uniqueness: `source_ref_id`; (`source_type_code`, `title`, `locator`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `source_ref_id` | — | IDENTIFIER | R | SRC- | SYS | — | S0 | `SRC-0007` | NN | I | N |
| `source_type_code` | Class of evidence | CODE | R | SOURCE_TYPE | ENT | V-REF-02 | S0 | `SPONSOR_TRANSCRIPT` | NN | I | N |
| `title` | Document, decision or research item name | TEXT(200) | R | P-09 for non-sponsor types | ENT | V-TXT-01 | S0 | `FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx` | NN | I | N |
| `locator` | Precise position: timestamp + speaker, page/section, slide, sheet/cell, URL + access date | TEXT(200) | C | required for SPONSOR_*, CASE_DOCUMENT, EXTERNAL_RESEARCH (P-02) | ENT | V-PROV-02 | S0 | `38:27–38:48, the engineering-manager sponsor` | NA | I | N |
| `source_date` | Date of the source (issued or accessed) | DATE | R | — | ENT | — | S0 | `2026-08-28` | NN | I | N |
| `authority_note` | Approval status of the source (e.g., "unconfirmed minutes", "vendor — indicative") | TEXT(120) | O | — | ENT | — | S0 | `raw transcript; not sponsor-confirmed minutes` | NR | I | N |
| `note` | — | LONGTEXT | O | P-08 | ENT | V-TXT-01 | S0 | — | NR | I | N |

### E30 RECORD_SOURCE (link)
Profile: L · Realizes: R36 for any governed record or field · Owner / Steward: author of the record / workstream owner · Uniqueness: (`target_entity_type`, `target_record_id`, `field_name`, `source_ref_id`).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `record_source_id` | — | IDENTIFIER | R | RSR- | SYS | — | S0 | `RSR-0031` | NN | I | N |
| `target_entity_type` | — | CODE | R | ENTITY_TYPE | SYS | V-POLY-01 | S0 | `COMMITMENT` | NN | I | N |
| `target_record_id` | — | IDENTIFIER | R | resolves | SYS | V-POLY-02 | S0 | `CMT-0022` | NN | I | N |
| `field_name` | Field the citation applies to; null = whole record | TEXT(60) | O | a field of that entity | SYS | V-RSR-01 | S0 | `planned_end` | NR | I | N |
| `source_ref_id` | — | REF(SOURCE_REFERENCE) | R | — | ENT | V-KEY-03 | S0 | `SRC-0007` | NN | I | N |
| `note` | How the source supports the value (e.g., "motivation, not content") | TEXT(240) | O | P-08 | ENT | V-TXT-01 | S0 | `Sponsor pain point motivates the commitment; values are synthetic` | NR | I | N |

### E31 ASSUMPTION
Profile: G (`display_name` = short title) · Realizes: R33 (via E32), R34, R35 (target), R36 · Owner / Steward: P1 / fixture author create; P2 may create / workstream owner; sponsors change state via VALIDATION_RECORD · Provenance: ≥1 RECORD_SOURCE (the assumption's basis) · Uniqueness: `assumption_id`.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `assumption_id` | — | IDENTIFIER | R | ASM- | SYS | — | S0 | `ASM-0014` | NN | I | N |
| `statement` | The assumption in one testable sentence | LONGTEXT | R | P-08, P-09 | ENT | V-TXT-01 | S0 | `The QA window for a build commitment is 1.2 × the build window` | NN | I (change = supersede) | **Y** (by design — every assumption is a validation item) |
| `rationale` | Why it is believed | LONGTEXT | R | — | ENT | V-TXT-01 | S0 | `Sponsor rule "QA never shorter than dev" (SRC-0004) plus buffer` | NN | H | N |
| `category_code` | Register grouping | CODE | R | ASSUMPTION_CATEGORY | ENT | V-REF-02 | S0 | `DURATION` | NN | H | N |
| `state_code` | `07_…` §2.7 | CODE | R | ASSUMPTION_STATE | ENT | V-ASM-01 (changes only via VALIDATION_RECORD or supersession = P-06) | S0 | `STATED` | NN | H | N |
| `supersedes_assumption_id` | The assumption this one replaces (R34) | REF(ASSUMPTION) | O | ≠ self; no cycle | ENT | V-ASM-02 | S0 | `ASM-0009` | NR | I | N |
| `impact_if_wrong` | What in the model or fixture changes if the assumption is rejected | TEXT(240) | R | — | ENT | V-TXT-01 | S0 | `All test-exit commitment windows shrink or grow` | NN | H | N |

### E32 RECORD_ASSUMPTION (link)
Profile: L · Realizes: R33 · Owner / Steward: author of the record / workstream owner · Uniqueness: (`target_entity_type`, `target_record_id`, `field_name`, `assumption_id`).

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `record_assumption_id` | — | IDENTIFIER | R | RAS- | SYS | — | S0 | `RAS-0102` | NN | I | N |
| `target_entity_type` | — | CODE | R | ENTITY_TYPE | SYS | V-POLY-01 | S0 | `COMMITMENT` | NN | I | N |
| `target_record_id` | — | IDENTIFIER | R | resolves | SYS | V-POLY-02 | S0 | `CMT-0025` | NN | I | N |
| `field_name` | Field the assumption supports; null = whole record | TEXT(60) | O | field of that entity | SYS | V-RAS-01 | S0 | `planned_end` | NR | I | N |
| `assumption_id` | — | REF(ASSUMPTION) | R | not SUPERSEDED or REJECTED for new links | ENT | V-RAS-02 | S0 | `ASM-0014` | NN | I | N |

### E33 VALIDATION_RECORD (append-only)
Profile: A · Realizes: R35, R31 (validator) · Owner / Steward: sponsor or reviewer under a ROLE_ASSIGNMENT / workstream owner · Provenance: ENTERED; the record *is* evidence · Uniqueness: `validation_record_id`.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `validation_record_id` | — | IDENTIFIER | R | VR- | SYS | — | S0 | `VR-0003` | NN | I | N |
| `target_type_code` | ASSUMPTION or RECORD | CODE | R | VALIDATION_TARGET_TYPE | ENT | V-REF-02 | S0 | `ASSUMPTION` | NN | I | Y (S4-Q8) |
| `target_entity_type` | When RECORD: the governed entity type | CODE | C | ENTITY_TYPE | ENT | V-POLY-01, V-VR-01 | S0 | — | NR | I | N |
| `target_record_id` | The assumption or record validated | IDENTIFIER | R | resolves | ENT | V-POLY-02 | S0 | `ASM-0014` | NN | I | N |
| `validator_role_assignment_id` | Role assignment of the validator; sponsors are recorded under a LEADERSHIP or reviewer assignment in the package | REF(ROLE_ASSIGNMENT) | R | active at as_of | ENT | V-VR-02 | S1 | `RA-0002` | NN | I | Y (how sponsors are represented) |
| `verdict_code` | VALIDATED / REJECTED / QUALIFIED | CODE | R | VALIDATION_VERDICT | ENT | V-VR-03 (QUALIFIED and REJECTED require `note`) | S0 | `QUALIFIED` | NN | I | N |
| `note` | The validator's words, as close to verbatim as the record allows; the validator is identified by role assignment, never by name (P-09 applies) | LONGTEXT | C | P-08, P-09 | ENT | V-VR-03, V-TXT-01 | S0 | `1.0–1.5× is realistic` | NA | I | N |
| `as_of` | Instant of the verdict | TIMESTAMP | R | — | ENT | — | S0 | `2026-09-25T15:00:00Z` | NN | I | N |
| `corrects_record_id` | — | REF(VALIDATION_RECORD) | O | same target | SYS | V-SYS-03 | S0 | — | NR | N | N |

### E34 STATUS_HISTORY (append-only)
Profile: A · Realizes: R37; I-13, I-19 · Owner / Steward: system on behalf of the acting user / P1 · Provenance: self · Uniqueness: `status_history_id`; (`target`, `field_name`, `changed_at`) unique.

| Field | Definition | Type | Req | Allowed / target | Class | Validation | Sens | Example | Null | Hist | SV |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `status_history_id` | — | IDENTIFIER | R | SH- | SYS | — | S0 | `SH-000311` | NN | I | N |
| `target_entity_type` | — | CODE | R | ENTITY_TYPE | SYS | V-POLY-01 | S0 | `COMMITMENT` | NN | I | N |
| `target_record_id` | — | IDENTIFIER | R | resolves | SYS | V-POLY-02 | S0 | `CMT-0005` | NN | I | N |
| `field_name` | Field changed; `state_code` for state transitions | TEXT(60) | R | field of that entity | SYS | V-SH-01 | S0 | `state_code` | NN | I | N |
| `old_value` | Prior value as text; null on creation | TEXT(400) | O | — | SYS | — | inherits target | `ACCEPTED` | NA | I | N |
| `new_value` | New value as text | TEXT(400) | R | — | SYS | — | inherits target | `IN_PROGRESS` | NN | I | N |
| `changed_by_user_id` | Acting user | REF(USER) | R | — | SYS | V-KEY-03 | S3 | `USR-012` | NN | I | N |
| `acting_role_assignment_id` | Role under which the change was made, when a role is required for the transition | REF(ROLE_ASSIGNMENT) | C | active at changed_at | SYS | V-SH-02 | S1 | `RA-0007` | NR | I | N |
| `changed_at` | Instant | TIMESTAMP | R | — | SYS | V-SH-03 (monotonic per target) | S0 | `2026-10-27T17:05:00Z` | NN | I | N |
| `source_type_code` | ENTERED, IMPORTED, DERIVED or SYSTEM — the I-13 seam | CODE | R | HISTORY_SOURCE_TYPE | SYS | V-SH-04 (DERIVED rows may target only future result records, never baseline fields; none permitted in this phase) | S0 | `ENTERED` | NN | I | N |
| `reason_note` | Structured or free reason for the change (P1 "why a date moved") | TEXT(400) | O | P-08, P-09 | ENT | V-TXT-01 | inherits | `Forecast slipped per PU-0041` | NR | I | N |

### E35 ENUMERATION_VALUE (reference)
Profile: R plus `enumeration` TEXT(60) naming the list (`09_…` §5.1) · Uniqueness: (`enumeration`, `code`). For CLOSED lists the shipped code set must equal the model's code set exactly (V-ENUM-01); labels and descriptions may vary per package.

---

## 2. Classification and sensitivity summary

| Class | Fields (count, indicative) | Where the ASSUMED ones cluster |
|---|---|---|
| ENTERED | ~95 | names, outcomes, conditions, states, references |
| ASSUMED | ~22 | every planned date, `lag_days`, `planned_effort_*`, `seniority_code`, capacity and availability fractions, `effort_fraction`, `level_code`, `working_week_pattern_code`, `standard_day_hours`, constraint `date_value` / `numeric_value`, RESERVE `likelihood/impact` |
| IMPORTED | 0 in this phase | class reserved |
| REFERENCE | ~10 | codes on reference lists |
| SYSTEM | ~60 | profile headers, polymorphic targets, history |
| FUTURE_DERIVED | **0 — by rule** | — |

| Sensitivity | Fields |
|---|---|
| S3 | `user_id`, `account_ref`, `created_by/updated_by/changed_by_user_id`, `RESOURCE.resource_id`, `RESOURCE.user_id`, `ROLE_ASSIGNMENT.user_id` |
| S2 | `CONSTRAINT.date_value` when kind HARD_STOP; APPROVAL.rationale and STATUS_HISTORY rows whose target is a PRIVILEGED constraint |
| S1 | staffing, capacity, effort, skill, role-assignment detail |
| S0 | everything else |

**Fields sponsors must validate (SV = Y), grouped:** meaning of "family" and readiness domains (E03, E04, E05); team capabilities (E09); persona/role mapping and LSO disposition (E10, E11); seniority bands, capacity-unit concept, skill levels (E14, E15, E16); availability reasons (E17); commitment granularity, parent/child, effort field (E18); consumer DISPUTED state (E19); acceptance-criterion granularity (E21); required predecessor state and informational dependencies (E22); handoff kinds / Q12 (E23); progress-update shape, units and reason codes (E25); blocker/risk merge, external cause (E26); approval kinds whose Stage 1 basis is INFERENCE (E27); hard-stop concept and visibility (E28); how sponsors are represented as validators (E33); every ASSUMPTION statement (E31).
