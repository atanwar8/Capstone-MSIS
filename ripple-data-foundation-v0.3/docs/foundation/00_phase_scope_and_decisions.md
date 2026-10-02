# 00_PHASE_SCOPE_AND_DECISIONS — Ripple Data Foundation

**Document:** `00_phase_scope_and_decisions.md` · **Version:** v0.2 (v0.1 body unchanged in §1–§10; §11–§12 added 9 September 2026)
**Issued:** 9 September 2026
**Phase:** Data Foundation (personas → domain model → synthetic baseline)
**Chat of record:** 30A — Data Foundation: Context and Scope Gate (§1–§10); Stage 4–7 working session (§11–§12)
**Approval state:** Gate 0 approved by the team (workstream owner). Gates 1–7 recorded in §11 as TEAM DECISION by workstream-owner instruction with team sign-off items still open. **NOT sponsor-approved.**

> This file records decisions and their boundaries. It is not a lifecycle, a
> team topology, a data model or a persona set. Those are Stage 1+ outputs.

---

## 1. Status legend

| Label | Meaning |
|---|---|
| CONFIRMED SPONSOR GUIDANCE | Stated by a Grainger sponsor on the record |
| TEAM DECISION | Decided by the team; binding internally; not sponsor-approved |
| TEAM PROPOSAL | Written by the team; awaiting team or sponsor approval |
| WORKING HYPOTHESIS | Team belief, to be tested |
| EXTERNAL RESEARCH | Generic industry source; never evidence of Grainger practice |
| OPEN DECISION | Undecided; owner and needed-by apply |
| INFERENCE | Analyst reading; stated in no source |

---

## 2. Gate 0 decision

**The modeled domain initiative is a PRODUCT-FAMILY / PRODUCT-LINE LAUNCH onto an
established e-commerce channel.** — **TEAM DECISION**, 9 September 2026.

Rejected at Gate 0:

| Option | Reason for rejection |
|---|---|
| Single SKU | Cannot credibly convene 8–10 teams. Reaching the target range would require inventing team participation, which fails the Stage 2 justification test |
| Category / launch assortment | Imports merchandising disciplines (assortment and space optimisation, demand transference) and supplier collaboration, breaching both the anti-PIM boundary and the sponsors' exclusion of external parties (transcript Pt2 14:29–15:00) |

**Reversal conditions.** Single SKU becomes preferable if sponsors say the scenario
should stay minimal and dependency clarity matters more than team count. Category
scale becomes preferable if sponsors say 8–10 was a floor, or that assortment-level
coordination is the friction they actually feel.

---

## 3. Scope statement for the synthetic initiative

A single internal, cross-functional initiative to introduce one new product family to
an established e-commerce channel, coordinated at programme level by approximately
eight to ten internal capability teams. Its complexity arises from the number of
independent readiness domains and approval hops — product information readiness,
content and digital assets, commercial and availability readiness, search and
merchandising placement, digital experience, platform and integration change, quality
and release readiness, reliability and operational readiness, analytics, and security
or compliance sign-off — each owned by a team, each producing acceptance evidence, and
each converging on a small number of readiness gates and one launch event carrying both
a communicated target date and a later internal hard stop. The product family is
represented only as a named launch scope and a bounded set of readiness requirements
against which commitments are accepted; no product attributes, attribute layers, prices,
stock levels, assets, taxonomy structures, supplier records or assortment decisions are
modeled. Everything is synthetic and generic and represents no actual Grainger
organisation, process, system, team, dataset or metric.

**Sizing principle.** The family should be as small as possible while leaving each
readiness domain non-trivial. Coordination complexity comes from readiness domains and
approval hops, not from SKU count. — **INFERENCE**, supported by external research (§7).

---

## 4. What Ripple models versus references

**Models:** teams and capabilities; project roles and application personas (kept
distinct); resources and their attributes; phases and stage gates; milestones;
commitments (one owning team, consumers, acceptance conditions, time window, state);
dependencies between commitments; handoffs and — provenance flagged as team-originated —
interface contracts; deliverables; approvals; progress and blockers; constraints
including target date and hard stop; assumptions; provenance and validation records.

