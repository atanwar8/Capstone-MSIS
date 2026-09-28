# Requirements extracted from W4, W5 and ERD v2

Status: evidence review, not implementation approval. All application examples and records remain synthetic.

## Evidence and reading method

| ID | User-supplied source | Locator convention |
|---|---|---|
| W4-T | `FA26CAP_TeamGrainger_Meeting Transcribed-W4.docx` — 18 September 2026 | Elapsed recording timestamps |
| W4-M | `FA26CAP_TeamGrainger_MeetingMinutes_W4.docx` | Section titles |
| W5-T | `FA26CAP_TeamGrainger_Meeting Transcribed-W5.docx` — 25 September 2026 | Elapsed recording timestamps |
| W5-M | `FA26CAP_TeamGrainger_MeetingMinutes_W5.docx` | Section titles |
| ERD | `FA26CAP_Grainger_ERD_v2_1 (1).png` — Ripple ERD v2, revised 25 September | Named entity/field |
| UI-D | `docs/ui-review/DECISIONS.md` | D1–D4, S1–S4 and dated decisions |
| ERD-N | `docs/erd-v2/NOTES.md` | Completed steps and 25 September follow-ups |

Both complete transcripts and both minutes were read, including the Q&A. DOCX body text was extracted in paragraph order, including paragraphs inside tables. The W5 transcript contains echoed/repeated speaker text; repeated text was not counted as a second independent confirmation. Speaker roles are used here instead of sponsor names, as required by the repository.

Transcripts establish what was actually said. Minutes corroborate and summarize, but sometimes state a broader implementation rule than the spoken answer. The ERD establishes the team's proposed structure; it does not settle every calculation, permission, or transition. Older project documents and current code establish existing behavior, not evidence that sponsors approved every detail. Raw meeting documents remain outside the repository.

## Business purpose and scope

Ripple supports decisions about cross-team delivery: if a commitment, dependency, or resource changes, what work moves, who is affected, what capacity is available, and what happens to the project forecast and internal budget? Hours are project allocations, not client invoices or an engineer timesheet product. The core model must be explainable without an LLM. Recommendations can interpret that model and propose options; managers remain responsible for applying changes.

### Questions and answers

