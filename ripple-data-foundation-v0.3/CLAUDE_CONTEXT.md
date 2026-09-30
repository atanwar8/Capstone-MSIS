# CLAUDE_CONTEXT — What the Ripple Data Foundation is (read this first)

> **Package v0.3 (PKG-0003, 28 Sep 2026): fourteen teams.** Where this file and `CHANGELOG.md` disagree, the changelog wins. The foundation documents use role labels for the sponsors (engineering-manager, engineer, cybersecurity sponsor); the data uses the tokens SPONSOR-A/B/C.

*Purpose of this file: give Claude — or any reader — an accurate, self-contained account of the Ripple data model and golden baseline, with the guardrails needed to talk about it without inventing anything. Every statement below is traceable to a file in this package; where a claim has an approval status, it is labelled. If you are Claude, treat this file as authoritative orientation and the referenced documents as the evidence. Do not go beyond them.*

---

## 1. One-paragraph summary

Ripple is a proof-of-concept, built by an IU Kelley MSIS capstone team for the sponsor W.W. Grainger, for **cross-team delivery decision support at the level of team commitments** — above individual Jira tasks, below the whole program. This package contains the **data foundation** for it: a technology-neutral logical data model of 36 entities that represents one cross-functional initiative (a synthetic *e-commerce product-family launch*) coordinated across fourteen internal teams, plus one **golden baseline dataset** (3,147 rows in PKG-0003, derived by recorded transforms from the hand-authored 2,978-row PKG-0001) that instantiates a single synthetic launch mid-flight, plus the rules, provenance and validation that prove the dataset is internally coherent. **Everything in the dataset is synthetic. Nothing describes Grainger's real organisation, teams, people, systems, processes, dates or metrics.** Inside this package there is no what-if engine, derived status or AI layer; the application (`../ripple-ui/`) and its backend (`../backend/`) read this package and compute those.

## 2. Status labels — use them, never collapse them

Every claim in this package carries one of these (defined in `docs/foundation/00_phase_scope_and_decisions.md` §1):

| Label | Meaning |
|---|---|
| CONFIRMED SPONSOR GUIDANCE | A sponsor said it on the record (transcript locator given) |
| TEAM DECISION | Decided by the capstone team; binding internally; **not** sponsor-approved |
| TEAM PROPOSAL | Written by the team; awaiting approval |
| WORKING HYPOTHESIS | Team belief to be tested |
| EXTERNAL RESEARCH | Generic industry source; never evidence of Grainger practice |
| OPEN DECISION | Undecided; owner and needed-by date given |
| INFERENCE | Analyst reading; stated in no source |

**Current overall status:** all design decisions are TEAM DECISION or TEAM PROPOSAL. **No sponsor has validated anything.** The sponsor questions (Q1–Q12, S2-Q1–Q10, S3-Q1–Q10, S4-Q1–Q10, S5-Q1–Q7, S6-Q1–Q5) are all open. When asked "is X approved?", the correct answer is "approved by the team on 9 Sep 2026 by workstream-owner instruction, not by sponsors; team sign-off items remain open" unless the document says otherwise.

## 3. What the model represents (the domain, in plain language)

