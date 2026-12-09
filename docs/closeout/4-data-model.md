# 4. Data model

## Where the data comes from

![Data pipeline](diagrams/4-data-pipeline.png)

Every row in Ripple comes from one synthetic **data package**,
`ripple-data-foundation-v0.3/` (package PKG-0003). Its source of truth is
`data/baseline_project.json`; the 35 CSVs, the SQLite copy and the manifest are
generated from it. The package is changed only through numbered, recorded
amendments in `scripts/upgrade_pkg0002_to_pkg0003.py` (AM-26 to AM-36), which is
deterministic and refuses to write if a guard rail fails: duplicate IDs, the
wrong number of teams, a work window that starts or ends outside a team's
working week, or a prohibited real name. Nobody edits the JSON or the CSVs by
hand. Its history, amendment by amendment, is in
[`ripple-data-foundation-v0.3/CHANGELOG.md`](../../ripple-data-foundation-v0.3/CHANGELOG.md).

Two verifiers check the package after every change:

| Verifier | Checks | Expected |
|---|---|---|
| `verification/verify_baseline.py` | Structure: keys, references, counts, dates, enumerations | 66 PASS · 0 FAIL · 0 WARN · 3 INFO |
| `verification/verify_semantics.py` | Meaning: windows inside phases, dependencies in order, capacity, decision rights | 67 PASS · 0 FAIL · 2 WARN · 1 INFO |

