# baseline_launch_overview.md — Ripple golden baseline, Stage 6

**Package:** `PKG-0001` · `ripple-logical-0.2` · `data_origin = SYNTHETIC` · snapshot as of **Fri 5 Mar 2027, 18:00 UTC** (week 8 of 15) · schema `ripple-logical-0.2`
**Approval state:** TEAM DRAFT for Gate 6 review. **Not sponsor-approved.** Every record is synthetic. Nothing in this package is a W.W. Grainger team, person, system, process, date or metric; sponsor transcripts are cited only as *motivation* for shapes, never as values (rule P-03).
**Files:** 36 CSVs (one per logical entity) + `baseline_project.json` (canonical, lossless equivalent) in `data/golden/`. Tooling: `tests/author_baseline.py` (hand-authored rows as literals; generates only provenance/history by rule) and `tests/validate_baseline.py`. Validation results: `baseline_validation_report.md`.

---

## 1. The launch in one paragraph

A distributor's digital-commerce organisation is introducing **Family F** (`FAM-F`, ~40 orderable fastener members used only as progress denominators — no member is a record) onto its established web channel **Channel W**. One program manager (`USR-001`, P1) coordinates ten synthetic teams `TM-01`…`TM-10` through ten phases `PH-00`…`PH-09` and eleven milestones (ten gates, one go-live event) from **Mon 11 Jan 2027** to a communicated target of **Fri 23 Apr 2027** (`CN-0001`, visible to all) with an internal hard stop of **Fri 14 May 2027** (`CN-0002`, PRIVILEGED — readable by `USR-001` and leadership `USR-002` only). As of 5 March the plan is committed, the product-data phase is overrunning, one search commitment is blocked, an interface contract has been changed without the receiver's agreement, a senior engineer is about to go on leave, and one risk has been escalated to the program manager. None of that is prose in a spreadsheet: each is a structured record below.

## 2. Walkthrough: scope → requirements → teams → commitments → dependencies → gates

### 2.1 Scope and requirements (L0, week 1)
`LI-0001` *Launch of Family F on Channel W* (ACTIVE) belongs to `PRG-0001`. Its single scope `LS-0001` (APPROVED) holds two labels — `FAM-F`, `CHANNEL-W` — and nothing about the products (I-20). Approval `APR-0001` (SCOPE_APPROVAL) was made by the Launch Scope Owner, who is the `TM-01` manager under `RA-0015`. Leadership set the hard stop the same day (`APR-0002`, CONSTRAINT_APPROVAL, by `RA-0002`). Eleven requirements `RQ-0001`…`RQ-0011`, one per readiness domain, each name one responsible team and a readiness statement (e.g. `RQ-0001` PRODUCT_DATA → `TM-02`: "Every family member exists as complete, classified, channel-valid master data"). Gate `MS-G0` PASSED on 15 Jan with both criteria MET and `APR-0003`.

### 2.2 Plan committed (L1, weeks 2–3)
Each team turned its requirement(s) into commitments. All 40 commitments (`CMT-0001`…`CMT-0040`; `planning_label` keeps the Stage 2 labels C-01…C-34 and C-25.1…C-25.5) went DRAFT → PROPOSED (by the owning team manager) → ACCEPTED (after a COMMITMENT_ACCEPTANCE approval by P1, `APR-0004`…`APR-0043`). Every accepted commitment has ≥1 acceptance criterion (`AC-*`) and either a consumer (`CC-*`) or a gate it feeds (`CM-*`) — rule V-CMT-10. One commitment, `CMT-0040` C-34 *Legacy category-page redirect*, was CANCELLED on 29 Jan as a scope cut with a REBASELINE approval by leadership (`APR-0045`). `MS-G1` PASSED on 29 Jan (`APR-0046`) and the launch moved PLANNED → ACTIVE (`SH-*` on `LI-0001`).

Dependencies were declared by the *successor's* team manager, acknowledged by the *predecessor's*, and confirmed by P1 into the register (`DEP-0001`…`DEP-0041`; the confirmation is a STATUS_HISTORY transition under `RA-0001`, per ASM-0027). 36 are schedule-bearing; 5 are informational (`DEP-0011`, `-0012`, `-0017`, `-0024`, `-0041`). Where a dependency carries something between teams, a `HO-*` handoff row exists (23 rows on 22 dependencies).

