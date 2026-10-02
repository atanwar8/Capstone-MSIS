# baseline_validation_report.md — golden baseline validation, v0.2 (after Gate 7 corrections)

**Document:** `baseline_validation_report.md` · **Version:** v0.2 · **Issued:** 9 September 2026 (supersedes v0.1, which is summarised in §5)
**Scope:** `PKG-0001` schema `ripple-logical-0.2`, snapshot `2027-03-05T18:00:00Z`, 2,978 rows (36 CSVs + `baseline_project.json`) validated by `tests/validate_baseline.py` v0.2 (110 rule IDs implemented, enumeration-driven, per-launch) plus the Stage 7 regression scans.
**Approval state:** TEAM DRAFT. **Not sponsor-approved.** This is the **author's** re-validation after fixing the Stage 7 findings; the same session played the red-team role, so it is not an independent re-review (see §4).

---

## 1. Blocker closure (from `15_validation_findings.md` §6)

| Blocker | Correction applied | Evidence after correction |
|---|---|---|
| **B-1** R-01 no gate records | `00_phase_scope_and_decisions.md` v0.2 §11 records Gates 1–7 (decisions, defaults, still-unconfirmed items) and §12 records 21 rule/model amendments AM-01…AM-21 | file present in Project Knowledge |
| **B-2** R-02 hard-stop leak | ASM-0025 restated without date or gap; `AV-0006` no longer ends on the hard-stop date; `APR-0002`/`CN-0002` rationale generic; new rule V-CN-07 (privileged-value scan, S2 inheritance) | privileged-value scan: **0 hits** outside HARD_STOP constraint rows (validator V-CN-07 = 0 FAIL) |
| **B-3** R-03 names / P-09 conflict | Locators use SPONSOR-A/B/C (map held outside the package in `00_…` §11.7); P-09 amended to exempt `SOURCE_REFERENCE.title` (project filenames) and the package disclaimer only; `tests/prohibited_terms.txt` created outside the package and enforced by V-PROV-09 | name scan: **0 hits** outside the two exempt fields (client name appears in 12 filenames + 1 disclaimer, both exempt); V-PROV-09 = 0 FAIL |
| **B-4** R-04 snapshot integrity | `DATA_PACKAGE.snapshot_at` added (18:00Z); DISPUTED transition moved to 17:30 after DELIVERED 17:02; new rules V-PKG-05 and V-CC-03 | post-snapshot timestamp scan: **0 rows**; DISPUTED-after-DELIVERED ordering holds |
| **B-5** R-05 false gate criterion | G2C criterion split into three; "Go-live stock position documented" is **WAIVED** by `APR-0050` (WAIVER, P1) with `evidence_commitment_id = CMT-0014`; new field on ACCEPTANCE_CRITERION and new rule V-AC-05; all 20 gate criteria now carry `evidence_expected` and an evidence commitment | V-AC-05, V-AC-04, V-MS-04 = 0 FAIL |
| **B-6** R-06 effort values | `planned_effort_value` generated from assignments per ASM-0020 (AM-08); CANCELLED commitment carries null | ASM-0020 recomputation: **0 mismatches** (39 commitments) |

## 2. Non-blocking findings also closed

R-07 ASM-0029 restated honestly · R-08 V-HO-03 amended (AM-01) · R-09 DATA_PACKAGE added to ENTITY_TYPE, allowed sets read from the enumeration · R-10 narrative history row removed, V-SH-01 enforced · R-11 V-TXT-01 exempt set named, enforced as FAIL elsewhere; `PU-*` narratives and impediment descriptions de-referenced; `RAS` links added for the external-input assumption on the two C-05 updates · R-12 impediment timestamps ≥ raising update · R-13 validator prints its own coverage table (110 implemented, 44 not) · R-14 validator per-launch, label-free QA rule, snapshot and horizon from the package — **two-launch variant now passes** except the mutation's own malformed IDs · R-15 `IMP-0007` BLOCKER on `CMT-0016` caused by `DEP-0010` · R-16 REVIEWER role (AM-15); `RA-0003` retargeted · R-17 all 34 assumptions and 26 sources referenced · R-18 V-DEP-11; dependencies declared after their successor is PROPOSED · R-19 spec vocabulary removed · R-20 EFFORT_UNIT / NUMERIC_UNIT catalogued (AM-16) · R-21 G5 `closes_phase_flag = false` (AM-17) · R-22 "downstream fulfilment systems" · R-23 gate criteria evidence populated · R-25 USER.display_name S1 (AM-18).

## 3. Result

| Category | FAIL | WARN | Note |
|---|---|---|---|
| Keys, references, polymorphism, enumerations | 0 | 0 | ENTITY_TYPE now enumeration-driven |
| Package, provenance, privileged values, prohibited terms | 0 | 0 | V-PKG-05, V-CN-07, V-PROV-09 new |
| Planning hierarchy (per launch) | 0 | 1 | V-MS-07 WARN: `MS-G5` is a non-closing gate by decision AM-17 — accepted |
| Organisation, users, roles | 0 | 0 | |
| Resources and capacity | 0 | 0 | |
| Commitments, consumers, criteria | 0 | 9 | V-CMT-14 review prompts (scope, cutover, review, test children) — accepted, see S6-Q2 |
| Dependencies and handoffs | 0 | 0 | V-HO-03 amended; EC-02 fixture valid |
| Progress, impediments, approvals | 0 | 0 | |
| Status history | 0 | 0 | 466 rows; every chain unbroken |
| Text | 0 | 0 | now FAIL-level on non-exempt fields |
| **Total** | **0** | **10** | |

**Stage 7 regression scans (all pass):** privileged-value scan; prohibited-name scan; post-snapshot timestamp scan; DISPUTED-after-DELIVERED; MET-criterion evidence; ASM-0020 recomputation; V-SH-01; V-TXT-01 on the non-exempt set; two-launch variant.

**Actual counts (v0.2):** commitments 40 (CLOSED 7 · DELIVERED 7 · IN_PROGRESS 6 · ACCEPTED 19 · CANCELLED 1); dependencies 41; handoffs 23; consumers 85; criteria 67; assignments 68; progress updates 36; impediments 7; approvals 50; constraints 4; role assignments 30; resources 43; sources 26; assumptions 34; record sources 699; record assumptions 778; status history 466; validation records 0.

## 4. What is still open (not blockers, but owed before Stage 8)

| # | Item | Owner |
|---|---|---|
| O-1 | **Independent re-read** of the v0.2 package against `15_…` §6 by someone who did not author the fixes | Team member other than the workstream owner |
| O-2 | Team sign-off items marked ☐ in `00_…` §11 (persona explanation, traceability walk, task-level read-through, authoring burden) | All four members |
| O-3 | Consolidated v0.2 text of `09_…`, `10_…`, `11_…`, `12_…`, `13_…` incorporating AM-01…AM-21 (currently governed by `00_…` §12) | Author |
| O-4 | 44 rules not machine-checked (validator coverage table) — decide which need a human check at Stage 8 and which are Stage 9+ | Team |
| O-5 | S6-Q2 (link test children to RQ-0008), S6-Q5 (plan-only variant) | Team |

## 5. History

v0.1 (Stage 6): 1 FAIL / 11 WARN after 37/68 authoring corrections. Stage 7 red team: NO-GO, six blockers, 25 findings. v0.2 (this report): 0 FAIL / 10 WARN, all blockers closed, all HIGH/MEDIUM findings closed, three LOW items accepted as-is (V-CMT-14 prompts, `MS-G5` non-closing, `SRC-0025` citation note).
