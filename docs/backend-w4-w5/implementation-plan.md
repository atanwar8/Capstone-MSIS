# Proposed data foundation and build sequence

**Review proposal only.** Depends on approval of [D01–D12](decisions.md). There is no new backend or database schema in this branch yet.

## What exists, and what must be reconciled

The latest app is React/Vite with JSON fixtures plus mutable browser state, not an API-backed application. `model.js` is the current data adapter and much of the calculation layer. Components are already partly split into Builder, Panels, Checkin, Notifications, Attention, TeamMap, PersonSheet, TimelineBoard and ProjectFlow. Preserve those boundaries and extract further only when a specific integration needs it.

The tracked fixture inventory is reproducible with:

```sh
python3 docs/backend-w4-w5/audit_inventory.py > docs/backend-w4-w5/inventory.json
```

It finds 40 deliverables, 41 dependencies, 10 phases, 11 milestones, 10 source teams, 43 resources (42 people plus one capacity pool), 68 deliverable assignments and 69 derived project-allocation intervals. History has 18 users and 41 role assignments. A user record is not necessarily an active selectable manager or an engineer; do not add those counts to derive headcount.

| Finding | Current source | Consequence for the proposed migration |
|---|---|---|
| Ten source teams are split into fourteen functional teams, partly by member array position and deliverable ID | `ripple-ui/src/model.js`: `definitions`, `teams`, `mapTeam`, `personTeam` | Create explicit source-to-functional-team, membership and owner mappings; preserve the existing visible result. No array-order business keys. D05. |
| One resource is a contract-capacity unit | `ripple.bundle.json`: `RS-CU01`, `is_unit` | Preserve the pool explicitly; a PERSON-only import cannot silently turn it into a human or drop it. D05. |
| Managers/users and allocated resources have separate IDs | `ripple.history.json` versus `ripple.bundle.json` | Build a reviewed person/user/resource identity map; no joining on names. Keep fixture-author provenance separate from a real login. D05/D06. |
| Calendar rules disagree by calculation | `public/impact.js`: calendar-day schedule; `model.js:isWorkday`: weekdays with Reliability exception, no holidays | One calendar service drives forecast, capacity and pricing. Changing calendar semantics needs new expected results rather than blindly preserving old dates. D01. |
| Capacity views deliberately use different windows | `model.js:capacity` uses baseline snapshot plus standing plans; `allocations.js:standingLoad` adds overlapping plans to a baseline peak | Adopt a named date/window in responses. Non-simultaneous peaks must not be added as if simultaneous. Preserve requested demand while separately computing available capacity. D02. |
| Some cost paths still use blended rates/calendar-week fractions | `model.js:budget` versus named-person `planFor`/`resourcePlans` | Reconcile to named rate × dated hours everywhere. A successful UI estimate does not prove budget cards use the same formula. D03. |
| Frontend roles/users are newer than the CSV package | `RA-0031`–`RA-0041`, `USR-030`–`USR-032` exist only in frontend history | Carry additions into the reviewed seed source; re-running an old derivation must not erase them. D10. |
| Buffer visibility differs | `CN-0003`: frontend PRIVILEGED; golden CSV ALL | Preserve the newer restricted visibility explicitly. This is a semantic conflict even though old validation passes. D06/D10. |
| Two milestone-cardinality exceptions | `CMT-0027` feeds G4 and G5; `CMT-0040` feeds none | Retain the existing many-to-many bridge instead of forcing ERD `milestone_id`. D10. |
| Lifecycle states extend the image | Six IN_PROGRESS and one CANCELLED deliverable | Keep those states with a documented transition map. Do not map cancellation to completion. D09. |
| Approval targets extend the image | Existing LAUNCH_SCOPE and IMPEDIMENT approvals, as well as commitments, milestones and constraints | Preserve target records and existing corrections. Introduce explicit supported target references or retain legacy evidence; no orphan generic IDs. D08/D10. |
| Handoff derived flag is in exported fixture | `contract_changed_unagreed` in bundle | Recover underlying version/agreement facts, and compute the flag. Do not mistake an export convenience field for an authoritative stored fact. D08. |
| Phase sequence is absent on PH-00 in bundle | `phases[].order` | Reconcile with source sequence and document PH-00 mapping; no arbitrary default on every missing value. |
| History exports differ | Golden status history 466 rows; frontend 458 | Reconcile by ID and source filtering/corrections; neither deleting the difference nor blindly concatenating duplicate facts is acceptable. |
| Scenario ID currently hashes too few inputs | `Panels.tsx`: `SCN:<project>:<deliverable>:<date>` | Different resource proposals can share those values. Use independent scenario identity plus a revision. D07. |
| Role permissions are currently browser-side | `rights.js`, JSON imports and localStorage | Keep the interaction contract, but enforce role/record scope and field redaction on the server; do not send the full privileged bundle to P2. D06/D11. |

