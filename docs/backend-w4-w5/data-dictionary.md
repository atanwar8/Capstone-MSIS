# Ripple database dictionary

Generated from `backend/app/models.py` by `python -m app.cli dictionary`. Do not edit by hand.

## app_settings

Small key/value settings the seed writes once: the business as-of date the demo computes against, and the epoch of the synthetic clock that stamps app writes just after the snapshot (see services/audit.py).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| key | VARCHAR(40) | PK | yes |  |
| value | TEXT |  | yes |  |

## assumptions

A stated, versioned assumption (rule D12). A new version supersedes the old one through `supersedes_id`; the old row is kept with state SUPERSEDED, so a scenario can always name the exact version its numbers used.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| assumption_id | VARCHAR(20) | PK | yes |  |
| statement | TEXT |  | yes |  |
| rationale | TEXT |  | no |  |
| category | VARCHAR(40) |  | yes |  |
| value | TEXT |  | no |  |
| unit | VARCHAR(40) |  | no |  |
| scope_type | VARCHAR(20) |  | yes |  |
| scope_id | VARCHAR(40) |  | no |  |
| key | VARCHAR(60) |  | no |  |
| state | VARCHAR(20) |  | yes |  |
| supersedes_id | VARCHAR(20) |  | no | assumptions.assumption_id |
| stated_by | VARCHAR(20) |  | no |  |
| stated_on | DATE |  | no |  |
| impact_if_wrong | TEXT |  | no |  |

## calendars

A working week. MON_FRI is the normal delivery calendar; SUN_THU is the reliability team's synthetic exception (ASM-0012).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| calendar_id | VARCHAR(20) | PK | yes |  |
| name | VARCHAR(80) |  | yes |  |
| working_weekdays | VARCHAR(20) |  | yes |  |

## change_log

Append-only record of every change (ERD CHANGE_LOG). The package's status history is imported here under the backend's table and column names, its original IDs and sources kept, and request_id naming the package; every app write adds rows in the same transaction as the change itself (D10, D07).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| log_id | VARCHAR(40) | PK | yes |  |
| table_name | VARCHAR(40) |  | yes |  |
| record_id | VARCHAR(40) |  | yes |  |
| field | VARCHAR(60) |  | no |  |
| old_value | TEXT |  | no |  |
| new_value | TEXT |  | no |  |
| changed_by | VARCHAR(20) |  | no |  |
| acting_role_assignment_id | VARCHAR(20) |  | no |  |
| changed_at | DATETIME |  | yes |  |
| source | VARCHAR(20) |  | yes |  |
| note | TEXT |  | no |  |
| request_id | VARCHAR(40) |  | no |  |

## enumerations

Every closed or open list of codes, with its label (package reference data).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| enumeration | VARCHAR(40) | PK | yes |  |
| code | VARCHAR(60) | PK | yes |  |
| label | VARCHAR(200) |  | yes |  |
| sort_order | INTEGER |  | yes |  |

## id_counters

Next number for each ID series the application issues (deterministic IDs).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| series | VARCHAR(20) | PK | yes |  |
| next_value | INTEGER |  | yes |  |

## import_runs

One seed or import: which package, its hash, row counts, warnings (D10).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| run_id | VARCHAR(40) | PK | yes |  |
| package_id | VARCHAR(20) |  | yes |  |
| source_sha256 | VARCHAR(64) |  | yes |  |
| overlay_sha256 | VARCHAR(64) |  | no |  |
| started_at | DATETIME |  | yes |  |
| report | JSON |  | yes |  |

## programs



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| program_id | VARCHAR(20) | PK | yes |  |
| name | TEXT |  | yes |  |
| state | VARCHAR(20) |  | yes |  |

## project_roles

Roles a person can hold (program manager, team manager, gate approver, ...).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| code | VARCHAR(40) | PK | yes |  |
| label | VARCHAR(120) |  | yes |  |
| persona_code | VARCHAR(4) |  | yes |  |
| scope_type | VARCHAR(20) |  | yes |  |
| description | TEXT |  | no |  |

## readiness_domains



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| code | VARCHAR(40) | PK | yes |  |
| label | VARCHAR(120) |  | yes |  |

## skills



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| skill_id | VARCHAR(20) | PK | yes |  |
| code | VARCHAR(60) | unique | yes |  |
| label | VARCHAR(120) |  | yes |  |

