# Changelog — Ripple data foundation

## PKG-0003 — 28 September 2026 (fourteen teams)

Parent: PKG-0002 (preserved unchanged at `data/archive/baseline_project_pkg0002.json`, itself reproduced byte-for-byte from PKG-0001 by `scripts/upgrade_pkg0001_to_pkg0002.py`). Produced by `scripts/upgrade_pkg0002_to_pkg0003.py`, a recorded, re-runnable and deterministic transform (two runs give byte-identical output). Schema `ripple-logical-0.3`: a closed-list extension (two role codes); no table or field was added.

Authority: TEAM DECISION (workstream owner, 28 Sep 2026): the backend golden rule D05, amended so the data source itself has fourteen teams (`docs/backend-w4-w5/decisions.md` in the repository). Not sponsor-approved.

| Amendment | Change | Rows touched |
|---|---|---|
| **AM-26** Fourteen teams | T6 Search & Merchandising → **TM-06 Search** + **TM-11 Merchandising**; T7 Commerce Experience & Platform Engineering → **TM-07 Commerce Experience** + **TM-12 Platform Engineering**; T8 Quality & Release Management → **TM-08 Quality Assurance** + **TM-13 Release Management**; T10 Security & Compliance → **TM-10 Security** + **TM-14 Compliance**. The original team keeps its ID for its first half. Each pair keeps the v0.2 manager (one TEAM_MANAGER role per team; USR-016, USR-017, USR-018, USR-020). Membership and ownership are the application's since 17 Sep, now explicit tables: 9 resources and 9 commitments moved. RQ-0007 (platform readiness) → TM-12. IMP-0005 blocking team → TM-14. Resource display names re-derived with the new team's practitioner noun (former name kept in `description`). Acting roles on 86 history rows and progress updates follow the team whose record it is (same person). V-ASG-01 amended: staffing may reach a sibling team under the same manager (ASM-0036, 15 assignments). ASM-0035 supersedes ASM-0011; ASM-0036 supersedes ASM-0017. | 4 teams added, 4 renamed; 9 resources; 9 commitments; 1 requirement; 1 impediment; 4 role assignments; 86 acting-role references |
| **AM-26** Consumers | A consumer link on a split team names the half that owns the dependent successor work; outputs every team consumes (C-01, C-02, C-24, C-27) reach every other team; eight remaining links follow the output's use (table below); links with no dependency to QA & Release go to Quality Assurance (every such output is a test-exit input). Each added link copies its source link's acknowledgement history, under the consuming team's own manager role. ASM-0038. | 5 links re-pointed, 17 added (85 → 102), 31 history rows |
| **AM-27** Two handoffs restored | HO-0020 (DEP-0033) and HO-0021 (DEP-0034), removed by AM-24 as same-team, now connect TM-12 Platform Engineering to TM-07 Commerce Experience; restored from PKG-0001 with their provenance and history. | +2 handoffs, +2 record sources, +2 history rows |
| **AM-28** Buffer privileged | CN-0003 visibility ALL → PRIVILEGED (the application's restriction; engineer sponsor, 18 Sep, 28:44–30:30, SRC-0028). ASM-0037. | 1 constraint |
| **AM-29** People and roles from the application | Project roles PORTFOLIO_MANAGER (persona P3, scope TEAM) and PROJECT_MANAGER (P2, TEAM); users USR-030 (portfolio manager, engineering teams), USR-031 (leadership, engineering), USR-032 (project manager, Search and Merchandising); role assignments RA-0031..RA-0041 as the application holds them (QA and Security managers as gate approvers on G3A, G3B and G5, among others), plus RA-0046..RA-0048 widening the portfolio and project manager scopes to the split halves. | +2 reference roles, +2 enumeration values, +3 users, +14 role assignments |
| **AM-30** Package | PKG-0003, parent PKG-0002, schema `ripple-logical-0.3`; the launch description says fourteen teams; package-level provenance retargets to PKG-0003. New sources SRC-0027 (D05 as amended), SRC-0028 (W4 transcript, buffers), SRC-0029 (ERD v2 notes), SRC-0030 (W4 transcript, entity model). | 1 package row, 4 sources, 6 link rows |
| **AM-31** Reliability windows (correction, 28 Sep 2026) | Reliability & Operations (TM-09) works Sunday to Thursday (ASM-0012), but CMT-0029, CMT-0030 and CMT-0031, and the six assignments on them, ended on Fridays. Under the backend's calendar rule (D01) a finish on a non-working day rolls to the next working day, so they read two days late and G4 appeared to move. Finding F1, corrected by decision of the data owner: CMT-0029 and CMT-0030 end on Thu 15 Apr, CMT-0031 on Thu 6 May, and their assignments end with them. Starts, fractions and planned effort (AM-08 rounding) are unchanged; no dependency has these commitments as predecessor. Source SRC-0031; each changed field cites it, and the three end dates cite ASM-0012. A new guard rail checks that every window of a Sunday-to-Thursday team starts and ends on its working days. | 3 commitments, 6 assignments; +1 source, +9 record sources, +3 record assumptions |

**Consumer links with no dependency naming the half (AM-26):**

| Commitment | v0.2 consumer | Now | Why |
|---|---|---|---|
| CMT-0004 item setup | Search & Merchandising | TM-06 Search | Items feed indexing (C-04 → C-05 → C-16, C-17) |
| CMT-0004 item setup | Commerce Experience & Platform | TM-07 Commerce Experience | Items render on the storefront |
| CMT-0008 content approvals | Search & Merchandising | TM-06 Search | Approved content feeds indexing, as C-07 → C-17 |
| CMT-0008 content approvals | Commerce Experience & Platform | TM-07 Commerce Experience | Approved content renders on the storefront |
| CMT-0009 price setup | Commerce Experience & Platform | TM-12 Platform Engineering | Price records feed the price service behind C-20 |
| CMT-0010 pricing rules | Commerce Experience & Platform | TM-12 Platform Engineering | Rules feed the same service |
| CMT-0013 fulfilment eligibility | Commerce Experience & Platform | TM-12 Platform Engineering | Eligibility feeds the downstream integration C-21 |
| CMT-0017 family indexed | Commerce Experience & Platform | TM-07 Commerce Experience | The indexed family feeds storefront search results |

**Counts (PKG-0002 → PKG-0003):** teams 10 → 14 · users 15 → 18 · role assignments 30 → 48 · commitment consumers 85 → 102 · handoffs 15 → 17 · source references 26 → 31 · assumptions 34 → 38 · record sources 691 → 775 · record assumptions 778 → 812 · status history 458 → 489 · reference rows 256 → 260 · total rows 2,954 → 3,160. Every commitment, dependency, date, window, state, update, approval, criterion and assignment row is unchanged, except the three Reliability end dates and their six assignments (AM-31).

**Verification:** `verify_baseline.py` 66 PASS · 0 FAIL · 0 WARN · 3 INFO (V-ASG-01 amended as above). `verify_semantics.py` 67 PASS · 0 FAIL · 2 WARN · 1 INFO: the 63 PKG-0002 checks (A-03 now holds with the new teams' acting roles; EC-14 names TM-14; F-06 names PKG-0003) and four new edge conditions EC-21 one manager runs two sibling teams, EC-22 sibling-team staffing, EC-23 restored cross-team handoffs, EC-24 buffer privileged. The two warnings are PKG-0002's documented conventions. SQLite rebuilt with `PRAGMA foreign_keys=ON`: 0 violations; integrity queries return zero rows.

**Names:** the verifiers' prohibited-terms lists no longer sit in the code; `verification/prohibited_terms.sha256` holds SHA-256 hashes only and every data word is hashed and compared. The foundation documents in this package use role labels (the engineering-manager, engineer and cybersecurity sponsor) where the v0.2 documents used first names; SPONSOR-A/B/C tokens in the data are unchanged (`docs/foundation/00_…` §13).

**Mappings:** `data/mappings/legacy_team_map.csv` (the ten v0.2 team IDs → the fourteen) and `data/mappings/pkg0003_upgrade_report.json` (every moved, re-owned, re-pointed and added row).

**Known open (carried and new):** O-1, O-3, O-4, O-5 and O-6 as in PKG-0002 · the tests/author_baseline.py of v0.2 still emits PKG-0001 (O-7) and is kept unchanged in `ripple-data-foundation-v0.2/` · sponsor questions: whether the fourteen teams match the sponsors' own team split, whether sign-offs attach to each deploying deliverable or to the gate, whether a manager of two teams keeps one resource plan or two.

## PKG-0002 — 11 September 2026 (realism upgrade + F2-01 fix)

Parent: PKG-0001 (preserved unchanged at `data/archive/baseline_project_pkg0001.json`).
Produced by `scripts/upgrade_pkg0001_to_pkg0002.py`, a recorded, re-runnable transform of the parent (it reproduces `data/baseline_project.json` byte-for-byte). Schema unchanged: ripple-logical-0.2. Snapshot, seed, calendar, IDs, counts of commitments/dependencies/criteria/updates/approvals unchanged.

Authority: TEAM DECISION (workstream owner, 11 Sep 2026). Not sponsor-approved. Full review record: `claude/19_v1_data_review_and_v2_change_plan.md` in the project.

| Amendment | Change | Rows touched |
|---|---|---|
| **AM-22** Brand & narrative | Placeholder "Family F" / "Channel W" → the fictional private-label fastener line **"Ferrogrip"** on **the web storefront**. `launch_scopes.family_ref` FAM-F → FAM-FERROGRIP; `channel_ref` CHANNEL-W → CHANNEL-WEB. Reference skill SK-0021 relabelled "Ferrogrip Line Domain Familiarity". "Ferrogrip" is a team-invented fictional brand — not a Grainger brand; an unaffiliated third-party trademark of the same name exists and the choice is recorded with that knowledge. | 18 data rows (text only) + 1 reference row |
| **AM-23** Role labels | Display labels only; codes unchanged so every role_assignment, rule and FK is untouched. P3 "Leadership Consumer" → "Senior Leadership (Executive Sponsor)"; LAUNCH_SCOPE_OWNER → "Product Manager (Launch Scope Owner)"; GATE_APPROVER → "Sign-off Owner (Gate Approver)". Restores sponsor-native titles (Pt2 32:56; 4 Sep persona list). | 3 reference rows + CMT-0001 outcome text |
| **AM-24** F2-01 fix | Removed 8 handoffs whose provider and receiver were the same team (HO-0012, 0013, 0016, 0017, 0018, 0019, 0020, 0021 — on intra-team dependencies DEP-0025/26/28/29/30/32/33/34) with their HANDOFF-targeted `record_sources` (8) and `status_history` (8) rows. Violated invariant I-05 / R17. Rule V-HO-04 had asserted provider ≠ receiver "by construction via V-DEP-01"; that argument is unsound (V-DEP-01 forces distinct commitments, not distinct teams). V-HO-04 is now a machine-checked FAIL rule in `verification/verify_baseline.py`. The intra-team **dependencies** remain — they are valid precedence; only the contract rows go. | −8 handoffs, −8 record_sources, −8 status_history |
| **AM-25** Derived display labels | Sponsor-facing `display_name` fields no longer carry planning algebra. Resources: seniority + practitioner title composed from team and primary skill (e.g. "T7 senior 2" → "Senior storefront engineer"; the capacity unit → "Contract copywriting pool (2-FTE capacity unit)"). Dependencies: "C-05 → C-17" → "Required-attribute completeness for channel → Family indexed in pre-production". Handoffs: kind + connected commitments, "(v2)" on the changed contract. Test-exit children: "(T3)" → "— Content & Digital Assets". Every former label is preserved in the row's `description` ("Planning label: …"). Nothing authored; all labels derive from existing fields. IDs and `planning_label` untouched. | 43 resources, 41 dependencies, 15 handoffs, 5 commitments (display_name + description) |
| Package | `package_id` PKG-0002, `parent_package_id` PKG-0001, description updated; the 6 package-level provenance rows retarget to PKG-0002. | 6 link rows |

**Counts (PKG-0001 → PKG-0002):** handoffs 23 → 15 · record_sources 699 → 691 · status_history 466 → 458 · total rows 2,978 → 2,954 (2,697 records + 256 reference + 1 package). Everything else unchanged.

**Verification:** `verify_baseline.py` — 66 PASS (65 + new V-HO-04) · 0 FAIL · 0 WARN · 3 INFO (the same three documentation notes as PKG-0001). **New:** `verify_semantics.py` — 63 checks that every state is *earned* (transition legality and acting roles for all 458 history rows; CLOSED ⇒ all consumers RECEIVED; DELIVERED ⇒ criteria MET/WAIVED + 100 % update; PASSED gates ⇒ criteria met, one outcome per approver, un-vetoed, fully fed; requirement, dependency, handoff-retirement and impediment preconditions; enumeration conformance of 3,315 coded values; approval kind ⇄ target ⇄ role; all 20 edge conditions by record ID; the six snapshot story facts) — 63 PASS · 0 FAIL · 2 WARN (both conventions, not defects: mixed acting-role on system-sourced gate-open rows; SRC-0010 locator says "sponsors" instead of a role token) · 1 INFO. SQLite rebuilt with `PRAGMA foreign_keys=ON`, 0 violations; all 6 integrity queries return zero rows. Independent relationship-catalog re-validation (project record `19_…`): 0 FAIL.

**Also in this release:** `docs/baseline_launch_overview.md` — the v2 story walkthrough (was PKG-0001-only in the project record).

**Also fixed in this release:** `verify_baseline.py` now writes `verification_results.json` beside itself instead of into the current working directory.

**Known open (carried):** O-1 teammate re-read of documents · O-3 consolidated v0.2 texts absorbing AM-01…AM-24 · O-4 human-check selection · O-5 S6-Q2/Q5 · O-6 approval rationales (41 of 50 empty) · O-7 the original workstream's `tests/author_baseline.py` (not in this repository) still emits PKG-0001 and must be brought in line before further authored changes.

## PKG-0001 — 10 September 2026

Initial repository build from the accepted golden baseline v0.2 (Gate 7, 21 amendments AM-01…AM-21). 65 PASS / 0 FAIL. See `verification/VERIFICATION.md`.
