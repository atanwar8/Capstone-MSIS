# HANDOFF_GUIDE — How to read the Ripple Data Foundation package

> **v0.3 note (28 Sep 2026):** this guide was written for the ten-team v0.2 package. In v0.3 the canonical data is `data/baseline_project.json` (PKG-0003, fourteen teams) rather than `data/golden/`, tooling lives in `scripts/` and `verification/`, and the changes are in `CHANGELOG.md` and `docs/foundation/00_…` §13. Reading order and concepts are otherwise unchanged.

For teammates who did not take part in the modeling phase. This guide does not add or change any decision; it only tells you where things are and how they connect. Status labels and guardrails are in `CLAUDE_CONTEXT.md` at the package root.

---

## 1. Reading order (about two hours end to end)

| Step | Read | Time | You will come away knowing |
|---|---|---|---|
| 1 | `CLAUDE_CONTEXT.md` | 10 min | What the model is, is not, and how to talk about it without overclaiming |
| 2 | `docs/foundation/00_phase_scope_and_decisions.md` §2–§6, then §11 | 15 min | The one scope decision everything rests on; every gate's decision and defaults; what the team has not yet signed |
| 3 | `docs/handoff/baseline_launch_overview.md` | 15 min | The synthetic launch as a story, with the record IDs you can open in the CSVs |
| 4 | `docs/foundation/06_domain_glossary.md` §1 (the table) then §2 | 20 min | Every entity's business meaning and why it exists |
| 5 | `docs/foundation/07_conceptual_data_model.md` §1–§3 | 15 min | The ERD, the state machines, the 22 invariants |
| 6 | `docs/foundation/09_logical_data_model.md` §1–§3, §5, §7 | 20 min | How concepts became entities and fields; keys; enumerations; provenance |
| 7 | `docs/foundation/12_synthetic_universe_specification.md` §1–§4, §9–§13 | 20 min | How the fixture was designed and which edge conditions are in it on purpose |
| 8 | `docs/handoff/baseline_validation_report.md` and `docs/foundation/15_validation_findings.md` §0–§1 | 15 min | What the red team found, what was fixed, what is still open |
| Later | `10_…` (dictionary), `11_…` (rules), `13_…` (assumptions), `02_`–`05_` (personas, lifecycle, teams) | as needed | Field-level and rule-level detail; the evidence behind personas and teams |

## 2. How the pieces connect (the chain of custody)

```
Phase Brief (docs/00_brief)  — what to build and the gates to pass
      │
Stage 0  00_… §2–§7          — SCOPE: product-family launch, ~8–10 teams   [TEAM DECISION]
      │
Stage 1  02_…, 03_…          — WHO: P1 / P2 / P3 personas; roles; decision rights; CRUA matrix
      │
Stage 2  04_…, 05_…          — WHAT HAPPENS: phases L0–L9, gates G0–G6, teams T1–T10, commitments C-01–C-33, handoffs H-1–H-10
      │
Stage 3  06_…, 07_…, 08_…    — MEANING: 29 concepts, 37 relationships R01–R37, 22 invariants I-01–I-22, state machines
      │
Stage 4  09_…, 10_…, 11_…    — STRUCTURE: 36 logical entities, every field ×15 attributes, 160 rules V-…, CSV/JSON shape
      │
Stage 5  12_…, 13_…          — DESIGN OF THE FIXTURE: counts, calendar, topology, 20 edge conditions, 34 assumptions ASM-…
      │
Stage 6  data/golden, tests/ — THE FIXTURE: 2,978 rows authored as literals + rule-generated provenance/history; validator
      │
Stage 7  15_…                — RED TEAM: 25 findings, 6 blockers → NO-GO
      │
Gate 7   00_… §11–§12, baseline_validation_report v0.2 — FIXES: 21 amendments AM-…, re-validation 0 FAIL → conditional GO
```

Each stage cites the one before it and the sponsor evidence it relied on (by transcript timestamp and speaker token). Nothing in a later stage may contradict an earlier gate decision without an amendment recorded in `00_…` §12.

## 3. The single most important idea

