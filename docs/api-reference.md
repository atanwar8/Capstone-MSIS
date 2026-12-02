# Ripple API reference

Generated from the running app by `python -m app.cli api-docs` (FastAPI's OpenAPI schema and the route
sources). Do not edit by hand; regenerate after changing an endpoint. The interactive version is at
`http://127.0.0.1:8000/docs` while the API runs.

Every endpoint except `/api/health` and `/api/personas` needs the `X-Ripple-Actor` header: the acting user
in the synthetic demo (a persona switcher, not authentication; golden rules D06, D11). Errors: 401 no actor,
403 not allowed, 404 no such record, 409 conflicts with the current state, 422 invalid input, each with a
`detail` sentence. Rights are checked by the services named below (`services/rights.py`).

| Group | Endpoints |
|---|---|
| [meta](#meta) | 2 |
| [read](#read) | 6 |
| [plans](#plans) | 12 |
| [work](#work) | 9 |
| [scenarios](#scenarios) | 5 |
| [decisions](#decisions) | 2 |
| [notifications](#notifications) | 3 |
| [intake](#intake) | 6 |
| [time off](#time off) | 3 |
| [admin](#admin) | 6 |
| [assistant](#assistant) | 2 |

## meta

### `GET /api/health`

Liveness: the demo date, the number of projects, and that the data is synthetic (no header needed).


### `GET /api/personas`

Who can be chosen in the synthetic demo's persona switcher (no header needed).

- Calls `services/workspace.py` `personas`: The people who can act in the synthetic demo (managers and above), with their active roles, their view and the teams they answer for (D06, D11).

## read

### `GET /api/workspace`

- Calls `services/workspace.py` `build`: The whole workspace for one actor.

### `GET /api/capacity`

- Calls `services/workspace.py` `capacity`: Day-by-day capacity and demand for every person in the chosen teams (D02), for the Workload grid and the person sheet: one source for every view.
- Parameters: `from` (query, date, required); `to` (query, date, required); `team` (query, list of string (optional))

### `GET /api/people/{person_id}/window`

- Calls `services/capacity_svc.py` `person_window`: Everything a view needs about one person over one window, day by day, with the totals, the three-state word and the conflicts, computed in one place.
- Parameters: `person_id` (path, string, required); `from` (query, date, required); `to` (query, date, required)

### `GET /api/projects/{project_id}/cost`

- Calls `project_cost`
- Calls `can`
- Parameters: `project_id` (path, string, required)

### `GET /api/projects/{project_id}/events`

What changed, for the check-in summary (P11).

- Calls `services/events.py` `history_events`: Every recorded change as a readable event, newest first. `since` < at <= `until`. Restricted changes (budgets, rates, cost lines, privileged constraints) are left out for non-privileged readers (D06).
- Parameters: `project_id` (path, string, required); `since` (query, date-time (optional)); `until` (query, date-time (optional))

### `GET /api/suggestions/overload`

- Calls `services/suggestions.py` `for_overload`: Options when a person is over capacity in a window (W4 33:58: override, cut to half, move the work, or put someone else on it). h34 (R6): with `add_hours_per_week`, the hours a manager is still typing count as if booked, through the same check the form shows (capacity.check_request), so the options match the warning before anything is saved.
- Parameters: `person_id` (query, string, required); `from` (query, date, required); `to` (query, date, required); `add_hours_per_week` (query, number)

## plans

### `POST /api/allocations/check`

The flag a manager sees before saving (never a refusal, W4 21:04).

- Calls `services/capacity_svc.py` `check_request`: What a proposed allocation would do to a person over its own dates: the flag a manager sees before saving (never a refusal, 18 Sep 21:04).
- Body `AllocationCheck`: `person_id` (string, required); `hours_per_week` (number, required); `from_date` (date, required); `to_date` (date, required); `replacing_allocation_id` (string (optional))

### `POST /api/projects/{project_id}/plans`

- Calls `services/plans.py` `request_plan`: The program manager asks a team for its plan (and staffs the team onto the project if it is not on it yet). Asking again for a team that already has an active plan returns that plan: the request is not duplicated.
- Parameters: `project_id` (path, string, required)
- Body `PlanRequest`: `team_id` (string, required); `note` (string (optional))

### `POST /api/plans/{plan_id}/allocations`

- Calls `services/plans.py` `save_allocation`: Add an allocation, or replace one (`allocation_id`). Returns the saved row, the plan it now lives on, any capacity flag and any warnings. Never refuses because of capacity; refuses invalid input, another team's person, an overlapping interval on the same project, and a stale edit.
- Parameters: `plan_id` (path, string, required)
- Body `AllocationIn`: `person_id` (string (optional)); `hours_per_week` (number, required); `from_date` (date, required); `to_date` (date, required); `familiarity` (UNSPECIFIED · FAMILIAR · NEW_TO_PROJECT); `join_date` (date (optional)); `note` (string (optional)); `expected_revision` (integer (optional)); `covers_person_id` (string (optional))

### `PUT /api/allocations/{allocation_id}`

- Calls `services/plans.py` `save_allocation`: Add an allocation, or replace one (`allocation_id`). Returns the saved row, the plan it now lives on, any capacity flag and any warnings. Never refuses because of capacity; refuses invalid input, another team's person, an overlapping interval on the same project, and a stale edit.
- Parameters: `allocation_id` (path, string, required)
- Body `AllocationIn`: `person_id` (string (optional)); `hours_per_week` (number, required); `from_date` (date, required); `to_date` (date, required); `familiarity` (UNSPECIFIED · FAMILIAR · NEW_TO_PROJECT); `join_date` (date (optional)); `note` (string (optional)); `expected_revision` (integer (optional)); `covers_person_id` (string (optional))

### `DELETE /api/allocations/{allocation_id}`

- Calls `services/plans.py` `remove_allocation`
- Parameters: `allocation_id` (path, string, required)

### `POST /api/people/{person_id}/move`

Move someone's hours from one project to another for a window; their own team manager only.

- Calls `services/plans.py` `move_person`: A team manager moves someone's hours from one project to another for a window (20 Nov 2026, Aryan: people work on the Search refresh and on the launch; moving them from one to the other must show its ripple on the project they leave).
- Parameters: `person_id` (path, string, required)
- Body `MoveIn`: `from_project_id` (string, required); `to_project_id` (string, required); `from_date` (date, required); `to_date` (date, required); `hours_per_week` (number (optional)); `note` (string (optional))

### `POST /api/plans/{plan_id}/submit`

- Calls `services/plans.py` `submit_plan`: The team manager sends the plan to the program manager (REQUESTED -> IN).
- Parameters: `plan_id` (path, string, required)
- Body `Note`: `note` (string (optional))

### `POST /api/plans/{plan_id}/accept`

- Calls `services/plans.py` `accept_plan`: The program manager accepts an entered plan (IN -> ACCEPTED). Refused while a request is still unnamed (D03). Capacity flags do not block (D02). Accepting a new revision supersedes the previous accepted one, which is kept.
- Parameters: `plan_id` (path, string, required)
- Body `Accept`: `expected_revision` (integer (optional))

### `GET /api/plans/{plan_id}`

- Calls `services/plans.py` `plan_view`: A plan with its allocations, flags and (for privileged roles only) cost.
- Parameters: `plan_id` (path, string, required)

### `GET /api/staffing-requests`

The requests for cover the acting person may see: all (program manager) or their teams' (team manager).

- Calls `services/staffing_requests.py` `visible`: The requests this person may see, newest first.

### `POST /api/staffing-requests`

Ask for a person to cover work on a project, week by week (the program manager).

- Calls `services/staffing_requests.py` `create`: Send a request for a person to cover work on a project (the program manager).
- Body `StaffingRequestIn`: `project_id` (string, required); `person_id` (string, required); `weeks` (list of CoverWeekIn, required); `covers_person_id` (string (optional)); `reason` (string (optional)); `moved_to` (string (optional)); `note` (string (optional))

### `POST /api/staffing-requests/{request_id}/decide`

Approve or deny a waiting request (the person's team manager). Approving books the cover, week by week.

- Calls `services/staffing_requests.py` `decide`: Approve or deny a waiting request (the asked person's own team manager). Approving writes one cover allocation per week, all or nothing.
- Parameters: `request_id` (path, string, required)
- Body `TimeOffDecisionIn`: `decision` (APPROVED · DENIED, required)

## work

### `POST /api/deliverables/{deliverable_id}/checkins`

- Calls `services/checkins.py` `record_checkin`
- Parameters: `deliverable_id` (path, string, required)
- Body `CheckIn`: `done` (number (optional)); `total` (number (optional)); `forecast_end` (date, required); `reason` (string); `note` (string (optional)); `lifecycle` (string (optional)); `criteria` (object); `resource_change` (ResourceChange (optional)); `based_on_update_id` (string (optional)); `corrects_update_id` (string (optional))

### `POST /api/deliverables/{deliverable_id}/resource-change/preview`

- Calls `services/checkins.py` `preview_resource_change`: The D04 re-forecast suggestion for a resource change, before anything is saved.
- Parameters: `deliverable_id` (path, string, required)
- Body `ResourceChange`: `away_person_id` (string, required); `cover_person_id` (string (optional)); `cover_familiarity` (UNSPECIFIED · FAMILIAR · NEW_TO_PROJECT); `from` (date, required); `to` (date, required); `ramp_curve` (list of number (optional))

### `POST /api/deliverables/{deliverable_id}/impediments`

- Calls `services/workflow.py` `raise_impediment`
- Parameters: `deliverable_id` (path, string, required)
- Body `ImpedimentIn`: `kind` (BLOCKER · RISK, required); `name` (string, required); `description` (string (optional)); `caused_by_dependency_id` (string (optional)); `target_resolution` (date (optional))

### `POST /api/impediments/{impediment_id}/state`

- Calls `services/workflow.py` `update_impediment`
- Parameters: `impediment_id` (path, string, required)
- Body `ImpedimentState`: `state` (string, required); `note` (string (optional))

### `POST /api/milestones/{milestone_id}/signoffs`

- Calls `services/workflow.py` `sign_gate`
- Parameters: `milestone_id` (path, string, required)
- Body `SignIn`: `outcome` (string, required); `rationale` (string (optional))

### `POST /api/dependencies/{dependency_id}/contract`

- Calls `services/workflow.py` `change_contract`: Propose new terms on a dependency: a new handoff version (D08).
- Parameters: `dependency_id` (path, string, required)
- Body `ContractIn`: `terms` (string, required); `kind` (string (optional))

### `POST /api/handoffs/{handoff_id}/agree`

- Calls `services/workflow.py` `agree_contract`: The receiving team's manager agrees the latest version (per version, D08).
- Parameters: `handoff_id` (path, string, required)

### `POST /api/consumers/{consumer_id}/ack`

- Calls `services/workflow.py` `acknowledge`
- Parameters: `consumer_id` (path, string, required)
- Body `AckIn`: `state` (string, required); `note` (string (optional))

### `POST /api/handoffs/{handoff_id}/remind`

- Calls `services/workflow.py` `remind_contract`: Ask the receiving team again to agree the latest version (proposal P10, "Notify"). The program manager or the changing team's manager sends it; each reminder is its own notification.
- Parameters: `handoff_id` (path, string, required)

## scenarios

### `POST /api/projects/{project_id}/scenarios/preview`

- Calls `services/scenarios.py` `preview`
- Parameters: `project_id` (path, string, required)
- Body `ScenarioIn`: `changes` (list of ScenarioChange, required); `question` (string (optional)); `previous_id` (string (optional))

### `POST /api/projects/{project_id}/scenarios`

- Calls `services/scenarios.py` `create`: Save a proposed scenario with its computed result; ask leadership when it adds cost.
- Calls `services/scenarios.py` `scenario_view`
- Parameters: `project_id` (path, string, required)
- Body `ScenarioIn`: `changes` (list of ScenarioChange, required); `question` (string (optional)); `previous_id` (string (optional))

### `GET /api/projects/{project_id}/scenarios`

- Calls `services/scenarios.py` `scenario_view`
- Parameters: `project_id` (path, string, required)

### `POST /api/scenarios/{scenario_id}/decide`

- Calls `services/scenarios.py` `decide`: The program manager accepts or rejects a proposed scenario (D07).
- Calls `services/scenarios.py` `scenario_view`
- Parameters: `scenario_id` (path, string, required)
- Body `Decision`: `outcome` (string, required); `note` (string (optional))

### `POST /api/scenarios/{scenario_id}/apply`

- Calls `services/scenarios.py` `apply`: Apply a reviewed scenario atomically (D07). See the module text for the checks.
- Parameters: `scenario_id` (path, string, required)
- Body `ApplyIn`: `confirmation_reason` (string (optional))

## decisions

### `POST /api/projects/{project_id}/budget-requests`

- Calls `services/approvals.py` `request_budget`: The program manager sends the plan roll-up to leadership (P19).
- Parameters: `project_id` (path, string, required)
- Body `Note`: `note` (string (optional))

### `POST /api/decisions/{approval_id}`

- Calls `services/approvals.py` `decide_budget`: Leadership approves or rejects a pending budget request. A reason is kept when given; D07 does not require one for either outcome, so none is demanded.
- Parameters: `approval_id` (path, string, required)
- Body `Decision`: `outcome` (string, required); `note` (string (optional))

## notifications

### `POST /api/people/{person_id}/offer`

- Calls `services/notifications.py` `offer`: A team manager tells the program manager that a person has free hours, or asks for cover while they are away (proposal P15/P17). Cross-project allocation is the program manager's decision (D06), so this is a message with the computed figures, never a change. Only the person's own manager, or the program manager, sends it.
- Parameters: `person_id` (path, string, required)
- Body `OfferIn`: `kind` (hours · cover, required); `from_date` (date, required); `to_date` (date, required); `note` (string (optional))

### `GET /api/notifications`

- Calls `services/notifications.py` `feed`: The actor's own notifications, newest first.
- Parameters: `project_id` (query, string (optional))

### `POST /api/notifications/{notification_id}/respond`

- Calls `services/notifications.py` `respond`: Acknowledge or dispute one's own notification. A dispute tells the program manager (a visible issue), and changes nothing else (D07, D08). A reason is kept when given; D12 records the fact, actor and time and does not require one.
- Calls `services/notifications.py` `as_dict`
- Parameters: `notification_id` (path, string, required)
- Body `NotificationResponse`: `state` (ACKNOWLEDGED · DISPUTED, required); `note` (string (optional))

## intake

### `POST /api/teams`

- Calls `services/intake.py` `create_team`
- Body `TeamIn`: `name` (string, required); `team_type` (DELIVERY · SIGN_OFF); `calendar_id` (string); `manager_person_id` (string, required); `capability` (string (optional)); `icon` (string (optional))

### `POST /api/teams/{team_id}/people`

- Calls `services/intake.py` `add_person`
- Parameters: `team_id` (path, string, required)
- Body `PersonIn`: `name` (string, required); `title` (string (optional)); `level` (JUNIOR · MID · SENIOR · LEAD, required); `weekly_hours` (number); `skills` (list of object)

### `POST /api/teams/{team_id}/people/import`

h53: check (apply false) or add (apply true) the people in a file, all or nothing (D11).

- Calls `services/intake.py` `import_people`: Check, and with `apply` add, the people in a file for one team. Columns: name (required), title, level (Junior, Mid, Senior or Lead; required), weekly_hours (defaults to the team's full week).
- Parameters: `team_id` (path, string, required)
- Body `ImportIn`: `rows` (list of object, required); `apply` (boolean)

### `POST /api/teams/import`

h53: check (apply false) or create (apply true) the teams in a file, all or nothing (D11).

- Calls `services/intake.py` `import_teams`: Check, and with `apply` create, the teams in a file. Columns: name (required), type (Delivery or Sign-off; default Delivery), working_week (Monday to Friday or Sunday to Thursday; default Monday to Friday), manager (the name of an existing person who can log in; required).
- Body `ImportIn`: `rows` (list of object, required); `apply` (boolean)

### `POST /api/people/{person_id}/availability`

- Calls `services/intake.py` `add_availability`
- Parameters: `person_id` (path, string, required)
- Body `AvailabilityIn`: `from_date` (date, required); `to_date` (date, required); `fraction` (number, required); `reason` (PTO · LEAVE · TRAINING · ONBOARDING · PARTIAL_ALLOCATION · OTHER, required); `description` (string (optional))

### `POST /api/projects`

- Calls `services/intake.py` `create_project`: Create a project with its structure. `payload` keys: name, short_name, subtitle, description, kind, start, target, team_ids, phases, milestones, deliverables, dependencies, request_plans. Structure items refer to each other by a local `key`; the server issues the IDs.
- Body `ProjectIn`: `name` (string, required); `short_name` (string (optional)); `subtitle` (string (optional)); `description` (string (optional)); `kind` (string); `start` (date, required); `target` (date, required); `team_ids` (list of string, required); `phases` (list of object); `milestones` (list of object); `deliverables` (list of object); `dependencies` (list of object); `request_plans` (boolean); `plan_note` (string (optional))

## time off

### `GET /api/time-off`

The requests the acting person may see: all (program manager), their teams' (team manager), or their own.

- Calls `services/timeoff.py` `visible`: The requests this person may see, newest first.

### `POST /api/time-off`

Send a request for time away: for yourself (an engineer may, without a login), or as their team manager.

- Calls `services/timeoff.py` `create`: Send a request for time away. Returns the request as the screens read it.
- Body `TimeOffIn`: `person_id` (string, required); `from_date` (date, required); `to_date` (date, required); `reason` (PTO · LEAVE · TRAINING · OTHER, required); `fraction` (number); `note` (string (optional))

### `POST /api/time-off/{request_id}/decide`

Approve or deny a waiting request (the person's team manager). Approving records the time off.

- Calls `services/timeoff.py` `decide`: Approve or deny a waiting request (the person's own team manager only). Approving records the time off (intake.add_availability) in the same transaction.
- Parameters: `request_id` (path, string, required)
- Body `TimeOffDecisionIn`: `decision` (APPROVED · DENIED, required)

## admin

### `GET /api/assumptions`

- Calls `services/admin.py` `assumptions`: The assumption register; restricted entries are omitted for non-privileged roles (D06).
- Parameters: `include_superseded` (query, boolean)

### `PUT /api/assumptions/{key}`

- Calls `services/admin.py` `update_assumption`
- Parameters: `key` (path, string, required)
- Body `AssumptionIn`: `value` (any, required); `statement` (string (optional)); `rationale` (string (optional))

### `GET /api/rates`

- Calls `services/admin.py` `rates`
- Calls `can`

### `POST /api/rates`

- Calls `services/admin.py` `set_rate`
- Body `RateIn`: `level` (JUNIOR · MID · SENIOR · LEAD · POOL, required); `hourly_rate` (number, required); `effective_from` (date (optional))

### `POST /api/projects/{project_id}/cost-items`

- Calls `services/admin.py` `add_cost_item`
- Parameters: `project_id` (path, string, required)
- Body `CostItemIn`: `kind` (TOOL · LICENSE · CONSULTANT · OVERHEAD, required); `description` (string, required); `amount` (number, required); `planned_on` (date (optional))

### `DELETE /api/cost-items/{cost_item_id}`

- Calls `services/admin.py` `remove_cost_item`
- Parameters: `cost_item_id` (path, string, required)

## assistant

### `GET /api/assistant/status`

Whether a model service is reachable with the visitor's key (headers) or the server's (backend/.env); never returns the key.

- Calls `services/assistant_svc.py` `status`: Configured (settings present) and connected (the service accepted the key and listed its models). `source` says whose key: "visitor" (sent by this browser) or "server" (backend/.env or the deployment's settings). Never returns the key.

### `POST /api/assistant`

A program manager's question about a project, answered by the configured model from the facts the app sends. Proposes only (D12): nothing is written.

- Calls `services/assistant_svc.py` `ask`
- Calls `can`
- Body `AssistantIn`: `project_id` (string, required); `question` (string, required); `facts` (string); `history` (list of AssistantTurn)
