# Detailed rules: the golden rules for the build

**All twelve decisions below are APPROVED (Aneesh, 28 September 2026) and are the golden rules for the database, backend and frontend integration.** They were written as recommended implementation choices and are approved as written, with one amendment to D05 recorded in the decision record at the end of this file. Approval here is the team's approval for the synthetic proof of concept; it is not sponsor sign-off. Record sponsor validation separately if it is received later.

Every schema, migration, seed, service and screen built from here cites the D-ID it implements. A detail these rules do not cover is not assumed: it is asked for and recorded here before it enters the code.

## D01 — Calendar and dependency timing

Use Mon–Fri as the normal delivery calendar, retaining the existing Reliability Sun–Thu work calendar as an explicit synthetic team exception. Seed the six named company holidays. **Proposed, unconfirmed observance:** Saturday fixed-date holidays observed Friday; Sunday holidays observed Monday; editable per year/calendar. Do not add all federal holidays.

Treat dates as date-only business values, not browser-local timestamps. A finish-to-start dependency with zero lag starts on the successor's next working day after the upstream finish. A positive lag skips that many additional successor working days. Measure deliverable duration in its owner's working days, including its start and end when both workdays. Example: Friday finish + zero lag + ordinary Mon–Fri calendar gives Monday start, or Tuesday when Monday is a holiday. A calculated nonworking finish rolls forward; an explicitly valid Friday date stays Friday. No inferred time-of-day cutoff. Show exact before/after dates; label business-day and calendar-day differences distinctly.

This is more precise than W5-T 6:57–9:14. Cross-calendar rules and observed dates need this approval before implementation.

## D02 — Capacity, availability and multi-project allocations

Keep arbitrary internal projects in storage and seed two projects to prove the 20h+20h case. Each person has base weekly capacity, normally 40h; dated availability reduces that capacity. Date ranges are inclusive. For a five-day work pattern, 20h/week contributes 4h per working day; holidays remove working days without redistributing those hours automatically.

**Proposed:** compare requested hours and available hours over the same selected dates on every view. Keep demand visible on PTO days so a booking conflict is not erased. Zero capacity plus positive demand shows a conflict, not 0% utilization. Exactly full capacity is not over-capacity; a part-time person's 30h request against 20h availability is over-capacity even below 40h. Warnings do not block valid saves. No automatic overtime rate premium.

Reject overlapping entries for the same person/project interval unless the edit explicitly replaces/splits the old interval; different projects may overlap and are summed. Prevent ambiguous overlapping availability periods rather than taking the first matching row. Availability fraction is relative to base capacity, applied once; migration must distinguish an existing part-time baseline from a temporary reduction. Compute simultaneous peak demand from dated intervals, not the sum of separate non-overlapping project peaks. Derive assigned/unassigned/away; a mixed week shows its date-specific details.

Evidence: R03/R07–R09. Exact interval, PTO, part-time and aggregation conventions are proposed.

## D03 — Rates, forecast budget and actual cost

Retain synthetic hourly rates initially: lead $150, senior $120, mid $90, junior $60; the existing contract pool uses $100 pending its mapping in D05. Version rates with effective dates. Price named allocations using applicable individual/level rates, with decimal money rounded at the displayed total. Rates are editable by privileged management, not team managers who cannot view cost.

Compute **forecast labor cost** from dated planned allocation hours × rate; do not reduce paid hours using a productivity factor. An unresolved PTO allocation remains planned demand/cost until a manager revises it, and is flagged. No blended team rate where named people exist. An unnamed resource request is provisional, clearly estimated, and must be resolved before the plan is accepted.

Add explicit non-labor forecast line items for tools, licenses, consultants and overhead, avoiding a consultant counted both in an allocation and a cost line. Compare forecast total with approved budget: exact currency equality means “met”; no hidden tolerance. Do not call forecast allocations “actual spend.” Actual expense recording/import and timesheets are deferred until separately specified; show actuals as unavailable, not zero.

Evidence: R11/R21. Rates, rounding, non-labor structure and equality are POC choices requiring approval.

## D04 — Ramp-up and resource-change assumptions

No universal senior/junior speed multiplier. Managers can optionally select “already familiar” or “new to this project.” **Proposed synthetic default:** familiar = 100% effective contribution; new-to-project = 50%, 75%, 90%, 100% in successive working weeks from the join date. Missing optional context defaults to familiar with the assumption shown. The manager can change the curve before simulation. These percentages are proposed here, not approved in W5.

Use contribution factors only to estimate productive effort. Paid allocation hours and cost stay separate. Do not also apply the old cover-delay factor or a second seniority multiplier to that same loss. Do not impose the student's “recover at most half” cap. No new-hire six-month model or individual performance profiling.

The what-if engine may suggest an earlier/later finish from remaining effort and effective allocated capacity, but must label it as a proposal, expose the inputs, preserve a manager-entered forecast until explicit application, and avoid implying an exact prediction. Resource-to-deliverable work assignment must be explicit before allocating project-wide capacity to a particular deliverable; unassigned effort cannot be counted twice.

Evidence: R10/R12/R13. This numeric default and the distinction from legacy cover logic particularly need approval.

## D05 — People, functional teams and contract capacity

Preserve the fourteen current functional teams and their visible membership. Materialize membership and ownership mappings now calculated from array position/ID rules; keep the ten legacy team IDs in an import mapping. Do not create fourteen unrelated managers: one person may manage both functional teams split from one source team. Derive the existing top-down org chart from those relationships without restyling it.