- **The initiative:** one *Launch Initiative* inside a thin *Program*, launching one *Launch Scope* (a named product family on a named channel — held as two labels, `FAM-F` and `CHANNEL-W`, with **no product attributes, SKUs, prices, quantities, assets or taxonomy** — invariant I-20).
- **What must be true to launch:** eleven *Product-Readiness Requirements*, one per readiness domain (product data, content, pricing, availability, search, experience, platform, QA, reliability, security, analytics), each with exactly one responsible *Team*, a readiness statement and a state.
- **Who does the work:** fourteen synthetic *Teams* (`TM-01`…`TM-14`, planning labels T1–T14), each with one *Team Manager*; four managers each run two sibling teams split from one v0.2 team (Search and Merchandising, Commerce Experience and Platform Engineering, Quality Assurance and Release Management, Security and Compliance); 43 *Resources* with seniority, skills and *Availability Periods*, four of them hands-on team managers; 18 *Users* holding *Role Assignments* (program manager, portfolio manager, leadership, reviewer, team managers, a team project manager, launch scope owner, gate approvers, cutover lead). Application personas are only three: **P1 Program Manager, P2 Team Manager, P3 Leadership Consumer**; everything else is a project role, a team or a resource — the package keeps these five concepts distinct on purpose.
- **The unit of coordination — the *Commitment*:** 40 in the baseline (planning labels C-01…C-34 and C-25.1…C-25.5). Each has exactly one owning team, an outcome, a planned window, a state, ≥1 *Acceptance Criterion*, and either ≥1 consuming team (*Commitment Consumer*, with per-consumer acknowledgement) or a gate it feeds. One level of parent/child exists only for the converging test-exit commitment (C-25 and its five per-team children).
- **How work connects:** 41 *Dependencies* between commitments (36 schedule-bearing, 5 informational), each declared by the successor's team manager, acknowledged by the predecessor's, confirmed by the program manager; 23 *Handoffs* (artifact, readiness state or interface contract — one of them versioned to show a contract changed without the receiver re-agreeing).
- **Plan structure:** ten *Phases* (L0–L9), eleven *Milestones* (ten gates G0–G6 with criteria, feeders and approvers; one go-live event), four *Constraints* — a communicated **target date** (visible to all), an internal **hard stop** (PRIVILEGED — readable by P1 and P3 only), a buffer policy and a QA-not-shorter-than-build rule.
- **What happens over time:** *Progress Updates* in the sponsor-described shape "N of M complete, forecast date, structured reason"; *Impediments* (blocker or risk) with a cause (a dependency, a team, or an external input); *Approvals* by an authorised role (gate outcomes, commitment acceptance, scope approval, waivers, escalations); an append-only *Status History* of every state transition with the acting role.
- **Why we believe any value:** every governed record cites a *Source Reference* (sponsor transcript locator, team decision, external research, or the synthetic rule set); every assumed value (dates, fractions, seniority, effort) links to one of 34 *Assumptions*; *Validation Records* (zero so far) are where sponsor verdicts will go.
- **Deliberately absent:** derived status (on-track/red/green is never stored — rule I-13), what-if or scenario tables, AI text, notifications, Jira ticket references, product-catalog data, real names.

## 4. The golden baseline in one paragraph

