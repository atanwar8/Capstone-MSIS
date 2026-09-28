# 15_VALIDATION_FINDINGS — Ripple Data Foundation, Stage 7 (independent adversarial review)

**Document:** `15_validation_findings.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Reviewer stance:** independent red team. **Nothing in the model, rules, specification or golden baseline was edited during this review.** All evidence was gathered by read-only inspection and by running read-only scripts against copies of `baseline_project.json`; one *in-memory* mutation (a second launch) was used only to test the validator, and was not written to the package.
**Scope reviewed:** `Ripple_Claude_Data_Foundation_Phase_Brief (3).md`; `00_phase_scope_and_decisions.md`; `02_…`–`08_…`; `09_logical_data_model.md`, `10_data_dictionary.md`, `11_business_and_validation_rules.md`; `12_synthetic_universe_specification.md`, `13_assumption_register.md`; `data/golden/` (36 CSVs, `baseline_project.json`, `baseline_launch_overview.md`, `baseline_validation_report.md`); `tests/author_baseline.py`, `tests/validate_baseline.py`.
**Approval state:** REVIEW FINDINGS. Not sponsor-approved. Labels follow `00_…` §1.

Severity: **BLOCKER** (must be fixed before any sponsor-facing use) · **HIGH** (wrong or leaking content; fix before Stage 8) · **MEDIUM** (defect that will be inherited by implementation if not fixed) · **LOW** (hygiene; fix when touched).

---

## 0. Verdict up front

**NO-GO for sponsor validation.** Six blockers (§1, R-01…R-06). The foundation is structurally sound — every reference resolves, the dependency graph is acyclic, ownership and capacity invariants hold, provenance links are complete — but it (a) has no approval trail, (b) leaks the privileged hard stop through an assumption record, (c) violates its own prohibited-terms rule by construction, (d) contains records dated after its own snapshot, including a consumer disputing a commitment that had not yet been delivered, (e) passes a gate on a criterion that is false, and (f) states 35 effort values that contradict the assumption said to generate them. None of these is hard to fix; all of them would be found by a sponsor reading the packet, and (b) would be found by the first team manager who opens the assumptions file.

---

## 1. Blockers

### R-01 — No gate record exists for Gates 1–6 · BLOCKER
- **Violated rule:** Phase Brief §11.11 ("after approval, update the phase decision record"); checklist items G1.13, G2.14, G3.14/15, G4.16/17, G5.20/21, G6.16/18 — each stage's own checklist made this blocking and each stage proceeded anyway.
- **Affected:** `00_phase_scope_and_decisions.md` (latest version 9 Sep 14:26, before every Stage 1–6 file); every artifact from `02_…` to the golden baseline is headed TEAM DRAFT.
- **Evidence:** Project Knowledge doc list — no version of `00_…` postdates `02_…`. Each stage's preflight says "TEAM DECISION by instruction, unrecorded" (five times).
- **Impact:** The Stage 8 packet would ask sponsors to validate a model no one in the team has formally accepted; any later dispute about scope (e.g., "who approved the C-33 split, the cancelled C-34, the informational dependencies?") has no answer; the Phase Brief §10 definition of done ("all four team members can explain the model") is untested.
- **Smallest correction:** One new section in `00_…` per gate (0–6) with date, decider, the answers or defaults for every S*-Q question, and the count/boundary facts each checklist asks for. No content change anywhere else.
- **Regression test:** Stage 8 preflight: refuse to start unless `00_…` contains a dated record for every gate ≤ 6.

### R-02 — The PRIVILEGED hard-stop date is readable in S0 records · BLOCKER
- **Violated rule:** V-CN-05 / I-09 (HARD_STOP readable by P1 and P3 only); `10_…` §0.2 sensitivity S2; `09_…` §6 ("STATUS_HISTORY rows follow the target's visibility") — the same principle is not applied to ASSUMPTION or RECORD_ASSUMPTION.
- **Affected:** `ASM-0025.statement` and `ASM-0025.display_name` ("… hard stop = 15 working days after target (Fri 14 May 2027) …"), sensitivity S0, linked by `RAS-*` to `CN-0002`; also `AV-0006.effective_to = 2027-05-14` (a resource availability period ending exactly on the hard stop) and `APR-0002.rationale` ("fifteen working days after the communicated target" — recoverable by arithmetic).
- **Evidence:** read-only scan for the string `14 May` / `2027-05-14` outside `CN-0002`: 3 hits in S0 rows (`assumptions.statement`, `assumptions.display_name`, `availability_periods.effective_to`).
- **Impact:** The one confidentiality mechanism the model has (Stage 1 Q4, I-09) is defeated in the first fixture; a future access-control implementation built on `visibility_code` would still leak through assumptions and history. Sponsors asked "should team managers see the hard stop?" would be shown a package where they already can.
- **Smallest correction:** Add rule V-CN-07: any ASSUMPTION, RECORD_ASSUMPTION, RECORD_SOURCE, APPROVAL or STATUS_HISTORY row whose target is a PRIVILEGED constraint inherits S2 and its read set; rewrite `ASM-0025` text without the date or the gap ("hard stop set by leadership after the target date; gap held in the constraint record") and put the gap in a field-level RECORD_ASSUMPTION note on `CN-0002`; move `AV-0006.effective_to` off the hard-stop date.
- **Regression test:** Scan every S0/S1 text and date field for the value of any PRIVILEGED constraint; zero hits.

### R-03 — The package violates its own prohibited-terms rule by construction · BLOCKER
- **Violated rule:** P-09 / V-PROV-09 and V-TXT-01 second clause (`09_…` §7.3; `12_…` §15.1: "sponsor first and last names … the client's company name in any form other than the package description's disclaimer") versus P-02 / V-PROV-02 (sponsor sources must carry a locator "timestamp + speaker").
- **Affected:** `SRC-0001`…`SRC-0011` locators name sponsors ("14:29, the engineering-manager sponsor", "23:41–24:41, the engineer sponsor" — 11 hits); 12 `source_references.title` values and the package `description` contain the client name.
- **Evidence:** read-only name scan: `the engineering-manager sponsor` ×4, `the engineer sponsor` ×7, client name ×13 (1 in the permitted disclaimer, 12 in titles).
- **Impact:** Two rules of the foundation cannot both be satisfied, so V-PROV-09 can never pass and will be waived — and a waived rule is how a real name eventually reaches a slide. Separately, the Stage 6 report claims G6.8 "no real … person … name" by eye-check; the claim is false as written.
- **Smallest correction:** Decide, and record at Gate 7: (i) locators use role tokens (`SPONSOR-A`, `SPONSOR-B`, `SPONSOR-C`) with the mapping held with the prohibited-terms list outside the package; (ii) P-09 exempts `SOURCE_REFERENCE.title` for project filenames only (they are evidence identifiers, not content); (iii) V-PROV-09 applies to every other field. Then rewrite the 11 locators.
- **Regression test:** Name scan over every string field except `source_references.title` and `package.description`; zero hits.

### R-04 — Records dated after the snapshot; a consumer disputes a commitment before it is delivered · BLOCKER
- **Violated rule:** ASM-0005 (snapshot as of 17:00Z) has no enforcing rule; V-CC-02 lets DISPUTED follow ACKNOWLEDGED without requiring the commitment to be DELIVERED; Stage 7 semantic check "phases and dates are plausible".
- **Affected:** 30 rows timestamped 17:01–17:05 on 5 Mar (`CMT-0007/15/19/20/23.updated_at`, `DEP-0015/16/17.updated_at`, the corresponding `SH-*` rows, `HO-*` retirements); `CC-*` for `TM-07` on `CMT-0007` moved to DISPUTED at **16:40** while `CMT-0007` became DELIVERED at **17:02**.
- **Evidence:** read-only timestamp scan (> `2027-03-05T17:00:00Z`): 30 rows. Event order on `CMT-0007`: IN_PROGRESS 5 Feb → consumer DISPUTED 5 Mar 16:40 → DELIVERED 5 Mar 17:02.
- **Impact:** A "snapshot" that contains post-snapshot events is not reproducible as a state; any derived-status engine reading "as of 17:00" will disagree with the stored states. The dispute-before-delivery ordering would, in a demo, read as a team objecting to something it has not received — the opposite of the EC-09 intent.
- **Smallest correction:** Set the package snapshot to `2027-03-05T18:00:00Z` (ASM-0005) **and** move the DISPUTED transition to 17:30; add rule V-PKG-05 "no `created_at`/`updated_at`/`as_of`/`changed_at` exceeds the package snapshot instant" and V-CC-03 "DISPUTED only when the commitment is DELIVERED or CLOSED".
- **Regression test:** both rules as automated checks; the two-event ordering test on every DISPUTED consumer.

### R-05 — Gate G2C PASSED on a criterion that is false · BLOCKER (semantic)
- **Violated rule:** V-MS-04 spirit (PASSED requires criteria MET) and Stage 7 "every milestone has a credible readiness basis"; V-AC-04 (criterion MET by the gate approver).
- **Affected:** `AC-*` on `MS-G2C` "Availability configured **and a go-live position documented**" = MET (26 Feb); `CMT-0014` *Go-live stock position documented* = ACCEPTED, window 15 Mar–2 Apr, with an ESCALATED external risk; `APR-0048` QUALIFIED says the position is "still pending C-14".
- **Evidence:** criterion state MET vs feeding-commitment state ACCEPTED in the same package; the approver's own rationale contradicts the criterion.
- **Impact:** The fixture teaches exactly the behaviour the sponsors complained about ("never goes red"): a gate reported PASSED while its evidence is missing. It also exposes a **model gap**: ACCEPTANCE_CRITERION has no link to the commitment whose delivery is its evidence (`evidence_expected` is null in all 66 rows), so the contradiction cannot be detected by rule.
- **Smallest correction:** Data: split the G2C criterion into two; the go-live-position criterion stays OPEN and `MS-G2C` becomes PASSED-with-QUALIFIED only if V-MS-04 is amended to allow QUALIFIED approvals to leave one criterion OPEN with a named waiver — otherwise `MS-G2C` must be OPEN. Model: add RESERVE seam `ACCEPTANCE_CRITERION.evidence_commitment_id` (nullable REF) so gate criteria can point at the commitment that evidences them.
- **Regression test:** for every MET gate criterion with `evidence_commitment_id`, that commitment is DELIVERED/CLOSED.

### R-06 — 35 of 39 effort values contradict the assumption that is cited as their basis · BLOCKER (unsupported numeric assumptions)
- **Violated rule:** V-PROV-05 spirit (an ASSUMED value must rest on an assumption that actually supports it); Stage 7 "unsupported numeric assumptions"; ASM-0020 ("effort = Σ assignment fractions × window weeks, rounded to 0.5").
- **Affected:** `COMMITMENT.planned_effort_value` on 35 commitments; e.g., `CMT-0007` states 10.0, the cited rule yields 14.0; `CMT-0009` 3.0 vs 1.5; `CMT-0010` 2.0 vs 0.5; `CMT-0005` 7.5 vs 7.0.
- **Evidence:** read-only recomputation per ASM-0020 over all assignments: 35 mismatches, 4 matches.
- **Impact:** Every effort number in the sponsor packet is attributed to a rule it does not follow. A future capacity module would read `planned_effort_value` as input and get numbers that disagree with the assignments it also reads — two truths in one package (the exact failure I-13 exists to prevent).
- **Smallest correction:** Either regenerate `planned_effort_value` from the assignments by rule (making ASM-0020 true), or drop the field (S4-Q4's alternative) and derive effort later. Do not keep both.
- **Regression test:** recompute per ASM-0020 for every commitment; zero mismatches.

---

## 2. High and medium findings

| # | Sev. | Rule | Affected | Evidence | Impact | Smallest correction | Regression test |
|---|---|---|---|---|---|---|---|
| R-07 | HIGH | ASM-0029; Stage 7 "unsupported numeric assumptions" | all 40 `COMMITMENT.planned_start/end` (RAS → ASM-0029) | ASM-0029 says windows = nominal weeks × seniority factor (1.0/1.15/1.3) rounded up; no nominal-week value exists anywhere, so no window can be checked; the authoring script sets windows as literals with no factor | The most sponsor-visible claim ("seniority drives duration", Pt2 32:56) is backed by an assumption that describes a method that was not applied | Restate ASM-0029 honestly ("windows hand-authored; seniority informed them qualitatively") **or** add `nominal_weeks` to each window's RECORD_ASSUMPTION note and make the factor checkable | For each commitment: `planned_weeks == ceil(nominal × factor(lead assignee))` |
| R-08 | MEDIUM | V-HO-03 (F-01, acknowledged at Stage 6) | `DEP-0027`, `HO-0014`, `HO-0015` | Package fails its own rule; the rule is the defect | Until amended, every valid "changed contract" fixture fails validation, so the rule will be waived in practice | Amend V-HO-03 as proposed in the Stage 6 report; record as a gate decision | Golden package passes with 0 FAIL |
| R-09 | MEDIUM | V-POLY-01; `10_…` E32 ("targets governed entities") | `RAS-0672`…`RAS-0675` target `DATA_PACKAGE`; ENTITY_TYPE enumeration has no DATA_PACKAGE code | The validator's private entity map accepted a type the closed enumeration does not contain — a rule bypass by tooling | A polymorphic reference outside the enumeration is precisely what V-POLY-01 exists to catch; the tooling hid it | Either add DATA_PACKAGE to ENTITY_TYPE (closed-list change = gate decision) or retarget the four links to `LI-0001` | Validator's allowed set must be *read from* ENUMERATION_VALUE, not hard-coded |
| R-10 | MEDIUM | V-SH-01 (not implemented in the validator) | `SH-000430` (`RESOURCE.availability`) | `field_name` is not a RESOURCE field; the row narrates an event already recorded as `AV-0001` | History becomes a place to write prose; V-SH-01 was listed as "run" in report §1 but is absent from the script | Regenerate without the row; implement V-SH-01 | Every `field_name` in STATUS_HISTORY exists in the target entity's dictionary |
| R-11 | MEDIUM | V-TXT-01 first clause (validator exempted 7 entities) | 71 free-text mentions of resolvable IDs in exempted entities; e.g. `PU-0012.narrative` → `ASM-0023` with **no** RECORD_ASSUMPTION on `PU-0012`; `IMP-0004.description` names `TM-09` (derivable, but stated); `ASM-0006/0014` name `USR-003`/`RS-CU01` | The rule as written is unenforceable on assumptions and history (they legitimately cite records), and unenforced where it matters (progress narratives) | Free text carrying relationships was the Gate 3 test; the fixture reintroduces it in narratives | Amend V-TXT-01 to name the citation-grade fields it exempts (`SOURCE_REFERENCE.note`, `ASSUMPTION.statement/rationale`, `STATUS_HISTORY.reason_note`) and enforce on all others; add `RAS PU-0012 → ASM-0023`; regenerate | Enforce on the non-exempt set; zero hits |
| R-12 | MEDIUM | V-IMP-05 (date-level only) | `IMP-0003.created_at 09:00`, OPEN transition 09:30, `raised_in_update_id = PU-*` with `as_of 17:00` same day | The impediment exists eight hours before the update that raised it | Timestamps are the only ordering evidence Ripple will have; a "raised in" link that precedes its update is unusable | `created_at ≥ PU.as_of`; tighten V-IMP-05 to timestamps | Timestamp comparison on every `raised_in_update_id` |
| R-13 | MEDIUM | Stage 7 "entered, assumed and future-derived data mixed"; report §1 accuracy | `baseline_validation_report.md` §1 lists 78 rules "run" | V-SH-01, V-RSR-01, V-RAS-01, V-CC-02 (acting roles), V-DEP-07 (acting roles), V-CMT-09 (transition legality), V-AC-04 (acting roles), V-PKG-01/03, V-VR-* are **not** implemented; several categories reported "0 FAIL" are only partially covered | Overclaimed coverage is worse than none: reviewers will trust it | Report §1 must list rules per implemented check, and name the unimplemented ones | A coverage table generated from the validator itself |
| R-14 | MEDIUM | Tripwire "fixture-as-model" applied to tooling (`00_…` §6); Gate 4 test | `tests/validate_baseline.py`: `by("launch_initiatives")[0]`; V-LS-01 coded as "exactly one scope in the package"; V-CMT-07 keyed on `planning_label == "C-25"`; snapshot date and 130-day horizon hard-coded | In-memory two-launch mutation: validator FAILs V-LS-01 although the **model** permits two launches; V-CMT-07 would silently skip a package whose QA parent is not labelled C-25 | The first tool built on the model already assumes the first fixture; Stage 7's extensibility check cannot be run with it | Rules per launch; QA rule by parent/child structure; snapshot and horizon read from DATA_PACKAGE | Run the validator on a 2-launch, 6-team variant: only provenance FAILs expected |
| R-15 | MEDIUM | Stage 7 "milestone with credible readiness basis"; V-DEP-10 (human) | `CMT-0016`: planned start 1 Mar passed; ACCEPTED; 0 progress updates; 0 impediments; `DEP-0010` unsatisfied | The spec (§9.2) calls this "a second visible slip"; nothing in the data makes it visible — it is derivable only | Acceptable **only** if the team accepts that "not started after planned start" is a derived condition; then it must be listed as such in `12_…` | Either raise an IMPEDIMENT (like C-17) or record the derived-condition reliance explicitly | Review rule: every ACCEPTED commitment past `planned_start` has an impediment or is listed as a deliberate derived case |
| R-16 | MEDIUM | Persona/data-ownership | ASM-0006: sponsor validators hold `LEADERSHIP` (P3) via `USR-003`/`RA-0003` | P3 reads PRIVILEGED constraints (V-CN-05); a sponsor reviewer is not launch leadership and should not inherit S2 read | Conflates "person who validates the model" with "person who sets the hard stop"; a future access model copies the conflation | Add closed code `REVIEWER` (scope PROGRAM, persona P3 or a new P4-lite with read S0/S1 only) — a gate decision; retarget `RA-0003` | V-CN-05 read set excludes REVIEWER |

---

## 3. Low findings

| # | Rule / theme | Affected | Evidence | Smallest correction |
|---|---|---|---|---|
| R-17 | V-ASM-03 (WARN) | `ASM-0027`, `ASM-0028` have no RECORD_ASSUMPTION; `SRC-0021`, `SRC-0026` have no RECORD_SOURCE | read-only count | Link ASM-0027 to the 36 CONFIRMED/SATISFIED dependencies; ASM-0028 to progress updates; cite SRC-0021 from the package row; drop or use SRC-0026 |
| R-18 | No rule (gap) | 6 dependencies DECLARED (12 Jan) before their successor was PROPOSED (19 Jan) | history ordering | Add V-DEP-11: DECLARED only when the successor is ≥ PROPOSED; re-date |
| R-19 | PIM tripwire (`00_…` §6) — spec text, not data | `12_…` §1.2 "4 sizes × 2 finishes × 5 variants" | attribute vocabulary (size, finish, variant) in the specification narrative | Delete the phrase; keep "~40 members" |
| R-20 | V-ENUM-01 coverage | EFFORT_UNIT and NUMERIC_UNIT are shipped and used (`10_…` E18, E28) but absent from `09_…` §5.1 | catalog vs package | Add both lists to §5.1 as CLOSED |
| R-21 | V-MS-07 wording | `MS-G5` (21 Apr) has `closes_phase_flag = true` for L8, yet L8 continues to `MS-LIVE` (23 Apr) | a "closing" gate that does not end its phase | Define "closes phase" as "exit decision", or set the flag false for G5 |
| R-22 | Invented-Grainger-fact risk | `CMT-0021` "downstream warehousing-facing systems"; `12_…` §9.2 "monolith → warehousing" | echoes a sponsor's description of *their* architecture (Pt2 38:07) as fixture content | Relabel generically ("downstream fulfilment systems"); keep the sponsor citation as motivation only |
| R-23 | ACCEPTANCE_CRITERION evidence | `evidence_expected` null in 66/66 rows | the field the dictionary describes as "what an approver would look at" is never used | Populate for gate criteria at least; see R-05 seam |
| R-24 | Report accuracy (counts) | Stage 6 report §4 vs actual: record_sources 695 (report body says 695, overview says 549 defaults + 146 authored = 695 ✓); no discrepancy found after the author's correction | — | none |
| R-25 | Sensitivity S3 | `USER.display_name` "Team manager, Content & Digital Assets (from 22 Feb)" is S0 in the dictionary while `account_ref` is S3 | a display name that identifies a person's role and start date is at least S1 | Class USER.display_name S1 |

---

## 4. The eight required themed checks

| Theme | Result | Where |
|---|---|---|
| **Task-level Jira duplication** | **Not found.** All 40 outcomes and 66 criteria read as team-level obligations; the closest to task level are `PU-*` narratives ("tagging library upgrade pulled forward") which are descriptive only. No ticket, story, PR or test-case record exists (I-21 holds). | §1–3 none |
| **Product-catalog scope creep** | **Not found in data** (I-20 holds: no attribute, SKU, price, quantity, asset or taxonomy record; "images" appear only as a readiness statement). **Found in specification text**: R-19. | R-19 |
| **Invented Grainger facts** | **None asserted as fact.** Two hygiene issues: sponsor names and client name in the package (R-03, a rule conflict, not an invented fact); architecture phrasing echoing a sponsor (R-22). The package description, overview and spec carry the disclaimer. | R-03, R-22 |
| **Unsupported numeric assumptions** | **Found.** ASM-0020 contradicted by 35 values (R-06); ASM-0029 unverifiable (R-07). All other numbers trace to an ASM row (V-PROV-05 passes). | R-06, R-07 |
| **Free-text fields hiding relationships** | **Found**, limited: `PU-0012` → `ASM-0023` without a link; validator exempted seven entities (R-11). No relationship required by the model is carried *only* in text. | R-11 |
| **Persona / data-ownership conflicts** | **One**: sponsor reviewer as LEADERSHIP (R-16). Otherwise clean: every progress update is by the owning team's manager; every acceptance countersigned by P1; gate outcomes by scoped approvers; hard stop by leadership; all verified read-only. | R-16 |
| **Hardcoding to the first product launch** | **Model: not found** — a second launch and scope load as rows (in-memory test). **Tooling: found** (R-14). **Spec: found** — planning labels are used as keys in `12_…` tables, which is fine for prose but the validator copied the habit. | R-14 |
| **Entered / assumed / future-derived mixed** | **Mostly clean**: no derived-status field anywhere; every ASSUMED field linked. Two mixes: `planned_effort_value` is ASSUMED but its stated generating rule is not applied (R-06); `SH-000430` is prose in history (R-10). | R-06, R-10 |

---

## 5. What survived the attack (so the team does not over-correct)

Structural: 2,896 rows, 0 unresolved references, 0 duplicate IDs, 0 pattern failures, every row synthetic, package SYNTHETIC. Relational: 36-edge schedule-bearing DAG; every commitment has one owner, ≥1 criterion, consumer-or-gate, dates and an acceptance approval; every gate has feeders and criteria; every requirement's responsible team owns a satisfying commitment; no resource exceeds availability on any working day under its team's calendar; every state chain in history is unbroken. Semantic: the launch is readable in one paragraph without product attributes; QA ≥ build; hard stop ≥ target; buffers explicit; ten teams with unequal sizes and one different working week; twenty named edge conditions present and locatable. Extensibility (model level): a second launch, different teams, and a subset of readiness domains load as rows.

---

## 6. Blockers for sponsor validation (all must close)

| # | Blocker | Owner | Closes when |
|---|---|---|---|
| B-1 | R-01 gate records 1–6 written | Workstream owner | `00_…` carries seven dated gate sections |
| B-2 | R-02 hard-stop leak removed; V-CN-07 adopted | Team | privileged-value scan = 0 hits |
| B-3 | R-03 P-09/P-02 conflict decided; locators de-named | Team (Aryan for the sponsor-facing implication) | name scan = 0 hits outside the two exempt fields |
| B-4 | R-04 snapshot integrity; dispute ordering; V-PKG-05, V-CC-03 adopted | Team | timestamp scan = 0 rows after snapshot |
| B-5 | R-05 G2C criterion truthfulness; V-MS-04 amendment or gate reopened | Team | no MET criterion evidenced by an undelivered commitment |
| B-6 | R-06 effort values regenerated or field dropped | Team | ASM-0020 recomputation = 0 mismatches |

Non-blocking but expected before Stage 8: R-07, R-08, R-09, R-11, R-13, R-14 (the validator must be trustworthy before the red team's own findings are re-run against a corrected package).

**Regression suite to add to `tests/` before re-review:** privileged-value scan; prohibited-name scan; post-snapshot timestamp scan; DISPUTED-after-DELIVERED ordering; MET-criterion evidence check; ASM-0020 recomputation; V-SH-01; V-TXT-01 on the non-exempt set with enumeration-driven allowed sets; two-launch variant run.

**Stop.** Re-review is required after B-1…B-6 close. The corrected package must be re-validated by the *amended* validator, and the amendments themselves (V-HO-03, V-TXT-01, V-CN-07, V-PKG-05, V-CC-03, V-MS-04, ENTITY_TYPE) must be recorded as Gate 7 decisions, not silent edits.