Ripple coordinates at the level of a **Commitment**: one owning team, one outcome, a planned window, acceptance criteria, consumers, dependencies, progress reported as "N of M by date plus a structured reason", and impediments with a cause. Everything else in the model exists to give a commitment context (scope, requirements, phases, gates), participants (teams, roles, resources), governance (approvals, constraints), or evidence (sources, assumptions, history). If you remember one invariant, remember **I-01: every commitment has exactly one owning team**, and one principle, **I-13: status is never stored, only derived** — those two are the sponsors' pain points turned into structure.

## 4. Where to look for a specific thing

| Looking for… | Location |
|---|---|
| The ten teams and what each does | `05_…` §2.1; `data/golden/teams.csv` |
| The 40 commitments with owner, window, state | `12_…` §9.2 (plan) and `data/golden/commitments.csv` (data) |
| The dependency graph | `12_…` §10.1 (table) and `data/golden/dependencies.csv` |
| Why a value is what it is | `data/golden/record_assumptions.csv` → `assumptions.csv` (ASM-…) → `13_…` §1 |
| Where a row's evidence came from | `data/golden/record_sources.csv` → `source_references.csv` (SRC-…) |
| What changed and who changed it | `data/golden/status_history.csv` (466 rows; acting role recorded) |
| Every field's definition | `10_…` §1 by entity (E01–E36) |
| Every rule | `11_…` by group; amendments in `00_…` §12 |
| The hard stop and who may see it | `constraints.csv` row `CN-0002` (PRIVILEGED); rule V-CN-05/V-CN-07 |
| Edge conditions to demo later | `12_…` §13 EC-01…EC-20, each with record IDs in `baseline_launch_overview.md` §5 |
| What sponsors will be asked | `12_…` §16 (twelve items); question lists at the end of `03_`, `05_`, `07_`, `09_`, `12_` |

## 5. How to open the data

- CSVs are UTF-8, comma-separated, header = logical field names; empty cell = null; booleans `true`/`false`; dates ISO. Load order that resolves every reference is in `09_…` §8.1 (C-06).
- `baseline_project.json` is the same rows as flat collections keyed by entity; references are ID strings. It validates against `schemas/baseline_project.schema.json` (a *derived*, structural schema — the dictionary and rules are the authority).
- `tests/validate_baseline.py data/golden/baseline_project.json` reproduces the recorded result. `tests/author_baseline.py` regenerates the package deterministically from the literals inside it — it is the *authoring source*; edit rows there, not in the CSVs.

## 6. Open items and owners (as packaged)

| # | Item | Owner | Where recorded |
|---|---|---|---|
| O-1 | Independent re-read of the v0.2 package against `15_…` §6 by someone who did not author the fixes | A team member other than the workstream owner | `baseline_validation_report.md` §4 |
| O-2 | Team sign-off on the ☐ items in each gate record (persona explanation, traceability walk of `MS-G3A`, task-level read-through of 40 outcomes/67 criteria, authoring-burden acceptance) | All four members | `00_…` §11 |
| O-3 | Consolidated v0.2 texts of `09_`–`13_` absorbing amendments AM-01…AM-21 | Workstream owner | `00_…` §12 |
| O-4 | Decide which of the 44 non-machine-checked rules need a human check at Stage 8 | Team | `tests/validator_output_v0.2.txt` coverage line |
| O-5 | S6-Q2 (link test children to RQ-0008), S6-Q5 (plan-only variant) | Team | `baseline_validation_report.md` §5 |
| — | Sponsor questions Q1–Q12, S2-Q1–Q10, S3-Q1–Q10, S4-Q1–Q10, S5-Q1–Q7 | Client Manager (route to sponsors) | end of `03_`, `05_`, `07_`, `09_`, `12_` |
| — | Stage 8 sponsor validation packet | Not started | Phase Brief Stage 8 |

## 7. What not to do with this package

- Do not edit the CSVs by hand; regenerate from `tests/author_baseline.py` so provenance and history stay consistent.
- Do not add a status/RAG field to any entity; that is a rule violation, not a convenience.
- Do not put sponsor names, real team names or the client's name into any data field; the prohibited-terms list is enforced by the validator.
- Do not present any figure, team, phase or date to the sponsors as "how Grainger works"; present them as the synthetic reference the sponsors are asked to validate.