## source_references

Where a value or a design choice comes from (transcript locator, team decision, ...).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| source_ref_id | VARCHAR(20) | PK | yes |  |
| source_type | VARCHAR(40) |  | yes |  |
| title | TEXT |  | yes |  |
| locator | TEXT |  | no |  |
| source_date | DATE |  | no |  |
| authority_note | TEXT |  | no |  |
| note | TEXT |  | no |  |

## holidays

A company holiday. The six named on 25 Sep 2026 (W5, 8:40-9:14), with the approved observance rule stored as data so it can be edited per year: a Saturday holiday is observed Friday, a Sunday holiday Monday (D01).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| holiday_id | VARCHAR(30) | PK | yes |  |
| calendar_id | VARCHAR(20) |  | no | calendars.calendar_id |
| name | VARCHAR(80) |  | yes |  |
| holiday_date | DATE |  | yes |  |
| observed_date | DATE |  | yes |  |
| assumption_id | VARCHAR(20) |  | no | assumptions.assumption_id |

## projects

A project (ERD PROJECT; the package's launch initiative). Created as often as needed; a program manager runs many. `revision` increases on every change that a scenario could be computed against, so a stale scenario is refused (D07).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| project_id | VARCHAR(20) | PK | yes |  |
| program_id | VARCHAR(20) |  | no | programs.program_id |
| name | TEXT |  | yes |  |
| short_name | VARCHAR(80) |  | no |  |
| subtitle | VARCHAR(160) |  | no |  |
| kind | VARCHAR(30) |  | yes |  |
| description | TEXT |  | no |  |
| planning_label | VARCHAR(40) |  | no |  |
| state | VARCHAR(20) |  | yes |  |
| start_date | DATE |  | yes |  |
| target_date | DATE |  | yes |  |
| approved_budget_cents | INTEGER |  | no |  |
| created_by | VARCHAR(20) |  | no |  |
| created_at | DATETIME |  | no |  |
| revision | INTEGER |  | yes |  |
| snapshot_date | DATE |  | no |  |

## rate_cards

Synthetic hourly rate per level, versioned by effective dates (D03). Only privileged roles read or change it; team managers never see pay values.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| rate_card_id | VARCHAR(20) | PK | yes |  |
| level | VARCHAR(10) |  | yes |  |
| hourly_rate_cents | INTEGER |  | yes |  |
| currency | VARCHAR(3) |  | yes |  |
| effective_from | DATE |  | yes |  |
| effective_to | DATE |  | no |  |
| assumption_id | VARCHAR(20) |  | no | assumptions.assumption_id |

## record_assumptions



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| record_assumption_id | VARCHAR(20) | PK | yes |  |
| target_type | VARCHAR(40) |  | yes |  |
| target_id | VARCHAR(40) |  | yes |  |
| field_name | VARCHAR(60) |  | no |  |
| assumption_id | VARCHAR(20) |  | yes | assumptions.assumption_id |

## record_sources

Links any record (or one of its fields) to a source reference.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| record_source_id | VARCHAR(20) | PK | yes |  |
| target_type | VARCHAR(40) |  | yes |  |
| target_id | VARCHAR(40) |  | yes |  |
| field_name | VARCHAR(60) |  | no |  |
| source_ref_id | VARCHAR(20) |  | yes | source_references.source_ref_id |
| note | TEXT |  | no |  |

## teams



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| team_id | VARCHAR(10) | PK | yes |  |
| slug | VARCHAR(40) | unique | yes |  |
| name | VARCHAR(120) |  | yes |  |
| source_name | VARCHAR(120) |  | yes |  |
| planning_label | VARCHAR(10) |  | no |  |
| capability | TEXT |  | no |  |
| team_type | VARCHAR(20) |  | yes |  |
| calendar_id | VARCHAR(20) |  | yes | calendars.calendar_id |
| standard_day_hours | FLOAT |  | yes |  |
| icon | VARCHAR(40) |  | no |  |
| sort_order | INTEGER |  | yes |  |
| legacy_team_id | VARCHAR(10) |  | no |  |
| description | TEXT |  | no |  |
| created_by | VARCHAR(20) |  | no |  |
| created_at | DATETIME |  | no |  |

## cost_items

A non-labour forecast cost line: tools, licences, consultants, overhead (D03, W5 25:19). A consultant is either a cost line or a person with allocations, never both.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| cost_item_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| kind | VARCHAR(20) |  | yes |  |
| description | TEXT |  | yes |  |
| amount_cents | INTEGER |  | yes |  |
| planned_on | DATE |  | no |  |
| created_by | VARCHAR(20) |  | no |  |
| created_at | DATETIME |  | no |  |

Constraints: `ck_cost_amount` (amount_cents >= 0)

## launch_scopes



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| launch_scope_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| name | TEXT |  | yes |  |
| family_ref | VARCHAR(40) |  | yes |  |
| family_display_name | TEXT |  | yes |  |
| channel_ref | VARCHAR(40) |  | yes |  |
| state | VARCHAR(20) |  | yes |  |

## persons

One person: an engineer, a manager, or both (D05). Engineers have no login; managers and above do (18 Sep, 31:09-31:29). The contract capacity pool is a PERSON row of kind CAPACITY_POOL, clearly labelled, never a human (D05).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| person_id | VARCHAR(20) | PK | yes |  |
| name | VARCHAR(120) |  | yes |  |
| title | VARCHAR(160) |  | no |  |
| kind | VARCHAR(20) |  | yes |  |
| team_id | VARCHAR(10) |  | no | teams.team_id |
| level | VARCHAR(10) |  | no |  |
| base_capacity_fraction | FLOAT |  | yes |  |
| has_login | BOOLEAN |  | yes |  |
| resource_id | VARCHAR(20) | unique | no |  |
| user_id | VARCHAR(20) | unique | no |  |
| source_display_name | TEXT |  | no |  |
| active | BOOLEAN |  | yes |  |
| created_by | VARCHAR(20) |  | no |  |
| created_at | DATETIME |  | no |  |

Constraints: `ck_person_capacity` (base_capacity_fraction > 0 AND base_capacity_fraction <= 1)

## phases



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| phase_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| name | TEXT |  | yes |  |
| planning_label | VARCHAR(10) |  | no |  |
| sequence | INTEGER |  | yes |  |
| start_date | DATE |  | yes |  |
| end_date | DATE |  | yes |  |

## project_teams

The teams a program manager has staffed onto a project (18 Sep, 23:16).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| project_id | VARCHAR(20) | PK | yes | projects.project_id |
| team_id | VARCHAR(10) | PK | yes | teams.team_id |

## resource_plans

A team's plan for a project: the program manager requests it, the owning team manager enters people and hours, the program manager accepts it (18 Sep, 23:16 and 32:25). One active revision per project and team; older revisions are kept.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| plan_id | VARCHAR(30) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| team_id | VARCHAR(10) |  | yes | teams.team_id |
| revision | INTEGER |  | yes |  |
| state | VARCHAR(20) |  | yes |  |
| active | BOOLEAN |  | yes |  |
| requested_by | VARCHAR(20) |  | no |  |
| requested_at | DATETIME |  | no |  |
| entered_by | VARCHAR(20) |  | no |  |
| entered_at | DATETIME |  | no |  |
| accepted_by | VARCHAR(20) |  | no |  |
| accepted_at | DATETIME |  | no |  |
| note | TEXT |  | no |  |
| source | VARCHAR(30) |  | yes |  |

## scenarios

A what-if: a versioned proposal of changes, computed against a recorded project revision and assumption set, then accepted or rejected and applied by the right people. States: DRAFT -> PROPOSED -> ACCEPTED | REJECTED -> APPLIED.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| scenario_id | VARCHAR(30) | PK | yes |  |
| revision | INTEGER |  | yes |  |
| previous_revision_id | VARCHAR(30) |  | no | scenarios.scenario_id |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| requested_by | VARCHAR(20) |  | yes |  |
| source | VARCHAR(20) |  | yes |  |
| question | TEXT |  | no |  |
| state | VARCHAR(20) |  | yes |  |
| created_at | DATETIME |  | yes |  |
| base_project_revision | INTEGER |  | yes |  |
| assumption_ids | JSON |  | no |  |
| rate_card_ids | JSON |  | no |  |
| result | JSON |  | no |  |
| decided_by | VARCHAR(20) |  | no |  |
| decided_at | DATETIME |  | no |  |
| decision_note | TEXT |  | no |  |
| applied_by | VARCHAR(20) |  | no |  |
| applied_at | DATETIME |  | no |  |
| confirmation_reason | TEXT |  | no |  |

## allocations

A person's hours per week against a project, for a dated interval (18 Sep, 36:16-36:37). The authoritative demand figure (D02). `person_id` null marks an unnamed, provisional request, priced as an estimate until resolved (D03). `familiarity` is the manager's optional ramp-up context (D04).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| allocation_id | VARCHAR(30) | PK | yes |  |
| plan_id | VARCHAR(30) |  | yes | resource_plans.plan_id |
| person_id | VARCHAR(20) |  | no | persons.person_id |
| hours_per_week | FLOAT |  | yes |  |
| from_date | DATE |  | yes |  |
| to_date | DATE |  | yes |  |
| source | VARCHAR(30) |  | yes |  |
| familiarity | VARCHAR(20) |  | yes |  |
| join_date | DATE |  | no |  |
| assignment_ids | JSON |  | no |  |
| note | TEXT |  | no |  |
| revision | INTEGER |  | yes |  |

Constraints: `ck_allocation_dates` (to_date >= from_date); `ck_allocation_hours` (hours_per_week >= 0)

## availability

A period when a person works less than their base capacity. The fraction is relative to base capacity and applied once (D02): a part-time person (0.5) on a 0.5 availability period has 0.25 of a standard day.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| availability_id | VARCHAR(20) | PK | yes |  |
| person_id | VARCHAR(20) |  | yes | persons.person_id |
| from_date | DATE |  | yes |  |
| to_date | DATE |  | yes |  |
| fraction | FLOAT |  | yes |  |
| reason | VARCHAR(30) |  | yes |  |
| description | TEXT |  | no |  |

Constraints: `ck_availability_dates` (to_date >= from_date); `ck_availability_fraction` (fraction >= 0 AND fraction <= 1)

## constraints

A bound on a project: communicated target, privileged hard stop, buffer policy, budget cap, QA ratio. `visibility` PRIVILEGED values are returned only to the program manager, a portfolio manager and leadership (I-09, D06).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| constraint_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| phase_id | VARCHAR(20) |  | no | phases.phase_id |
| kind | VARCHAR(40) |  | yes |  |
| name | TEXT |  | no |  |
| date_value | DATE |  | no |  |
| numeric_value | FLOAT |  | no |  |
| unit | VARCHAR(20) |  | no |  |
| visibility | VARCHAR(20) |  | yes |  |
| rationale | TEXT |  | no |  |
| set_by | VARCHAR(20) |  | no |  |
| effective_from | DATE |  | no |  |

## deliverables

A team's deliverable (ERD DELIVERABLE; the package's commitment). One owning team. `lifecycle` is a workflow fact; health is computed (D09).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| deliverable_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| phase_id | VARCHAR(20) |  | yes | phases.phase_id |
| owner_team_id | VARCHAR(10) |  | yes | teams.team_id |
| parent_id | VARCHAR(20) |  | no | deliverables.deliverable_id |
| name | TEXT |  | yes |  |
| planning_label | VARCHAR(20) |  | no |  |
| outcome_description | TEXT |  | no |  |
| planned_start | DATE |  | yes |  |
| planned_end | DATE |  | yes |  |
| effort_hours | FLOAT |  | no |  |
| lifecycle | VARCHAR(20) |  | yes |  |