| ID | Question raised | Answer and source | Requirement and remaining boundary |
|---|---|---|---|
| R01 | Must Ripple integrate with the current system? | W4-T 13:18, 22:27–22:44: ServiceNow is relevant context, but this POC is isolated and needs its own project IDs and hours model. | Standalone project/team/person data; no ServiceNow, Jira, payroll or organizational-directory integration required. |
| R02 | Who creates a project and staffs it? | W4-T 23:16: PM creates the project and selects teams; engineering managers staff people from their teams. 32:25: managers state the hours. | Separate project orchestration from team-owned resource plans. Exact rights for creating teams/people still need a choice (D06/D11). |
| R03 | Are several projects in scope? | W4-T 24:01 initially discourages multi-project prioritization complexity; 33:24–35:09 and 36:16–38:47 explicitly discuss 20 hours on A, 20 on B and remaining availability in Ripple. | Support person allocations across internal projects. Do not infer a portfolio optimization engine or external-project sync. D02 proposes two seeded projects, extensible storage. |
| R04 | Who logs in? | W4-T 31:09–31:29: managers and above; engineers do not need the application. W5-T 4:31–4:38 repeats engineer access is out of scope. | People and login-capable people are different sets. Managers can hold several scoped roles; do not turn every engineer into a user. |
| R05 | Can teams see each other's work? | W4-T 26:55–27:15: broad non-sensitive visibility is useful; changing another team's data is the problem. 28:09–28:17: manager inboxes with the big picture visible. | Read access and edit rights must be distinct. Enforce ownership in the backend, not merely hidden buttons. |
| R06 | Who sees budget, hard stops and buffers? | W4-T 28:44–30:24: internal budget/constraint information is for program/portfolio management and leadership; individual teams should not see contingency buffers. | Restrict fields and exports as well as screens. Exact role scope and leadership decision exceptions are D06. |
| R07 | What does an allocation mean? | W4-T 36:16–36:37: hours per individual against projects; 40 hours is 100%, with 20+20 as the example. 37:09: availability for manager planning is the driver. | Person × project × dated weekly hours is the authoritative allocation. Deliverable-level staffing can be supporting detail, never a second added total. No detailed hourly activity diary. |
| R08 | What people states matter? | W4-T 34:39–35:09: assigned, unassigned, away; partially assigned still has remaining hours. | Derive states and free hours for an explicit date/window. Availability/PTO facts are inputs. Week aggregation and overlap semantics require D02. |
| R09 | Reject over-allocation or warn? | W4-T 21:04 and 33:58: flag and let the manager choose. W5-T 11:05–11:33: 40 is full utilization; beyond that is overtime. | Exactly 40 is not over-capacity. Above 40 for a full-time normal week warns and remains savable. Invalid dates, negative hours and unauthorized edits are still invalid. Part-time/PTO capacity is D02. |
| R10 | Can a senior engineer have a universal speed multiplier? | W4-T 14:24–15:59: depends on engineer, task, experience and mentoring. 19:39 allows a stated, changeable 1.5–2.5× POC assumption, without full career histories. | Sponsor permission to make a documented assumption is not validation of a fixed multiplier. Do not hard-code seniority as a universal speed law. D04 controls the synthetic model. |
| R11 | How is labor cost calculated? | W4-T 17:11–18:21: rate × hours, summed across resources; inputs drive the estimate. W5-T 22:55–25:19: internal project allocation and rates, not external billing. | Price named people using their applicable rates; avoid applying a blended team rate when people are known. D03 separates forecast, budget and actual expense. |
| R12 | How much productivity is lost when someone joins? | W5-T 0:04–0:38 presents the team's 50% first-week and half-recovery proposal. 1:14–2:22 confirms contextual learning curves, with a directional week 1–4 project example. 2:40 distinguishes prior team context from a new hire. | No sponsor-approved numerical curve or 50% recovery ceiling. Joining a team for months is not the same as joining a project for weeks. D04 proposes editable assumptions and avoids double counting. |
| R13 | Should engineers fill an experience survey? | W5-T 4:31–4:38: manager may enter context. 4:59–5:40: too many mandatory inputs create a bottleneck; missing optional context needs a default. | Keep optional onboarding context short and manager-owned; structured core attributes remain required. |
| R14 | Calendar days or business days? | W5-T 6:05 asks about mixed business effort/calendar impact. 6:57–8:00: normal delivery is Mon–Fri, weekend results should go to the next business day, with exceptional weekend work possible. W5-M “Schedule, working-day, and holiday rules” generalizes to business-day scheduling. | Shared working calendars are needed. Exact finish-to-start lag counting, cross-calendar handoffs and date-only Friday semantics were not fully resolved. D01 proposes explicit rules; do not silently add a day to every Friday forecast. |
| R15 | Which holidays? | W5-T 8:40–9:14 lists New Year's Day, Memorial Day, July 4, Labor Day, Thanksgiving and Christmas. | Six company holidays, not every US federal holiday. Observed dates when a holiday falls on a weekend were not specified (D01). |
| R16 | When an upstream team slips, do downstream dates move automatically? | W4-T 21:09 asks this directly; 21:48 answers differential analysis and notifying the PM. | Notification and impact calculation are confirmed. Automatic commitment rewriting and per-owner acceptance were not settled by that answer. Existing UI-D uses explicit apply then notify; D07 proposes retaining that distinction. |
| R17 | May the assistant proactively suggest alternatives? | W5-T 12:11: yes, e.g. flag a resource becoming overloaded and suggest another with room; manager can reject/override. W4-T 40:05–42:09: shared context, state transitions and data first. | Explanations must use the same deterministic calculations as screens. Suggestions do not bypass role checks or apply themselves. No per-screen disconnected AI or invented availability. |
| R18 | Is SQLite too slow? | W5-T 10:15 and 14:51: a few seconds is acceptable; focus on robust data and correct queries, try SQLite with a fallback if needed. | SQLite is an acceptable starting proposal, not a proven performance result. “Even 10 seconds” was tolerance in discussion, not a formal SLA. |
| R19 | How do new engineers and teams enter the model? | W4-T 10:19–10:59 permits seeded teams for the POC. W5-T 16:38–17:01 and 18:31–18:59 prioritizes adding people with consistent characteristics and manager/team relationships. | Seed data is insufficient on its own. Structured team/person/project entry is MVP work, ahead of speculative edge-case UI. D11 lists fields and authority. |
| R20 | Can natural language replace personnel forms? | W5-T 18:59: a structured form guarantees attributes such as role that drive downstream calculations; inconsistent descriptions will not. | Forms are the authoritative intake path. Optional natural-language assistance must resolve into the same validated fields. |
| R21 | What is project success? | W5-T 20:08–21:46 emphasizes dependencies and completion. 24:46–25:19: completed or not, and under/met/over budget; tools, licenses, consultants and overhead may contribute. | Distinguish project completion, forecast cost and actual cost. Allocations alone do not prove actual spend. Non-labor costs and “met” tolerance are absent/underspecified in the ERD (D03/D09). |
| R22 | Was the entire charter/ERD formally signed? | W5-T 13:00–13:49 discusses sending it for signature; 13:59 says direction is good. W5-M action items also request later sign-off. | Positive feedback does not establish a signed charter or approval of every field/formula. No approval record should be fabricated. |