**References only:** the launch scope's name and identifier; a bounded set of
product-readiness requirements, each with a responsible team, an acceptance condition
and a completeness/approval **state**; channel; market/region and launch wave only if a
Stage 3 justification survives challenge.

**Models nothing of:** product attributes or attribute layers, variants, SKUs as
records, price values or pricing rules, stock quantities or DC allocation, images or
assets, taxonomy or navigation trees, supplier or vendor records, orders, assortment or
space decisions.

---

## 5. Constraints carried into every later stage

**CONFIRMED SPONSOR GUIDANCE** (transcript locators in `03_INGESTION_AUDIT.md` §4.1):
no Grainger data, system access, integrations or API keys; internal teams only, no
external vendors or system integrators; commitment level, above tasks/tickets/test
cases; modular, never hardcoded to one project, team count or scenario; approximately
8–10 teams as the modeling target; QA window never shorter than the work it validates;
deliberate buffer; non-uniform data with edge cases; internal Grainger use only;
usable by a program manager with no install and no command line.

**TEAM DECISION:** e-commerce product launch, not a software feature launch.

**Deferred out of this phase:** what-if events, propagation, critical path, resource
levelling, mitigation, optimisation, AI/NLP integration, scenario comparison,
notifications, UI, authentication, deployment, physical database, SQL, code, bulk data.

---

## 6. Anti-scope-creep tripwires

| Tripwire | Signal |
|---|---|
| PIM creep | Any artifact naming attribute layers, market variants or attribute validation rules |
| Category creep | Any mention of assortment optimisation, space, demand transference or supplier collaboration |
| Task creep | Any record below a team commitment: work items, stories, tickets, individual test cases |
| Team padding | A team in the topology with no owned commitment and no dependent consumer |
| Fixture-as-model | Any structure that a different family, team count or project could not be loaded into without schema change |
| Volume over structure | A baseline that cannot be hand-authored |

---

## 7. External research register (Stage 0)

All accessed **9 September 2026**. Generic industry practice only; none describes
Grainger's process.