Constraints: `ck_deliverable_window` (planned_end >= planned_start)

## milestones

A gate or an event. The outcome of a gate is computed from its approvals and policy (D08, D09); `recorded_state` keeps the package's workflow fact.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| milestone_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| phase_id | VARCHAR(20) |  | yes | phases.phase_id |
| name | TEXT |  | yes |  |
| planning_label | VARCHAR(10) |  | no |  |
| kind | VARCHAR(10) |  | yes |  |
| planned_date | DATE |  | yes |  |
| recorded_state | VARCHAR(20) |  | yes |  |
| closes_phase | BOOLEAN |  | yes |  |

## notifications

An in-app message to one person about one event revision (D12). Unique per event, recipient and revision, so the same event never arrives twice.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| notification_id | VARCHAR(40) | PK | yes |  |
| recipient_person_id | VARCHAR(20) |  | yes | persons.person_id |
| project_id | VARCHAR(20) |  | no | projects.project_id |
| event_type | VARCHAR(40) |  | yes |  |
| source_type | VARCHAR(40) |  | yes |  |
| source_id | VARCHAR(40) |  | yes |  |
| revision | INTEGER |  | yes |  |
| title | TEXT |  | yes |  |
| detail | TEXT |  | no |  |
| rule | TEXT |  | no |  |
| audience | VARCHAR(30) |  | yes |  |
| team_ids | JSON |  | no |  |
| severity | INTEGER |  | yes |  |
| deliverable_id | VARCHAR(20) |  | no |  |
| created_at | DATETIME |  | yes |  |
| created_by | VARCHAR(20) |  | no |  |
| ack_state | VARCHAR(20) |  | yes |  |
| ack_by | VARCHAR(20) |  | no |  |
| ack_at | DATETIME |  | no |  |
| ack_note | TEXT |  | no |  |

