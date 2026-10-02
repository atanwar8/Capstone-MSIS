# 13_ASSUMPTION_REGISTER — Ripple Data Foundation, Stage 5

**Document:** `13_assumption_register.md` · **Version:** v0.1, with PKG-0003 rows ASM-0035 to ASM-0038 added 28 September 2026 ASM-0039 on 29 September 2026 and ASM-0040 on 30 September 2026 · **Issued:** 9 September 2026
**Approval state:** TEAM DRAFT for Gate 5 review. **Not sponsor-approved.** Every entry is in state **STATED**; none has a VALIDATION_RECORD. This register is the authoring source for the ASSUMPTION rows (E31) of the golden baseline; IDs below become `assumption_id` values unchanged.
**Companion:** `12_synthetic_universe_specification.md`.

Categories: ASSUMPTION_CATEGORY from `09_…` §5.1. Basis: the SOURCE_REFERENCE the assumption will cite (sponsor locators are *motivation*, never values — P-03). Priority: H = changes the fixture's shape if wrong; M = changes values; L = cosmetic.

---

## 1. Register

| ID | Cat. | Statement | Rationale | Basis (SRC) | Supports | Impact if wrong | Pri. |
|---|---|---|---|---|---|---|---|
| ASM-0001 | GOVERNANCE | The synthetic launch calendar is placed in Jan–May 2027, disjoint from the capstone's own autumn-2026 plan | Prevents conflating the fixture with the engagement's dates (`04_…` §6.4) | TEAM_DESIGN_CHOICE | all dates | Cosmetic; shift all dates by a constant | L |
| ASM-0002 | SCOPE | The family is a generic MRO fastener family with no regulated-product complexity beyond one flagged member group | Needs data, content, price, availability and search work without importing hazardous-goods rules that would expand T10's scope | TEAM_DESIGN_CHOICE; EXTERNAL_RESEARCH X-09 (attribute layering is generic) | LAUNCH_SCOPE.family_*; RQ-01–RQ-06 conditions | If sponsors want a regulated family, T10 gains commitments and G4 gains a compliance criterion | M |
| ASM-0003 | SCOPE | The family has ~40 orderable members; the number is used only as a progress denominator | Gives "N of M" updates a plausible M without modeling members | Pt2 24:00 (shape only); TEAM_DESIGN_CHOICE | PU.measure_total on C-04, C-07, C-08 | Denominators change; nothing structural | L |
| ASM-0004 | SCOPE | One member group carries a regulated-content flag stated in RQ-02's acceptance condition | Gives C-33b and IMP-05 a reason to exist | TEAM_DESIGN_CHOICE; S2-Q4 open | RQ-02, C-33b, IMP-05 | Remove C-33b; RQ-10 loses one commitment | M |
| ASM-0005 | GOVERNANCE | The golden baseline is a mid-flight snapshot as of Fri 5 Mar 2027 17:00Z (week 8) | A plan-only baseline has nothing for Stage 7 or sponsors to test; plan-only is derivable | Phase Brief Stage 5 "blockers, risks … to avoid uniform plan"; TEAM_DESIGN_CHOICE | all state_code, PU, IMP, APR rows | Move the snapshot; regenerate states by rule | M |
| ASM-0006 | GOVERNANCE | Sponsor validators are represented by one reserved user (USR-003) holding a LEADERSHIP role assignment that makes no approvals | Lets Stage 8 record VALIDATION_RECORDs without naming sponsors or adding a role | P-09; V-VR-02 | USR-003, RA | If sponsors prefer a distinct REVIEWER role, PROJECT_ROLE gains one closed code (gate decision) | L |
| ASM-0007 | DURATION | No public holidays fall inside the launch window | Keeps every window a whole number of working weeks; simplification | TEAM_DESIGN_CHOICE | PH, CMT windows | Add 1–2 holiday days; windows shift by ≤2 days | L |
| ASM-0008 | DURATION | Phase lengths: L0 1 wk, L1 2, L2 4, L3 6, L4 4, L5 3, L6 6, L7 4, L8 1, L9 2 | Readiness phases sized so data (4) < content (6, including a week of approvals after the package) reflecting per-member content effort; QA 4 = longest build (ASM-0021); L9 short per Phase Brief "only if needed" | Pt2 18:04 (dev/QA/prod framing, buffer); EXTERNAL_RESEARCH X-04 (stage-gate); TEAM_DESIGN_CHOICE | PH.planned_start/end; MS.planned_date | Any change re-dates downstream phases; the DAG is unaffected | H |
| ASM-0009 | DEPENDENCY | L2, L3, L4 run in parallel from 1 Feb; L6 starts 8 Feb (contracts first); L5 starts 1 Mar after G2a | Different owners can proceed concurrently once requirements exist; search needs indexed attributes first | EXTERNAL_RESEARCH X-16, X-18, X-19; `04_…` §2 | PH windows; D09–D11, D24 | Serialising L2→L3→L4 lengthens the launch by ~8 weeks and removes the parallel-path fixture | H |
| ASM-0010 | GOVERNANCE | P3 (LEADERSHIP) is not a stored GATE_APPROVER for G5; the "Agree if hard stop is live" right is exercised through REBASELINE/ESCALATION approvals | Avoids inventing a leadership sign-off step sponsors did not describe | Stage 1 §2 (INFERENCE rows); TEAM_DESIGN_CHOICE | RA for G5 | Add one GATE_APPROVER row for USR-002 | L |
| ASM-0011 | CAPACITY | **SUPERSEDED by ASM-0035 (PKG-0003).** Team sizes 3–8, all seniority mixes different, T7 largest | Non-uniform data (Phase Brief); engineering-shaped team absorbs the engineering-manager sponsor's 6–10 service teams | Pt2 37:07 (T7 breadth); Sep 4 minutes (non-uniform); TEAM_DESIGN_CHOICE | RESOURCE rows | Resize teams; assignments re-authored | M |
| ASM-0012 | CAPACITY | T9 works SUN_THU | Exercises per-team calendars without a calendar entity | TEAM_DESIGN_CHOICE; S4-Q5 | TM-09.working_week_pattern_code; V-ASG-03 on T9 | Set MON_FRI; the calendar variation fixture is lost | L |
| ASM-0013 | CAPACITY | Seniority has four bands JUNIOR / MID / SENIOR / LEAD | Sponsors said seniority drives duration but gave no bands | Pt2 32:56 (concept); TEAM_DESIGN_CHOICE (bands) | RESOURCE.seniority_code | Re-map to sponsor bands; closed-list change = gate decision | M |
| ASM-0014 | CAPACITY | A capacity unit (RS-CU-01, "2-FTE contract copy pool") is modeled with base capacity 1.000 and effort interpreted as pool-days | Keeps fractions in [0,1] while representing a pool | `06_…` Resource definition; V-RS-02 | RS-CU-01; ASG on C-07 | If pools must carry >1.0 capacity, V-RS-02's range changes (rule change) | M |
| ASM-0015 | CAPACITY | Four resources are part-time at base capacity 0.500 | Variation; tests compounding with availability | TEAM_DESIGN_CHOICE | RESOURCE.base_capacity_fraction (4 rows) | Set 1.000 | L |
| ASM-0016 | CAPACITY | Skill levels follow seniority for the team's primary skill; ~30 % hold FAMILY_F_DOMAIN_FAMILIARITY; managers hold three skills | Gives later phases the "familiarity" attribute without inventing an HR framework | Pt2 32:56 ("knowledge of the domain"); Phase Brief Stage 8 item 9 | RESOURCE_SKILL.level_code | Re-level; nothing in v1 consumes it | L |
| ASM-0017 | CAPACITY | **SUPERSEDED by ASM-0036 (PKG-0003).** Assignment fractions come from {0.25, 0.5, 0.75, 1.0}; each accepted commitment has 1–3 assignments inside its window; own-team only | Coarse fractions are authorable and reviewable; I-15 default | Pt2 3:59 (team decides staffing); S3-Q5 default | ASSIGNMENT rows | Finer fractions or loaned resources change rows, and I-15 if loans are allowed | M |
| ASM-0018 | CAPACITY | Standard day = 8.00 hours for every team | Single unit behind fractions | TEAM_DESIGN_CHOICE | TEAM.standard_day_hours | Cosmetic | L |
| ASM-0019 | CAPACITY | Eleven availability periods as listed in `12_…` §8, including one full PTO for a T7 senior during C-19 | The sponsor's canonical event, plus variation across reasons | **Pt2 29:25** (event shape); TEAM_DESIGN_CHOICE (dates) | AVAILABILITY_PERIOD rows; EC-04 | Re-date; the substitution fixture must survive in some form | M |
| ASM-0020 | DURATION | Effort is expressed in PERSON_WEEK = Σ assignment fractions × window weeks, rounded to 0.5 | Makes effort consistent with staffing by construction | H-1 "expected LOE" (Pt2 3:59); S4-Q4 | COMMITMENT.planned_effort_* | Drop the field (S4-Q4) or re-derive | L |
| ASM-0021 | DURATION | QA window = 1.0 × the longest build window it validates (C-25: 4 weeks vs C-21 4 weeks; C-19 is 3); the constraint ratio is 1.000 | Sponsors stated "QA never shorter than dev" without a multiplier; 1.0 sits exactly on the rule boundary so the rule is exercised. (The 1.2× figure in `08_…` R33 was an illustrative example, not a decision.) | **Pt2 18:04** (rule); TEAM_DESIGN_CHOICE (ratio) | C-25 window; CN-04.numeric_value; V-CMT-07 | If sponsors give a multiplier, L7 lengthens and L8/L9 shift | H |
| ASM-0022 | DEPENDENCY | **SUPERSEDED by ASM-0039 (PKG-0003, AM-32).** All dependencies are FINISH_TO_START with lag 0; five are informational (non-schedule-bearing); cutover sequencing (C-27→C-26→C-31/C-28) and same-gate pairs (C-01/C-02, C-25/C-27) are expressed through milestone feeding, not dependencies | Keeps the register to cross-team handoffs a P1 would actually track; every lag would need its own justification | `06_…` Dependency (FS default); TEAM_DESIGN_CHOICE; S5-Q2 | DEPENDENCY.type_code, lag_days; absence of D-rows for cutover | Add 3 dependencies; add lags where sponsors name them | M |
| ASM-0023 | EXTERNAL_INPUT | Inbound supply for the go-live stock position and supplier-sourced descriptive data arrive outside the modeled network on dates the fixture only assumes (supply: 29 Mar; data: 3 Mar) | Vendors excluded from the network; the only honest representation is an assumption with a date | **Pt2 14:29** (vendors out); EXTERNAL_RESEARCH X-10 (descriptive data supplier-sourced); S2-Q9 | IMP-02 (external_cause); C-05 PU reason EXTERNAL_INPUT_LATE; C-14 | If sponsors want suppliers modeled, a new entity is required (scope change) | H |
| ASM-0024 | DURATION | Communicated target date = Fri 23 Apr 2027 (15 weeks after start) | Sum of ASM-0008 phases to M-Live | 4 Sep transcript (concept of target date; unconfirmed); TEAM_DESIGN_CHOICE (date) | CN-01.date_value; MS M-Live.planned_date | Re-date | M |
| ASM-0025 | DURATION | Internal hard stop = 15 working days after the target date (Fri 14 May 2027), set by LEADERSHIP, PRIVILEGED | Sponsors described the two-date practice, not the gap | 4 Sep transcript (concept; unconfirmed); Q3, Q4 open; TEAM_DESIGN_CHOICE (gap) | CN-02; V-CN-03; S2 visibility | Gap changes; visibility answer changes a row value | H |
| ASM-0026 | DURATION | Buffer policy 10 %, plus explicit buffers: 3 working days G4→G5, 15 working days target→hard stop, L9 ends a week before hard stop, C-20 ends a week before G3b | "Buffer in the middle" was stated; the amount was not | **Pt2 18:04** (concept); TEAM_DESIGN_CHOICE (values) | CN-03; PH/CMT windows | Re-size buffers | M |
| ASM-0027 | GOVERNANCE | Dependency confirmation by P1 is recorded as the CONFIRMED transition in STATUS_HISTORY under the PROGRAM_MANAGER role assignment, not as an APPROVAL row per dependency | 41 approval rows with identical content would bloat the register without decision content | Stage 1 §2 "confirm dependency" (INFERENCE); TEAM_DESIGN_CHOICE; S5-Q3 | absence of DEPENDENCY_CONFIRMATION approvals; V-DEP-07 text | Add 41 APPROVAL rows; rule text unchanged | L |
| ASM-0028 | GOVERNANCE | Progress-update reason codes and units are authored so every code except SCOPE_GREW appears at least once | Coverage for Stage 7; SCOPE_GREW omitted because no scope growth is in the narrative | Pt2 24:00, 39:53 (shape); S4-Q2 | PROGRESS_UPDATE rows | Cosmetic | L |
| ASM-0029 | DURATION | Commitment windows were authored as nominal weeks × seniority factor of the lead assignee (LEAD/SENIOR 1.0, MID 1.15, JUNIOR 1.3), rounded up — an *authoring heuristic*, not a Ripple computation | Sponsors said duration is a function of seniority and domain knowledge; the factor makes that visible and challengeable | **Pt2 32:56** (concept); TEAM_DESIGN_CHOICE (factors) | COMMITMENT.planned_start/end | Re-author windows; the factor is the first candidate for sponsor correction | H |
| ASM-0030 | GOVERNANCE | ≈640 hand-authored rows is an acceptable initialisation burden for a program manager starting a new Ripple project, given that ≈360 of them are reference/role/skill rows reusable across launches | Stage 8 item 11 asks exactly this | Aug 28 minutes §5 (modular; load own teams); TEAM_DESIGN_CHOICE | package size | If too heavy, later phases need import or templating — not a model change | M |
| ASM-0031 | DURATION | C-05 slips two weeks (planned end 26 Feb, forecast 10 Mar) because two of nine attribute groups await supplier data; this single slip is the fixture's primary "late predecessor" | One concrete, explainable slip beats several vague ones | ASM-0023; Pt2 24:00 (shape); TEAM_DESIGN_CHOICE | C-05 PU series; IMP-01; G2a OPEN | Change which commitment slips; EC-03/EC-16 must survive | M |
| ASM-0032 | DATA_AVAILABILITY | Progress denominators: 9 attribute groups (C-05), 40 members (C-04, C-07, C-08), 3 services (C-20), rules 6/12/8 (C-10/C-16/C-18), 14 checklist items (C-15), percent for engineering builds | Units that a team manager would actually count | Pt2 24:00 ("15 of 20"); TEAM_DESIGN_CHOICE | PU.measure_total / unit | Cosmetic | L |
| ASM-0033 | GOVERNANCE | Users are managers and the program function only; no engineer-level users; non-manager resources have no USER | Team Grainger's delegated access decision, defended in Stage 1 §7 | Pt2 30:22 (delegated); Pt2 29:25 (manager as entry actor) | USER rows; RESOURCE.user_id nulls | Add users; no model change | M |
| ASM-0034 | GOVERNANCE | Gate criteria are two generic readiness statements per gate (`12_…` §3.2) rather than checklists | Keeps gates above checklist level (X-08 dissent) while satisfying V-MS-08 | EXTERNAL_RESEARCH X-06/X-07 vs X-08; TEAM_DESIGN_CHOICE | ACCEPTANCE_CRITERION rows on milestones | Add criteria; nothing structural | L |
| ASM-0035 | CAPACITY | Fourteen functional teams (T1–T14): the four broadest v0.2 teams are each split into two sibling teams that share one manager; teams of 1–5 people; the content team holds the contract capacity unit. Supersedes ASM-0011 | D05 as amended on 28 Sep 2026 makes the fourteen teams the application shows the data's own teams; membership and ownership follow the application's split, so visible membership is unchanged | SRC-0027 (TEAM_DECISION); W4 23:16, SPONSOR-A (SRC-0030, shape only) | TEAM rows; RESOURCE.team_id; COMMITMENT.owner_team_id; `05_…` §9 | Re-split membership or ownership; per-team capacity and resource plans change | M |
| ASM-0036 | CAPACITY | Assignment fractions from {0.25, 0.5, 0.75, 1.0}, 1–3 per accepted commitment; a person may be assigned to a commitment of their own team or of a sibling team under the same manager; a person's project allocation stays with their own team's resource plan. Supersedes ASM-0017 | After the split 15 of 68 assignments reach a sibling team: a manager of two teams staffs across both | SRC-0027 (TEAM_DECISION) | ASSIGNMENT fields; V-ASG-01 as amended (AM-26) | Move people or ownership instead, or make sibling staffing a loan with its own approval | M |
| ASM-0037 | GOVERNANCE | The schedule buffer policy (CN-0003) is PRIVILEGED: readable by the program manager, a portfolio manager and leadership only | Teams must not see buffer periods because teams will then consume them; the application already restricted it (backend rules D06, D10) | W4 28:44–30:30, SPONSOR-B (SRC-0028); SRC-0027 | CN-0003.visibility_code | Visibility returns to ALL; team managers see the buffer | M |
| ASM-0038 | DEPENDENCY | Where a v0.2 consuming team was split, the consuming half is the one owning the dependent successor work; outputs every team consumes reach every other team; the remaining consumer links follow the output's use (AM-26 table) | Keeps each consumer link naming the team that needs the output instead of copying every link to both halves | SRC-0027 (TEAM_DECISION) | COMMITMENT_CONSUMER.consumer_team_id (22 links) | Consumer links and their acknowledgements are re-pointed | L |
| ASM-0039 | DEPENDENCY | **SUPERSEDED by ASM-0040 (PKG-0003, AM-34).** All dependencies are FINISH_TO_START with lag 0; five are informational (non-schedule-bearing); the cutover sequence (C-27→C-26→C-31/C-28) is three schedule-bearing dependencies (AM-32); the same-gate pairs (C-01/C-02, C-25/C-27) stay expressed through milestone feeding. Supersedes ASM-0022 | A slip upstream of the cutover must be able to reach the launch forecast in the what-if (differential analysis, W4 21:48, SPONSOR-A) | SRC-0032 (TEAM_DECISION, decision E, 29 Sep 2026) | DEPENDENCY rows DEP-0042 to DEP-0044 | Remove the three edges; slips again reach the gates but never the launch forecast | M |
| ASM-0040 | DEPENDENCY | All dependencies are FINISH_TO_START with lag 0; five are informational (non-schedule-bearing); the cutover sequence (C-27→C-26→C-31/C-28, AM-32) and the five test exits into the cutover (C-25.1–C-25.5→C-26, AM-34) are schedule-bearing dependencies; the same-gate pairs (C-01/C-02, C-25/C-27) stay expressed through milestone feeding. Supersedes ASM-0039 | The cutover waits for every test exit, so a late test exit reaches the launch forecast in the what-if, as a late cutover plan does | SRC-0032 (decision E, 29 Sep 2026), SRC-0033 (TEAM_DECISION, 30 Sep 2026) | DEPENDENCY rows DEP-0045 to DEP-0049 | Remove the five test-exit edges; a late test exit again moves gate G4 but never the launch forecast | M |

