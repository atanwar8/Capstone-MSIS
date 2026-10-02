# Change note: align the charter and the RAID log with D03 and D04

**Date:** 28 September 2026 · **For:** Aneesh, to take through the team's change control · **Finding:** F2 in `decisions.md`, decided 28 Sep 2026 ("draft the change note").

## Why

The charter (v3.1) and the RAID log (last reviewed 25 Sep 2026) were written before the golden rules were approved on 28 Sep 2026. Two of those rules replaced what the documents still say:

- **D04, ramp-up.** No universal senior/junior speed multiplier. A person already familiar with the project contributes their full allocated hours. A person new to it contributes 50, 75, 90 and then 100 % in successive working weeks. The manager can change that curve for one resource change or scenario (Q11), and the program manager maintains the default.
- **D03, cost.** Forecast labour cost is dated planned hours × each named person's rate. Unnamed hours are priced as a labelled estimate until the person is named. Tools, licenses, consultants and overhead are separate forecast cost lines. Exact equality with the approved budget counts as at plan. Actual spend is shown as not available, never as zero.

The build follows the rules. This note gives the replacement wording, so the two documents say the same as the build. It is the team's alignment for the synthetic proof of concept, not sponsor approval, and nothing here names a sponsor.

## Project charter v3.1

### 1. Scope, Layer 2 "What we compute": the effort paragraph

**Now** it begins "Effort based on the hours managers allocate." and states a seniority assumption of "seniors roughly 1.5 to 2.5 times as fast as juniors" (18 Sep sync).

**Replace the paragraph with:**

> Effort based on the hours managers allocate. When a what-if swaps or adds a person, the calculation applies no universal seniority speed factor. A person already familiar with the project contributes their full allocated hours; a person new to it contributes 50, 75 and 90 percent of them in their first three working weeks and all of them from the fourth (September 25 sync; team decision D04, September 28). The program manager maintains that default, and a manager can change it for a single resource change or what-if; both are documented and easy to change, not treated as fixed rules. Seniority still sets the hourly rate, so replacing a senior with a junior changes cost, and it changes dates only through who is available and how familiar they are with the project.

### 2. Scope, Layer 2 "What we compute": the budget paragraph

**Now** it begins "Budget: cost is each person's hours times their hourly rate" and covers labour only.

**Replace the paragraph with:**

> Budget: forecast cost is each named person's planned hours times their hourly rate, which the sponsor derives from salary; the demonstration uses a stated rate for each level. Hours requested before a person is named are priced as an estimate at the team's rate, and the person must be named before the plan is accepted. Tools, licenses, consultants and overhead are entered as separate forecast cost lines, so the forecast total includes them. The budget position shows as under, at or over the approved budget, and an exact match counts as at plan. These are forecast hours against the project for internal tracking: not hours billed to a client, and not actual spend, which is shown as not yet available (September 11, 18 and 25 syncs; team decision D03, September 28).

### 3. Out of scope and candidate scope: the candidate-scope paragraph

**Now** it begins "Candidate items come in only through change control" and lists "fuller budget management" to include non-labour costs. It also says: "The POC budget covers labor only, which is the team's proposal."

**Replace the paragraph with:**

> Candidate items come in only through change control once the committed scope is working: the separate process-framework document from Appendix A, formal escalation workflows, and fuller budget management, meaning recording or importing actual spend and timesheets to compare with the forecast. The non-labor forecast costs raised at the September 25 sync, such as tools, licenses and consultants, are in scope as separate cost lines (team decision D03, September 28). The budget roll-up the program manager sends to leadership for sign-off moved into scope with this revision, as the sponsors asked on September 11 and 18. The priorities in the tables below are the team's reading of the case's must-have and nice-to-have items, and approving this charter confirms them.

### 4. Assumptions (risks and assumptions section)

**Now:** "Where the sponsor has not given a number, the team uses a stated default that can be changed where it is used, such as the rates, the seniority factor and the onboarding curve (September 18 and 25 syncs)."

**Replace with:**

> Where the sponsor has not given a number, the team uses a stated default that can be changed where it is used, such as the rates and the ramp-up curve for a person new to a project (September 18 and 25 syncs; team decisions D03 and D04, September 28).

### 5. Revision history: suggested entry