Constraints: `uq_notification_event_recipient` (event_type, source_type, source_id, revision, recipient_person_id)

## person_skills



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| person_skill_id | VARCHAR(20) | PK | yes |  |
| person_id | VARCHAR(20) |  | yes | persons.person_id |
| skill_id | VARCHAR(20) |  | yes | skills.skill_id |
| level | VARCHAR(20) |  | yes |  |

## readiness_requirements



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| requirement_id | VARCHAR(20) | PK | yes |  |
| launch_scope_id | VARCHAR(20) |  | yes | launch_scopes.launch_scope_id |
| domain_code | VARCHAR(40) |  | yes | readiness_domains.code |
| responsible_team_id | VARCHAR(10) |  | yes | teams.team_id |
| name | TEXT |  | yes |  |
| acceptance_condition | TEXT |  | yes |  |
| state | VARCHAR(20) |  | yes |  |

## scenario_changes

One proposed change inside a scenario: a typed target, an allowlisted field, a proposed value. Nothing else can be written by a scenario (D07).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| change_id | VARCHAR(40) | PK | yes |  |
| scenario_id | VARCHAR(30) |  | yes | scenarios.scenario_id |
| target_type | VARCHAR(30) |  | yes |  |
| target_id | VARCHAR(40) |  | yes |  |
| field | VARCHAR(40) |  | yes |  |
| proposed_value | TEXT |  | no |  |

