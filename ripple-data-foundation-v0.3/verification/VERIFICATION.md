# Verification evidence

> **PKG-0003 (28 Sep 2026).** Both verifiers re-run on the fourteen-team package: `verify_baseline.py` 66 PASS · 0 FAIL · 0 WARN · 3 INFO; `verify_semantics.py` 67 PASS · 0 FAIL · 2 WARN · 1 INFO (four new edge conditions EC-21 to EC-24). Changes to the checks: V-ASG-01 allows staffing a sibling team under the same manager (ASM-0036); EC-14 names TM-14; F-06 names PKG-0003; the name scans compare SHA-256 hashes (`prohibited_terms.sha256`) so no name is stored. Full outputs: `verification_output_pkg0003.txt`, `semantic_output_pkg0003.txt`. Re-run after the AM-31 correction (three Reliability windows end on Thursdays): the same results, with the record counts up by 13 rows (one source, nine record sources, three record assumptions). Re-run after AM-32 (the cutover sequence as three dependencies): the same results; V-DEP now reports 44 edges, 39 schedule-bearing and acyclic, every successor starting after its predecessor ends; 24 rows added. The text below describes the PKG-0002 run.
>
> **PKG-0003 AM-33 and AM-34 (30 Sep 2026).** Both verifiers re-run after the neutral citation titles (AM-33) and the five test-exit dependencies (AM-34): `verify_baseline.py` 66 PASS · 0 FAIL · 0 WARN · 3 INFO (edge split 44 schedule-bearing / 5 informational, documented in ASM-0040); `verify_semantics.py` 67 PASS · 0 FAIL · 2 WARN · 1 INFO, the same two warnings as before. A-05 (acting role active at the moment of the transition) holds for the new approval steps: the Content team's acknowledgement is signed by the manager in role on 21 Jan (RA-0006). The upgrade script now also refuses to write if any prohibited term appears anywhere in the package, with words split at case changes and punctuation.

Package: PKG-0002 (parent PKG-0001), schema ripple-logical-0.2, SYNTHETIC, snapshot 2027-03-05T18:00:00Z, seed 20270111.

> **11 Sep 2026 — PKG-0002 run.** `verify_baseline.py` re-run against the upgraded package: **66 PASS, 0 FAIL, 0 WARN, 3 INFO** (`verification_results.json`, console in `verification_output_pkg0002.txt`). The 66th check is the new machine-checked **V-HO-04** (handoff provider ≠ receiver), added because an independent relationship-level review found that PKG-0001 contained 8 handoffs on same-team dependencies — permitted by the letter of the machine-checked rules, contradicting invariant I-05. The rule text had declared the property true "by construction"; it was not. Fixed under amendment AM-24 (see `../CHANGELOG.md`). Polymorphic rows now number 1,981 (1,997 minus the 16 cascade rows). A second new validator, `verify_semantics.py`, checks that states are *earned* rather than merely legal (every history transition a legal edge made by the role the rules name; CLOSED/DELIVERED/PASSED/SATISFIED preconditions; approvals kind⇄target⇄role; all 20 edge conditions by record ID; 3,315 coded values against their enumerations): **63 PASS, 0 FAIL, 2 WARN, 1 INFO** (`semantic_results.json`, `semantic_output_pkg0002.txt`). The two WARNs are conventions, not defects: (1) the four system-sourced gate PLANNED→OPEN rows carry a GATE_APPROVER acting role on three and none on one — pick one convention in the authoring script; (2) `SRC-0010`'s locator reads "30:22, sponsors" where AM-04 expects a SPONSOR-A/B/C token — the author should decide the attribution rather than have it inferred. The section below is the original 10 Sep record for PKG-0001, kept as history.

## PKG-0001 record (10 Sep 2026) — historical

### What was run and when

On 10 Sep 2026 an independent validator (`verify_baseline.py` in this folder) was run against `data/baseline_project.json`. It is a second implementation written from the rule text in `11_business_and_validation_rules.md` as amended by `00_phase_scope_and_decisions.md` section 12 (AM-01 through AM-21), not a copy of the team's original validator, so agreement between the two is meaningful evidence.

Result: 65 PASS, 0 FAIL, 0 WARN, 3 INFO. Machine-readable results are in `verification_results.json`. Rerun any time with:

    python3 verification/verify_baseline.py

## Coverage highlights

Key and prefix conventions, uniqueness, and every typed reference across all 29 record collections. Polymorphic references resolve for all 1,997 rows that carry target_entity_type and target_record_id. The dependency graph is a directed acyclic graph (32 nodes, 36 schedule-bearing edges, cycle check by Kahn's algorithm). Per-day capacity iteration over 739 resource-days finds no overallocation. Status history is coherent with current record states, and the TM-03 manager handover has no coverage gap.

All six Gate 7 blocker regressions pass: the privileged hard-stop value appears only on CN-0002 and rows that inherit it under V-CN-07; the prohibited-name scan finds hits only in exempt source_references.title fields per AM-04; no row postdates the snapshot; criteria evidence rules hold and the one waived criterion carries a P1 waiver; the planned effort formula reproduces all 39 values; gate records exist as documented.

## The three INFO findings (not failures)

1. `baseline_launch_overview.md` section 5 describes CMT-0005 as showing three different acknowledgement states. In the data all three CMT-0005 consumers are ACKNOWLEDGED; the dataset as a whole uses all four states (47 ACKNOWLEDGED, 34 RECEIVED, 3 PENDING, 1 DISPUTED). The overview wording should be corrected; the data is right.
2. Planned effort matches a calendar-week formula: round to the nearest 0.5 of the sum over assignments of effort_fraction times inclusive calendar days divided by 7. ASM-0020 says "window weeks"; it should say calendar weeks explicitly.
3. The reference data contains 214 enumeration labels; one prose document says 212. Row totals are unaffected (2,978 exactly for PKG-0001; 2,954 for PKG-0002).

## What this does and does not prove

It proves the shipped dataset satisfies every machine-checkable rule in the rule set, independently re-implemented. It does not close open item O-1, which calls for a teammate's independent re-read of the documents, and it does not validate the prose documents themselves beyond the three findings above.

## SQLite as a third check

`scripts/build_database.py` loads the same JSON into SQLite with real foreign keys enabled and runs PRAGMA foreign_key_check; the build fails if any reference is broken. `queries/integrity_checks.sql` covers the polymorphic references SQL foreign keys cannot express; every query in it returns zero rows on this baseline.