Unify managers and engineers as PERSON records, with separate scoped role assignments and optional login capability; match by explicit IDs/mappings, never by display name. Preserve `RS-CU01` as a clearly labeled pooled resource through a small resource-kind extension rather than inventing a human identity or silently deleting it. Keep historical source IDs for traceability.

Evidence: R02/R04/R19 and ERD PERSON/TEAM/ROLE_ASSIGNMENT; fourteen teams and the pooled-resource exception are existing fixture decisions, not sponsor organization facts.

## D06 — Permissions and management exceptions

Use scoped role permissions, not the P1/P2/P3 display mode as authorization. A PM manages projects and requests/accepts plans; owning team managers enter their people/hours. Preserve the existing team project-manager role's ability to enter that team's progress/forecast, but not staffing plans. An unrelated manager cannot edit those facts.

Budget, rates, phase buffers and hard stops are returned only to the authorized PM, portfolio manager or leadership for the relevant scope. Team-manager API responses, exports, errors and scenario explanations must omit restricted values, not merely hide them visually. Leadership/portfolio views remain read-only for ordinary facts; preserve the existing **leadership budget-approval exception** and gate signatures only for explicitly assigned gate approvers. Portfolio managers do not gain budget-approval rights just by sharing the P3 view. Multiple roles combine permissions within their actual scopes.

This reconciles the older “P3 read-only” wording with current `rights.js`. W4 confirms broad principles; exact exceptions and project scope need approval. Do not introduce enterprise SSO in this POC (D11).

## D07 — Scenario review and application

Upstream edits recalculate impacts and notify the PM; they do not silently rewrite downstream baseline commitments. A scenario is a versioned proposal containing all requested field changes, the source-data revision, relevant assumption/rate/calendar versions and a reproducible calculation result. IDs must be unique even if project, source deliverable and date are the same but resource changes differ.

Retain explicit PM application of a reviewed scenario, updating forecasts and notifying affected owners. Acknowledgment/dispute does not undo it automatically. Any proposed staffing change still requires the owning team manager's accepted revised plan; PM scenario approval cannot bypass that ownership. A change requiring extra approved budget obtains leadership approval first; date-only scenarios do not automatically require leadership. Record the privileged user's confirmation/reason when applying beyond an internal hard stop; preserve the warning rather than refuse on capacity alone.

Apply all authorized changes, audit records and notifications atomically; reject stale scenario revisions and duplicate application. Keep the old baseline unless a separate authorized rebaseline action is requested. The proposed states are draft → proposed → accepted/rejected → applied, with resubmission as a new revision.

Evidence: R16/R17, ERD and the existing explicit-apply UI decision. Exact state machine and permission exceptions remain proposed.

## D08 — Gates, sign-offs and handoff agreement

Preserve existing explicit gate-approver assignments, including QA/Security on G3A, G3B, G4 and G5. Do not infer that every readiness gate or every deliverable requires both. Model required signers per target/kind, using actual scoped roles rather than a global role-name match.

**Proposed conservative roll-up:** all required approvals must be approved; qualified or waived outcomes remain “needs decision” unless that target's policy explicitly permits them with rationale. Rejected approval prevents a passed outcome. No required-signoff configuration means not configured, not automatically passed. Append corrections/superseding decisions instead of erasing history.

Handoff acknowledgment refers to the specific version. A new terms version invalidates the old agreement for those new terms and notifies both owner managers. Disagreement raises a visible issue but does not erase a dependency. Sign-off per deploying deliverable versus gate and readiness-gate participation remain sponsor questions; this proposal uses the existing explicit fixture configuration until answered.

## D09 — Lifecycle and derived health

Preserve legacy in-progress and cancelled facts during migration, extending the ERD's shorter lifecycle enumeration rather than falsely marking them accepted/closed. Store workflow decisions and inputs; calculate health, gate outcome, person state, cross-team flag and scenario impacts at read time with reasons.

For the first integration, preserve existing `RippleLogic` health precedence/labels behind the same UI, replacing only the calendar-dependent timing after D01 approval. Document those legacy thresholds as POC assumptions, not W4/W5 facts; no new arbitrary red/amber thresholds. Project completion requires all non-cancelled required deliverables closed and required gates passed; a date passing or progress reaching 100% alone is insufficient. A cancelled item remains visible in history and is excluded from required completion only through an authorized cancellation record. An empty project is not complete.

Evidence: ERD plus existing frontend contracts; the exact completion predicate and legacy-state extension require approval.

## D10 — Lossless migration rather than literal ERD compression

Treat all 22 ERD entities as the target domain coverage, allowing documented supporting relations. Retain a deliverable–milestone join: CMT-0027 feeds two milestones and CMT-0040 feeds none. A single required `milestone_id` would lose valid existing data. Preserve acceptance criteria, consumers, skills, readiness requirements, correction history and source/assumption links that the simplified image omits.

Use the latest frontend additions where deliberate (new users/roles and private buffer visibility), reconciling them explicitly with the richer older CSV provenance. Do not overwrite the CSV package or erase historical differences. Keep source hashes, ID mappings and an import report. Keep the existing assignments as provenance/optional work breakdown; 69 derived allocation rows are not 69 additional people or a second demand total.

Existing browser localStorage is outside the tracked-data inventory. Preserve it and provide a validated, previewable import if needed; do not auto-reset or silently import it into the shared database. Separate database files per local environment; migrations and deterministic synthetic seed definitions belong in Git, mutable runtime `.db` files do not.

## D11 — Structured entry and frontend integration