W4-M “Sponsor Feedback” / “Key Decisions” and W5-M “Sponsor Feedback and Solution Guidance” / “Key Decisions and Agreements” corroborate the rows above. The transcript locators make the narrower source statement recoverable when the minutes use broader wording.

## Details established by the ERD, but not fully decided by these two meetings

- **Single owner, several consumers:** each deliverable has one owning team. Cross-team dependencies connect upstream and downstream deliverables. How consumer acknowledgment affects health still needs an explicit rule.
- **Resource-plan handshake:** requested → plan-in → accepted, with PM request and team-manager entry; rejection, revision and acceptance details need implementation decisions.
- **Approval records:** approval target, kind, scoped approver role, outcome, decision time and rationale. The diagram lists approved/qualified/waived/rejected but not quorum, required signers, or qualified/waived success semantics.
- **Handoffs:** versioned terms and a changed-without-agreement flag. Version-specific acknowledgment, not merely a previous version being agreed, must establish agreement.
- **Progress:** done/total/unit, forecast end, reason and narrative; latest update must have a deterministic order. A 100% progress number alone does not necessarily mean signed off or closed.
- **Lifecycle versus calculated health:** accepted/delivered/closed and recorded approval outcomes are facts; health, gate roll-up, capacity state, cross-team flag and scenario impact are calculated. “Never store status” must not erase legitimate workflow facts.
- **Constraints:** communicated target, privileged hard stop, budget cap, and phase buffer. Their units, visibility, exception handling and edit authority require definition.
- **Cross-cutting records:** assumptions, notifications and change logs retain provenance. An audit entry does not replace the current source fact or its foreign-key integrity.

## Important distinctions for the build

1. The W4 early single-project simplification and later A/B availability example must be reconciled deliberately, not by ignoring either passage.
2. A project learning curve, a seniority speed factor, and the old cover-delay rule are different mechanisms. Applying all three could charge the same loss multiple times.
3. A forecast is an estimate, a planned end is an agreed baseline, and a hard stop is a privileged constraint. They are not interchangeable date fields.
4. W5 did not approve the old ten-percent buffer, exact synthetic rates, exact health thresholds, every gate's signers, or observed-holiday policy.
5. Stored allocations, computed feasible capacity and actual worked hours are different quantities. Calling an estimate “spent” would claim data the POC does not yet have.
6. Approval and acknowledgment are different actions. A notified manager's acknowledgment is not permission to edit that manager's staffing plan.

Each unresolved choice is made reviewable in [decisions.md](decisions.md). No such choice has been implemented by this review.