## staffing_requests

The program manager's request for a person to cover someone's work on a project, waiting for that person's team manager (1 Dec 2026, Aryan: requests move from each browser to the service, as time off did). The Assistant names the person and the weeks (ripple-ui/src/staffing.ts recommendCoverWeeks); sending it opens the person's team's resource plan on the project (plans.request_plan). Approving writes one cover allocation per week on that plan, naming whose work it covers (plans.save_allocation, covers_person_id), so the forecast comes back by the hours covered (services/absence.py).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| request_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| plan_id | VARCHAR(30) |  | no | resource_plans.plan_id |
| person_id | VARCHAR(20) |  | yes | persons.person_id |
| team_id | VARCHAR(10) |  | no | teams.team_id |
| covers_person_id | VARCHAR(20) |  | no | persons.person_id |
| reason | VARCHAR(40) |  | no |  |
| moved_to | VARCHAR(160) |  | no |  |
| weeks | JSON |  | yes |  |
| hours | FLOAT |  | yes |  |
| note | TEXT |  | no |  |
| state | VARCHAR(20) |  | yes |  |
| requested_by | VARCHAR(20) |  | yes |  |
| requested_at | DATETIME |  | yes |  |
| decided_by | VARCHAR(20) |  | no |  |
| decided_at | DATETIME |  | no |  |
| allocation_ids | JSON |  | no |  |

Constraints: `ck_staffing_hours` (hours > 0); `ck_staffing_state` (state IN ('PENDING', 'APPROVED', 'DENIED'))

## acceptance_criteria



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| criterion_id | VARCHAR(20) | PK | yes |  |
| deliverable_id | VARCHAR(20) |  | no | deliverables.deliverable_id |
| milestone_id | VARCHAR(20) |  | no | milestones.milestone_id |
| condition_text | TEXT |  | yes |  |
| evidence_expected | TEXT |  | no |  |
| evidence_deliverable_id | VARCHAR(20) |  | no | deliverables.deliverable_id |
| state | VARCHAR(20) |  | yes |  |