Use a local FastAPI service with SQLite, SQLAlchemy and Alembic as the initial implementation, keeping database access replaceable if measured POC performance requires PostgreSQL later. Keep the React app and its current design. Extract data access, hooks and small view components incrementally; no redesign or wholesale rewrite.

**Proposed entry rights/fields:** PM creates a team with name, delivery/sign-off type, working calendar and a manager reference. The owning team manager adds a person with name, title, level, base weekly hours and team; role assignment is separate from job title, with manager/login permissions not self-granted by arbitrary form fields. Level selects the privileged rate card without exposing pay values to team managers. Optional skills and onboarding context may be left blank. PM creates projects with dates and selected teams; team managers fill dated resource plans; PM accepts a complete plan.

Preserve the persona switcher in an explicit synthetic local-demo mode, while applying server-side role/ownership checks. It is not production authentication. No public deployment or production access implied. Before any shared deployment, choose real authentication separately. Add entry forms within existing Teams/People/Project panels using current primitives; any genuinely new view requires a separate concrete design review.

## D12 — Assumptions, notifications and assistant boundary

Store versioned assumptions with statement, value/unit, scope, provenance, author, date and superseded version. PM maintains project-wide assumptions; team managers may override only permitted staffing/ramp inputs for their own proposed scenario. Changes never silently rewrite already accepted scenario evidence. The existing 10% buffer remains a labeled synthetic assumption, visible only to privileged roles, until replaced by an approved project/phase constraint.

Keep in-app notifications for every forecast slip (existing UI decision), relevant capacity/availability changes, changed handoff terms and scenario application. Route to the PM and affected team managers; a manager of two teams receives both scopes. Deduplicate by event + recipient + revision. Store unread/acknowledged/disputed facts with actor/time; no email or chat sending is implied.

Build deterministic suggestions and their calculation explanations first. A later LLM uses those same validated tools/results, cannot invent records, and cannot apply changes or bypass approvals itself. No external model provider, credentials or transmission of meeting files is selected by this approval.

## Decision record

| Item | State | Approved by / date | Changes |
|---|---|---|---|
| D01–D04, D06–D12 | **Approved as written; golden rules** | Aneesh, 28 Sep 2026 | None |
| D05 | **Approved with an amendment; golden rule** | Aneesh, 28 Sep 2026 | The data source itself moves to fourteen teams. Beyond materializing the fourteen functional teams in the backend, the data foundation package is re-authored with fourteen teams, modeled the same way the ten were (team records with capability, working week and manager; members; owned commitments; requirement responsibility; role assignments). The ten legacy team IDs are kept in an explicit import mapping, and the ten-team package is kept unchanged as the historical version. |

Aneesh's words, 28 Sep 2026: "I approve all the proposed changes from D01 to D12. I want you to keep them as the golden rule. For D5, which keeps 14 teams by default instead of 10, I want to update the data source as well to 14 teams. I want to model that similarly to how you did for the 10 teams before."

Approval is the team's, for the synthetic proof of concept. It does not record sponsor approval of any rule, and nothing built from these rules may say otherwise.

## Details asked and answered during the build