Package `PKG-0003` (parent PKG-0002, grandparent PKG-0001), schema `ripple-logical-0.3`, a **mid-flight snapshot as of Friday 5 March 2027, 18:00 UTC** (week 8 of a 15-week synthetic calendar running 11 Jan → target 23 Apr 2027, hard stop 14 May 2027 — dates are in 2027 precisely so nobody confuses them with the capstone's own autumn-2026 schedule). The Ferrogrip fastener line is being launched on the web storefront by fourteen teams. At the snapshot: the plan is committed; the product-data team is late on attribute completeness (7 of 9 groups, forecast 10 Mar), so gate G2A is open and overdue and two search commitments are blocked; the content package was delivered today but the experience team disputes it; the commercial gate passed with one qualified approval and one waived criterion; an interface contract was changed on 2 Mar and the reliability team has not re-agreed; a senior engineer's leave forces a junior substitution on the experience build; and a supply-date risk has been escalated to the program manager. Twenty-four named edge conditions (EC-01…EC-24) are present by design. Counts: 40 commitments (7 CLOSED, 7 DELIVERED, 6 IN_PROGRESS, 19 ACCEPTED, 1 CANCELLED), 41 dependencies, 17 handoffs, 102 consumer links, 67 criteria, 68 assignments (15 of them reaching a sibling team under the same manager), 36 progress updates, 7 impediments, 50 approvals, 38 assumptions, 30 source references, 766 record-source links, 809 record-assumption links, 489 history rows, 0 validation records.

Since 28 Sep 2026 four amendments have changed the package (details in `CHANGELOG.md`, which wins over this file): AM-31 Reliability windows end on Thursdays; AM-32 the cutover sequence is three dependencies; AM-33 source citations carry neutral titles; AM-34 the five test exits gate the cutover. The package now holds 49 dependencies and 3,223 rows.

## 5. Which document answers which question

| If the question is about… | Read | Status of that document |
|---|---|---|
| Why a product-family launch, and what is in/out of scope | `00_…` §2–§6 | Gate 0 TEAM DECISION |
| Every gate decision and every rule/model amendment after the red team | `00_…` §11–§12 | TEAM DECISION by instruction; sign-off items ☐ |
| Who the users are and what they may decide | `02_…`, `03_…` | Stage 1, v0.1 |
| The launch lifecycle, phases, gates, teams, candidate commitments, handoffs | `04_…`, `05_…` | Stage 2, v0.1 |
| What each entity means, why it exists, what it is not | `06_…` | Stage 3, v0.1 |
| The ERD, state machines, 22 invariants, core/reserve/exclude boundary | `07_…` | Stage 3, v0.1 |
| Every relationship with cardinality and invariant (R01–R37) | `08_…` | Stage 3, v0.1 |
| Entities, keys, profiles, enumerations, stewardship, provenance, CSV/JSON shape | `09_…` | Stage 4, v0.1 + AM-* in `00_…` §12 |
| Every field: type, required, allowed values, class, sensitivity, example, null, history | `10_…` | Stage 4, v0.1 + AM-05/07/11/18 |
| The 160 rules (V-…) that the data must satisfy | `11_…` | Stage 4, v0.1 + AM-01…AM-21 |
| How the synthetic launch was designed, counts, edge conditions, invalid fixtures | `12_…` | Stage 5, v0.1 (one Gate 7 edit) |
| The 34 assumptions behind every synthetic number | `13_…` | Stage 5, v0.1 (ASM-0006/0014/0025/0029 restated at Gate 7 — see §12 AM-09) |
| The dataset itself, walked through by ID | `docs/handoff/baseline_launch_overview.md` | Stage 6, v0.2 |
| What validation found and how blockers were closed | `docs/handoff/baseline_validation_report.md` | v0.2 |
| The independent red-team findings as originally written | `docs/foundation/15_validation_findings.md` | Stage 7, v0.1 (pre-fix; historical record) |
| The raw rows | `data/baseline_project.json` (canonical), `data/csv/*.csv` (derived) | PKG-0003 |
| What changed from ten to fourteen teams, and why | `CHANGELOG.md`; `00_…` §13; `05_…` §9; `data/mappings/` | PKG-0003 |

**Precedence when documents disagree:** `00_…` §12 amendments override the v0.1 text of `09_`–`13_`; the data dictionary (`10_…`) and rules (`11_…`) override the derived JSON schema; the conceptual model (`07_…`, `08_…`) is the intent that the logical model realises. `15_…` describes the v0.1 package and is superseded by `baseline_validation_report.md` v0.2 for current state.

## 6. Vocabulary and identifiers you will see

- **Planning labels** (C-05, T7, L2, G4, H-5, EC-04, ASM-0023, AM-07, V-CMT-10, R15, I-13, S4-Q3): human labels used in documents. Nothing in the data joins on C-/T-/L-/G- labels; they are stored in `planning_label` for traceability.
- **Record identifiers** in the data: `PRG-`, `LI-`, `LS-`, `RQ-`, `PH-`, `MS-`, `TM-`, `USR-`, `RA-`, `RS-`, `SK-`, `AV-`, `CMT-`, `CC-`, `CM-`, `AC-`, `DEP-`, `HO-`, `ASG-`, `PU-`, `IMP-`, `APR-`, `CN-`, `SRC-`, `RSR-`, `ASM-`, `RAS-`, `VR-`, `SH-` (register in `09_…` §2.2). Stable, deterministic, human-readable.
- **Mapping of labels to IDs in the baseline:** C-01…C-32 → `CMT-0001`…`CMT-0032`; C-33a → `CMT-0033`; C-33b → `CMT-0034`; C-25.1…C-25.5 → `CMT-0035`…`CMT-0039`; C-34 → `CMT-0040`; T1…T14 → `TM-01`…`TM-14`; L0…L9 → `PH-00`…`PH-09`; gates → `MS-G0`, `MS-G1`, `MS-G2A/B/C`, `MS-G3A/B`, `MS-G4`, `MS-G5`, `MS-G6`; go-live → `MS-LIVE`.
- **Sponsor speaker tokens:** SPONSOR-A, SPONSOR-B, SPONSOR-C in `source_references.locator`. The map to actual speakers is held outside the data package (`00_…` §11.7). Do not name sponsors when discussing the data.
- **Rule and finding IDs:** V-xxx-nn (rules in `11_…`), P-nn (provenance principles, `09_…` §7.3), I-nn (invariants, `07_…` §3), R-nn (red-team findings, `15_…`), AM-nn (Gate 7 amendments, `00_…` §12), EC-nn (golden edge conditions, `12_…` §13), INV-nn (invalid fixtures — **specified in `12_…` §14 but not generated as files**).

## 7. Guardrails for anyone (including Claude) explaining this package

1. **Do not present any team decision as sponsor-approved.** The sponsors have answered none of the questions. Say so.
2. **Do not describe the fixture as Grainger's organisation or process.** Teams T1–T14, phases L0–L9, the launch, the dates and every number are synthetic constructions shaped by sponsor *pain points* (which situations matter), not by sponsor process descriptions.
3. **Do not claim statistical realism.** No Grainger dataset exists; the baseline is designed for fitness-for-use, coherence, variation and traceability only (`12_…` §0).
4. **Do not invent values, counts, or rules.** The counts in §4 are the actual PKG-0003 counts; the verifier outputs in `verification/verification_output_pkg0003.txt` (66 PASS) and `verification/semantic_output_pkg0003.txt` (67 PASS, 2 WARN) are the actual results. If a count is not in this package, say it is not recorded.
5. **Do not treat derived status as stored.** There is no on-track/late/red field anywhere; that is a rule (I-13, V-PROV-07), not an omission.
6. **Do not describe unbuilt things as built.** No what-if engine, propagation, critical path, AI explanation, notification, UI, API or database exists. The invalid-fixture set (INV-01…INV-24) and the plan-only variant are specified but not generated. `01_…` and `14_…` documents do not exist. Consolidated v0.2 texts of `09_`–`13_` do not yet exist (amendments live in `00_…` §12).
7. **Keep the five concepts distinct:** application persona (P1/P2/P3) ≠ project role ≠ team ≠ resource ≠ stakeholder.
8. **When a document and an amendment disagree, the amendment in `00_…` §12 wins**; say which one you are citing.
9. **Cite by document and section** (e.g., "`11_…` V-CMT-10", "`00_…` §11.5") rather than paraphrasing from memory.
10. **Hard-stop confidentiality:** the hard-stop date appears only in the constraint record `CN-0002` (sensitivity S2). Do not restate it outside that context when summarising for a wider audience.

## 8. Known open items (as of packaging)

From `docs/handoff/baseline_validation_report.md` §4 and `00_…` §11: O-1 an independent re-read of the v0.2 package by someone who did not author the fixes; O-2 team sign-off on the ☐ items per gate (persona explanation, traceability walk, task-level read-through, authoring burden); O-3 consolidated v0.2 texts of `09_`–`13_`; O-4 decide which of the 44 non-machine-checked rules need a human check before Stage 8; O-5 S6-Q2 and S6-Q5. Stage 8 (sponsor validation packet) has not started. All sponsor questions remain open; the six highest-impact assumptions are ASM-0008, 0009, 0021, 0023, 0025, 0029 (`13_…` §1).

## 9. Suggested upload set for a Claude project (in this order)

1. `CLAUDE_CONTEXT.md` (this file) — as project instructions or first upload
2. `docs/foundation/00_phase_scope_and_decisions.md`
3. `docs/handoff/baseline_launch_overview.md`
4. `docs/foundation/06_domain_glossary.md`, `07_conceptual_data_model.md`, `08_relationship_catalog.md`
5. `docs/foundation/09_logical_data_model.md`, `10_data_dictionary.md`, `11_business_and_validation_rules.md`
6. `docs/foundation/12_synthetic_universe_specification.md`, `13_assumption_register.md`
7. `docs/foundation/02_…`, `03_…`, `04_…`, `05_…`
8. `docs/handoff/baseline_validation_report.md`, `docs/foundation/15_validation_findings.md`
9. `data/baseline_project.json` (1.4 MB; the CSVs are the same rows split per entity)
10. `docs/00_brief/*` for the governing brief and prompts

A useful first question to ask Claude after upload: *"Trace milestone MS-G3A backward to its commitments, owning teams, dependencies, criteria and assumptions using only the package, and tell me which of those are TEAM PROPOSAL versus CONFIRMED SPONSOR GUIDANCE."* The expected answer is in `baseline_launch_overview.md` §3.