The targeted inventory found no duplicated primary IDs within its checked collections and no unresolved references in its explicitly listed checks. It does **not** validate every polymorphic reference, dependency cycle, date overlap, lifecycle transition or runtime localStorage record. Those belong in the migration acceptance suite.

## ERD coverage and provisional relational mapping

These are candidate mappings for review, not created tables. Normalization should preserve relationships and history rather than treating the picture's box count as a limit on supporting tables.

| ERD entity | Persistent source facts | Derived/read-model fields and design issue |
|---|---|---|
| PROJECT | Unique ID, name/kind, planned dates, approved budget, creator | Forecast cost/health computed. Baseline versus current forecast must stay distinct; all child data scoped to a project. |
| TEAM | Stable ID, name, delivery/sign-off kind, calendar reference | Manager is a role assignment, not a copied name; preserve source mapping to fourteen functional teams. |
| PERSON | Name/title, explicit membership, level, weekly capacity, login eligibility | Assigned/unassigned/away computed. Optional account identity is separate from personnel attributes. Pool extension under D05. |
| ROLE_ASSIGNMENT | Person, role, typed scope reference, validity dates | Enforce a real reference for team/project/gate scopes and a clear global scope; generic `scope_id` alone is not a foreign key. |
| RATE_CARD | Level/rate, currency, effective interval, assumption version | Effective-rate history needed for reproducible old scenarios. `speed_factor` is not an unconditional seniority truth. |
| AVAILABILITY | Person, interval, fraction, reason | Fractions apply once to base capacity; validate intervals/overlaps. Avoid double counting another in-app project as both allocation and unavailable time. |
| RESOURCE_PLAN | Project, team, request/entry/acceptance actors and times, workflow state | Hours/cost summed from named allocations; one active revision per project/team, with older revisions retained. |
| ALLOCATION | Plan/person, dated hours per week, source provenance | Cost derived; interval changes are split/revised, not overwritten without history. Project comes through plan. Person and plan team must agree or have an explicit transfer/loan model. |
| PHASE | Project, sequence, dates, name | Enforce order/date validity while avoiding unjustified rules that every phase must be sequential with no overlap. |
| DELIVERABLE | Phase, owner team, baseline dates, effort, acceptance criteria, lifecycle | Health/forecast from facts and updates. Keep optional multiple milestone links; preserve existing IN_PROGRESS/CANCELLED facts. |
| MILESTONE | Phase, name/type, planned date, explicit signoff policy | Gate outcome calculated from effective approvals/policy; a planned date alone is not a passed event. |
| DEPENDENCY | Upstream/downstream deliverables, type, lag, schedule-bearing flag, acknowledgment facts | Cross-team derived from owner IDs. Prevent self edges/cycles for scheduling; informational links do not move dates. Require same-project links initially. |
| HANDOFF | Dependency, version, prior-version link, terms, workflow state, change time | Unique dependency/version; same-dependency prior link; version-specific agreements support calculated changed-unagreed flag. |
| PROGRESS_UPDATE | Deliverable, reporter, as-of/recorded time, done/total/unit, forecast, reason/note | Append history and corrections. Choose latest effective event deterministically, not array order. Validate nonnegative counts and compatible units. |
| IMPEDIMENT | Deliverable, optional causing dependency, kind, description, dates, state | Preserve external/legacy cause details; health interpretation derived. A cause dependency must be relevant to the affected work. |
| CONSTRAINT | Project, optional phase, typed kind/value/unit, visibility, setter | Phase reference only where appropriate for buffer; use typed dates/amounts/fractions rather than an unconstrained value string. No leaking values through errors. |
| APPROVAL | Typed target, kind, scoped approver role, outcome, rationale/time, correction link | Target integrity plus acting-role validity. Append decision evidence; gate roll-up derived under D08. |
| SCENARIO | Unique ID, project, requester/source/question, workflow facts, baseline/assumption revision references | Impacts computed against the recorded inputs. A reproducible snapshot/result may be retained as evidence, never substituted for live project health. |
| SCENARIO_CHANGE | Scenario revision, typed target, allowlisted field, typed proposed value | Validate target/field compatibility and authority; no arbitrary table writes from a client or LLM. |
| ASSUMPTION | Statement, value/unit, scope, provenance, setter/date, supersedes link, validation state | Versioned reference attached to calculations. Open/validated/superseded is a workflow fact, not project health. |
| NOTIFICATION | Recipient, event/source reference, creation time, acknowledgment facts | Unique event/recipient/revision to avoid duplicates; enforce recipient access. In-app only in this scope. |
| CHANGE_LOG | Entity/ref, field, old/new values, actor/acting role, timestamp, origin | Append-only evidence; include request/correlation ID and source revision. Reuse transaction boundaries so changes and their audit cannot disagree. |