| # | Claim used | Source |
|---|---|---|
| X-04 | Stage-gate phases with go/no-go gates; stage count adjustable; ~54% of firms use it or similar; "creeping commitment" | stage-gate.com; designorate.com; smartsheet.com |
| X-05 | Go-live readiness decomposes into a consistent domain set with exit criteria and sign-off | learn.microsoft.com (Dynamics 365 implementation guide); sap.com CX Works |
| X-06 | Some readiness items are explicit go-live blockers; vendor checklist does not replace an own readiness plan | experienceleague.adobe.com (Adobe Commerce pre-launch checklist) |
| X-07 | Launch coordination as a staffed role with a curated checklist; checklist items must be substantiated by prior launches | sre.google/sre-book (Google / O'Reilly, 2017) |
| X-08 | Dissenting view: readiness review should be continuous; checklists bloat | josvisser.substack.com |
| X-09 | Product attributes are layered (global core / global category / regional / country-local) and vary by retailer and region | **gs1.org — Global Data Model (authoritative)** |
| X-10 | Descriptive attribute population sits largely with the manufacturer; retailer may modify | **gs1.org — GDM Attribute Implementation Guide (authoritative)** |
| X-11 | PIM/ERP split of product-data ownership; enrichment/review/approval workflows with role-restricted transitions | pimcore.com (**vendor source — indicative only**) |
| X-12 | Category management entails assortment and space optimisation, demand transference, supplier partnership | docs.oracle.com Retail Category Management; relexsolutions.com |
| X-13 | Four team types, three interaction modes; boundaries set by cognitive load | teamtopologies.com; itrevolution.com |
| X-14 | Dissenting view: Team Topologies over-simplifies complex organisations | practitioner critique, Medium |

**Source-quality caveats.** X-05 to X-07 describe *platform implementation* and *service*
launches, not product-family launches — vocabulary sources, not lifecycle templates.
X-11 is vendor marketing, used only for an uncontroversial system boundary. X-08 and
X-14 are preserved as dissenting positions, not reconciled away.

---

## 8. Open decisions carried forward

| Ref | Decision | Owner | Needed by |
|---|---|---|---|
| D3 | Sponsor confirmation of the modeled scenario and its scale | Aryan (Client Manager) | 18 Sep (RAID dep 2 / issue 2) |
| — | Which of the seven roles minuted 4 Sep are v1 application personas vs stakeholders | Stage 1 | Before Gate 1 |
| — | Whether *product manager* is an application persona under a delivery-shaped launch | Stage 1 | Before Gate 1 |
| — | Who holds the hard stop; whether it is privileged or visible to team managers | Stage 1 | Before Gate 1 |
| — | The cybersecurity sponsor's actual stated pain point (minutes say security; transcript Pt2 39:47 says testing) | Aryan | Next sync |
| — | Weighting between delivery-shaped and product-readiness capabilities in the team set | Stage 2 | Gate 2 |

---

## 9. Unresolved contradiction noted in passing

The capstone case and Project Charter v2.0 state "more than 3.5 million customers";
`Ripple__…Research_Findings.md` cites Grainger's own Q4/FY2024 release for "more than
4.5 million customers." Unrelated to this decision, but both figures cannot appear in a
sponsor-facing artifact. Owner: whoever next edits the charter.

---

## 10. Next step (as written at Gate 0)

Open a fresh chat, `30B — Role-Based Proto-Personas`, and run the Stage 1 prompt from
`Ripple_Claude_Data_Foundation_Session_Prompts.md`. Upload this file to Project
Knowledge first so Stage 1 inherits the decision rather than re-deriving it.

---

## 11. Gate records (added 9 September 2026, v0.2 — closes red-team blocker R-01 / B-1)

**How these records were made.** Stages 1–6 each ended with a checklist that required a gate record before the next stage began; none was written at the time. On 9 September 2026 the workstream owner instructed that the Stage 7 blockers be fixed, which includes writing these records. Each record therefore states (a) the decision that was in fact acted on, (b) the defaults adopted for every open question, and (c) which checklist items are **still unconfirmed by the team** rather than pretending they were checked. Label for every gate below: **TEAM DECISION by workstream-owner instruction; team member sign-off pending on the items marked ☐; NOT sponsor-approved.**

### 11.1 Gate 1 — Role-based proto-personas (`02_…`, `03_…` v0.1)
- **Decision:** three application personas P1 Program Manager, P2 Team Manager, P3 Leadership Consumer; Launch Scope Owner, Gate Approver and Cutover Lead are project roles; Portfolio Manager reserved.
- **Defaults adopted:** product manager = LSO role, not a persona (reversal condition: Q6); hard-stop holder = leadership, visibility OPEN (Q4); access model = managers and the program function.
- **Unconfirmed:** G1.12 (all four members can explain P1–P3) ☐. Sponsor questions Q1–Q12 remain open.

### 11.2 Gate 2 — Lifecycle and team topology (`04_…`, `05_…` v0.1)
- **Decision:** reference lifecycle L0–L9 with gates G0, G1, G2a/b/c, G3a/b, G4, G5, G6 and event M-Live; **ten** synthetic teams T1–T10 with the eight-team fallback pre-defined; 33 candidate commitments C-01–C-33; handoffs H-1–H-10.
- **Defaults adopted:** Q12 weighting = readiness-shaped with T7 merged (switchable seam kept).
- **Unconfirmed:** G2.1 (team read-through of phase definitions) ☐. S2-Q1–Q10 open.

### 11.3 Gate 3 — Glossary and conceptual model (`06_…`, `07_…`, `08_…` v0.1)
- **Decision:** 29 CORE NOW entities, 2 RESERVE (Portfolio, Deliverable), 10 EXCLUDE; relationships R01–R37; invariants I-01–I-22; state models §2 of `07_…`.
- **Defaults adopted (S3-Q1–Q10):** thin Program kept; Interface Contract = kind of Handoff; one-level commitment parent/child; Blocker and Risk merged as Impediment with likelihood/impact RESERVE; loaned resources forbidden (I-15); Deliverable reserved; Approval and decision record merged; hard stop PRIVILEGED; team calendar = attributes only.
- **Unconfirmed:** G3.1, G3.13 (team traceability walk) ☐.

### 11.4 Gate 4 — Logical model and dictionary (`09_…`, `10_…`, `11_…` v0.1)
- **Decision:** 36 logical entities; prefixed deterministic identifiers; profiles G/L/A/R/E; closed vs open lists; provenance via RECORD_SOURCE / RECORD_ASSUMPTION links; DATA_PACKAGE envelope; 160 rules.
- **Defaults adopted (S4-Q1–Q10):** eight PROGRESS_REASON codes; `schedule_bearing_flag` kept; `planned_effort_*` kept; team calendar = pattern only; DISPUTED kept; PRIVILEGED = P1 and P3 read; VALIDATION_RECORD targets assumptions and records; S3 class kept; HARD_STOP required.
- **Unconfirmed:** G4.3 (team spot-check of three entities), G4.6 (extensibility reasoning walk) ☐.

### 11.5 Gate 5 — Synthetic universe specification (`12_…`, `13_…` v0.1)
- **Decision:** one launch, ten teams, 15 weeks in Jan–May 2027, mid-flight snapshot; 40 commitments (C-33 split into a/b; C-34 cancelled added; five test children under C-25); 41 dependencies (5 informational); 34 assumptions.
- **Defaults adopted (S5-Q1–Q7):** snapshot baseline with plan-only derivable; cutover sequencing by milestone feeding; dependency confirmation recorded as STATUS_HISTORY not APPROVAL (ASM-0027; V-DEP-07 text to be amended — see §12); V-IMP-01 applies only when a progress update exists; absolute 2027 dates; ~40 members; no waived gate in the golden set.
- **Unconfirmed:** G5.2 (authoring burden accepted by the team) ☐; G5.13 prohibited-terms list — now created as `tests/prohibited_terms.txt`, held outside the package.

### 11.6 Gate 6 — Golden baseline (`data/golden/` v0.1 → v0.2)
- **Decision:** package `PKG-0001` accepted as the golden baseline **in its v0.2 form** (after the Gate 7 corrections in §12); v0.1 is superseded and retained only in `tests/*_v01.py.bak`.
- **Actual counts:** recorded in `baseline_validation_report.md` v0.2.
- **Dispositions:** F-01 V-HO-03 amended; F-03 V-DEP-07 amended; F-06 V-CMT-07 interpretation fixed in the validator and rule text.
- **Unconfirmed:** G6.7 (task-level read-through of 40 outcomes and 66 criteria), G6.15 (each member traces MS-G3A backward) ☐.

### 11.7 Gate 7 — Adversarial review (`15_validation_findings.md` v0.1) and corrections
- **Verdict at review:** NO-GO with six blockers B-1…B-6.
- **Decision:** all six blockers corrected on 9 September 2026 by the author under workstream-owner instruction; rule and model amendments listed in §12; re-validation result in `baseline_validation_report.md` v0.2. **The re-validation is an author self-check, not an independent re-review** (the independent reviewer role was played in the same session). An independent re-read of `15_…` §6 against the v0.2 package is still owed before Stage 8.
- **Speaker-token map (P-09 / P-02 resolution):** the package cites sponsors as SPONSOR-A, SPONSOR-B, SPONSOR-C. The map to the transcript speakers is held here, outside the package, with the prohibited-terms list: A = the sponsor who described the product-page team walk and interface-contract cascade (Pt2 14:29, 37:07–38:48, 39:45); B = the sponsor who described the "N of M" update, PTO substitution, QA ≥ dev, dependencies entered by team managers and the hard stop (Pt2 3:59, 18:04, 23:41–24:41, 29:25, 32:56, 39:53; 4 Sep); C = the sponsor whose stated pain point is unresolved (testing vs security, `00_…` §8).

---

## 12. Rule and model amendments recorded at Gate 7 (supersede the named sections of v0.1 documents)

| # | Amends | Change | Reason (finding) |
|---|---|---|---|
| AM-01 | `11_…` V-HO-03 | A handoff is RETIRED when the **successor** commitment is DELIVERED/CLOSED or the dependency is REJECTED (not when the dependency is SATISFIED). A handoff in state CHANGED must have a newer version in PROPOSED or AGREED. At most one version per dependency in PROPOSED or AGREED | R-08 / F-01 — contract changed after delivery is the sponsor's failure mode |
| AM-02 | `11_…` V-DEP-07 | Confirmation by P1 is the CONFIRMED transition in STATUS_HISTORY under a PROGRAM_MANAGER role assignment; no APPROVAL row is required | F-03 / S5-Q3 / ASM-0027 |
| AM-03 | `11_…` new V-CN-07 | Any record linked to a PRIVILEGED constraint (RECORD_SOURCE, RECORD_ASSUMPTION, APPROVAL, STATUS_HISTORY, and any ASSUMPTION so linked) inherits sensitivity S2 and its read set; the constraint's value may not appear in any S0/S1 field | R-02 / B-2 |
| AM-04 | `09_…` P-09 / `11_…` V-PROV-09, V-PROV-02 | Sponsor speakers in locators are role tokens (SPONSOR-A/B/C); `SOURCE_REFERENCE.title` is exempt from the client-name rule for project filenames only; the package `description` disclaimer remains the only other exemption | R-03 / B-3 |
| AM-05 | `10_…` E36; `11_…` new V-PKG-05 | DATA_PACKAGE gains `snapshot_at` (TIMESTAMP, R); no `created_at`, `updated_at`, `as_of` or `changed_at` in the package may exceed it | R-04 / B-4 |
| AM-06 | `11_…` new V-CC-03 | DISPUTED is reachable only when the commitment is DELIVERED or CLOSED | R-04 / B-4 |
| AM-07 | `10_…` E21; `11_…` new V-AC-05; V-MS-04 | ACCEPTANCE_CRITERION gains `evidence_commitment_id` (REF COMMITMENT, O); a criterion in state MET whose evidence commitment is not DELIVERED/CLOSED is a FAIL; a gate may PASS with a WAIVED criterion only with a WAIVER approval by P1 on that milestone (V-AC-04 applied) | R-05 / B-5 |
| AM-08 | ASM-0020 applied; `12_…` §15.2 | `planned_effort_value` is generated from assignments by rule, not authored; CANCELLED commitments carry null effort | R-06 / B-6 |
| AM-09 | ASM-0029 restated | Windows are hand-authored whole weeks; seniority informed them qualitatively; no numeric factor. (Restated in place because no VALIDATION_RECORD existed on v0.1 — from Stage 8 onward, restatements must use supersession) | R-07 |
| AM-10 | `09_…` §5.1 ENTITY_TYPE | Adds DATA_PACKAGE so package-level assumptions and sources can be linked; polymorphic allowed sets are read from ENUMERATION_VALUE by tooling | R-09 |
| AM-11 | `11_…` V-SH-01 enforced; `10_…` E34 | `field_name` must be a field of the target entity; narrative history rows are not permitted | R-10 |
| AM-12 | `11_…` V-TXT-01 | Exempt citation-grade fields named explicitly: `SOURCE_REFERENCE.note`, `ASSUMPTION.statement/rationale/display_name/impact_if_wrong`, `STATUS_HISTORY.reason_note`, `APPROVAL.rationale`, `RECORD_SOURCE.note`; enforced (FAIL, not WARN) on all other free text | R-11 |
| AM-13 | `11_…` V-IMP-05 | Timestamp-level: an impediment's `created_at` ≥ the `as_of` of the update that raised it | R-12 |
| AM-14 | `11_…` new V-DEP-11 | A dependency may be DECLARED only once its successor is ≥ PROPOSED | R-18 |
| AM-15 | `09_…` §5.1 ROLE_CODE; V-PR-01/02; V-CN-05 | New closed code REVIEWER (persona P3, scope PROGRAM): may make VALIDATION_RECORDs, no approvals, **no read of PRIVILEGED constraints**; sponsor reviewers hold REVIEWER, not LEADERSHIP | R-16 |
| AM-16 | `09_…` §5.1 | EFFORT_UNIT {PERSON_DAY, PERSON_WEEK} and NUMERIC_UNIT {PERCENT, RATIO, DAYS} added as CLOSED lists | R-20 |
| AM-17 | `07_…` §2.3 / V-MS-07 | `closes_phase_flag` means "exit decision of the phase"; G5 (go/no-go) is not the exit of L8 — M-Live is the phase's event | R-21 |
| AM-18 | `10_…` E12 | `USER.display_name` sensitivity S1 | R-25 |
| AM-19 | `12_…` §1.2 | Size/finish/variant vocabulary removed | R-19 |
| AM-20 | `11_…` V-CMT-07 | QA ratio is checked per converging parent: parent window ≥ ratio × the longest schedule-bearing predecessor window of any of its children | F-06 |
| AM-21 | tooling | Validator: per-launch rules, enumeration-driven allowed sets, snapshot and horizon read from the package, coverage table printed from implemented rule IDs; prohibited-terms scan; regression scans from `15_…` §6 | R-13, R-14 |

Schema version of the package moves to `ripple-logical-0.2`. Documents `09_…`, `10_…`, `11_…`, `12_…`, `13_…` remain at v0.1 text with this section as the controlling amendment record; a consolidated v0.2 of each is owed before Stage 8 (open item).

---

## 13. Amendments after Gate 7: PKG-0002 (11 Sep 2026) and PKG-0003 (28 Sep 2026)

Both packages are recorded, re-runnable transforms of their parent (`scripts/upgrade_pkg0001_to_pkg0002.py`, `scripts/upgrade_pkg0002_to_pkg0003.py`); parents are kept unchanged in `data/archive/`. Label for every row: **TEAM DECISION by workstream-owner instruction; NOT sponsor-approved.** Full detail in `CHANGELOG.md`.

| # | Package | Change | Reason |
|---|---|---|---|
| AM-22 | PKG-0002 | Placeholder "Family F / Channel W" renamed to the fictional private-label fastener line "Ferrogrip" on the web storefront | Realism; the brand is team-invented |
| AM-23 | PKG-0002 | Role display labels: P3 "Senior Leadership (Executive Sponsor)", launch scope owner "Product Manager", gate approver "Sign-off Owner"; codes unchanged | Sponsor-native titles |
| AM-24 | PKG-0002 | Eight same-team handoffs removed (I-05 / R17); V-HO-04 machine-checked | Provider and receiver were the same team |
| AM-25 | PKG-0002 | Display labels derived from existing fields; planning labels kept in `description` | Sponsor-facing names without planning algebra |
| AM-26 | PKG-0003 | **Fourteen teams.** T6, T7, T8 and T10 each split into two sibling teams under the same manager (T11 Merchandising, T12 Platform Engineering, T13 Release Management, T14 Compliance); membership and ownership as the application has shown them since 17 Sep; RQ-0007 to T12; IMP-0005 blocking team to T14; consumer links re-pointed by rule; acting roles follow the owning team; V-ASG-01 amended to allow sibling-team staffing (ASM-0036) | Backend golden rule D05 as amended by the workstream owner on 28 Sep 2026: the data source itself has fourteen teams |
| AM-27 | PKG-0003 | HO-0020 and HO-0021 restored from PKG-0001 | After the split they connect two teams (Platform Engineering to Commerce Experience), so AM-24's reason no longer applies |
| AM-28 | PKG-0003 | Buffer policy CN-0003 PRIVILEGED (ASM-0037) | Engineer sponsor, 18 Sep: teams must not see buffer periods; rules D06, D10 |
| AM-29 | PKG-0003 | Project roles PORTFOLIO_MANAGER and PROJECT_MANAGER; users USR-030 to USR-032; role assignments RA-0031 to RA-0041 (QA and Security managers as gate approvers on G3A, G3B, G5; portfolio manager; second leadership user; team project manager) and RA-0042 to RA-0048 | The application's ERD v2 people and roles (25 Sep) carried into the source (rule D10) |
| AM-30 | PKG-0003 | Package PKG-0003, parent PKG-0002, schema `ripple-logical-0.3` (closed-list extension only) | Lineage |

**Speaker tokens in PKG-0003 locators:** the 18 Sep transcript citations use the same tokens as §11.7, by the same descriptions: SPONSOR-A for the speaker of the product-page walk and the interface-contract cascade (who also gave the 18 Sep entity model at 23:16), SPONSOR-B for the speaker of the "N of M" update and the hard stop (who gave the buffer-visibility guidance at 28:44–30:30).

