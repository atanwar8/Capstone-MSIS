# Glossary

The words and identifiers used across Ripple's code, data and records, each
with the file that defines it. Several letters are reused for different things
(P, S, D, F, C); the tables say which is which. Domain terms of the data model
are defined fully in
`ripple-data-foundation-v0.3/docs/foundation/06_domain_glossary.md`.

## Decision and record identifiers

| ID | Meaning | Defined in |
|---|---|---|
| **D01–D12** | The golden rules for data, backend and integration (two digits), approved 28 Sep 2026 | `docs/backend-w4-w5/decisions.md` |
| **D1–D4** | UI direction decisions of 15 Sep 2026 (one digit): D1 dark theme final, D2 fourteen functional teams, D3 keep the side sheet, D4 the AI-generated spec is not authoritative | `docs/ui-review/DECISIONS.md` |
| **S1–S4** | Scope of the improvement rounds, 15 Sep 2026: S1 frozen list, S2 touchable list, S3 structure is asked per case, S4 judging is live | `docs/ui-review/DECISIONS.md` |
| **R-01…R-29** | Defects found by the 15 Sep design-language review, each with an agreed fix; a fix list, never improvement candidates | `docs/ui-review/21_ui_design_language_review_15Sep2026.md` |
| **h01…h53** | UI hypotheses tested in A/B rounds (`ab/r<round>-h<id>`); h34–h53 are rounds 6–7 | `docs/ui-review/backlog.md`, `rounds/`, `DECISIONS.md` |
| **r1…r7**, **(R6)** | A/B round numbers; `(R<n>)` ends a hypothesis commit message | `docs/ui-review/rounds/` |
| **P1–P20** (proposals) | The twenty wireframe proposals of 17 Sep 2026 (for example P4 launch guardrail, P19 plan roll-up, P20 notifications) | `docs/ui-review/22_wireframe_proposals_evaluation_17Sep2026.md` |
| **S1, S2 …** (screens) | Screens of the 16 Sep deck, used as locations in the proposals document (not the scope decisions above) | `docs/ui-review/22_…`, `docs/ui-review/deck-status/` |
| **s1–s7** (slices) | Build slices of the wireframe build, screenshots in `docs/ui-review/build/s<n>/` (s7 is the backend connection) | `docs/ui-review/build/` |
| **c6-01…c6-12** | Changes of slice 6, the correction pass after the 18 Sep sync | `docs/ui-review/build/s6/PLAN.md` |
| **DP-1…DP-4** | Data proposals of the 17 Sep wireframe build; closed as superseded on 28 Sep | `docs/ui-review/DECISIONS.md` |
| **Q1–Q11** | Backend details asked and answered during the build | `docs/backend-w4-w5/decisions.md` |
| **U1–U10** | Screen changes needed to connect the frontend to the backend (Stage 3), accepted 28 Sep | `docs/backend-w4-w5/decisions.md` |
| **F1, F2** | Findings for the data workstream (F1 Reliability windows, F2 charter and RAID wording) | `docs/backend-w4-w5/decisions.md` |
| **A–G** | The W4–W5 follow-ups of 29 Sep (A launch budget, B What-if explanation, C assumptions list, D cost lines, E cutover dependencies, F charter and RAID, G file import) | `docs/backend-w4-w5/decisions.md` |
| **W4, W5** | The sponsor syncs of 18 and 25 Sep 2026 (week 4 and week 5); `W5 14:51` is a transcript timestamp | `docs/backend-w4-w5/requirements.md` |
| **I-09, I-13 …** | Invariants of the data foundation (I-09 the hard stop is privileged; I-13 status is computed, never stored) | `ripple-data-foundation-v0.3/docs/foundation/07_conceptual_data_model.md` (invariants table) |
| **AM-01…AM-34** | Amendments to the data package; AM-26…AM-34 produce PKG-0003 | `ripple-data-foundation-v0.3/CHANGELOG.md`, the upgrade scripts |
| **V-…**, **EC-…**, **A-…** | Checks of the two verifiers: `V-DEP-07` (validator rules, `verify_baseline.py`), `EC-19` (edge conditions) and `A-05` (acting-role checks), both in `verify_semantics.py` | `ripple-data-foundation-v0.3/verification/` |

## People and roles

| Term | Meaning |
|---|---|
| **P1, P2, P3** (personas) | The three views: P1 Program Manager, P2 Team Manager, P3 Leadership Consumer (`02_role_based_proto_personas.md`). A persona is what someone sees; a **role** is what they may do, and one person can hold several |
| Roles | `PROGRAM_MANAGER`, `PORTFOLIO_MANAGER`, `PROJECT_MANAGER`, `TEAM_MANAGER`, `LEADERSHIP`, `GATE_APPROVER`, `REVIEWER`, `LAUNCH_SCOPE_OWNER`, `CUTOVER_LEAD` (the role codes in the data), each scoped to a team, project or gate (`backend/app/services/rights.py`) |
| Privileged | Program manager, portfolio manager, leadership: the only roles that receive budget, cost, rates, buffer and hard stop (D06) |
| Actor | The acting user of a request, named by the `X-Ripple-Actor` header; the synthetic demo's persona switcher, not authentication |
| Demo personas | `USR-001` Maya (program manager, P1), `USR-002` Daniel (leadership, P3), `USR-011` Priya (Product Category manager, P2), `USR-016` Rahul (Search and Merchandising manager, P2), `USR-017` Grace (Experience and Platform), `USR-019` Amara (Reliability); `/api/personas` lists all |