## assignments

Who works on which deliverable, for when, at what fraction: the package's work breakdown, kept as supporting detail (D10). A person's total against a project is their ALLOCATION; assignments are never added on top of it.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| assignment_id | VARCHAR(20) | PK | yes |  |
| person_id | VARCHAR(20) |  | yes | persons.person_id |
| deliverable_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |
| from_date | DATE |  | yes |  |
| to_date | DATE |  | yes |  |
| effort_fraction | FLOAT |  | yes |  |

## deliverable_consumers

A team that needs a deliverable, with its acknowledgement (a fact).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| consumer_id | VARCHAR(20) | PK | yes |  |
| deliverable_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |
| team_id | VARCHAR(10) |  | yes | teams.team_id |
| purpose | TEXT |  | no |  |
| ack_state | VARCHAR(20) |  | yes |  |

Constraints: `uq_consumer_pair` (deliverable_id, team_id)

## deliverable_milestones

Deliverable feeds milestone. Many-to-many on purpose (D10): CMT-0027 feeds two gates and CMT-0040 feeds none, which a single milestone_id would lose.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| deliverable_milestone_id | VARCHAR(20) | PK | yes |  |
| deliverable_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |
| milestone_id | VARCHAR(20) |  | yes | milestones.milestone_id |

## dependencies



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| dependency_id | VARCHAR(20) | PK | yes |  |
| project_id | VARCHAR(20) |  | yes | projects.project_id |
| upstream_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |
| downstream_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |
| type | VARCHAR(30) |  | yes |  |
| lag_days | INTEGER |  | yes |  |
| schedule_bearing | BOOLEAN |  | yes |  |
| required_predecessor_state | VARCHAR(20) |  | no |  |
| state | VARCHAR(20) |  | yes |  |
| name | TEXT |  | no |  |

Constraints: `ck_dependency_not_self` (upstream_id <> downstream_id)

## gate_policies

What a gate needs to pass (D08): every required signer approved; a QUALIFIED or WAIVED outcome counts only where the policy allows it, with a rationale.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| milestone_id | VARCHAR(20) | PK | yes | milestones.milestone_id |
| allow_qualified | BOOLEAN |  | yes |  |
| allow_waived | BOOLEAN |  | yes |  |
| rationale | TEXT |  | no |  |

## requirement_deliverables



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| requirement_deliverable_id | VARCHAR(20) | PK | yes |  |
| requirement_id | VARCHAR(20) |  | yes | readiness_requirements.requirement_id |
| deliverable_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |

## role_assignments

A role held by a person in a scope, for a period (ERD ROLE_ASSIGNMENT). Scope references are typed foreign keys, not a generic scope_id (D06).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| role_assignment_id | VARCHAR(20) | PK | yes |  |
| person_id | VARCHAR(20) |  | yes | persons.person_id |
| role | VARCHAR(40) |  | yes | project_roles.code |
| project_id | VARCHAR(20) |  | no | projects.project_id |
| team_id | VARCHAR(10) |  | no | teams.team_id |
| milestone_id | VARCHAR(20) |  | no | milestones.milestone_id |
| from_date | DATE |  | yes |  |
| to_date | DATE |  | no |  |

## time_off_requests

A person's request for time away, waiting for their team manager (1 Dec 2026, Aryan: requests move from each browser to the service, so a request made on one computer reaches the manager on another, and a demo can start with one waiting). An engineer has no login (D05) but may send a request for themselves only; only the person's own team manager decides it (D06). Approving writes the AVAILABILITY row through intake.add_availability, the same record the screens and the forecast read (services/absence.py), and links it here.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| request_id | VARCHAR(20) | PK | yes |  |
| person_id | VARCHAR(20) |  | yes | persons.person_id |
| team_id | VARCHAR(10) |  | no | teams.team_id |
| from_date | DATE |  | yes |  |
| to_date | DATE |  | yes |  |
| reason | VARCHAR(30) |  | yes |  |
| fraction | FLOAT |  | yes |  |
| note | TEXT |  | no |  |
| state | VARCHAR(20) |  | yes |  |
| requested_at | DATETIME |  | yes |  |
| decided_by | VARCHAR(20) |  | no |  |
| decided_at | DATETIME |  | no |  |
| availability_id | VARCHAR(20) |  | no | availability.availability_id |

