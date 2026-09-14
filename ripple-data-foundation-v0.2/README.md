# Ripple Data Foundation — Team Handoff Package v0.2

**Project:** Ripple — W.W. Grainger / IU Kelley MSIS Capstone (S546), Fall 2026
**Phase delivered:** Data Foundation — personas → launch lifecycle → conceptual model → logical model → synthetic universe → golden baseline → adversarial review → corrections
**Package date:** 9 September 2026 · **Package version:** v0.2 (after Gate 7 corrections)
**Approval state:** TEAM DRAFT. Gates 0–7 are recorded in `docs/foundation/00_phase_scope_and_decisions.md` §11 as team decisions by workstream-owner instruction, with named team sign-off items still open. **Nothing here is sponsor-approved.** Every data value is synthetic.

---

## What this package is

One cohesive, self-contained record of how Ripple's data foundation was built and what it contains: the brief that governed the work, the eight staged design documents, the golden baseline dataset (36 CSVs + one canonical JSON), the tooling that authored and validated it, the independent red-team review, and the decisions that closed its findings. A teammate who did not take part should be able to open this folder and, in this order, understand *why* the model looks the way it does, *what* it contains, and *what is still open*.

## What this package is not

- It is **not** an application, a database, or code for Ripple. `tests/` contains fixture tooling only (an authoring script and a validator).
- It is **not** Grainger data. No Grainger team, person, system, process, date or metric appears. Sponsor transcripts are cited only as *motivation* for shapes (which situations the fixture contains), never as values, and sponsors are referred to by role tokens (SPONSOR-A/B/C).
- It is **not** the what-if engine, the derived-status logic, the AI layer, or the UI. Those are later phases; the model deliberately leaves seams for them and contains no speculative tables.
- It is **not** sponsor-validated. `VALIDATION_RECORD` has zero rows on purpose — authoring one would be inventing sponsor evidence.

## Start here (15 minutes)

1. `docs/handoff/HANDOFF_GUIDE.md` — reading order, how the pieces connect, the ID vocabulary, and what is open.
2. `docs/handoff/baseline_launch_overview.md` — the synthetic launch in one paragraph, then a walkthrough from scope to gates using record IDs.
3. `docs/foundation/00_phase_scope_and_decisions.md` §11–§12 — every gate decision and every rule/model amendment.

## Using this package with Claude

Upload `CLAUDE_CONTEXT.md` first (or paste it as project instructions), then the files it lists. It tells Claude exactly what the model is, what it is not, which documents govern which questions, the status labels, and the guardrails against inventing facts. Do **not** upload only the JSON — the JSON has no meaning without the dictionary and the rules.

## Folder structure

```
ripple-data-foundation-v0.2/
  README.md                         ← this file
  CLAUDE_CONTEXT.md                 ← grounded explainer to give Claude (or any reader) first
  MANIFEST.md                       ← every file, size, SHA-256, row counts
  docs/
    00_brief/                       ← the governing Phase Brief and the stage prompts used
    foundation/                     ← the numbered design documents, Stage 0 → 7
      00_phase_scope_and_decisions.md   (v0.2: Gate 0 decision + Gate 1–7 records + amendments AM-01…AM-21)
      02_role_based_proto_personas.md   (Stage 1)
      03_decision_rights_and_information_flows.md (Stage 1)
      04_product_launch_scope_and_lifecycle.md    (Stage 2)
      05_team_capability_map.md                   (Stage 2)
      06_domain_glossary.md                       (Stage 3)
      07_conceptual_data_model.md                 (Stage 3)
      08_relationship_catalog.md                  (Stage 3)
      09_logical_data_model.md                    (Stage 4)
      10_data_dictionary.md                       (Stage 4)
      11_business_and_validation_rules.md         (Stage 4)
      12_synthetic_universe_specification.md      (Stage 5)
      13_assumption_register.md                   (Stage 5)
      15_validation_findings.md                   (Stage 7 red-team review — findings as written, before fixes)
    handoff/
      HANDOFF_GUIDE.md              ← reading order and orientation for teammates
      baseline_launch_overview.md   ← narrative walkthrough of the golden baseline (Stage 6)
      baseline_validation_report.md ← v0.2 validation result and blocker closure (Stage 6/7)
  data/
    golden/                         ← the golden baseline: 36 CSVs (one per logical entity) + baseline_project.json
  schemas/
    baseline_project.schema.json    ← DERIVED structural schema of the JSON (documentation aid, not the authority)
  tests/
    author_baseline.py              ← hand-authored rows as literals; generates only provenance/history by rule
    validate_baseline.py            ← implements 110 of the 160 rules; prints its own coverage
    prohibited_terms.txt            ← held outside the data package by rule P-09; used by the validator
    validator_output_v0.2.txt       ← the run recorded at packaging time (0 FAIL / 10 WARN)
```

Numbering gaps are deliberate: `01_evidence_and_research_matrix.md` and `14_sponsor_validation_packet.md` from the Phase Brief's recommended structure were not produced (Stage 0's evidence matrix lives inside `00_…` §7; Stage 8 has not started).

## How to run the validator (optional; Python 3, no dependencies)

```
python3 tests/validate_baseline.py data/golden/baseline_project.json
```
Expected: `CHECKED 2978 rows; FAIL=0 WARN=10`. The ten warnings are accepted review prompts (see `docs/handoff/baseline_validation_report.md` §3).

## Versions of record

| Artifact | Version | Notes |
|---|---|---|
| `00_phase_scope_and_decisions.md` | v0.2 | Gate records and amendments added |
| `02_…`–`08_…` | v0.1 | Unchanged since their stage |
| `09_…`, `10_…`, `11_…`, `13_…` | v0.1 text + amendments in `00_…` §12 | Consolidated v0.2 texts are owed (open item O-3) |
| `12_…` | v0.1 with one Gate 7 edit (attribute vocabulary removed, AM-19) | |
| `15_validation_findings.md` | v0.1 | Written against the v0.1 package; preserved as the review record |
| `data/golden/` | v0.2 (`ripple-logical-0.2`, `PKG-0001`, snapshot 2027-03-05T18:00:00Z) | Supersedes v0.1 |

## Who to ask

Workstream owner for this phase: Aneesh (author of the staged documents and the fixture). Open items and their owners are listed in `docs/handoff/HANDOFF_GUIDE.md` §6.