Small details the golden rules do not settle are asked before they enter the code (Aneesh's instruction), and recorded here.

| Date | Detail | Answer (Aneesh) | Where it applies |
|---|---|---|---|
| 28 Sep 2026 | Four team managers are hands-on engineers in the source data (the Product Data, Pricing, Search and Security managers are each one of their team's engineers, linked by ID), while the application showed them as two different people. | **One person, with the manager's name.** The four managers carry their own project hours; the four engineer names the application used for them retire. | Backend seed overlay (display names); PERSON records (D05). The data package already links each resource to its user and is unchanged. |
| 28 Sep 2026 | Q1 · Which teams are sign-off teams (ERD TEAM.team_type). The type is a stored label; gate signers come from role assignments. | **Quality Assurance and Security are SIGN_OFF; the other twelve DELIVERY.** As built. | `backend/seeds/display_overlay.json` |
| 28 Sep 2026 | Q2 · Gate G2C with one qualified sign-off, backed by the program manager's recorded waiver APR-0050. | **G2C passes with a qualified sign-off and its rationale; every other gate stays strict (D08).** As built. | `backend/seeds/backend_reference.json` gate_policies |
| 28 Sep 2026 | Q3 · When a saved what-if is stale and refused on apply (D07). | **Stale only when a fact the schedule is computed from has changed** (forecasts, dependencies, planned and gate dates, holidays); a revised plan does not make it stale. As built. | `services/scenarios.py` schedule_fingerprint |
| 28 Sep 2026 | Q4 · The approved budget when leadership approves a what-if that adds cost. | **On apply, the approved budget rises by exactly the approved added cost**, logged against the scenario; a project with no approved budget keeps none. As built. | `services/scenarios.py` apply, `services/approvals.py` |
| 28 Sep 2026 | Q5 · The re-forecast when remaining work outlasts the planned assignment windows. | **The last assigned people continue at the same share of their week** until the work is done, in both the with-change and without-change projections. As built. | `services/effort.py` |
| 28 Sep 2026 | Q6 · How a project is judged late (charter F6). | **Late when the forecast launch is after the target date, on time otherwise, done when complete**; blocked and at-risk counts are shown beside it, never folded in (D09: no new thresholds). Shown on the Overview's Launch target card. As built. | `services/workspace.py`, Overview Launch target card |
| 28 Sep 2026 | Q7 · The date app writes carry in the synthetic demo. | **The snapshot clock:** the business date stays 5 Mar 2027 and each write is stamped one second after the previous one. As built. | `services/audit.py` |
| 28 Sep 2026 | Q8 · Where resource plans are entered once the app is connected. | **The program manager creates the project first; plans are entered and accepted on the project's Overview** (the Resource plans card, U1). As built. | `ripple-ui/src/App.tsx`, `ripple-ui/src/Builder.tsx` ProjectPlans |
| 28 Sep 2026 | Q9 · Who signs the two gates of a project created in Ripple. Found in the 28 Sep review; not listed before. In the launch data G1 is signed by the program manager and G5 by the program manager, QA and Security. | **Mirror the launch:** G1 Team readiness by the program manager who creates the project; G2 Go-live by that program manager plus the QA and Security managers (D08). **Built 28 Sep 2026** (the go-live gate had QA and Security only); test `test_new_project_gates_are_signed_as_on_the_launch`. | `ripple-ui/src/model.js` projectPayload; `services/intake.py` |
| 28 Sep 2026 | Q10 · Whether disputing a notification or declining a budget request needs a written reason. Found in the 28 Sep review: Stage 2 required one, Stage 3 made it optional without listing it. | **An optional note field under Dispute and Decline**; one click still works, and the note reaches the program manager or the requester. A dispute on a handoff contract keeps the package's required note (V-CC-02). **Built 28 Sep 2026**: "Add a note" in the row's text column, so the fixed button columns do not move; the note is kept on the answered row. | Inbox (`Notifications.tsx`, `App.tsx`); `services/notifications.py`, `services/approvals.py` |
| 28 Sep 2026 | Q11 · The ramp-up curve per scenario. A gap against D04 ("the manager can change the curve before simulation") and D12 (a team manager may override ramp inputs on their own scenario), found in the 28 Sep review: only the program-wide default existed and no screen edited it. | **Build it inline:** the four percentages editable inside the rule sentence of the resource-change block and the What-if, for that scenario only; the server stores the curve used with the scenario; the program-wide default (ASM-A05) stays the program manager's. **Built 28 Sep 2026**, with one difference from the wording above: the curve is edited in the resource-change block, where a named cover is chosen. The What-if's resource option adds unnamed hours, which have no person to ramp, so a curve has nothing to act on there; a scenario swap accepts the curve through the API and stores it with the change. A curve set for one change follows the same rule as the default (1–12 weekly shares, rising, ending at 100 %). The review also found that a scenario swap with no familiarity defaulted to "new to this project", against D04; blank now follows ASM-A06 (familiar), as in check-ins. Tests: `test_a_curve_set_for_one_change_is_used_shown_and_stored`, `test_blank_familiarity_is_familiar_and_a_swap_can_carry_its_own_curve`. | `services/effort.py`, `services/scenarios.py`; `Panels.tsx` ResourceChange and ScenarioPanel |


## Details proposed during the build (all answered 28 Sep 2026)

While building Stages 2 and 3 without a live channel, the details below came up that D01–D12 do not settle. Each was implemented as a clearly labelled default, in one place, so it could be changed. Aneesh answered all of them on 28 Sep 2026, together with Q9–Q11 found in the review that day; the answers are in the table above. This table keeps the reasoning as proposed.

| # | Detail | Proposed default in the code | Why this default | Where it lives |
|---|---|---|---|---|
| Q1 | Which teams are sign-off teams (ERD TEAM.team_type) | Quality Assurance and Security are SIGN_OFF; the other twelve are DELIVERY | D08 names QA and Security as the signers on G3A, G3B, G4 and G5 beyond their own deliverables | `backend/seeds/display_overlay.json` |
| Q2 | Gate G2C passes with one qualified sign-off | Its gate policy allows QUALIFIED with a rationale; every other gate uses the strict default | The package records the program manager's waiver (APR-0050) carrying the stock criterion to G4, and records G2C as passed | `backend/seeds/backend_reference.json` gate_policies |
| Q3 | What "stale" means for a scenario (D07) | Stale when any fact the schedule is computed from has changed since: forecasts, dependencies, planned and gate dates, holidays. A team manager's revised plan, which a staffing change requires, does not make it stale | With a project-wide revision counter a staffing scenario could never be applied, because the plan revision D07 requires would itself make it stale | `services/scenarios.py` schedule_fingerprint |
| Q4 | Leadership's approval of a what-if that adds cost | The request carries the added cost. On apply, a project with an approved budget has it raised by that amount; a project without one keeps none | D07 says extra budget is approved first; it does not say how the approved figure changes | `services/scenarios.py`, `services/approvals.py` |
| Q5 | The re-forecast when the remaining work outlasts the planned assignment windows | The last assigned people continue at the same fraction | Without it, work that runs past the planned windows would never finish in the model; the rule affects the with-change and without-change projections equally | `services/effort.py` |
| Q6 | The project-level status (charter F6), shown on the Overview's Launch target card | LATE when the forecast launch is after the target date, ON_TIME otherwise, DONE when complete; counts of blocked and at-risk deliverables are shown beside it, not folded in | F6 asks for red when inputs push the project past its target; D09 forbids new thresholds beyond that | `services/workspace.py` |
| Q7 | The clock for app writes in the synthetic demo | The business date stays on the snapshot (5 Mar 2027); each write is stamped one second after the previous one, starting at the snapshot | Wall-clock dates (2026) would sort new check-ins before the seeded history | `services/audit.py` |
| Q8 | Where resource plans are entered once the app is connected | The program manager creates the project on the canvas first; the server asks each team for its plan; team managers enter and the program manager accepts on the project's Overview | Plans belong to a project on the server and every write is checked against the person's team (D06, D11); on the canvas there is no project yet to hold them | `ripple-ui/src/App.tsx` (create), `ripple-ui/src/Builder.tsx` ProjectPlans |

## Findings for the data workstream

| # | Finding | Evidence | Suggested fix | Decision (Aneesh, 28 Sep 2026) |
|---|---|---|---|---|
| F1 | The three Reliability deliverables (C-29, C-30, C-31) end on Fridays, but Reliability works Sunday to Thursday (ASM-0012). Under D01 and the sponsors' rule, a finish on a non-working day moves to the next working day, so they show two days late and gate G4 appears to move from 16 Apr to Sunday 18 Apr. | Backend schedule versus the frontend's calendar-day engine (verification.md, Stage 2) | Re-author the three windows to end on Thursdays in a PKG-0003 correction, or accept the two-day roll and say so in the demo | **Correct the data:** the three windows end on Thursdays (15 Apr, 15 Apr, 6 May) in a recorded PKG-0003 correction; the v0.2 package stays unchanged. **Done 28 Sep 2026:** amendment AM-31 in `scripts/upgrade_pkg0002_to_pkg0003.py` (source SRC-0031, 3 commitments and 6 assignments, a new guard rail for Sunday-to-Thursday windows); both verifiers unchanged in result; G4 forecast back to 16 Apr. |
| F2 | Charter v3.1 and RAID assumption 12 still describe a 1.5–2.5× seniority speed factor and a labour-only POC budget with non-labour costs as candidate scope. D04 (no universal seniority multiplier) and D03 (explicit non-labour cost lines) were approved later, on 28 Sep. | Charter v3.1 scope layer 2 and candidate scope; RAID Assumptions row 12 | Align the charter and the RAID log with D03 and D04 through change control | **A change note** in the repo with the exact replacement wording for the charter and the RAID row, no sponsor names; Aneesh takes it through the team's change control. The Word and Excel files are not edited here. **Drafted 28 Sep 2026:** `docs/backend-w4-w5/charter-raid-change-note.md`; waiting on change control. |

## Stage 3 screen changes (accepted by Aneesh, 28 Sep 2026)

Connecting the screens to the service needed the changes below. Each one is built on the branch, uses only the existing components and palette, and can be reverted on its own. Aneesh accepted them on 28 Sep 2026: U1 with Q8; U2 and U3 individually; U4–U8 and U10 together, as changes that follow directly from approved rules. U9 needed no decision: it is the agreed fix for review finding R-01. The pictures are in `docs/ui-review/build/s7-backend/`.

| # | Change | Where | Rule | Why it was needed |
|---|---|---|---|---|
| U1 | A "Resource plans" card on the Overview of a project that is still being planned (the builder's own plan table, reused) | Overview, projects other than the launch | D02, D03, D06, D11 | Plans are entered after the project exists (Q8). The launch has no card, because its plans come from the package |
| U2 | The team sheet's "additional hours" figure becomes named people with weekly hours and dates, with the server's over-capacity check before saving | Team sheet · Capacity & allocation | D02, D06 | An allocation is a person, a project, hours and dates (D02). A team-level figure cannot be priced or checked |
| U3 | Three small entry forms: add a person (team sheet), record availability (person sheet), New team (People & capacity) | Existing sheets and page heading | D11 | D11 asks for structured entry instead of editing files |
| U4 | The hourly-rate field is removed from What-if; the added cost is the server's, from the rate card | What-if · Resource option | D03 | Rates come from the rate card, not from a typed figure |
| U5 | The cover factor in the resource-change rule becomes a choice: familiar with the project, or new to it | Deliverable sheet · capacity lost | D04 | D04 replaced the seniority factor with ramp-up by familiarity |
| U6 | A reason field in the confirmation when applying past the internal limit (program manager only) | What-if · confirmation dialog | D07 | D07 requires the reason to be recorded with the applied scenario |
| U7 | The Inbox "Recipient" chip is hidden when connected; the count reads "N routed to you" | Inbox · Notifications | D12 | The server stores one notification per recipient, so every item is already the viewer's |
| U8 | "Agree v2" for the receiving team's manager on a changed contract; "Notify" sends a stored reminder | Contract detail | D08 | The agreement is per version and must be recorded (D08) |
| U9 | The synthetic marker stays visible on narrow screens as "Synthetic data" | Top bar | CLAUDE.md, review finding R-01 | R-01 is a known defect with an agreed fix |
| U10 | The footer reads "Connected to the Ripple service · synthetic data"; the Reset dialog explains that it clears only the layout and names the reset command | Footer, Reset dialog | D11 | The data no longer lives in the browser |

## W4–W5 follow-up (decided by Aneesh, 29 Sep 2026)

A second reading of the W4 and W5 transcripts and minutes found no requirement missing and seven only partly met; in each the server computed something no screen used. The follow-ups below were put one at a time with a recommended option; Aneesh took the recommended option each time and saw screenshots before any screen change merged.

| # | Decision | Rule | State |
|---|---|---|---|
| A | The launch gets a synthetic approved budget of $480,000 (approval APR-A01, change log LOG-A001), so its budget card shows an outcome | D03 | Built, `ce7ef38` |
| B | The What-if explains why each date moves, from the server's own preview, before any language model (h38; refined by h41) | D07, D12 | Built, `9d8160b`, `6a59a6c` |
| C | The assumptions Ripple calculates with are listed on the Activity tab; the program manager edits the two ramp-up ones (h39; wording h46; editor h50) | D04, D12 | Built, `a63cb94`, `48ec8e5`, `7b5838b` |
| D | Non-labour cost lines are listed in the budget card and entered there by the program manager (h40), who can also remove one (h45) | D03, D06 | Built, `10da1f7`, `84f5b78` |
| E | PKG-0003 AM-32: the cutover sequence as three dependencies (C-27 → C-26, C-26 → C-31, C-26 → C-28), so a late cutover plan reaches the launch; ASM-0039 supersedes ASM-0022 | D08, D10 | Built, `a565a18` |
| F | The charter and RAID wording in `charter-raid-change-note.md` is applied by Aneesh through the team's change control | D03, D04 | With Aneesh |
| G | Importing people and teams from a file is deferred; structured forms only | D11 | Deferred |
| — | The sponsor's document names leave the backend notes, seeds and two code comments; neutral labels, with the source manifest's sha256 identifying each original. The prohibited-terms check reads only data and seed values, so file names had slipped through | CLAUDE.md | Built, `c86be77` |

Open, not decided: an optional C-25 → C-26 dependency, so a late search test exit would also reach the cutover (a data change, for the data workstream).

## Open items closed (decided by Aneesh, 30 Sep 2026)

Aneesh asked for every item left open on 29 Sep to be closed. Each was put as a question with a recommended option where a choice was his; he took the recommended option each time. Screen changes are built on their own branches and merge only after he has seen them.

| Item | Decision | Rule | State |
|---|---|---|---|
| C-25 → C-26 (open above) | The five test exits gate the cutover: PKG-0003 AM-34, DEP-0045 to DEP-0049 (C-25.1–C-25.5 → C-26). C-25 is a parent the schedule does not roll up, so a single C-25 → C-26 edge would move nothing (measured). The baseline launch stays 23 Apr; a C-05 slip to 19 Mar now moves it to 30 Apr. ASM-0040 supersedes ASM-0039 | D08, D10 | Built, `7bbdba4`; test `2cdece2` |
| Data-package citations | PKG-0003 AM-33: fifteen source citations titled with the sponsor's file names become neutral labels; locators, dates and notes unchanged; the upgrade script refuses to write if a prohibited term appears in the package, and the backend name scan now splits words at case changes | CLAUDE.md | Built, `7bbdba4`, `0f7dcf4`; test `2cdece2` |
| F | Applied as the change note words it, to new versions beside the originals (outside Git): project charter v3.2 (the four passages and a v3.2 revision row dated 30 Sep 2026) and RAID log 3 (assumption 12 reworded, assumption 13 added, row 12 heightened to show its text). The originals are unchanged. Not changed, for Aneesh to decide: the charter's page footer still reads "Version 3.0" (as in v3.1), its revision history has no v3.1 row, and the RAID log's "Last Reviewed" still reads 9/25/2026 | D03, D04 | Done, 30 Sep 2026 |
| G | Built, reversing the deferral. Asked while building: the design first described (the program manager imports people) conflicts with D06/D11, which let only a team's own manager add people. Decided: two entry points, rules unchanged. A team's manager imports people beside "Add a person"; the program manager imports teams beside "New team". Every row is checked with the form's own rules and nothing is added until every row passes | D06, D11 | Built, `25500cc` (picked 30 Sep) |
| Duplicates | 174 sync-duplicate files committed by "backend Updates" (PR #11) are untracked, kept on disk | — | Done, `1306e0b` |
| 39 px field floor | Compact controls keep their declared height (h51) | — | Built, `f847eee` (picked 30 Sep) |
| Recipient initials | Each Inbox recipient is a separate circle (h52) | — | Built, `d5fcbe9` (picked 30 Sep) |

## Role views connected (decided by Aneesh, 1 Oct 2026)

Aryan's branch `codex/role-views-polish` (29 Sep) was built before the backend existed and kept its facts in the browser. Decided on 1 Oct:

- **Branch.** `main` (PRs #10–#13) is merged into Aryan's branch itself, not a new branch; his commits keep their authorship. Aneesh pushes.
- **Connected behaviour (D06, D11).** Signing in loads that person's workspace from the service, redacted per role; the demo password rule chooses who acts, as the persona switcher did. Every save the service has an endpoint for goes through main's `act()`: add person (`POST /teams/{team}/people`), time off (`POST /people/{id}/availability`, D02), Accept/Start/Mark delivered (a check-in carrying the stage, under `check_transition`, D09), Acknowledge (`POST /notifications/{id}/respond`), leadership decisions (`POST /decisions/{id}`). The browser keeps no facts when connected.
- **Not connected, shown disabled with the reason** (`ripple-ui/src/roles/store.ts` `NOT_CONNECTED`): proposing a deliverable to a team (in scope, F1; needs an endpoint, below); approving or sending back a delivery (out: no such rule, D08/D09; removed from the board on 1 Oct, RV7 in `DECISIONS.md`); a typed budget amount (out: the budget is set by deciding the program manager's request, F14; removed, RV6); removing time off (no endpoint; a period is replaced, D02).
- **Backend items raised by the plan** (`docs/role-views/PLAN.md` §6): `POST /api/projects/{project_id}/deliverables` (program manager adds a deliverable, lifecycle PROPOSED, the owning team accepts under its right); optionally `DELETE /api/availability/{id}` under the team manager's right. Neither is built; each is asked for before it enters the code.
- **Rule fixes decided for the role views' offline calculations** (RV8): D02, D03, D09 as listed in `DECISIONS.md`.

## The Deliverables board's moves (decided by Aneesh, 2 Oct 2026)

Asked after rounds 8–12 of the role views' review, when the program manager found that no card on the connected board could be dragged: "did we lose the ability to move the cards?" — "I want them to move same as what Aryan intended." Aryan's board let the owning team and the program manager move a card forward; the 1 Oct integration had switched the program manager's drag off because the service lets only the owning team (or its project manager) record a check-in, which is how a stage moves (D06, D09).

| Item | Decision | Rule | State |
|---|---|---|---|
| The program manager's move | **A named D06 exception:** the program manager may move a deliverable's stage forward from the board. The service records it as a stage-only check-in (the lifecycle changes; progress, forecast and reason are restated as they stand; no criteria, no resource change) under the program manager's own role assignment, and tells the owning team (D12). Any other check-in by the program manager is refused as before; D09 is unchanged (forward only; Delivered needs the work complete and every criterion met; a proposal is accepted by its team only; a deliverable closes through its team's check-in once every receiving team has confirmed receipt). | D06, D09, D12 | Built 2 Oct 2026: `services/checkins.py` `_acting_role`, `tests/test_rights_api.py`; the board (`roles/DeliveryBoard.tsx`) restores the program manager's drag and the panel's Start / Mark delivered |
| Moving a card back | Not restored: the service keeps D09's forward-only rule (moving back needs a rebaseline approval), so the board refuses it with that reason, for the program manager as for the team. Aryan's offline board allowed In progress → Accepted; that is the one difference left, for Aneesh to confirm. | D09 | As built |

## Cloud deployment and the assistant's keys (proposed by Aryan, 15 Oct 2026; awaiting Aneesh)

Aryan asked to take the proof of concept to the cloud: "frontend Vercel, backend Supabase … everything should be connected", with a public link, Vercel Analytics, and an Assistant tab where "people can just enter the API key". Built on `codex/cloud-launch` for Aneesh's review; each item below touches a golden rule and stands only once he agrees.

| Item | Proposal | Rule | State |
|---|---|---|---|
| Database | SQLite stays the local database. In the cloud the same schema and seed run on Supabase Postgres (project MSIS Capstone), chosen by `RIPPLE_DATABASE_URL`; the rule code is unchanged and the 126 tests pass on both | D10, D11 (amends "over SQLite" to "SQLite locally, Postgres in the cloud") | Built; the suite runs on Postgres with `RIPPLE_TEST_POSTGRES_URL` |
| Hosting | The React app and the FastAPI app deploy together on Vercel (`vercel.json`, `api/index.py`); Supabase's REST API is closed by Row Level Security so the backend's rights stay the only way in | D06, D11 | Built; first deploy waits on the Supabase password and the Vercel project (`docs/deployment.md`) |
| Who can reach it | A public link. The demo sign-in is still not authentication, so anyone with the link acts as any persona on synthetic data; the data is reset by reseeding | D11 (the old "do not deploy where others can reach it" limit) | Decided by Aryan for the demo; Aneesh to confirm |
| Assistant keys | A visitor's own OpenAI-compatible address, model and key, kept in their browser tab only and sent per request; never stored, logged or returned; HTTPS to a public host only, no redirects. The assistant still only proposes | D12 | Built: `services/assistant.py`, `tests/test_assistant.py` |
| Analytics | Vercel Web Analytics (page views, no cookies, nothing from the workspace) | — | Built: `ripple-ui/src/main.tsx` |

## The demo calendar and absences (decided by Aryan, 19 Nov 2026)

Aryan, the product owner since Aneesh left, after a live demo in which Lena Fischer was marked away and the forecast did not move: "it's very confusing for us to go in the future … change the dates to today", and "when someone is recorded absent … we need to move the forecast itself automatically. If we are able to find a cover … it changes back to how much cover we found."

| Item | Decision | Rule | State |
|---|---|---|---|
| Checkpoints in order | A checkpoint is never forecast before one planned earlier: go-live cannot come before release readiness (found by Aryan trying dates in the What-if) | D07, D09 | Built: `schedule.milestone_forecast`, `impact.js gateDates`; the C-25 case and a date sweep in `tests/test_demo.py` |
| Calendar | Every synthetic date moves back 15 weeks (AM-35 in `ripple-data-foundation-v0.3/scripts/upgrade_pkg0002_to_pkg0003.py`): work from 28 Sep 2026, snapshot Fri 20 Nov 2026, go-live Fri 8 Jan 2027. Planned ends that fell on Thanksgiving, Christmas or New Year's Day are on the working day before; C-25 opens on 4 Dec under an approved phase-window exception (APR-0051) so the QA window stays as long as its build (CN-0004). ASM-0041 and ASM-0042 supersede ASM-0001 (dates disjoint from the capstone's autumn; Aryan accepted the overlap, the workspace stays labelled synthetic) and ASM-0007 (no holidays). | D01, D10 | Built |
| Absences move the forecast | A recorded absence moves the forecast by itself: the absent person's planned hours on the days away wait until they are back, unless cover is found. Cover is never automatic: it comes from a staffing request the Assistant raises and a manager accepts, and only the accepted hours count. The What-if can also preview an absence before it is recorded. | D07 amended (forecasts move without the program manager's apply for absences only), D02, D12 | Built: `backend/app/services/absence.py` (lost hours = planned hours on working days away x share away; approved cover counts by its hours on those days; the rest is worked after the window and the return; a forecast reported after the absence wins), alert and go-live card wording, What-if `person.away` (never applied); `tests/test_absence.py` |
| Moved off and double-booked (20 Nov 2026) | The same rule for every shortfall, Aryan's answers: someone **moved off** a project (their hours there cut or removed) leaves work that **waits** for them, like an absence, until cover is approved; someone **booked above their hours** across projects has their hours split between the projects in proportion, so **both projects share the slip**. Extra hours that do not overlap their planned work move nothing. A forecast reported after the person's latest staffing or availability change wins over it. | D07 amended (as above, now for every staffing shortfall), D02, D04 | Built: `absence.effects` (planned vs staffed vs capacity per person and working day; reasons away, moved off, double-booked), plan edits alert the program manager with the new go-live (`plans._staffing_effects`), What-if staffing previews also report the other projects the person works on (`schedule.elsewhere`); `tests/test_staffing_scenarios.py`; every scenario in `docs/scenarios.md` |
| Moving someone between projects (20 Nov 2026) | Aryan: "people are working on the Search refresh and on the launch; move them, and see the ripple on the other project". Their own team manager moves some or all of a person's hours from one project to the other for a window, in one save on both plans (rows split at the window's edges); the work they leave waits for them (the rule above) and the program manager is told once. The What-if previews the same move (both projects, never applied). | D02, D06, D07 amended, D12 | Built: `plans.move_person`, `POST /api/people/{id}/move`, What-if `person.move`; `tests/test_staffing_scenarios.py` |
| The Search refresh under way, with its work breakdown (20 Nov 2026) | The refresh starts on 16 Nov (its plans were accepted that day): the brief is delivered at the snapshot and Will Hastings splits his weeks between the launch and the refresh; every staffed person has assigned work, so the refresh ripples like the launch. Its notes speak of today's dates (no "Memorial Day", no March). | D02, D10 | Built: `backend/seeds/project_b.json` (ten assignments) |
| A new project's work breakdown (20 Nov 2026) | Aryan: "if I keep adding projects, does the logic work?" When the program manager first accepts a team's plan on a project with no work breakdown, each named person's accepted hours become planned work on that team's open deliverables in those weeks (shared evenly between deliverables open the same day). A later revision never rewrites it, so work cut from a plan waits instead of disappearing. | D02, D07, D10 | Built: `plans.derive_work` |
| Ripple's own late forecast in the status (20 Nov 2026) | Aryan: "it should show that C-15 is late because someone is away". A deliverable pushed past its planned end by work that waits for someone (away, moved off, double-booked) is at risk, and the reason names them; previously only a team's check-in made it at risk. | D09 amended | Built: `health.deliverable_health` |
| Dates in words (AM-36, 20 Nov 2026) | AM-35 moved ISO dates only; thirteen sentences in the package (blockers, check-in notes, assumptions, a title) still named March, so they move by the same 105 days. | D10 | Built: `ripple-data-foundation-v0.3/scripts/upgrade_pkg0002_to_pkg0003.py`, `tests/test_seed.py` |

## Time-off requests on the service (decided by Aryan, 1 Dec 2026)

The W13 sponsor review asked for one persona-driven story in which the team manager approves a time-off request that is already waiting ("perhaps you have that preceded already, and you just show John approving it"). Requests lived in each browser (`ripple-ui/src/timeoff.ts`, localStorage), so none could be waiting after a reset, and on the shared site a request sent from one computer never reached the manager on another. Asked with options, Aryan chose "Yes, server-side".

| Item | Decision | Rule | State |
|---|---|---|---|
| Where requests live | A table of the service, `time_off_requests` (migration 0002): person, team, dates, reason (PTO, leave, training, other), the share of the week still available, note, state (waiting, approved, denied), who decided and when, and the availability record an approval wrote | D10, D11 | Built: `models.TimeOffRequest`, `services/timeoff.py`, `GET`/`POST /api/time-off`, `POST /api/time-off/{id}/decide` |
| Who sends | An engineer has no login (D05) but may send a request for themselves only, named by the persona header; a team manager may send one for a person of a team they manage | D05, D06 | Built; refused otherwise (403) |
| Who sees | The program manager every request; a team manager their teams'; anyone else their own | D06 | Built |
| Who decides | Only the person's own team manager (the right that records their availability). Approving records the time off through `intake.add_availability` in the same transaction, so the forecast, the alert and every screen move exactly as when the manager enters it by hand; a decided request cannot be decided again (409) | D06, D07, D12 | Built; `tests/test_timeoff.py` (8 tests) |
| The demo's waiting request | `seeds/time_off_requests.json`: Anika Rao (Experience, managed by Grace Kim) asks for PTO Mon 7 – Fri 18 Dec. Her 80 h on C-25.5 in those weeks wait; approving it moves go-live from Fri 8 Jan to Mon 18 Jan 2027, and 80 h of approved cover brings it back | D10 | Built; rehearsed by `docs/ui-review/tools/rehearse-w13.mjs` |
| Offline build | The design build (no service) keeps requests in the browser, as before | — | Unchanged |
| Staffing requests too (same day, Aryan: "yes, do it here") | The program manager's request for cover is a table of the service, `staffing_requests` (migration 0003): who is asked, whose work they cover, why (away, moved off, double-booked), the weeks with hours, the plan it was sent to and the allocations an approval wrote. Only the program manager sends one (sending opens the person's team's plan on the project, `plans.request_plan`); the program manager sees all, a team manager those for their teams' people; only the asked person's own team manager decides, and approving books one cover allocation per week through `plans.save_allocation`, all or nothing, so the forecast comes back by the hours covered. The screen still checks the person stays within 1 FTE before approving; the service never refuses for capacity (D02) | D02, D06, D07 | Built: `services/staffing_requests.py`, `GET`/`POST /api/staffing-requests`, `POST /api/staffing-requests/{id}/decide`; `tests/test_staffing_requests.py` (6 tests); `rehearse-w13.mjs` signs each persona in from its own browser profile |