Constraints: `ck_time_off_dates` (to_date >= from_date); `ck_time_off_state` (state IN ('PENDING', 'APPROVED', 'DENIED')); `ck_time_off_fraction` (fraction >= 0 AND fraction <= 1)

## approvals

A recorded decision by a scoped role (append-only; a correction points at the approval it corrects). Gate roll-up is computed from these (D08).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| approval_id | VARCHAR(30) | PK | yes |  |
| target_type | VARCHAR(30) |  | yes |  |
| target_id | VARCHAR(40) |  | yes |  |
| kind | VARCHAR(40) |  | yes |  |
| approver_role_assignment_id | VARCHAR(20) |  | no | role_assignments.role_assignment_id |
| approver_person_id | VARCHAR(20) |  | no | persons.person_id |
| outcome | VARCHAR(20) |  | yes |  |
| rationale | TEXT |  | no |  |
| amount_cents | INTEGER |  | no |  |
| requested_by | VARCHAR(20) |  | no |  |
| decided_at | DATETIME |  | yes |  |
| corrects_approval_id | VARCHAR(30) |  | no | approvals.approval_id |

## handoffs

A versioned contract on a dependency (D08). Agreement is per version: a new terms version waits for the receiver's agreement; the old version is kept.

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| handoff_id | VARCHAR(20) | PK | yes |  |
| dependency_id | VARCHAR(20) |  | yes | dependencies.dependency_id |
| kind | VARCHAR(30) |  | yes |  |
| version_no | INTEGER |  | yes |  |
| previous_version_id | VARCHAR(20) |  | no | handoffs.handoff_id |
| terms_summary | TEXT |  | no |  |
| state | VARCHAR(20) |  | yes |  |
| changed_on | DATETIME |  | no |  |
| name | TEXT |  | no |  |

Constraints: `uq_handoff_version` (dependency_id, version_no)

## progress_updates

A check-in: N of M done, forecast, reason, note (append-only; corrections point at the row they correct). The latest update is the one with the latest as_of, then recorded_at, then ID (a deterministic order, never array order).

| Column | Type | Key | Required | References |
|---|---|---|---|---|
| update_id | VARCHAR(30) | PK | yes |  |
| deliverable_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |
| reported_by_role_assignment_id | VARCHAR(20) |  | no | role_assignments.role_assignment_id |
| reported_by_person_id | VARCHAR(20) |  | no | persons.person_id |
| as_of | DATETIME |  | yes |  |
| recorded_at | DATETIME |  | yes |  |
| done | FLOAT |  | no |  |
| total | FLOAT |  | no |  |
| unit | VARCHAR(30) |  | no |  |
| forecast_end | DATE |  | no |  |
| reason | VARCHAR(30) |  | no |  |
| note | TEXT |  | no |  |
| corrects_update_id | VARCHAR(30) |  | no | progress_updates.update_id |
| scenario_id | VARCHAR(30) |  | no |  |
| resource_change | JSON |  | no |  |

Constraints: `ck_update_total` (total IS NULL OR total >= 0); `ck_update_done` (done IS NULL OR done >= 0)

## impediments



| Column | Type | Key | Required | References |
|---|---|---|---|---|
| impediment_id | VARCHAR(20) | PK | yes |  |
| deliverable_id | VARCHAR(20) |  | yes | deliverables.deliverable_id |
| kind | VARCHAR(20) |  | yes |  |
| state | VARCHAR(20) |  | yes |  |
| name | TEXT |  | yes |  |
| description | TEXT |  | no |  |
| caused_by_dependency_id | VARCHAR(20) |  | no | dependencies.dependency_id |
| blocking_team_id | VARCHAR(10) |  | no | teams.team_id |
| external_cause | BOOLEAN |  | yes |  |
| raised_in_update_id | VARCHAR(30) |  | no | progress_updates.update_id |
| raised_on | DATE |  | yes |  |
| target_resolution | DATE |  | no |  |
| likelihood | VARCHAR(10) |  | no |  |
| impact | VARCHAR(10) |  | no |  |

