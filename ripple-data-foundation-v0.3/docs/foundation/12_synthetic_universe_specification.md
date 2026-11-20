# 12_SYNTHETIC_UNIVERSE_SPECIFICATION — Ripple Data Foundation, Stage 5

**Document:** `12_synthetic_universe_specification.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Stage:** 5 — Synthetic universe specification (design before generation)
**Approval state:** TEAM DRAFT for Gate 5 review. **Not sponsor-approved.** Everything in this file is **synthetic**. No Grainger organisation, team, person, product, date, metric or process is represented. **No claim of statistical similarity to any Grainger data is made or possible: no Grainger source dataset exists.** The goal is fitness for the intended project-management use, internal coherence, plausible variation and traceability.
**Depends on:** `00_…` (Gate 0); `02_…`/`03_…` (P1–P3, roles); `04_…`/`05_…` (L0–L9, G0–G6, T1–T10, C-01–C-33, H-1–H-10); `06_…`–`08_…` (conceptual model, invariants I-01–I-22); `09_…`–`11_…` (logical model, dictionary, rules V-…).
**Companion:** `13_assumption_register.md` (ASM-0001–ASM-0034; every value below that is not a name or a structural choice traces to one of them).

---

## 0. Preflight

| Item | State on 9 Sep 2026 |
|---|---|
| Gate 4 | `09_…`, `10_…`, `11_…` are in Project Knowledge (root and `claude/`), unchanged, still TEAM DRAFT. **No Gate 1, 2, 3 or 4 record exists in `00_phase_scope_and_decisions.md`** (latest version 14:26, before every Stage 1–4 file). Proceeding on the workstream owner's instruction — **TEAM DECISION by instruction, unrecorded**, now for the fourth consecutive gate. G5.20 below repeats the blocking item. |
| Stage 4 open decisions S4-Q1–Q10 | No answers. Defaults adopted: PROGRESS_REASON eight codes; `schedule_bearing` retained; `planned_effort_*` kept; team calendar = pattern only; DISPUTED kept; PRIVILEGED = P1/P3; VALIDATION_RECORD targets both; S3 class kept; HARD_STOP required. |
| Sponsor answers (Q1–Q12, S2-Q1–Q10, S3-Q1–Q10) | None. Q12 default: readiness-shaped weighting with T7 merged (`05_…` §2.3). |
| Controlling sponsor evidence for fixture *shape* | 8–10 teams (Pt2 14:29); commitment level, "15 of 20 by date + blocker" (Pt2 23:41–24:41); PTO / junior substitution (Pt2 29:25); seniority and domain knowledge drive duration (Pt2 32:56); interface-contract change cascade (Pt2 38:27–38:48); testing as one line, whose testing is late (Pt2 39:53); QA ≥ dev, buffer (Pt2 18:04); target date vs hard stop (4 Sep); non-uniform data with edge cases, sponsors will validate assumptions (Sep 4 minutes). Sponsor evidence shapes *which situations* the fixture contains; it supplies **no values**. |

**Two decisions taken in this stage that were not in `05_…`** (both TEAM PROPOSAL, both reversible as rows):
1. **C-33 is split** into C-33a (compliance check of readiness requirements, L1) and C-33b (compliance review of regulated content, L7). `05_…` listed one commitment spanning L1/L7; one commitment in two phases would need a permanent PHASE_WINDOW_EXCEPTION, which is the wrong use of an exception. S2-Q4 (where compliance sits) is unchanged.
2. **One cancelled commitment (C-34) is added** so the fixture contains a terminal non-success state and a scope-cut approval. It is the only commitment not derived from `05_…`.

---

## 1. Project narrative and launch scope

### 1.1 The synthetic launch in one paragraph

A B2B distributor's digital-commerce organisation introduces **Family F** — a new, internally sourced family of industrial fasteners, about forty orderable members (the count matters only for progress measures; no member is a record) — onto its established web channel, **Channel W**. The launch is coordinated by one program manager (P1) across ten internal capability teams (T1–T10), runs from a Monday in January to a communicated go-live on a Friday in April (15 weeks), and carries an internal hard stop three weeks later that team managers cannot see. Product data, content and commercial setup run in parallel after the plan is committed; discovery and experience work converge on integrated QA; release readiness needs three sign-offs, one of which (security) can veto. Midway through, the product-data team is late on attribute completeness, which blocks search indexing and puts the discovery gate at risk; a senior engineer's leave forces a junior substitution on the experience change; the platform team changes an interface contract that the reliability team has not re-agreed; and inbound supply for the go-live stock position depends on a supplier outside the modeled network. All of these are visible in the data as structured records, none as prose in a spreadsheet.

**Superseded on 19 Nov 2026 (AM-35, ASM-0041): the dates now sit around the presentation, Sep 2026 – Jan 2027, by the product owner's decision.** Originally: **dates are deliberately placed in 2027**, not in the capstone's own autumn 2026 window, so that no reader confuses the synthetic launch calendar with the engagement's plan, feature freeze or presentation dates (`04_…` §6.4). — ASM-0001.

### 1.2 Launch scope record (LAUNCH_SCOPE)

| Field | Value | Basis |
|---|---|---|
| `family_ref` | `FAM-F` | synthetic label |
| `family_display_name` | `Family F industrial fasteners (synthetic)` | synthetic; "fasteners" chosen as a generic MRO category that needs data, content, pricing, availability and search work without regulated-product complexity — ASM-0002 |
| `channel_ref` | `CHANNEL-W` | synthetic label |
| `state_code` | APPROVED (G0, 15 Jan 2027) | fixture state |
| Member count (progress-measure denominators only) | ~40 orderable members — **never modeled as records**; no size, finish or variant vocabulary (Gate 7 R-19) | ASM-0003; I-20 |
| Regulated content | One member group carries a regulated-content flag *as a readiness requirement statement only*, so T10's compliance review (C-33b) has a reason to exist | ASM-0004 |

### 1.3 Snapshot ("as-of") convention

The golden baseline is a **mid-flight snapshot** as of **Friday 5 March 2027, end of day (week 8 of 15)**, not a pristine plan. A pristine plan would contain no progress updates, no impediments and no late gate — nothing for Stage 7 to test and nothing for a sponsor to recognise. The snapshot date is a package-level assumption (ASM-0005); every state, progress update and impediment below is "true as of" that instant. Stage 6 may additionally emit a `baseline_plan_only` variant (all commitments ACCEPTED, no updates) by rule, because the plan-only state is a strict subset of the snapshot.

---

## 2. Target size and counts for every entity

Phase Brief Stage 5 gives planning ranges; the recommended counts and the trade-off behind each are below. Rows marked **auth** are hand-authored; rows marked **rule** are produced deterministically from the authored rows by the generation rules in §15 (they are mechanical provenance and history, not content).

| # | Entity | Count | Mode | Brief range / basis | Trade-off note |
|---|---|---|---|---|---|
| E36 | DATA_PACKAGE | 1 | auth | — | |
| E01 | PROGRAM | 1 | auth | "one program" | thin container, `portfolio_ref` null |
| E02 | LAUNCH_INITIATIVE | 1 | auth | "one launch" | state ACTIVE at snapshot |
| E03 | LAUNCH_SCOPE | 1 | auth | "one approved scope" | |
| E04 | READINESS_DOMAIN | 11 | auth (ref) | Stage 2 domains | ANALYTICS kept as a domain although it is a role, not a team (`05_…` §1.1) — the requirement has a responsible team (T1) so V-RQ-01 holds |
| E05 | PRODUCT_READINESS_REQUIREMENT | 11 | auth | "sufficient to ground acceptance criteria" | one per domain; more would repeat the domain list without adding coordination |
| E06 | REQUIREMENT_COMMITMENT | 27 | auth | — | §9 |
| E07 | PHASE | 10 | auth | 6–10 | L0–L9 as in `04_…`; top of range because L9 is kept (padding test for T9) |
| E08 | MILESTONE | 11 | auth | 8–12 | 10 GATE (G0, G1, G2a/b/c, G3a/b, G4, G5, G6) + 1 EVENT (M-Live) |
| E09 | TEAM | 10 | auth | 8–10 | `05_…` §1.2; eight-team fallback documented §4.3 |
| E10 | APPLICATION_PERSONA | 3 | ref (closed) | 3–4 | P1, P2, P3 |
| E11 | PROJECT_ROLE | 6 | ref (closed) | — | |
| E12 | USER | 14 | auth | — | 1 author pseudo-user, 1 P1, 1 P3, 10 team managers, 1 sponsor-reviewer (LEADERSHIP-role reviewer for future VALIDATION_RECORDs — ASM-0006) |
| E13 | ROLE_ASSIGNMENT | 30 | auth | "realistic set of role assignments" | §6.3 |
| E14 | RESOURCE | 42 | auth | "realistic … synthetic resources" | §7; sizes 3–8 per team, deliberately unequal |
| E15 | SKILL | 21 | auth (ref) | — | §7.2 |
| E16 | RESOURCE_SKILL | 88 | auth | — | 2–3 per resource |
| E17 | AVAILABILITY_PERIOD | 11 | auth | "team calendars and resource availability sufficient for later capacity work" | §8 |
| E18 | COMMITMENT | **40** | auth | 25–40 | 33 from `05_…` + C-33 split (+1) + C-34 cancelled (+1) + 5 test sub-commitments under C-25; at the top of the range because the converging-test shape (Pt2 39:53) needs the children |
| E19 | COMMITMENT_CONSUMER | 68 | auth | ≥1 multi-consumer commitment | §9.3; "all teams" consumers limited to the 9 other teams |
| E20 | COMMITMENT_MILESTONE | 46 | auth | — | every commitment feeds ≥1 milestone; C-27 feeds two |
| E21 | ACCEPTANCE_CRITERION | 86 | auth | — | 1–3 per commitment (66) + 2 per gate (20) |
| E22 | DEPENDENCY | **41** | auth | "parallel, converging, shared, multi-consumer" | §10; 36 schedule-bearing, 5 informational |
| E23 | HANDOFF | 13 | auth | H-1–H-9 | 12 dependencies carry a handoff; one has two versions; H-10 (release readiness → P1) is a gate feeding, not a handoff |
| E24 | ASSIGNMENT | 58 | auth | — | 1–3 per non-DRAFT/CANCELLED commitment |
| E25 | PROGRESS_UPDATE | 41 | auth | The engineer sponsor's shape | weekly Friday updates from ACCEPTED to snapshot on the 20 commitments that are IN_PROGRESS, DELIVERED or CLOSED by 5 Mar |
| E26 | IMPEDIMENT | 6 | auth | "blockers, risks … sufficient to avoid uniform plan" | 3 BLOCKER, 3 RISK; 1 ESCALATED |
| E27 | APPROVAL | 44 | auth | — | §12 |
| E28 | CONSTRAINT | 4 | auth | target date + hard stop | TARGET_DATE, HARD_STOP, BUFFER_POLICY, QA_NOT_SHORTER_THAN_BUILD |
| E29 | SOURCE_REFERENCE | 26 | auth | — | 12 sponsor/case locators, 6 external research, 8 synthetic/design rules |
| E30 | RECORD_SOURCE | ~430 | rule | I-17 | one per governed/link record by rule R-PROV (§15), plus 24 authored field-level citations |
| E31 | ASSUMPTION | 34 | auth | — | `13_…` |
| E32 | RECORD_ASSUMPTION | ~260 | rule + auth | P-05 | one per non-null ASSUMED-class field by rule; 18 authored record-level links |
| E33 | VALIDATION_RECORD | 0 | — | Stage 8 | **None at baseline.** No sponsor has validated anything; authoring a validation record would be inventing sponsor evidence. The reviewer user and role exist so records can be added without schema or role change |
| E34 | STATUS_HISTORY | ~310 | rule | I-19 | one per authored state transition and ASSUMED-field change, generated from the authored timeline (§15 R-HIST) |
| E35 | ENUMERATION_VALUE | ~140 | auth (ref) | — | labels for all closed lists |
| | **Hand-authored rows** | **≈ 640** | | "must be hand-authorable" (`00_…` §6) | A four-person team can author and review ≈640 rows; the ≈1,000 rule-generated rows are mechanical and are validated, not read |

---

## 3. Calendar, phases and gates

### 3.1 Date grid

All dates are 2027, working week MON_FRI for every team except T9 (see §8). Week 1 begins Monday 11 January. No public holidays are modeled inside the launch window (ASM-0007 — a simplification to keep every window a whole number of working weeks; Stage 6 may add one 1-day holiday as a variant).

| Phase | Label | Planned window | Working weeks | Closing gate / event | Planned date |
|---|---|---|---|---|---|
| PH-00 | L0 Launch initiation & scope | Mon 11 Jan – Fri 15 Jan | 1 | G0 Scope approved | Fri 15 Jan |
| PH-01 | L1 Product & readiness definition | Mon 18 Jan – Fri 29 Jan | 2 | G1 Plan committed | Fri 29 Jan |
| PH-02 | L2 Product-data readiness | Mon 1 Feb – Fri 26 Feb | 4 | G2a Product data ready | Fri 26 Feb |
| PH-03 | L3 Content & asset readiness | Mon 1 Feb – Fri 12 Mar | 6 | G2b Content ready | Fri 12 Mar |
| PH-04 | L4 Commercial & availability readiness | Mon 1 Feb – Fri 26 Feb | 4 | G2c Commercially ready | Fri 26 Feb |
| PH-05 | L5 Discovery readiness | Mon 1 Mar – Fri 19 Mar | 3 | G3a Discoverable | Fri 19 Mar |
| PH-06 | L6 Experience & platform change | Mon 8 Feb – Fri 19 Mar | 6 | G3b Build complete | Fri 19 Mar |
| PH-07 | L7 Integrated QA & release readiness | Mon 22 Mar – Fri 16 Apr | 4 | G4 Release readiness | Fri 16 Apr |
| PH-08 | L8 Launch / cutover | Mon 19 Apr – Fri 23 Apr | 1 | G5 Go/No-go · **M-Live (EVENT)** | Wed 21 Apr · **Fri 23 Apr** |
| PH-09 | L9 Stabilisation | Mon 26 Apr – Fri 7 May | 2 | G6 Launch closed | Fri 7 May |

Sequence: L2, L3, L4 are parallel (same `sequence_no` band 2–4 but overlapping windows — V-PH-01 requires unique `sequence_no`, so they are 2, 3, 4 in that order with overlapping dates, which the rule permits). L6 starts in week 5, before G2a, because interface-contract work (C-22) does not need attributes; experience work (C-19) inside L6 starts only in week 7 after its dependencies. Durations: ASM-0008 (phase lengths), ASM-0009 (parallelism).

### 3.2 Gate approvers (as ROLE_ASSIGNMENT rows with `role_code = GATE_APPROVER`)

| Gate | Approver role assignments | Veto | Criteria (2 each, authored) |
|---|---|---|---|
| G0 | T1 manager (also LSO) | — | scope record approved; every domain has a responsible team |
| G1 | P1 | — | every requirement has ≥1 ACCEPTED commitment; dependency register CONFIRMED |
| G2a | T2 manager | — | 100 % required attributes complete; classification approved |
| G2b | T3 manager | — | content package complete to standard; approvals recorded |
| G2c | T4 manager, T5 manager | — | 100 % of family priced; availability configured and go-live position documented |
| G3a | T6 manager | — | family indexed in pre-prod; merchandising rules approved |
| G3b | T7 manager | — | dev-complete with tests; interface contracts AGREED by all receivers |
| G4 | T8 manager (Decide), T9 manager (Agree), T10 manager (Agree) | T9, T10 | test exit met per team; no open go-live blocker |
| G5 | P1 | P3 Agree only if hard stop is live (not modeled as approver; ASM-0010) | readiness state recorded per domain; release plan approved |
| G6 | P1 | — | stability window met; measurement baseline captured |

### 3.3 Snapshot state of phases and gates (5 Mar 2027)

| Phase | Derived condition at snapshot (not stored) | Gate state (stored) |
|---|---|---|
| L0, L1 | complete | G0 PASSED (15 Jan), G1 PASSED (29 Jan) |
| L2 | **overrunning** — C-05 not delivered | **G2a OPEN** (planned 26 Feb; overdue 7 days) |
| L3 | C-07 delivered today; approvals (C-08) start Monday | G2b PLANNED (12 Mar) |
| L4 | complete | G2c PASSED (26 Feb) with one QUALIFIED approval |
| L5 | started, one commitment blocked | G3a PLANNED |
| L6 | mid-way | G3b PLANNED |
| L7–L9 | not started | PLANNED |
| M-Live | — | PLANNED |

---

## 4. Team topology (ten teams)

### 4.1 Teams

> **v0.3 (PKG-0003, 28 Sep 2026):** the team topology below is the ten-team Stage 5 design. The data now has fourteen teams: T6, T7, T8 and T10 are each split into two sibling teams under the same manager (T11 Merchandising, T12 Platform Engineering, T13 Release Management, T14 Compliance). Resource IDs, seniority, skills, availability and every assignment row are unchanged; nine resources and nine commitments moved to the new teams. The current topology, with the table generated from the data, is `05_team_capability_map.md` §9; the rules are AM-26 to AM-30 in `00_phase_scope_and_decisions.md` §13.


Names are generic; `planning_label` T1–T10 is kept for traceability to `05_…`. Sizes are deliberately unequal (ASM-0011).

| ID | Team | Capability summary (one line) | Resources | Working week | Std day hours |
|---|---|---|---|---|---|
| TM-01 | Product & Category Management | Defines the family, readiness requirements and launch measurement | 3 | MON_FRI | 8 |
| TM-02 | Product Data (Master Data) | Family/item setup, channel attribute completeness, classification | 5 | MON_FRI | 8 |
| TM-03 | Content & Digital Assets | Copy, images, documents to channel standard | 4 (+1 capacity unit) | MON_FRI | 8 |
| TM-04 | Pricing & Commercial Rules | Price setup and rule readiness | 3 | MON_FRI | 8 |
| TM-05 | Inventory & Availability | Availability configuration, fulfilment eligibility, go-live stock position | 3 | MON_FRI | 8 |
| TM-06 | Search & Merchandising | Placement, facets, synonyms, index inclusion, merchandising rules | 4 | MON_FRI | 8 |
| TM-07 | Commerce Experience & Platform Engineering | Storefront, supporting services, downstream integration, tagging, cutover | 8 | MON_FRI | 8 |
| TM-08 | Quality & Release Management | Integrated QA, test exit, release plan and cutover sequence | 5 | MON_FRI | 8 |
| TM-09 | Reliability & Operations | Performance/resilience validation, capacity, monitoring, runbooks, stability watch | 4 | **SUN_THU** | 8 |
| TM-10 | Security & Compliance | Security review of changes; compliance check of requirements and regulated content | 3 | MON_FRI | 8 |

T9's SUN_THU pattern is a deliberate variation so that the fixture contains a team whose working days differ (ASM-0012); it exercises V-ASG-03's per-team calendar without needing a calendar-exception entity (S4-Q5).

### 4.2 Managers and roles

Each team has exactly one TEAM_MANAGER user for the whole launch, except **TM-03, whose manager changes on Monday 22 February** (effective-dated handover — edge condition EC-06). Managers of T2–T10 hold GATE_APPROVER for their gates as in §3.2; the T1 manager holds LAUNCH_SCOPE_OWNER and the G0 GATE_APPROVER; the T7 manager holds CUTOVER_LEAD. Four managers (T2, T4, T6, T10) are also RESOURCE records (hands-on managers, R29 fixture); the other six are not.

### 4.3 Eight-team fallback (loadable, not built)

If sponsors answer S2-Q1 with "eight": merge TM-04 + TM-05 into one team (one manager, one G2c approval) and fold TM-09 into TM-07 as a reliability role (T7 manager signs operational readiness; G4 keeps the T10 veto only). Effect on the fixture: 10 → 8 team rows; C-09–C-14 and C-29–C-31 change `owner_team_id`; two GATE_APPROVER rows disappear; no other change. No schema change (Gate 4 test).

---

## 5. Phases and gates — acceptance evidence plan

Each GATE milestone carries two authored ACCEPTANCE_CRITERION rows (§3.2) and ≥1 COMMITMENT_MILESTONE feeder. Feeder plan:

| Gate | Fed by |
|---|---|
| G0 | C-01, C-02 |
| G1 | C-03, C-24, C-33a |
| G2a | C-04, C-05, C-06 |
| G2b | C-07, C-08 |
| G2c | C-09, C-10, C-11, C-12, C-13 |
| G3a | C-15, C-16, C-17, C-18 |
| G3b | C-19, C-20, C-21, C-22, C-23 |
| G4 | C-14, C-25 (+ children), C-27, C-29, C-30, C-32, C-33b |
| G5 | C-27 |
| M-Live (EVENT) | C-26 |
| G6 | C-28, C-31 |

Every gate has ≥1 feeder and ≥2 criteria (V-MS-08). The EVENT milestone has zero criteria.

---

## 6. Personas, users and role assignments

### 6.1 Users (14)

| User | Persona (derived) | Roles |
|---|---|---|
| USR-000 `fixture.author` | none | `is_author_account_flag`; creates every baseline record; holds no role (V-USR-03) |
| USR-001 `pm.launch` | P1 | PROGRAM_MANAGER (program scope); GATE_APPROVER for G1, G5, G6 |
| USR-002 `lead.digital` | P3 | LEADERSHIP (program scope) — originates HARD_STOP |
| USR-003 `reviewer.sponsor` | P3 | LEADERSHIP (program scope) — reserved validator identity for Stage 8 VALIDATION_RECORDs; **holds no approvals** (ASM-0006) |
| USR-011 … USR-020 | P2 | TEAM_MANAGER of TM-01 … TM-10; plus LSO (USR-011), GATE_APPROVER rows per §3.2, CUTOVER_LEAD (USR-017) |
| USR-021 `tm.content.2` | P2 | TEAM_MANAGER of TM-03 from 22 Feb (handover) |

Access model (delegated decision, Pt2 30:22): managers and the program function only; no engineer-level users. Resources who are not managers have no USER (R29 optional).

### 6.2 Role-assignment count: 30

1 PROGRAM_MANAGER + 2 LEADERSHIP + 11 TEAM_MANAGER (10 + handover) + 1 LAUNCH_SCOPE_OWNER + 1 CUTOVER_LEAD + 14 GATE_APPROVER (G0 1, G1 1, G2a 1, G2b 1, G2c 2, G3a 1, G3b 1, G4 3, G5 1, G6 1 — the G2b approver is the *new* T3 manager, effective 22 Feb; the old manager's G2b approver row ends 19 Feb, so G2b has 2 rows in total) = 30.

---

## 7. Resource and skill profile plan

> **v0.3 (PKG-0003):** every resource keeps its ID and attributes; the resources of the four split teams are divided between the two siblings exactly as the application has shown them since 17 Sep (`data/mappings/pkg0003_upgrade_report.json`, `resources_moved`). Staffing may reach the sibling team under the same manager (ASM-0036).


### 7.1 Resource profile per team (42 resources)

Seniority bands JUNIOR / MID / SENIOR / LEAD (ASM-0013). Each team has a stated mix; no two teams have the same mix (non-uniformity, ASM-0011).

| Team | Total | LEAD | SENIOR | MID | JUNIOR | Manager is resource | Notes |
|---|---|---|---|---|---|---|---|
| TM-01 | 3 | 1 | 1 | 1 | 0 | no | |
| TM-02 | 5 | 0 | 2 | 2 | 1 | yes (SENIOR) | |
| TM-03 | 4 + 1 unit | 0 | 1 | 2 | 1 | no | `RS-CU-01` capacity unit "contract copy pool", `is_capacity_unit_flag`, base capacity 2.000? — **No:** fractions are ≤ 1.000 by V-RS-02; a 2-FTE pool is modeled as base 1.000 with `display_name` stating "2-FTE pool" and an ASSUMPTION (ASM-0014) that its effort unit is pool-days. EC-07 |
| TM-04 | 3 | 0 | 1 | 1 | 1 | yes (LEAD) | |
| TM-05 | 3 | 1 | 0 | 2 | 0 | no | |
| TM-06 | 4 | 0 | 1 | 2 | 1 | yes (SENIOR) | |
| TM-07 | 8 | 1 | 3 | 2 | 2 | no | largest; the PTO/junior-substitution fixture lives here (EC-04) |
| TM-08 | 5 | 1 | 1 | 2 | 1 | no | |
| TM-09 | 4 | 1 | 1 | 1 | 1 | no | SUN_THU |
| TM-10 | 3 | 0 | 2 | 1 | 0 | yes (SENIOR) | |

Base capacity: 1.000 for 38 resources; 0.500 for four part-time resources (one each in TM-01, TM-04, TM-08, TM-10) — ASM-0015.

### 7.2 Skills (21, OPEN reference list)

PRODUCT_DATA_GOVERNANCE · TAXONOMY_CLASSIFICATION · CHANNEL_ATTRIBUTE_STANDARD · CONTENT_AUTHORING · DIGITAL_ASSET_PRODUCTION · PRICING_CONFIGURATION · AVAILABILITY_CONFIGURATION · FULFILMENT_RULES · SEARCH_PLATFORM_CONFIG · MERCHANDISING_RULES · STOREFRONT_ENGINEERING · SERVICE_ENGINEERING · INTEGRATION_ENGINEERING · TEST_AUTOMATION · RELEASE_COORDINATION · PERFORMANCE_ENGINEERING · OBSERVABILITY · SECURITY_REVIEW · COMPLIANCE_REVIEW · LAUNCH_MEASUREMENT · **FAMILY_F_DOMAIN_FAMILIARITY** (domain familiarity as a skill, Pt2 32:56).

Level assignment rule (ASM-0016): every resource has its team's primary skill at a level no lower than its seniority implies (JUNIOR→WORKING, MID→PROFICIENT, SENIOR/LEAD→EXPERT); ~30 % of resources hold FAMILY_F_DOMAIN_FAMILIARITY at AWARE or WORKING; the four hands-on managers hold three skills. Levels are not consumed by any v1 logic; they are retained for later phases (Stage 8 item 9).

### 7.3 Assignment plan (58)

Every commitment in state ≥ ACCEPTED and not CANCELLED (37) has 1–3 assignments inside its window, fractions from {0.250, 0.500, 0.750, 1.000} (ASM-0017). Per-day sums are authored to satisfy V-ASG-03 everywhere **except** in the invalid fixture set (§14). The junior-substitution event (EC-04) is two assignment rows: the senior's assignment ends 5 Mar; the junior's begins 8 Mar at 1.000 on the same commitment. I-15 (own-team only) holds throughout (S3-Q5 default).

---

## 8. Calendars and availability

Team calendars: `working_week_pattern_code` per §4.1; `standard_day_hours` 8.00 for all (ASM-0018). Resource availability: 11 AVAILABILITY_PERIOD rows (ASM-0019):

| # | Resource | Period | Fraction | Reason | Purpose |
|---|---|---|---|---|---|
| AV-01 | TM-07 SENIOR (storefront) | 8–19 Mar | 0.000 | PTO | **the sponsor's canonical event** (Pt2 29:25) — EC-04 |
| AV-02 | TM-02 MID | 15–19 Feb | 0.000 | PTO | contributes to C-05 slip |
| AV-03 | TM-06 JUNIOR | 1 Feb – 12 Feb | 0.500 | ONBOARDING | new joiner ramp |
| AV-04 | TM-08 LEAD | 5–9 Apr | 0.000 | TRAINING | inside QA window; tests QA capacity |
| AV-05 | TM-09 SENIOR | 26 Apr – 7 May | 0.000 | LEAVE | during stabilisation |
| AV-06 | TM-01 part-timer | whole launch | 0.500 | PARTIAL_ALLOCATION | overlaps base 0.500 → effective 0.250 (tests multiplication in V-ASG-03) |
| AV-07 | TM-04 MID | 22–26 Feb | 0.000 | PTO | at G2c week |
| AV-08 | TM-10 SENIOR | 29 Mar – 2 Apr | 0.000 | PTO | inside security review window |
| AV-09 | TM-05 MID | 1–5 Mar | 0.500 | PARTIAL_ALLOCATION | |
| AV-10 | TM-07 JUNIOR | 22–23 Feb | 0.000 | OTHER (`description` required) | tests OTHER rule |
| AV-11 | TM-03 capacity unit | 15–19 Mar | 0.500 | PARTIAL_ALLOCATION | pool half-available |

No period overlaps another for the same resource (V-AV-01).

---

## 9. Product-readiness requirements and the commitment inventory plan

### 9.1 Requirements (11)

| ID | Domain | Responsible | Acceptance condition (readiness statement, no field list) | Satisfied by | State at snapshot |
|---|---|---|---|---|---|
| RQ-01 | PRODUCT_DATA | TM-02 | Every family member exists as complete, classified, channel-valid master data | C-04, C-05, C-06 | COMMITTED |
| RQ-02 | CONTENT | TM-03 | Every member has channel-standard copy, images and documents, approved | C-07, C-08 | COMMITTED |
| RQ-03 | PRICING | TM-04 | Every member is priced in the source system with approved rules | C-09, C-10, C-11 | COMMITTED (G2c passed; SATISFIED requires the gate — yes, PASSED → **SATISFIED**) |
| RQ-04 | AVAILABILITY | TM-05 | Every member shows availability and is fulfilment-eligible; go-live position documented | C-12, C-13, C-14 | COMMITTED (C-14 pending) |
| RQ-05 | SEARCH | TM-06 | The family is findable: placed, faceted, indexed, merchandised | C-15–C-18 | COMMITTED |
| RQ-06 | EXPERIENCE | TM-07 | Storefront renders the family correctly | C-19 | COMMITTED |
| RQ-07 | PLATFORM | TM-07 | Services and downstream integration support the family under agreed contracts | C-20, C-21, C-22 | COMMITTED |
| RQ-08 | QA | TM-08 | The family works end-to-end and may be released | C-24, C-25, C-27 | COMMITTED |
| RQ-09 | RELIABILITY | TM-09 | The launch holds under expected load and is operable | C-29, C-30, C-31 | COMMITTED |
| RQ-10 | SECURITY | TM-10 | Changes are security-reviewed; regulated content is compliance-cleared | C-32, C-33a, C-33b | COMMITTED |
| RQ-11 | ANALYTICS | TM-01 | Launch outcome is measurable from day one | C-03, C-23 | COMMITTED |

27 REQUIREMENT_COMMITMENT links. C-01, C-02, C-26, C-28 and C-34 satisfy no requirement (V-CMT-14 review note: they are scope, cutover, review and cancelled work).

### 9.2 Commitment inventory (40) with snapshot state

Windows in working weeks; dates authored per §3.1. Effort in PERSON_WEEK (ASM-0020). States as of 5 Mar. "Children" are the five test sub-commitments under C-25 (I-11).

| ID | Commitment | Owner | Phase | Window | Effort | State @ 5 Mar | Note |
|---|---|---|---|---|---|---|---|
| C-01 | Launch scope approved | TM-01 | L0 | 11–15 Jan | 1.0 | CLOSED | |
| C-02 | Readiness-requirement set issued | TM-01 | L0 | 11–15 Jan | 1.0 | CLOSED | consumers: all 9 |
| C-03 | Launch measurement definition issued | TM-01 | L1 | 18–29 Jan | 1.5 | CLOSED | |
| C-04 | Family/item setup complete | TM-02 | L2 | 1–5 Feb | 1.5 | DELIVERED | consumers ack RECEIVED pending T3 → not CLOSED |
| C-05 | Required-attribute completeness for channel | TM-02 | L2 | 8–26 Feb | 7.5 | **IN_PROGRESS — late** | 7 of 9 attribute groups; forecast 10 Mar; **multi-consumer** (T6, T7, T3) |
| C-06 | Taxonomy classification approved | TM-02 | L2 | 15–26 Feb | 2.0 | DELIVERED | |
| C-07 | Content package complete to standard | TM-03 | L3 | 1 Feb – 5 Mar | 10.0 | DELIVERED (today) | consumer TM-07 **DISPUTED** (EC-09); BLOCKER IMP-05 raised 26 Feb, RESOLVED 2 Mar (EC-14) |
| C-08 | Content approvals recorded | TM-03 | L3 | 8–12 Mar | 2.0 | ACCEPTED | starts after C-07 (D15) |
| C-09 | Price setup complete | TM-04 | L4 | 1–12 Feb | 3.0 | CLOSED | |
| C-10 | Pricing rules / eligibility configured | TM-04 | L4 | 15–19 Feb | 2.0 | DELIVERED | |
| C-11 | Price service readiness confirmed | TM-04 | L4 | 22–26 Feb | 1.0 | DELIVERED | interface handoff to T7 |
| C-12 | Availability configuration complete | TM-05 | L4 | 1–12 Feb | 3.0 | CLOSED | |
| C-13 | Fulfilment eligibility confirmed | TM-05 | L4 | 15–26 Feb | 2.0 | DELIVERED | |
| C-14 | Go-live stock position documented | TM-05 | L7 | **15 Mar – 2 Apr** | 1.5 | ACCEPTED | starts before L7 → PHASE_WINDOW_EXCEPTION approval (EC-10); RISK ESCALATED, external cause (EC-05) |
| C-15 | Taxonomy / navigation placement approved | TM-06 | L5 | 1–12 Mar | 2.0 | IN_PROGRESS | |
| C-16 | Facets and synonyms configured | TM-06 | L5 | 1–12 Mar | 2.5 | ACCEPTED | cannot start: D11 (C-05) unsatisfied (V-DEP-08); planned start already passed — a second visible slip |
| C-17 | Family indexed in pre-prod | TM-06 | L5 | 8–19 Mar | 3.0 | ACCEPTED | **BLOCKED** by DEP C-05→C-17 (EC-03): C-05 forecast 10 Mar > planned start 8 Mar; cannot enter IN_PROGRESS (V-DEP-08) |
| C-18 | Launch merchandising rules approved | TM-06 | L5 | 8–19 Mar | 2.0 | ACCEPTED | |
| C-19 | Experience change dev-complete | TM-07 | L6 | 1–19 Mar | 9.0 | IN_PROGRESS | senior PTO → junior substitution; RISK CAPACITY_LOST; forecast 24 Mar (EC-04) |
| C-20 | Supporting-service changes dev-complete | TM-07 | L6 | 1–12 Mar | 6.0 | IN_PROGRESS | starts after price/availability service readiness (D20, D22) |
| C-21 | Downstream integration change dev-complete | TM-07 | L6 | 22 Feb – 19 Mar | 8.0 | IN_PROGRESS | "monolith → warehousing" shape (Pt2 38:07) |
| C-22 | Interface contracts agreed with consumers | TM-07 | L6 | 8–19 Feb | 3.0 | DELIVERED | handoff **v2 CHANGED 2 Mar**, T9 not re-agreed (EC-02) |
| C-23 | Measurement tagging implemented | TM-07 | L6 | 1–19 Mar | 3.0 | IN_PROGRESS | |
| C-24 | Integrated test plan issued | TM-08 | L1 | 18–29 Jan | 2.0 | CLOSED | consumers: all 9 |
| C-25 | Test exit achieved (converging parent) | TM-08 | L7 | 22 Mar – 16 Apr | 6.0 | ACCEPTED | QA window 4 wks ≥ longest build (C-21, 4 wks; ratio 1.0) — ASM-0021 |
| C-25.1 … C-25.5 | Per-team test exit (children) | TM-03, TM-04, TM-05, TM-06, TM-07 | L7 | 22 Mar – 9 Apr | 1.0–4.0 | ACCEPTED | one per contributing team; T7's is largest (4.0); H-7 fixture |
| C-26 | Cutover executed | TM-07 | L8 | 19–23 Apr | 2.0 | ACCEPTED | feeds M-Live |
| C-27 | Release plan and cutover sequence approved | TM-08 | L7 | 5–16 Apr | 2.0 | ACCEPTED | feeds G4 and G5; consumers: all 9 |
| C-28 | Post-launch review input | TM-01 | L9 | 26 Apr – 7 May | 1.0 | ACCEPTED | |
| C-29 | Performance / resilience validation passed | TM-09 | L7 | 5–16 Apr | 3.0 | ACCEPTED | RISK: contract v2 not re-agreed (EC-02) |
| C-30 | Operational readiness complete | TM-09 | L7 | 29 Mar – 16 Apr | 3.0 | ACCEPTED | |
| C-31 | Post-launch stability window met | TM-09 | L9 | 26 Apr – 7 May | 2.0 | ACCEPTED | |
| C-32 | Security review of launch changes closed | TM-10 | L7 | 22 Mar – 9 Apr | 3.0 | ACCEPTED | RISK: medium finding likely (EC-11) |
| C-33a | Compliance check of readiness requirements complete | TM-10 | L1 | 18–29 Jan | 1.0 | CLOSED | split (§0) |
| C-33b | Compliance review of regulated content complete | TM-10 | L7 | 22 Mar – 2 Apr | 1.5 | ACCEPTED | |
| C-34 | Legacy category-page redirect built | TM-07 | L6 | (8 Feb – 5 Mar) | 2.0 | **CANCELLED** at G1 | scope cut with REBASELINE approval (EC-12) |

State distribution at snapshot: CLOSED 7 (C-01, C-02, C-03, C-09, C-12, C-24, C-33a) · DELIVERED 7 (C-04, C-06, C-07, C-10, C-11, C-13, C-22) · IN_PROGRESS 6 (C-05, C-15, C-19, C-20, C-21, C-23) · ACCEPTED 19 · CANCELLED 1 = 40. No DRAFT or PROPOSED rows remain (all were accepted by G1; their DRAFT→PROPOSED→ACCEPTED transitions appear in STATUS_HISTORY dated 18–29 Jan).

### 9.3 Consumers (68)

Rule: consumers as in `05_…` §5; "all" = the nine other teams. Acknowledgement states at snapshot: RECEIVED for consumers of CLOSED commitments; ACKNOWLEDGED for most others; **PENDING** on three consumer rows of ACCEPTED L7 commitments (the "no team letting the other team know" condition, EC-08); **DISPUTED** on TM-07's consumption of C-07 (EC-09).

---

## 10. Dependency topology plan (41)

### 10.1 Edges

FS = FINISH_TO_START, required state DELIVERED, lag 0 unless stated. SB = schedule-bearing. Handoff column names the HANDOFF kind carried (`05_…` H-ids).

| # | Predecessor → Successor | SB | State @ 5 Mar | Handoff |
|---|---|---|---|---|
| D01 | C-02 → C-04 | Y | SATISFIED | H-1 READINESS_STATE (scope section) |
| D02 | C-02 → C-07 | Y | SATISFIED | H-1 |
| D03 | C-02 → C-09 | Y | SATISFIED | H-1 |
| D04 | C-02 → C-12 | Y | SATISFIED | H-1 |
| D05 | C-02 → C-33a | Y | SATISFIED | — |
| D06 | C-03 → C-23 | Y | SATISFIED | ARTIFACT (measurement spec) |
| D07 | C-04 → C-05 | Y | SATISFIED | — |
| D08 | C-04 → C-06 | Y | SATISFIED | — |
| D09 | **C-05 → C-17** | Y | **CONFIRMED, unsatisfied — blocking** | H-2 READINESS_STATE (attribute set) |
| D10 | **C-05 → C-16** | Y | CONFIRMED, unsatisfied — C-16 cannot start | H-2 |
| D11 | C-05 → C-19 | **N (informational)** | CONFIRMED | — (T7 consumes the attribute set via its CC link; the build does not wait for completeness — EC-13) |
| D12 | C-05 → C-07 | **N (informational)** | CONFIRMED | — (spec data; content started before attributes — EC-13) |
| D13 | C-06 → C-15 | Y | SATISFIED | — |
| D14 | C-06 → C-16 | Y | SATISFIED | — (classification → facet mapping, X-19) |
| D15 | C-07 → C-08 | Y | SATISFIED (today) | — |
| D16 | C-07 → C-17 | Y | SATISFIED (today) | H-3 READINESS_STATE (content package) |
| D17 | C-07 → C-19 | **N (informational)** | CONFIRMED | H-3 — content is needed for rendering QA, not for the build (EC-13) |
| D18 | C-09 → C-10 | Y | SATISFIED | — |
| D19 | C-10 → C-11 | Y | SATISFIED | — |
| D20 | C-11 → C-20 | Y | SATISFIED | H-4 READINESS_STATE (price service) |
| D21 | C-12 → C-13 | Y | SATISFIED | — |
| D22 | C-12 → C-20 | Y | SATISFIED | H-4 (availability service) |
| D23 | C-13 → C-14 | Y | SATISFIED | — |
| D24 | C-15 → C-19 | **N (informational)** | CONFIRMED | — (placement informs, does not gate, the experience build — EC-13) |
| D25 | C-22 → C-20 | Y | SATISFIED | H-5 INTERFACE_CONTRACT v1 |
| D26 | C-22 → C-21 | Y | SATISFIED | H-5 INTERFACE_CONTRACT v1 |
| D27 | **C-22 → C-29** | Y | CONFIRMED | **H-5 INTERFACE_CONTRACT v1 AGREED → CHANGED; v2 PROPOSED, not agreed by TM-09** (EC-02) |
| D28 | C-24 → C-25 | Y | SATISFIED | ARTIFACT (test plan) |
| D29 | C-16 → C-25.4 (T6 child) | Y | CONFIRMED | H-7 |
| D30 | C-17 → C-25.4 | Y | CONFIRMED | H-7 |
| D31 | C-18 → C-25.4 | Y | CONFIRMED | — |
| D32 | C-19 → C-25.5 (T7 child) | Y | CONFIRMED | H-6 ARTIFACT (release candidate) |
| D33 | C-20 → C-25.5 | Y | CONFIRMED | H-6 |
| D34 | C-21 → C-25.5 | Y | CONFIRMED | H-6 |
| D35 | C-23 → C-25.5 | Y | CONFIRMED | — (tagging verified in integrated QA) |
| D36 | C-08 → C-25.1 (T3 child) | Y | CONFIRMED | — |
| D37 | C-11 → C-25.2 (T4 child) | Y | SATISFIED | — |
| D38 | C-13 → C-25.3 (T5 child) | Y | SATISFIED | — |
| D39 | C-14 → C-29 | Y | CONFIRMED | H-9 READINESS_STATE (stock position) |
| D40 | C-21 → C-32 | Y | CONFIRMED | H-8 ARTIFACT (change record) |
| D41 | **C-19 → C-32** | **N (informational)** | ACKNOWLEDGED | — (EC-13) |

**Why five informational edges.** Under FINISH_TO_START with required state DELIVERED, a schedule-bearing edge means the successor *cannot start* (V-DEP-08). Three T7-facing relationships (D11, D17, D24), the spec-data flow to content (D12) and the early security look at the experience change (D41) are real information flows a team manager would want on the register, but the receiving work demonstrably starts before the predecessor is delivered. Storing them as informational keeps the register honest and gives S4-Q3 a concrete fixture; the consumer's reliance is still recorded as a COMMITMENT_CONSUMER row. If sponsors say such flows are always schedule-bearing, the fix is a START_TO_START type (RESERVE code), not a rewrite.

**Baseline precedence check (V-DEP-09):** for every schedule-bearing edge, the predecessor's planned end is strictly before the successor's planned start (verified over the §9.2 windows; Stage 6 re-runs the rule). C-01 → C-02 and C-25 → C-27 are *not* dependencies: both pairs feed the same gate and overlap by design (scope and requirements are issued in the same week; the release plan is drafted during test exit and approved at G4).

Plus the parent/child structure: C-25.1–C-25.5 have `parent_commitment_id = C-25`; C-27 → C-26 and C-26 → C-31 / C-28 are expressed through milestone feeding (G5, M-Live, G6) rather than dependencies, so that not every sequencing is a dependency (ASM-0022 — sponsors may say cutover sequencing should be explicit dependencies; S5-Q2).

### 10.2 Topology properties (checked by hand; Stage 6 re-checks by rule)

| Property (Phase Brief Stage 5) | Where |
|---|---|
| Parallel paths | C-04/05/06 ∥ C-07/08 ∥ C-09/10/11 ∥ C-12/13 after C-02 |
| Converging paths | C-25 ← five children ← ten L5/L6 commitments; G4 ← C-25, C-29, C-30, C-32, C-33b, C-14, C-27 |
| Shared handoff | H-5 interface contract carried on D25, D26, D27 (one commitment, three receivers, one changed version) |
| Multi-consumer commitment | C-05 (T6, T7, T3), C-07 (T6, T7), C-02 / C-24 / C-27 (all) |
| No cycle among SB edges | verified: the 36-edge SB graph is a DAG; sources C-02, C-03, C-18, C-22, C-24; sinks C-25.1–.5, C-29, C-32, C-33a |
| Hard-stop-sensitive chain | C-05 → C-17 → C-25.4 → C-25 → (G4) → C-27 → (G5) → C-26 → M-Live: the late C-05 propagates *conceptually* to the target date — **no propagation is computed in this phase**; the chain exists so a later engine has something to compute |
| External-constraint fixture | C-14 / RQ-04: inbound supply outside the modeled network → IMPEDIMENT with `external_cause_flag` and ASM-0023 |

---

## 11. Target date, hard stop, buffer

| Constraint | Target | Value | Visibility | Provenance |
|---|---|---|---|---|
| CN-01 TARGET_DATE | LI-0001 | **Fri 23 Apr 2027** | ALL | concept: 4 Sep hard-stop passage (`transcript-grainger-2.docx`, the engineer sponsor) as SPONSOR_TRANSCRIPT with `authority_note` "unconfirmed"; date: ASM-0024 |
| CN-02 HARD_STOP | LI-0001 | **Fri 14 May 2027** | **PRIVILEGED** (P1, P3) | same concept source; date: ASM-0025 (15 working days after target); set by LEADERSHIP approval APR kind CONSTRAINT_APPROVAL by USR-002 on 15 Jan |
| CN-03 BUFFER_POLICY | LI-0001 | 10 PERCENT | ALL | Pt2 18:04 "buffer in the middle" (concept); value ASM-0026 |
| CN-04 QA_NOT_SHORTER_THAN_BUILD | LI-0001 | 1.000 RATIO | ALL | Pt2 18:04 (CONFIRMED rule); ratio ASM-0021; S2-Q8 decides FAIL vs WARN |

**Deliberate buffer, made explicit** (ASM-0026): (a) 3 working days between G4 (Fri 16 Apr) and G5 (Wed 21 Apr); (b) 15 working days between target date and hard stop; (c) L9 ends a week before the hard stop; (d) within L6, C-20 ends a week before G3b. The 10 % policy is a statement, not a computation; whether the plan *meets* it is a later derived result.

Visibility fixture: CN-02 rows, its CONSTRAINT_APPROVAL and its STATUS_HISTORY are the only S2 records; a future access check must show them to USR-001/USR-002 and hide them from USR-011…021 (S4-Q7 / Q4 still open; the row holds either answer).

---

## 12. Blocker, risk and approval variety

### 12.1 Impediments (6)

| ID | On | Kind | State | Cause | Shape it proves |
|---|---|---|---|---|---|
| IMP-01 | C-17 | BLOCKER | OPEN | `caused_by_dependency_id` = D09 (C-05 late) | dependency-caused blocker; blocking team derived (TM-02) — EC-03 |
| IMP-02 | C-14 | RISK | **ESCALATED** | `external_cause_flag` = true; ASM-0023 | external cause; escalation APPROVAL PENDING to P1 — EC-05 |
| IMP-03 | C-19 | RISK | OPEN | none; `blocking_team_id` null; raised in PU with reason CAPACITY_LOST | capacity event — EC-04 |
| IMP-04 | C-29 | RISK | OPEN | `caused_by_dependency_id` = D27 (contract v2 not agreed) | The engineering-manager sponsor's contract-change failure — EC-02 |
| IMP-05 | C-07 | BLOCKER | RESOLVED (2 Mar) | `blocking_team_id` = TM-10 (regulated-content question held the package 26 Feb–2 Mar) | non-dependency team blocker, resolved — EC-14 |
| IMP-06 | C-32 | RISK | OPEN | none | "one medium finding likely"; sets up a future QUALIFIED G4 approval — EC-11 |

Each open BLOCKER's commitment has a latest PROGRESS_UPDATE with `reason_code ≠ ON_PLAN` (V-IMP-01); IMP-01's commitment C-17 has none (it is ACCEPTED, not started) — the rule is scoped to commitments with updates, so IMP-01 is a WARN-free case; Stage 7 should confirm the rule wording covers "not started" blockers (S5-Q4).

### 12.2 Approvals (44)

| Kind | Count | Notes |
|---|---|---|
| SCOPE_APPROVAL | 1 | G0, LSO |
| GATE_OUTCOME | 6 | G0, G1 APPROVED; G2c: TM-04 APPROVED, TM-05 **QUALIFIED** ("go-live position pending C-14"); G2a, G2b: none yet (gates OPEN) |
| COMMITMENT_ACCEPTANCE | 33 | one per accepted top-level and child commitment except C-34 (cancelled before acceptance? — no: C-34 was ACCEPTED then CANCELLED, so 34) — **34** |
| CONSTRAINT_APPROVAL | 1 | HARD_STOP by LEADERSHIP |
| DEPENDENCY_CONFIRMATION | 0 stored separately | confirmation is recorded as the CONFIRMED transition in STATUS_HISTORY under P1's role assignment; a separate APPROVAL row per dependency (41) would double the register for no decision content — ASM-0027; V-DEP-07 wording should be aligned at Gate 5 (S5-Q3) |
| PHASE_WINDOW_EXCEPTION | 1 | C-14 starts 15 Mar inside L6's calendar but belongs to L7 |
| REBASELINE | 1 | C-34 cancellation (scope cut at G1) |
| ESCALATION_DECISION | 1 | IMP-02, outcome PENDING |
| WAIVER | 0 | none at snapshot; the invalid set includes one |
| VISIBILITY_CHANGE | 0 | hard stop stays PRIVILEGED |

Total 45 with the corrected acceptance count; the plan says 44–45 and Stage 6 reports the exact number.

### 12.3 Progress updates (41)

Weekly, Fridays, for every commitment from its first working Friday after ACCEPTED through 5 Mar while IN_PROGRESS or until DELIVERED. Reason-code mix authored to cover every code at least once except SCOPE_GREW (ASM-0028): ON_PLAN (majority), DEPENDENCY_LATE (C-15's second update, noting C-16/C-17 exposure), CAPACITY_LOST (C-19, 5 Mar, anticipating AV-01), EXTERNAL_INPUT_LATE (C-05: two attribute groups await supplier data — the same external assumption as C-14), QUALITY_REWORK (C-07 once), ESTIMATE_REVISED (C-21 once), OTHER with narrative (C-23 once). Units vary: ATTRIBUTE_GROUP (C-05: 9), ITEM (C-04, C-07: 40), RULE (C-10: 6), SERVICE (C-20: 3), PERCENT (C-19, C-21, C-23), CHECKLIST_ITEM (C-15: 14), TEST_SUITE (children, later).

---

## 13. Edge-condition catalog (golden set — all VALID)

Named fixtures the baseline **must** contain. Each maps to a sponsor pain point or a Stage 7 check and to the records that realise it.

| EC | Name | Records | Sponsor / brief basis |
|---|---|---|---|
| EC-01 | Multi-consumer commitment with per-consumer acknowledgement | C-05 → CC rows for TM-06, TM-07, TM-03 in three different ack states | Phase Brief Stage 5 "at least one multi-consumer"; Pt2 39:53 |
| EC-02 | Interface contract changed without receiver re-agreement | HO v1 AGREED→CHANGED on D27; HO v2 PROPOSED; IMP-04 on C-29 | **Pt2 38:27–38:48** (CONFIRMED pain) |
| EC-03 | Dependency-caused blocker on a not-yet-started successor | D09 CONFIRMED unsatisfied; IMP-01 on C-17; C-16 also waiting (D10); G2a OPEN overdue | Pt2 24:00 "blockers referenced back into the timeline" |
| EC-04 | Senior on leave, junior substituted, forecast slips | AV-01; ASG rows swap 5/8 Mar; PU on C-19 reason CAPACITY_LOST forecast 24 Mar; IMP-03 | **Pt2 29:25** (CONFIRMED event) |
| EC-05 | External cause outside the modeled network, escalated | IMP-02 external_cause; ASM-0023; APR ESCALATION_DECISION PENDING | Pt2 14:29 (vendors excluded); S2-Q9 |
| EC-06 | Team-manager handover mid-launch | RA TM-03 old (11 Jan–19 Feb) / new (22 Feb–); G2b approver rows follow | Stage 7 "history and provenance can be preserved" |
| EC-07 | Capacity unit as a resource | RS-CU-01 in TM-03, no user, AV-11 | `06_…` Resource "individual or capacity unit" |
| EC-08 | Consumer never acknowledged | three PENDING CC rows on L7 commitments | Pt2 39:53 "no team letting the other team know" |
| EC-09 | Consumer disputes a delivered commitment | CC TM-07 on C-07 DISPUTED with reason_note | S4-Q6 |
| EC-10 | Approved phase-window exception | C-14 window 15 Mar–2 Apr in L7 (22 Mar–); APR PHASE_WINDOW_EXCEPTION | I-10 |
| EC-11 | Risk that will produce a QUALIFIED veto-holder approval | IMP-06 on C-32 | The engineering-manager sponsor 39:45 (security); `04_…` G4 |
| EC-12 | Cancelled commitment with re-baseline approval | C-34 CANCELLED; APR REBASELINE | terminal non-success state |
| EC-13 | Informational (non-schedule-bearing) dependencies | D11, D12, D17, D24, D41 | S4-Q3 |
| EC-14 | Blocker caused by a team with no dependency, resolved | IMP-05 blocking_team TM-10, RESOLVED | `09_…` §1.3 item 7 |
| EC-15 | Gate passed with a QUALIFIED co-approval | G2c: TM-05 QUALIFIED | `07_…` §2.3 |
| EC-16 | Gate open and overdue, with the reason visible in data | G2a OPEN, planned 26 Feb; C-05 PU forecast 10 Mar | Pt2 14:29ff "never goes red" — the fixture makes red derivable |
| EC-17 | Team with a different working week | TM-09 SUN_THU | S4-Q5 |
| EC-18 | Part-time base capacity compounded with partial allocation | TM-01 part-timer 0.500 × AV-06 0.500 | V-ASG-03 |
| EC-19 | Converging per-team test children under one parent | C-25 + C-25.1–.5, different owners, different sizes | **Pt2 39:53** (CONFIRMED pain); I-11 |
| EC-20 | Sponsor-transcript source cited as motivation, not content | RECORD_SOURCE rows on C-22, C-25, AV-01 with note "motivation; values synthetic" | P-03 |

**Uniformity check (Phase Brief: "do not make every team, duration, seniority, skill or dependency identical"):** team sizes 3–8; window lengths 1–6 weeks; effort 1–12 person-weeks; seniority mixes all different; 7 reason codes and 7 units used; ack states 4/4 used; dependency states 3/5 used (ACKNOWLEDGED, CONFIRMED, SATISFIED; DECLARED and REJECTED appear only in the invalid set); handoff kinds 3/3; impediment states 3/4 (no ACCEPTED at snapshot).

---

## 14. Invalid fixture set (`data/invalid/`, one file per case, each violating exactly one rule)

Stage 7 needs known-bad inputs. Each is the golden baseline plus one mutation; the expected rule ID is the test oracle.

| INV | Mutation | Expected failure |
|---|---|---|
| INV-01 | C-17 `owner_team_id` null | V-CMT-01 |
| INV-02 | D09 successor set to `CMT-9999` | V-KEY-03 |
| INV-03 | add D42 C-25 → C-05 (SB) | V-DEP-06 (cycle) |
| INV-04 | PH-02 `planned_end` < `planned_start` | V-PH-02 |
| INV-05 | remove all COMMITMENT_MILESTONE rows for G3a | V-MS-08 |
| INV-06 | C-05 duplicated with a second owner row | V-KEY-02 / V-CMT-01 |
| INV-07 | add ASG on TM-07 senior at 1.000 during AV-01 | V-ASG-03 |
| INV-08 | delete all criteria of C-18 (ACCEPTED) | V-CMT-10 |
| INV-09 | RQ-05 `responsible_team_id` null | required field / V-RQ-01 |
| INV-10 | CN-02 `date_value` 20 Apr (< target) | V-CN-03 |
| INV-11 | C-19 `outcome_description` "depends on CMT-0005 and CMT-0007" with D11/D17 removed | V-TXT-01 |
| INV-12 | remove the record-level RECORD_SOURCE of C-11 | V-PROV-01 |
| INV-13 | SRC row SPONSOR_TRANSCRIPT with null locator | V-PROV-02 |
| INV-14 | C-05 `synthetic_flag` = false | V-PROV-04 |
| INV-15 | READINESS_DOMAIN row "GRAINGER_PIM" plus a team named after a real person from the prohibited list | V-PROV-09 |
| INV-16 | C-25 window 22 Mar – 2 Apr (2 weeks < C-21's 4-week build) | V-CMT-07 |
| INV-17 | add field `rag_status` to a commitment row | schema mismatch / V-PROV-07 |
| INV-18 | PU on C-05 with `measure_done` 10 of 9 | V-PU-03 |
| INV-19 | PU on C-05 with null forecast | V-PU-04 |
| INV-20 | second active TEAM_MANAGER on TM-03 overlapping | V-RA-03 |
| INV-21 | HO v2 on D27 with `version_no` 3 | V-HO-01 |
| INV-22 | WAIVER approval on G2a by TM-02 manager (not P1) | V-APR-02 |
| INV-23 | D12 `state_code` REJECTED then C-07 IN_PROGRESS ignoring it — **should PASS** (informational) | control case: no failure expected |
| INV-24 | ASM-0021 `state_code` VALIDATED with no VALIDATION_RECORD | V-PROV-06 |

---

## 15. Reference data, generation parameters and fixed seed

### 15.1 Reference data shipped

READINESS_DOMAIN (11, §9.1); SKILL (21, §7.2); APPLICATION_PERSONA (3); PROJECT_ROLE (6 with fixed mappings V-PR-01/02); ENUMERATION_VALUE labels for every closed list in `09_…` §5.1 (~140 rows). The prohibited-terms list is **not** shipped; it is held by the workstream owner and applied at load (P-09). Its contents: sponsor first and last names, capstone team-member names, faculty names, any internal system or team name that appears in a transcript, and the client's company name in any form other than the package `description`'s disclaimer sentence.

### 15.2 Generation parameters (deterministic)

| Parameter | Value | Applies to |
|---|---|---|
| `generation_seed` | **20270111** (the launch start date) | any rule that draws a value; hand-authored rows do not draw |
| ID allocation | prefix + zero-padded ordinal in authoring order; children `CMT-0025-1…5` are **not** allowed (pattern) → children are `CMT-0035…0039` with `planning_label` C-25.1…C-25.5 | all |
| Authoring user | USR-000 for every baseline row; `created_at` = package `generated_at` | all |
| Timeline for history (R-HIST) | For each authored state, STATUS_HISTORY rows are generated at the *planned* transition dates: DRAFT on 18 Jan, PROPOSED +2 working days, ACCEPTED on the COMMITMENT_ACCEPTANCE `as_of`, IN_PROGRESS on the first PU `as_of`, DELIVERED on the last PU where done = total, CLOSED on the last consumer RECEIVED date; acting role = the rule's named role | E34 |
| Provenance rule (R-PROV) | Every governed/link row without an authored record-level RECORD_SOURCE gets one to `SRC-SYN-01` ("Stage 5 universe specification, §<n>") with `field_name` null; every non-null ASSUMED-class field without an authored RECORD_ASSUMPTION gets one to the ASM named in `13_…` §3's field→assumption map | E30, E32 |
| Progress-update cadence | Fridays 17:00Z; first Friday ≥ 3 working days after ACCEPTED; `measure_done` authored per commitment as a monotone series | E25 |
| Duration bands (authoring guidance only, **not a computation Ripple performs**) | window = nominal weeks from `05_…` shape × seniority factor of the lead assignee (LEAD/SENIOR 1.0, MID 1.15, JUNIOR 1.3), rounded up to whole weeks — ASM-0029; the factor is *how the author chose the windows*, recorded so a sponsor can challenge it | E18 windows |
| Effort | person-weeks = Σ assignment fractions × window weeks, rounded to 0.5 — ASM-0020 | E18 |
| Timestamps | `created_at` 2027-01-11T08:00:00Z for plan rows; event rows carry their event instant | all |
| Package | `PKG-0001`, `schema_version ripple-logical-0.1`, `data_origin SYNTHETIC`, `authoring_rule_set_ref` = this file v0.1 | E36 |

### 15.3 What is *not* generated

No what-if events, no derived statuses, no propagation results, no notifications, no AI text, no RAG values, no "actuals" other than progress updates. Any later engine attaches to the seams in `09_…` §1.3 item 12.

---

## 16. Sponsor-validation checklist (Stage 8 input)

Mapped to the Phase Brief Stage 8 twelve items; each names the fixture element a sponsor should look at and the assumption(s) it tests.

| # | Sponsor is asked to validate | Look at | Assumptions |
|---|---|---|---|
| 1 | Meaning and scale of "e-commerce product launch" — a ~40-member family on an established channel, ten teams, 15 weeks | §1, §3.1 | ASM-0002, 0003, 0008 |
| 2 | Primary personas and decision rights — P1 sets plan and dates, P2 owns team facts, P3 sets hard stop; LSO and GA as roles | §6 | Stage 1 A1.1–A4.1 |
| 3 | Ten-team topology (or eight) — which are real separately-owned teams | §4 | ASM-0011; S2-Q1, Q2 |
| 4 | Phases and gates — L0–L9, three parallel readiness phases, G2a/b/c separate, G4 with two vetoes | §3, §5 | ASM-0008, 0009; S2-Q3, Q5, Q6 |
| 5 | Commitment definition and granularity — the 40 rows in §9.2, especially the converging test children | §9.2 | ASM-0020; S3-Q3 |
| 6 | Most important handoffs and dependencies — rank H-2, H-3, H-4, H-5, H-7 (S2-Q7) | §10 | ASM-0022; S4-Q3 |
| 7 | Domain coverage — the eleven readiness domains and their acceptance conditions | §9.1 | S2-Q1, Q4 |
| 8 | Target date and hard stop — 15 working days apart, hard stop privileged | §11 | ASM-0024, 0025; Q3, Q4, S4-Q10 |
| 9 | Resource, seniority, skill, familiarity, availability and calendar assumptions | §7, §8 | ASM-0013–0019, 0029 |
| 10 | Realism and edge conditions — EC-01–EC-20; which ones actually happen | §13 | ASM-0023, 0028 |
| 11 | Minimum input data to initialise a future Ripple project — the ≈640 hand-authored rows: is that a burden a program manager would accept? | §2 | ASM-0030 |
| 12 | Which assumptions are acceptable for the POC and which must change | `13_…` | all |

Sponsor answers are recorded as VALIDATION_RECORD rows under USR-003's LEADERSHIP role assignment, never by editing the assumption text (P-06).

---

## 17. Quality scorecard (planned; scored at Gate 6/7)

| Dimension | Criterion | Target | Measured by | Planned status |
|---|---|---|---|---|
| Structural | All V-KEY, V-REF, V-SYS, V-PKG rules pass | 0 FAIL | rule run | designed to pass |
| Structural | Every record `synthetic_flag = true`; package SYNTHETIC | 100 % | V-PROV-04 | by rule |
| Relational | All 37 conceptual relationships instantiated ≥1 time (R02 as null, R17 derived) | 35 of 37 populated | count | 35 planned |
| Relational | Every commitment: 1 owner, ≥1 criterion, ≥1 consumer or gate, dates, state | 40/40 | V-CMT-* | designed |
| Relational | SB dependency graph acyclic; all endpoints resolve | DAG | V-DEP-06 | verified by hand §10.2 |
| Semantic | Launch scope readable in one paragraph without product attributes | reviewer | V-LS-02 | §1.1 |
| Semantic | Commitments above task level | 40/40 | V-CMT-04 review | authored to test (a)(b)(c) |
| Semantic | QA ≥ build; buffer explicit; target ≠ hard stop | yes | V-CMT-07, §11 | ratio 1.0 (at the boundary — deliberately, so the rule is exercised) |
| Semantic | Data ownership matches persona model | 100 % of writes under correct role | V-SH-02 | by rule |
| Semantic | Variation | ≥5 reason codes, ≥5 units, all seniority bands, ≥3 window lengths, team sizes not equal | counts | §13 uniformity check |
| Semantic | Every synthetic value traceable | 100 % of ASSUMED fields linked | V-PROV-05 | by rule |
| Extensibility | Eight-team variant loads as rows only | yes | §4.3 walkthrough | designed |
| Extensibility | Plan-only variant derivable by rule | yes | §1.3 | designed |
| Extensibility | Second launch (different family, 6 teams) representable without schema change | yes | Gate 4 G4.6 reasoning | inherits |
| Extensibility | Result records can attach later without touching baseline | yes | `09_…` seams | inherits |
| Traceability | Every hand-authored row cites a source; every sponsor citation carries a locator | 100 % | V-PROV-01/02 | by rule |
| Honesty | No claim of statistical realism anywhere in package or narrative | 0 occurrences | text search "realistic", "representative", "Grainger" | §0 disclaimer |

---

## 18. Open decisions raised by Stage 5

| # | Question | Default | Owner / needed by |
|---|---|---|---|
| S5-Q1 | Snapshot mid-flight (5 Mar) as the golden baseline, with plan-only as a derived variant — acceptable? | Yes | Team at Gate 5 |
| S5-Q2 | Should cutover sequencing (C-27 → C-26 → C-31/C-28) be explicit dependencies rather than milestone feeding? | Milestone feeding | Team; sponsor S2-Q7 |
| S5-Q3 | DEPENDENCY_CONFIRMATION as a STATUS_HISTORY transition under P1's role vs an APPROVAL row per dependency — `11_…` V-DEP-07 currently says APPROVAL; this spec proposes history only | History only; amend V-DEP-07 at Gate 5 | Team at Gate 5 |
| S5-Q4 | V-IMP-01 wording for blockers on not-yet-started commitments | Rule applies only when a PU exists | Team at Gate 5 |
| S5-Q5 | Is 2027 for the synthetic calendar acceptable to sponsors, or would they prefer relative weeks (W1–W18)? | Absolute 2027 dates (rules need real dates for working-day arithmetic) | Aryan — next sync |
| S5-Q6 | ~40 members as progress denominators: too many, too few, or irrelevant? | 40 | Sponsor item 1 |
| S5-Q7 | Should the fixture include one WAIVED gate or REJECTED dependency in the golden set (currently only in the invalid set)? | No — keep golden set free of governance exceptions beyond EC-10/12 | Team at Gate 5 |

---

## 19. Gate 5 checklist

Gate 5 (Phase Brief): *the universe specification must be reviewable without reading raw JSON; a sponsor or teammate should be able to understand what the synthetic launch represents and which assumptions matter.*

| # | Check | Evidence | Status |
|---|---|---|---|
| G5.1 | The launch is explained in one paragraph a sponsor can read (§1.1) with no product attributes, prices, quantities or assets | §1.1; V-LS-02 | ☐ Team read-through |
| G5.2 | Every entity has a target count with a stated trade-off; hand-authored total ≈640 is confirmed authorable by the team in the Stage 6 window | §2 | ☐ Team |
| G5.3 | Ten-team topology with unequal sizes, one different working week, and an eight-team fallback expressed as rows | §4 | ☐ |
| G5.4 | Phases, gates, approvers, feeders and criteria are consistent with `04_…`/`05_…`; every gate has ≥1 feeder and 2 criteria | §3, §5 | ☐ Confirmed by author |
| G5.5 | 40 commitments: every row has owner, phase, window, effort, state; children only under C-25; C-33 split and C-34 addition are labelled as this stage's decisions | §0, §9.2 | ☐ |
| G5.6 | 41 dependencies form a DAG on schedule-bearing edges; parallel, converging, shared-handoff and multi-consumer properties are named with records | §10 | ☐ Confirmed by author (hand check); Stage 6 re-runs V-DEP-06 |
| G5.7 | Resource, skill, availability and assignment plans satisfy V-RS, V-AV, V-ASG by construction (except in the invalid set) | §7, §8 | ☐ Stage 6 verifies |
| G5.8 | Eleven requirements, each with a responsible team that owns ≥1 satisfying commitment (V-RQ-01) | §9.1 | ☐ Confirmed by author |
| G5.9 | Target date, hard stop (privileged), buffer policy and QA ratio are constraints with provenance separated into *concept* (sponsor) and *value* (assumption) | §11 | ☐ |
| G5.10 | Six impediments, ≈45 approvals and 47 progress updates cover every kind/outcome/reason/unit the enumerations define, except those listed as deliberately absent | §12 | ☐ |
| G5.11 | Twenty named golden edge conditions each map to a sponsor pain point or Stage 7 check and to specific records | §13 | ☐ |
| G5.12 | Twenty-four invalid fixtures each violate exactly one named rule, with one control case | §14 | ☐ |
| G5.13 | Reference data lists are complete; prohibited-terms list exists outside the package | §15.1 | ☐ Workstream owner creates the list |
| G5.14 | Generation parameters are deterministic with a fixed seed; rule-generated rows are limited to provenance and history, never content | §15.2–15.3 | ☐ |
| G5.15 | Every non-name, non-structural value in this file traces to an ASM in `13_…`; the field→assumption map covers every ASSUMED-class field in `10_…` | `13_…` §3 | ☐ Confirmed by author |
| G5.16 | No statement of statistical similarity to Grainger data; no Grainger team, person, system, date or metric; every "Grainger" mention is a disclaimer | text check | ☐ Confirmed by author |
| G5.17 | Sponsor-validation checklist covers the Phase Brief's twelve items and names fixture elements, not abstractions | §16 | ☐ |
| G5.18 | Scorecard dimensions are measurable and each has a rule or review method | §17 | ☐ |
| G5.19 | S5-Q1–Q7 are recorded; S5-Q3 and S5-Q4 are resolved (they change rule text in `11_…`) before Stage 6 authors rows | §18 | ☐ Team at Gate 5 |
| G5.20 | **Gate 1, 2, 3 and 4 outcomes are written to `00_phase_scope_and_decisions.md` before Gate 5 is recorded** | `00_…` | ☐ **Blocking — not waivable** |
| G5.21 | Gate 5 outcome recorded with final counts, the snapshot convention, and answers or defaults for S5-Q1–Q7 | `00_…` | ☐ After review |

**Stop.** Stage 6 (golden baseline dataset) starts only after G5.1–G5.21 are checked, G5.20 satisfied rather than waived, and S5-Q3/S5-Q4 resolved so that the rules the dataset will be validated against are fixed before a single row is authored.

---

## 20. Session handoff

- **Completed:** universe specification (this file) and assumption register (`13_…`): narrative and scope; counts for all 36 entities; calendar, phases, gates, approvers; ten-team topology and fallback; users and 30 role assignments; 42-resource profile, 21 skills, 11 availability periods, 58-assignment plan; 11 requirements; 40-commitment inventory with snapshot states; 41-edge dependency topology with handoffs; constraints and buffer; 6 impediments, ≈45 approvals, 47 updates; 20 golden edge conditions; 24 invalid fixtures; reference data; deterministic generation parameters with seed 20270111; sponsor-validation checklist; scorecard; S5-Q1–Q7; Gate 5 checklist.
- **Decisions taken here (TEAM PROPOSAL):** C-33 split; C-34 added; mid-flight snapshot 5 Mar 2027; 2027 calendar; T9 SUN_THU; dependency confirmation as history not approval (pending S5-Q3); no VALIDATION_RECORD rows at baseline.
- **Changed in the record:** two new files. `00_phase_scope_and_decisions.md` still lacks Gate 1–4 records.
- **Not created:** rows, CSV, JSON, code, generators, what-if events, derived status, AI text.