## Data identifiers

| Prefix | Record | Example |
|---|---|---|
| `PKG-` | Data package (PKG-0001 → PKG-0002 → PKG-0003) | PKG-0003 |
| `LI-` / `PRJ-` | The launch / a project created in the app or seeded | LI-0001 the launch, PRJ-0002 the Search refresh |
| `PRG-`, `LS-` | Program, launch scope | PRG-0001 |
| `PH-` | Phase, planning label L0–L9 | PH-08 = L8 Launch / cutover |
| `MS-` | Milestone (gate); labels G0, G1, G2A, G2B, G2C, G3A, G3B, G4, G5, MLIVE (go-live), G6 | MS-G4 = G4 Release readiness |
| `CMT-` | Commitment, called a **deliverable** on screen; planning label `C-01`…`C-34`, children `C-25.1`… | CMT-0026 = C-26 Cutover executed |
| `DLV-` | A deliverable of an app-created or seeded project | DLV-0010 |
| `TM-` | Team, T1–T14 (`TM-01`…`TM-14`); the screens use a short `slug` (`search`) | TM-06 Search |
| `USR-` / `RS-` | User (can log in) / person or resource (`RS-CU…` the contract capacity unit) | USR-016, RS-0019 |
| `RA-` | Role assignment | RA-0006 |
| `DEP-`, `HO-`, `CC-`, `CM-`/`DM-` | Dependency, handoff (interface contract), commitment consumer, deliverable-to-milestone link | DEP-0042 C-27 → C-26 |
| `AC-`, `RQ-`, `RQC-` | Acceptance criterion, product readiness requirement, requirement link | AC-0032 |
| `ASG-`, `AV-`, `RSK-`/`PSK-` | Assignment, availability period, skill | AV-0001 |
| `PU-`, `IMP-`, `APR-`, `CN-` | Progress update (check-in), impediment (blocker or risk), approval, constraint (target, hard stop, buffer) | CN-0003 buffer policy |
| `SRC-`, `ASM-`, `RSR-`, `RAS-`, `SH-` | Source, assumption, record-source link, record-assumption link, status history | ASM-0040 |
| `SRC-A…`, `ASM-A…` | Backend reference sources and the keyed assumptions the calculations read (`seeds/backend_reference.json`) | ASM-A05 ramp-up curve |
| `RP-`, `ALC-` | Resource plan, allocation (a person's weekly hours on a plan) | RP-0001 |
| `SCN-`, `NTF-`, `LOG-`, `CI-`, `RC-` | Scenario, notification, change-log row, cost line, rate card | CI-0001 |

## Domain words used on screen and in code

| Word | Meaning |
|---|---|
| Deliverable / commitment | One team's committed piece of work, one level above tasks and tickets (the unit Ripple plans) |
| Gate / checkpoint / milestone | A decision point that waits for the deliverables that feed it; signed by its approvers |
| Dependency | A finish-to-start link between deliverables; *schedule-bearing* ones move dates, *informational* ones do not |
| Handoff / interface contract | The agreed hand-over on a dependency between two teams, versioned (D08) |
| Check-in | A team manager's weekly update: progress, forecast date, reason, blockers |
| Resource plan / allocation | A team's staffing for a project: named people with weekly hours and dates (D02) |
| Capacity | 40 hours a week is 100 %; over capacity is flagged, never refused |
| Ramp-up / familiarity | A person new to a project contributes 50, 75, 90 and then 100 % of their hours by working week; a familiar person 100 % (D04) |
| What-if / scenario | A proposed change previewed against the schedule, cost and capacity before anyone applies it (D07) |
| Target date / buffer / hard stop | The launch target; the planned buffer after it; the internal last possible date (privileged) |
| Health | on plan, at risk, blocked, done, cancelled: computed from data with a reason (D09, I-13) |
| Attention item | Something that needs a manager: a blocker, an escalation, a disputed contract, a gate at risk |
| Workspace | Everything one person's screens load in one response, redacted for that person (`GET /api/workspace`) |
| Connected / LIVE mode, offline build | The app running against the backend (`M.LIVE`), or on bundled JSON (`VITE_RIPPLE_API=off`) |
| Snapshot date | The synthetic "today" of the data: Friday 5 Mar 2027 |
| Synthetic marker | The "Synthetic demo data" label that must show on every screen at every width |