Supporting relations proposed under D01/D03/D05/D08/D10: working calendars and dated exceptions; effective rate versions; non-labor cost items; person membership/source-ID mappings; resource-kind extension for the existing pool; deliverable–milestone joins; criteria, skills, consumers/readiness links; required signers and handoff acknowledgments; source/assumption provenance; baseline/scenario revisions. Final SQL and migrations wait for approval.

## Engineering structure after approval

Suggested layout, not scaffolded yet:

```text
backend/
  app/api/                 # validated requests, responses and actor context
  app/models/              # persisted facts and relationships
  app/services/            # calendars, capacity, costs, rights, scenarios
  app/repositories/        # database reads/writes, no UI business logic
  migrations/              # ordered Alembic migrations
  seeds/                   # reviewed deterministic synthetic source records
  tests/                   # invariants, migrations, API and scenario cases
  README.md                # setup, reset, seed, test and extension guide
ripple-ui/src/
  api/                     # typed API client and response adapters
  hooks/                   # load/error/retry and mutation state
  components/              # small reused components as needed
```

Keep pure calculations separately testable from FastAPI/SQLAlchemy. Use explicit service functions rather than one generic CRUD endpoint for every table. Enable SQLite foreign keys per connection; enforce uniqueness/checks in the database and record-level permissions in services. Use one transaction for a mutation, audit and related notifications. Keep planned dates as dates, audit times as UTC timestamps, and money as decimal/minor-unit values. Use optimistic revisions for conflicting edits. Do not commit credentials or mutable SQLite files.

The existing `model.js` can temporarily adapt server responses to the current component shape. Remove duplicated calculations only after parity/approved behavior tests pass. No screen should compute a separate budget/capacity answer from a different source. Redaction must happen before privileged data reaches that adapter.

## Three stages and testable slices

### Stage 1 — Evidence and decision review (this branch)

Completed: read W4/W5, compare ERD and current code/data, branch from current remote, open the worktree in GitHub Desktop, document requirements/proposals, run baseline checks. Pending: user's rule approval and recording any amendments.

### Stage 2 — Clean data and backend (after approval)