The backend's seeder (`backend/app/seed.py`) loads the package, adds four small
seed files from `backend/seeds/` (display names and budget; calendars, holidays
and rates; the second project; Anika Rao's waiting time off), and writes the
whole import in one transaction. It is lossless and gives the same rows every
time (golden rule D10). The same command builds the local SQLite database and
the live Postgres one (guide 2).

## The baseline at a glance

| | |
|---|---|
| Today in the data | Friday 20 November 2026 (work started 28 September 2026) |
| Launch go-live | Friday 8 January 2027, on target at the baseline |
| Projects | 2: the Product launch, and a smaller Search refresh that shares some people |
| Teams | 14, each working to one of 2 calendars (Monday–Friday, Sunday–Thursday) with 18 holidays |
| People | 55, plus one capacity pool |
| Commitments | 50 deliverables in 14 phases, linked by 61 dependencies and 19 handoffs |
| Gates and milestones | 15, with 13 gate policies |
| Size | 47 data tables, 3,661 rows (49 tables in the database with the import log and Alembic's version table) |

The foundation documents in
[`ripple-data-foundation-v0.3/docs/foundation/`](../../ripple-data-foundation-v0.3/docs/foundation/)
explain the model behind the data: the personas (`02_…`), decision rights and
information flows (`03_…`), the conceptual and logical models (`07_…`, `09_…`),
the business and validation rules (`11_…`) and the specification of the
synthetic universe (`12_…`).

## The core tables

![Data model](diagrams/5-data-model.png)

Read the diagram from the top: a **project** has **phases**, and phases end in
**milestones** (the gates). Each **deliverable** is a team's commitment inside a
phase, owned by one **team**. **Dependencies** link deliverables (this one cannot
start until that one finishes) and carry **handoffs**. **Persons** belong to
teams; **assignments** say who works on which deliverable, and **allocations**
say how many hours a week each person gives each project's **resource plan**.
**Availability** records time away; **time-off** and **staffing requests** wait
for a manager's decision. **Role assignments** give each person their rights.

The forecast walks the amber part of the diagram: from each person's hours,
calendar and time off, through the deliverables they are assigned to, along the
dependencies, to the gates.

## All 49 tables

Row counts are at the baseline (just after a reset). Tables marked *restricted*
hold values only the program manager and leadership may see.

**Plan and structure**

| Table | Rows | Holds |
|---|---|---|
| `programs` | 1 | The program the projects belong to |
| `projects` | 2 | Product launch and Search refresh: targets and status inputs |
| `project_teams` | 22 | Which teams work on which project |
| `phases` | 14 | The stages of each project |
| `milestones` | 15 | Gates and milestones, go-live among them |
| `gate_policies` | 13 | What each gate needs before it can pass |
| `constraints` | 7 | Target dates, the hard stop and buffer policies (the last two *restricted*), and a sequencing rule |
| `launch_scopes` | 1 | What the launch includes |
| `readiness_domains` | 11 | Areas that must be ready for launch (product data, content, pricing …) |
| `readiness_requirements` | 11 | What each area needs, and the team responsible |
| `requirement_deliverables` | 30 | Which deliverables meet each requirement |

**Work**

| Table | Rows | Holds |
|---|---|---|
| `deliverables` | 50 | Team commitments: owner team, phase, planned window, effort; sub-deliverables through `parent_id` |
| `dependencies` | 61 | Finish-to-start links between deliverables, with who declared and confirmed them |
| `handoffs` | 19 | What one team hands the next along a dependency, versioned |
| `deliverable_consumers` | 110 | Which teams use each deliverable |
| `deliverable_milestones` | 51 | Which deliverables feed which gate |
| `acceptance_criteria` | 78 | How each deliverable or gate is accepted, and the evidence |
| `progress_updates` | 36 | Check-ins (done and total, a narrative); corrections keep history |
| `impediments` | 7 | Blockers raised in a check-in, with the team or dependency causing them |

**People and capacity**

| Table | Rows | Holds |
|---|---|---|
| `teams` | 14 | The fourteen teams and their calendars |
| `persons` | 56 | 55 people and one capacity pool |
| `skills` | 21 | The skill catalogue |
| `person_skills` | 83 | Each person's skills |
| `project_roles` | 9 | The role catalogue (program manager, team manager, gate approver …) |
| `role_assignments` | 54 | Who holds which role, for which project, team or gate: the basis of every right |
| `resource_plans` | 22 | Each team's staffing plan for a project |
| `allocations` | 80 | Hours a week per person on a plan |
| `assignments` | 78 | Who works on which deliverable, and how much |
| `availability` | 11 | Time off and other absences that reduce capacity |
| `time_off_requests` | 1 | Requests waiting for, or decided by, a team manager (Anika Rao's at the baseline) |
| `staffing_requests` | 0 | A program manager's request for a person, waiting for that person's team manager |

**Calendar and money**

| Table | Rows | Holds |
|---|---|---|
| `calendars` | 2 | Working weeks |
| `holidays` | 18 | Non-working days per calendar |
| `rate_cards` | 5 | Hourly rates by level (*restricted*) |
| `cost_items` | 2 | Non-labour cost lines (*restricted*) |

**Decisions and the record**

| Table | Rows | Holds |
|---|---|---|
| `scenarios` | 0 | What-if scenarios submitted for review (previews are not stored) |
| `scenario_changes` | 0 | The changes inside each scenario |
| `approvals` | 53 | Sign-offs by role: commitments accepted, gate outcomes, waivers, scope, budget; a correction points to what it corrects |
| `notifications` | 69 | Messages to a person: alerts, requests, decisions |
| `change_log` | 540 | Every write: table, record, field, old and new value, who, in which role, when |
| `assumptions` | 50 | Stated assumptions behind the data, superseded rather than edited |
| `record_assumptions` | 829 | Which assumption each record or field relies on |
| `source_references` | 41 | The neutral-titled sources the synthetic data cites |
| `record_sources` | 802 | Which source each record or field cites |

**System**

| Table | Rows | Holds |
|---|---|---|
| `enumerations` | 250 | The allowed values of every coded field |
| `id_counters` | 30 | The next ID for each prefix (DEL-, DEP-, TOR- …) |
| `app_settings` | 2 | The data's "today" (20 Nov 2026) and the clock it runs on |
| `import_runs` | 1 | When the data was last loaded; browsers use it to clear stale state |
| `alembic_version` | 1 | The schema migration applied (0003) |

Every column, key and check constraint is listed in the generated data
dictionary, [`docs/backend-w4-w5/data-dictionary.md`](../backend-w4-w5/data-dictionary.md)
(`python -m app.cli dictionary` regenerates it). The schema is defined in
`backend/app/models.py` and created by the Alembic migrations in
`backend/migrations/versions/` (0001 the schema, 0002 time-off requests, 0003
staffing requests).

## Changing the data

1. Change the amendment script (a new numbered amendment), never the generated
   files.
2. Rebuild and verify the package (guide 2, section 3); both verifiers must show
   0 FAIL.
3. Rebuild the local database (`python -m app.cli reset`) and run the tests.
4. After the change reaches `main`, reseed the live database
   (`python -m app.cli reset-cloud`).

The two earlier data-model diagrams (ERD v1 of 9 September and v2.1 of
28 September) are in the handoff package's `5 Diagrams/Earlier data-model diagrams`.