### 2.3 Parallel readiness work (L2–L4, weeks 4–7)
- **Product data (`TM-02`)**: `CMT-0004` item setup DELIVERED 5 Feb; `CMT-0006` classification DELIVERED 26 Feb; **`CMT-0005` required-attribute completeness is late** — planned 8–26 Feb, still IN_PROGRESS at 7 of 9 attribute groups. Its four weekly updates (`PU-0010`…`PU-0013`) show the reasons in structured form: ON_PLAN → CAPACITY_LOST (a mid-level resource on PTO, `AV-0002`) → EXTERNAL_INPUT_LATE (two groups await supplier data, ASM-0023) → forecast **10 Mar**. Consequently **`MS-G2A` is OPEN and overdue** (planned 26 Feb); its completeness criterion is still OPEN.
- **Content (`TM-03`)**: `CMT-0007` content package DELIVERED today (5 Mar) after a three-day BLOCKER (`IMP-0005`, blocking team `TM-10`, RESOLVED 2 Mar). `TM-07` has **DISPUTED** its consumer link (`CC-*` on `CMT-0007`: spec-driven copy missing for two members). The team manager changed on 22 Feb (`RA-0006` ends 21 Feb; `RA-0007` starts 22 Feb); the G2B approver row followed. `MS-G2B` is PLANNED for 12 Mar.
- **Commercial (`TM-04`, `TM-05`)**: price setup, rules and service readiness (`CMT-0009`…`CMT-0011`) and availability configuration / fulfilment eligibility (`CMT-0012`, `-0013`) delivered on plan. **`MS-G2C` PASSED 26 Feb** with two gate approvals — `APR-0047` APPROVED (`TM-04`) and `APR-0048` **QUALIFIED** (`TM-05`) — and its third criterion, "Go-live stock position documented" (evidence commitment `CMT-0014`), **WAIVED** by P1 (`APR-0050`) and carried to G4. `RQ-0003` PRICING is the only requirement in state SATISFIED.

### 2.4 Discovery and build (L5–L6, weeks 5–10, in progress)
- `CMT-0017` *Family indexed in pre-production* (`TM-06`, planned 8–19 Mar) is **blocked**: `DEP-0009` (`CMT-0005` → `CMT-0017`) is CONFIRMED but unsatisfied, and `IMP-0001` (BLOCKER, `caused_by_dependency_id = DEP-0009`) says why. The blocking team is *derived* — the predecessor's owner `TM-02` — not stored. `CMT-0016` waits on the same predecessor via `DEP-0010` and carries its own blocker `IMP-0007`.
- `CMT-0019` *Experience change* (`TM-07`) is IN_PROGRESS at 20 %: the senior storefront engineer `RS-0024` is on PTO 8–19 Mar (`AV-0001`), so the assignment is split — `ASG-0032` (senior, to 5 Mar) and `ASG-0033` (junior `RS-0030`, from 8 Mar) — and update `PU-*` of 5 Mar carries reason CAPACITY_LOST with a forecast of **24 Mar**, three working days past the window. `IMP-0003` (RISK) was raised in that update.
- `CMT-0022` *Interface contracts agreed* was DELIVERED 19 Feb and `DEP-0027` (`CMT-0022` → `CMT-0029`) is SATISFIED. On 2 Mar `TM-07` changed the contract: handoff `HO-0014` v1 moved AGREED → CHANGED and `HO-0015` v2 exists in PROPOSED — **the reliability team has not re-agreed**. `IMP-0004` (RISK on `CMT-0029`, `caused_by_dependency_id = DEP-0027`) records the exposure. This is the sponsor's contract-change failure mode expressed as data.
- `CMT-0014` *Go-live stock position* (`TM-05`) starts 15 Mar inside L6's calendar although it belongs to L7 — approved by `APR-0044` (PHASE_WINDOW_EXCEPTION). Its inbound-supply date rests on ASM-0023 only, so `IMP-0002` (RISK, `external_cause_flag = true`) was **ESCALATED** on 4 Mar and awaits a decision (`APR-0049`, ESCALATION_DECISION, PENDING).