1. **Schema and import contract.** Create migrations plus a human-readable data dictionary with required/optional fields, ownership, keys, constraints and units. Record each approved D-ID against the implementation. Reconcile current source files by stable ID and retain the original package unchanged.
2. **Deterministic seed/import.** Import the reconciled baseline plus a second synthetic project. Produce an ID map, row counts, warnings and rejected-row report. Include named people, part-time/PTO, a shared manager, multi-gate linkage, a pool, a changed handoff, and a budget constraint. Re-running the seed must not duplicate records or silently erase user data; reset must be a separate explicit local command.
3. **Calendars, capacity and cost.** Implement one shared service per calculation with traceable inputs and reasons. Include half-week allocations, holidays, boundary dates, cross-project conflicts, exact 40h, zero availability, named rates and non-labor costs. Keep allocation conflict and data-validation errors separate.
4. **Ownership, check-ins and plans.** Enforce scoped writes; structured person/team/project entry; resource-plan transitions; append-only progress/approval correction history. Reject malformed/cross-project targets and stale edits with clear responses.
5. **Dependency forecast and scenarios.** Calculate a DAG in topological order; multiple predecessors use the most constraining permitted start, not the sum of their delays. Informational links do not move dates. Preserve finished/cancelled work according to the approved policy; no re-opening historical work automatically. Compute what-if deltas from a stable baseline, validate proposed resource changes, and apply a reviewed scenario atomically with audit and notifications.
6. **Explainable suggestions.** Offer available alternatives only from known scoped data, expose assumptions and missing inputs, and preserve human application. An external LLM is a separate adapter decision, not a dependency for correct core behavior.

### Stage 3 — Connect the existing frontend (after backend slices pass)

Integrate in this order: read-only project/teams/people → allocation/capacity and cost → check-ins/resource plans and structured intake → scenario review/apply → notifications/sign-offs. For each surface, replace the data access behind current components, preserve the approved dark design, and add loading, empty, validation, conflict and retry states using existing primitives.

Capture before/after screenshots at desktop and mobile widths when UI wiring begins. Preserve org-chart hierarchy, keyboard/focus behavior, manager/team filters, side sheets and the synthetic-data label. Verify P1, P2 and P3 views and a manager with two teams. API failure must not silently fall back to stale local data and report a successful save. Do not clear localStorage; import/export migration is explicit under D10.

## Acceptance examples for the later build

| Example | Expected result under proposed rules |
|---|---|
| Person assigned 20h to A and 20h to B in the same ordinary full-time week | 40h, 100%, no overtime; no deliverable-assignment double count |
| Same person gets another 1h | 41h, visible warning; authorized save succeeds |
| Two separate 20h projects do not overlap in time | Never displayed as simultaneous 40h just because both exist |
| Person has 20h capacity or is away for one day | Compare dated demand to reduced capacity; do not hide requested work |
| Friday finish, zero-lag successor, Monday holiday | Tuesday successor start; exact dates and working/calendar delta labels agree across views |
| One deliverable has two upstream dependencies | Use controlling predecessor date; do not add both full slips |
| An informational dependency or a cancelled historical item | No unjustified downstream schedule movement |
| Cost for named senior and junior | Sum each rate × each person's dated hours, not the team's mean rate |
| Two scenarios use the same date but different resource changes | Distinct records/revisions and impacts; no ID collision |
| Scenario is stale or Apply is retried | No overwrite of newer facts; no duplicate audit/notifications or second application |
| Team manager requests restricted fields through API/export | Fields omitted; unauthorized write fails even if a UI control is bypassed |
| Terms change after a prior agreed handoff | New version awaits agreement; old agreement/history remains intact |
| Progress is 100%, required gate approval absent | Progress visible; project not falsely marked completed |
| Fresh database + repeated seed/import | Deterministic data, FK integrity, no dropped legacy links, no duplicated facts |

Run migration tests and service/API tests for these behaviors, then existing frontend tests, TypeScript and production build. Exercise the integrated P1/P2/P3 flows before requesting merge review. Successful baseline checks today do not substitute for those future checks.

## Handoff and rollback

Each later slice should be a reviewable commit with its migration and validation evidence. Keep synthetic seed source under version control; back up a local database before migration and document restoration. Avoid relying solely on destructive downgrade scripts. Record every changed rule in the decision log. Main remains the final reviewed integration target, never the development scratchpad.