> September 28, 2026: aligned with the team's golden rules for the build. Effort uses a ramp-up curve for people new to a project instead of a seniority speed factor (D04); non-labor forecast costs are in scope as separate cost lines, and actual spend stays out of scope (D03).

**No change needed** in the five what-if changes of F5, including "senior replaced by junior", or in F6, F11, F13 and F14. The what-if still exists; only how its effect is computed changes, and that is covered by edits 1 and 2.

## RAID log v2, Assumptions sheet

### Assumption 12 (row 17, raised 25 Sep 2026)

**Assumption Description (column D).** Now it includes "the seniority factor (1.5 to 2.5)". Replace with:

> Where the sponsor has not given a number, a stated default is used and can be changed where it is used: the demonstration rates by level and the ramp-up curve for a person new to a project (50, 75, 90, then 100 percent of their allocated hours by working week). No seniority speed factor is applied (team decision D04, September 28).

Columns E (reason), F (action to validate), G (impact) and H (status "Open") stay as they are. The rates are still waiting on the sponsors' confirmation.

### Suggested new assumption 13

| Column | Text |
|---|---|
| Date Raised | 9/28/2026 |
| Assumption Description | Non-labor forecast costs (tools, licenses, consultants, overhead) are entered as separate cost lines; the POC records no actual spend and shows it as not yet available. |
| Reason for Assumption | Non-labor costs were raised at the September 25 sync; team decision D03 (September 28) puts them in the forecast without counting a consultant twice. |
| Action to Validate | Confirm with the sponsors which non-labor categories they expect to see. |
| Impact if Assumption Incorrect | The forecast total would miss a cost category, or actuals would be expected in the demo. |
| Status | Open |

## After the change

Once the documents are updated, record the new charter version and the RAID review date in `decisions.md` under F2. The build needs no change.

---

# Change request: the Deliverables board (1 October 2026)

**Date:** 1 October 2026 · **For:** Aneesh, to take through the team's change control (charter, "Change control": logged in the RAID log, presented at the Friday sync, effective once the client approval signatory confirms in writing) · **Decision behind it:** RV2 in `docs/ui-review/DECISIONS.md` (Aneesh, 1 Oct 2026: keep the board). **Team decision, not sponsor-approved.**

## What changes

The Deliverables tab of the program manager's workspace shows every deliverable as a card in five columns, one per lifecycle stage (Proposed, Accepted, In progress, Delivered, Closed), with the launch's phases as a filter strip above and a side panel per card. A card moves between stages only by its owning team, forward, through the team's check-in; nothing below a deliverable is shown (no tasks, tickets or test cases). Built by Aryan on 29 September; connected to the service on 1 October.

## What it departs from

- Project Charter v3.2, Scope, "Out of scope": *"Duplicating Jira or Monday.com. No boards and no cards moving across a screen. Ripple is for project insight, and task administration stays in the tools [the sponsor] already uses."*
- The 16 September wireframe review, screen 7 of 12, approved on 18 September: *"Deliverables: every team commitment in one list, not a task board"*, quoting the engineering-manager sponsor at the kickoff: *"We don't want cards going across the screen. We want project insights."*

## Why the team proposes it anyway

The board stays at the deliverable level the sponsors asked for (one card per team commitment, never a task), and its columns are the data model's own lifecycle stages (ERD v2 DELIVERABLE.lifecycle), so it shows the same facts as the list in a second arrangement: by stage, with the launch phase as the filter. The team's reading is that the sponsors' objection was to task boards and to administration, not to seeing commitments by stage. That reading is the question for the sponsors.

## The question for the sponsors

Does a board of **deliverables by lifecycle stage**, with no task-level content and no card moving except through the owning team's check-in, fall under the "no boards" exclusion? If it does, the approved list (screen 7) returns and the board is kept as a design exploration only.

## Suggested RAID log entry

> **Issue / change request, raised 1 Oct 2026.** Deliverables shown as a board by lifecycle stage (deliverable level, no tasks), departing from charter v3.2 "no boards and no cards moving across a screen" and the approved screen 7 (one list). Owner: Client Manager. Needed by: the next Friday sync. Default if unanswered: the board stays as a team decision, labelled not sponsor-approved, and the list is restorable.

## Suggested charter revision entry (only once the sponsors confirm)

> **v3.3, [date].** Scope, "Out of scope": the exclusion of boards is narrowed to task boards and task administration; a board of deliverables by lifecycle stage is in scope as an arrangement of the deliverable list.