Priority counts: H 6 (ASM-0008, 0009, 0021, 0023, 0025, 0029), M 14, L 14. The six H items are the first page of the Stage 8 packet.

---

## 2. Supersession and validation protocol

- An assumption is never edited in place. A changed belief is a new ASM-00xx with `supersedes_assumption_id` set; the old row moves to SUPERSEDED (V-ASM-02) and keeps its history.
- Sponsor answers are recorded as VALIDATION_RECORD rows (verdict VALIDATED / REJECTED / QUALIFIED, note verbatim where possible) under USR-003's LEADERSHIP role assignment (ASM-0006). Only the latest record determines the displayed state (V-VR-04).
- A REJECTED H-priority assumption reopens the Gate it belongs to: ASM-0008/0009/0021/0025 → Gate 5 (re-date); ASM-0023 → Gate 3 (possible new entity); ASM-0029 → Gate 5 (re-author windows).

---

## 3. Field → assumption map (every ASSUMED-class field in `10_…`)

Used by generation rule R-PROV to create RECORD_ASSUMPTION rows where the author did not link one by hand.

| Entity.field | Default ASM | Field-level overrides authored by hand |
|---|---|---|
| PHASE.planned_start / planned_end | ASM-0008 | L2–L4 starts → ASM-0009 |
| MILESTONE.planned_date | ASM-0008 | M-Live → ASM-0024; G5 → ASM-0026 |
| TEAM.working_week_pattern_code | ASM-0012 (T9) / ASM-0018 (others — pattern MON_FRI is the default and needs no link; only CUSTOM requires one by V-TM-01) | — |
| TEAM.standard_day_hours | ASM-0018 | — |
| RESOURCE.seniority_code | ASM-0013 | — |
| RESOURCE.base_capacity_fraction | ASM-0015 (0.500 rows); ASM-0014 (RS-CU-01) | 1.000 rows need no link (default) — Stage 6 decides whether to link anyway for uniformity (S6 question) |
| RESOURCE_SKILL.level_code | ASM-0016 | — |
| AVAILABILITY_PERIOD.effective_from/to, availability_fraction | ASM-0019 | AV-01 → also ASM-0019 with note "sponsor canonical event" |
| COMMITMENT.planned_start / planned_end | ASM-0029 | C-05 → ASM-0031; C-25 and children → ASM-0021; C-14 → ASM-0023 |
| COMMITMENT.planned_effort_value / unit | ASM-0020 | — |
| DEPENDENCY.lag_days | ASM-0022 | — |
| ASSIGNMENT.effective_from/to, effort_fraction | ASM-0017 | EC-04 rows → ASM-0019 |
| CONSTRAINT.date_value | CN-01 → ASM-0024; CN-02 → ASM-0025 | — |
| CONSTRAINT.numeric_value / unit | CN-03 → ASM-0026; CN-04 → ASM-0021 | — |
| PROGRESS_UPDATE.measure_total (ENTERED, but denominators are assumed) | ASM-0032 | C-05 → ASM-0003 |
| IMPEDIMENT.likelihood_code / impact_code | null in v1 — no link (V-IMP-08) | — |

Every ASSUMED-class field in `10_…` §2 appears above; no field is left without a default assumption (G5.15).

---

## 4. Assumptions deliberately **not** made

| Topic | Why no assumption |
|---|---|
| Statistical distributions of durations, slips or team sizes | No Grainger dataset exists; any distribution would be fiction dressed as data. Values are individually authored and individually traceable instead |
| Cost, budget, or headcount cost | Out of phase scope (Phase Brief §4 "full budget-management module") |
| Probability of gate failure | Would be a derived/AI concern; nothing in the baseline may carry it |
| What Grainger's real launch looks like | Never assumed; every sponsor citation is motivation for a *shape*, not a value |