### 2.5 Integrated QA, release, cutover, stabilisation (L7–L9, weeks 11–17, not started)
`CMT-0025` *Test exit* (`TM-08`, 22 Mar–16 Apr) is the converging parent of five per-team test sub-commitments `CMT-0035`…`CMT-0039` (owners `TM-03`, `TM-04`, `TM-05`, `TM-06`, `TM-07`; sizes 1.0–4.0 person-weeks) — "whose testing is late" becomes visible per row. Its 4-week window equals the longest build it validates (`CMT-0021`, 4 weeks), satisfying `CN-0004` (ratio 1.000) exactly at the boundary. `MS-G4` (16 Apr) is fed by twelve commitments and needs three GATE_APPROVER decisions (`TM-08`, `TM-09`, `TM-10`); `IMP-0006` anticipates a medium security finding. `CMT-0027` release plan feeds both `MS-G4` and `MS-G5`; `CMT-0026` cutover feeds the EVENT `MS-LIVE` (23 Apr = target date). `CMT-0028` and `CMT-0031` feed `MS-G6` (7 May), a week before the hard stop.

## 3. Tracing one milestone backward (Gate 6 test)

`MS-G3A` *Discoverable* (PLANNED, 19 Mar) ← fed by `CMT-0015`, `-0016`, `-0017`, `-0018` (all `TM-06`) ← `CMT-0017` depends on `DEP-0009` (← `CMT-0005`, `TM-02`, late) and `DEP-0016` (← `CMT-0007`, `TM-03`, delivered) ← `CMT-0005`'s window rests on `ASM-0031` (`RAS-*`, field-level) and its record on `SRC-0022` (Stage 2 inventory) ← `ASM-0031` cites `SRC-0025` and `SRC-0002` (the sponsor's "N of M" shape, motivation only). Every hop is a reference or link, never text.

## 4. What the snapshot contains (counts)

| Entity | Rows | Entity | Rows | Entity | Rows |
|---|---|---|---|---|---|
| Programs / launches / scopes | 1 / 1 / 1 | Teams / users / role assignments | 10 / 15 / 30 | Resources / skills / resource skills | 43 / 21 / 83 |
| Phases / milestones | 10 / 11 | Requirements / req.-commitment links | 11 / 30 | Availability periods | 11 |
| Commitments | 40 (CLOSED 7 · DELIVERED 7 · IN_PROGRESS 6 · ACCEPTED 19 · CANCELLED 1) | Consumers / milestone feeds / criteria | 85 / 40 / 67 | Dependencies / handoffs | 41 / 23 |
| Assignments | 68 | Progress updates | 36 | Impediments / approvals / constraints | 7 / 50 / 4 |
| Source refs / record sources | 26 / 699 | Assumptions / record assumptions | 34 / 778 | Validation records / status history | **0** / 466 |

Rule-generated (mechanical) rows: default record sources, field-level record assumptions and all 466 history rows; `planned_effort_value` is derived from assignments by rule (AM-08). Hand-authored content rows: ≈ 1,000 including 212 enumeration labels; ≈ 780 excluding them.

## 5. Deliberate edge conditions present (EC-01…EC-20 from `12_…` §13)

EC-01 multi-consumer `CMT-0005` (3 consumers, 3 ack states) · EC-02 contract v2 unagreed (`HO-0014/15`, `IMP-0004`) · EC-03 dependency blocker (`IMP-0001`) · EC-04 PTO substitution (`AV-0001`, `ASG-0032/33`, `IMP-0003`) · EC-05 external escalated risk (`IMP-0002`, `APR-0049`) · EC-06 manager handover (`RA-0006/07`) · EC-07 capacity unit `RS-CU01` · EC-08 three PENDING consumers · EC-09 DISPUTED consumer · EC-10 phase-window exception (`APR-0044`) · EC-11 risk on security review (`IMP-0006`) · EC-12 cancelled commitment (`CMT-0040`, `APR-0045`) · EC-13 five informational dependencies · EC-14 non-dependency blocker resolved (`IMP-0005`) · EC-15 QUALIFIED co-approval (`APR-0048`) · EC-16 overdue open gate (`MS-G2A`) · EC-17 `TM-09` SUN_THU · EC-18 part-time × partial allocation (`RS-0003`, `AV-0006`) · EC-19 converging test children · EC-20 sponsor citations as motivation (`RSR-0001…`).

## 6. Reading the files

Load order (`09_…` §8.1 C-06) resolves every reference. Empty CSV cell = null; booleans `true`/`false`; dates ISO. `planning_label` values (C-05, T7, L2, G4) are human labels only — nothing joins on them. The JSON is flat collections keyed by entity; no hierarchy is nested.
