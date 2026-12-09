# Ripple documentation index

Every document in the repository, what it is for, and whether it is current.

- **Current** — kept true; if it disagrees with the code, fix it.
- **Generated** — produced by a command; regenerate, never edit by hand.
- **Record** — a dated account of a decision, review or round; not updated
  afterwards, and later decisions may supersede it.
- **History / Archived** — kept for context only.

Start with [`handoff.md`](handoff.md) if you are new. Meeting the project from
outside (a sponsor, a new owner)? Start with the closeout set,
[`closeout/README.md`](closeout/README.md).

## Repository-level

| Document | What it is | Status |
|---|---|---|
| [`../README.md`](../README.md) | What Ripple is, the layout, quick start | Current |
| [`../AGENTS.md`](../AGENTS.md) | Rules, commands and conventions for every contributor and AI agent | Current |
| [`../CLAUDE.md`](../CLAUDE.md) | Imports `AGENTS.md`, plus Claude Code specifics (slash commands, dev servers) | Current |
| [`handoff.md`](handoff.md) | State, history, open items, known limits, branches, first day | Current |
| [`closeout/README.md`](closeout/README.md) | The closeout set of 8 Dec 2026: eight guides for a first-time reader (product, running it, architecture, data model, demo, project record, status and ownership, tools and AI), eight architecture diagrams, every screen, and the tools that build the handoff package | Current |
| [`architecture.md`](architecture.md) | How the data package, backend and frontend fit; data flow; rights; module maps | Current |
| [`development.md`](development.md) | Setup, running, checks, how to change each part, A/B method, PR flow, troubleshooting | Current |
| [`runbooks/reset-supabase.md`](runbooks/reset-supabase.md) | How to put the live database back to the baseline (`python -m app.cli reset-cloud`, `/reset-supabase`) | Current |
| [`readme/ripple-readme.pdf`](readme/ripple-readme.pdf) | The engineering README as a PDF: architecture, quick start, commands, configuration, deployment, operations, security, decisions (source `ripple-readme.tex`; rebuild with `pdflatex` twice). Written on 16 Oct 2026; its counts are of that date, and the closeout guides replace it | Record |
| [`deployment.md`](deployment.md) | The cloud: Vercel (app + API), Supabase (database), secrets, resetting the data, the assistant's keys | Current |
| [`glossary.md`](glossary.md) | Every ID scheme and domain word, with where each is defined | Current |
| [`api-reference.md`](api-reference.md) | All endpoints with parameters, bodies and the service each calls | Generated (`python -m app.cli api-docs`) |

## Parts of the code

| Document | What it is | Status |
|---|---|---|
| [`../backend/README.md`](../backend/README.md) | How the backend is built, one request end to end, where each golden rule lives, the API overview | Current |
| [`../ripple-ui/README.md`](../ripple-ui/README.md) | How the app is built and run, workflows, calculations and limits (by Aryan, updated for Stage 3) | Current |
| [`../ripple-ui/archive/pre-react/README.md`](../ripple-ui/archive/pre-react/README.md) | The pre-React files moved out of the app root | History |
| [`../ripple-data-foundation-v0.3/README.md`](../ripple-data-foundation-v0.3/README.md) | The data package: layout, rebuild and verify, the fourteen teams | Current |
| [`../ripple-data-foundation-v0.3/CHANGELOG.md`](../ripple-data-foundation-v0.3/CHANGELOG.md) | Every amendment (AM-26…AM-36) and the row counts | Current (wins over the README) |
| [`../ripple-data-foundation-v0.3/CLAUDE_CONTEXT.md`](../ripple-data-foundation-v0.3/CLAUDE_CONTEXT.md) | The package explained for an AI agent: status labels, domain, which document answers what | Current |
| `../ripple-data-foundation-v0.3/docs/foundation/00_…` to `15_…` | Phase scope, personas (02), decision rights (03), lifecycle, team capability map, domain glossary (06), conceptual and logical models, relationships, data dictionary, business and validation rules, synthetic universe, assumption register (13), validation findings | Current foundation; 02 and 03 are required reading for UI work |
| `../ripple-data-foundation-v0.3/docs/handoff/` | Handoff guide, baseline launch overview, validation report | Current |
| `../ripple-data-foundation-v0.3/verification/VERIFICATION.md` | Verifier results and what changed in the checks | Current |
| [`../ripple-data-foundation-v0.3/MANIFEST.md`](../ripple-data-foundation-v0.3/MANIFEST.md) | Files and hashes of the package | Generated (`build_manifest.py`) |
| `../ripple-data-foundation-v0.2/` | The ten-team package of 11 Sep | History (never edited) |

## `backend-w4-w5/` — requirements and decisions for the backend (28 Sep onward)

| Document | What it is | Status |
|---|---|---|
| [`backend-w4-w5/README.md`](backend-w4-w5/README.md) | Guide to this folder | Current |
| [`backend-w4-w5/decisions.md`](backend-w4-w5/decisions.md) | **The golden rules D01–D12** and every data, backend and process decision since (Q1–Q11, U1–U10, F1–F2, A–G, open items) | Current, authoritative |
| [`backend-w4-w5/requirements.md`](backend-w4-w5/requirements.md) | The W4/W5 sponsor requirements with transcript timestamps | Record |
| [`backend-w4-w5/data-dictionary.md`](backend-w4-w5/data-dictionary.md) | Every table and column of the database | Generated (`python -m app.cli dictionary`) |
| [`backend-w4-w5/charter-raid-change-note.md`](backend-w4-w5/charter-raid-change-note.md) | Replacement wording for the charter and RAID log (F2); applied 30 Sep outside Git | Record |
| [`backend-w4-w5/implementation-plan.md`](backend-w4-w5/implementation-plan.md) | The build plan proposed before the backend existed | History |
| [`backend-w4-w5/verification.md`](backend-w4-w5/verification.md) | Check results of 28 Sep (Stages 1–3) | Record |
| `backend-w4-w5/source-manifest.json`, `inventory.json`, `audit_inventory.py` | Hashes of the source documents reviewed; the fixture inventory and its script | Record |

## `ui-review/` — the UI review, decisions and A/B rounds (15 Sep onward)

| Document | What it is | Status |
|---|---|---|
| [`ui-review/README.md`](ui-review/README.md) | Guide to this folder and how rounds run | Current |
| [`ui-review/DECISIONS.md`](ui-review/DECISIONS.md) | **Every UI decision**: D1–D4, S1–S4, the A/B round log, rounds 6 and 7 | Current, authoritative |
| [`ui-review/21_ui_design_language_review_15Sep2026.md`](ui-review/21_ui_design_language_review_15Sep2026.md) | The design-language review; defects R-01…R-29 with agreed fixes | Record (the defect list is authoritative) |
| [`ui-review/22_wireframe_proposals_evaluation_17Sep2026.md`](ui-review/22_wireframe_proposals_evaluation_17Sep2026.md) | Evaluation of the 20 wireframe proposals (P1–P20) | Record |
| [`ui-review/23_pkg0002_readiness_and_build_plan_17Sep2026.md`](ui-review/23_pkg0002_readiness_and_build_plan_17Sep2026.md) | PKG-0002 readiness and the wireframe build plan | History |
| [`ui-review/IMPROVEMENT_REVIEW_PROMPT.md`](ui-review/IMPROVEMENT_REVIEW_PROMPT.md) | The contract `/ui-improve` follows | Current |
| [`ui-review/backlog.md`](ui-review/backlog.md) | The scored hypothesis backlog of 16 Sep (h01…) | Record |
| `ui-review/rounds/r1` … `r7` | One README per A/B round: hypotheses, branches, screenshots, picks | Record |
| `ui-review/build/s1` … `s7-backend` | Screenshots and notes per build slice; `s6/PLAN.md` is the slice-6 plan | Record |
| `ui-review/lab/r0` … `r5` | Design lab rounds (the `?lab` page) | Record |
| `ui-review/deck-status/` | The 16 Sep wireframe deck, screen by screen, against the build (19 Sep) | Record |
| `ui-review/baseline/` | Reference screenshots of the build (regenerable) | Record |
| [`ui-review/tools/README.md`](ui-review/tools/README.md) | `capture.mjs`: screenshots of the offline build by view, width and persona; `rehearse-demo.mjs`: the PHP patch demo run end to end on a local build, with checks and screenshots | Current |
| [`demo/someone-away-demo.md`](demo/someone-away-demo.md) | The demo since 19 Nov 2026: someone goes on leave, the forecast moves by itself, cover from the Assistant brings it back; the steps for each presenter | Current |
| [`demo/ripple-demo.md`](demo/ripple-demo.md) | The demo since 20 Nov 2026: move someone from the Search refresh to the launch, then PTO during the launch; the exact steps, who plays whom, who decides what, how staffing works, and the flow as a diagram | Current |
| [`scenarios.md`](scenarios.md) | Every project-management scenario Ripple handles (people moved, double-booked, time off, cover, dependencies, checkpoints, What-if, cost, rights), what it does, where it shows, and the test that runs it | Current |
| [`demo/php-patch-demo.md`](demo/php-patch-demo.md) | The PHP security patch demo (retired 19 Nov 2026; dates from before AM-35) | History |
| [`demo/readiness-report.md`](demo/readiness-report.md) | Demo readiness: every combination tested (builder, flow, rights, what-if, the manual reset) and the results | Record |
| [`ui-review/rounds/r13/README.md`](ui-review/rounds/r13/README.md) | Round 13: the ripple made visible (h79–h85) and the demo fixes, with the A/B checks | Record |

## `role-views/` — the sign-in page, team manager and leadership views (Aryan, 29 Sep onward)

| Document | What it is | Status |
|---|---|---|
| [`role-views/README.md`](role-views/README.md) | The three views, how a change flows between them, the ERD rows they write, what is connected to the service and what is not yet | Current |
| [`role-views/POLISH.md`](role-views/POLISH.md) | The 29 Sep consistency pass over the views (typography, account menu); names a review server that no longer runs | History |

## `erd-v2/` — the data model revision of 25 Sep

| Document | What it is | Status |
|---|---|---|
| [`erd-v2/BUILD_BRIEF.md`](erd-v2/BUILD_BRIEF.md) | Brief for building ERD v2 (allocations, resource plans, scenarios) | History (superseded by the backend) |
| [`erd-v2/NOTES.md`](erd-v2/NOTES.md) | Step-by-step notes of that build | History |

## `archive/`

| Document | What it is | Status |
|---|---|---|
| [`archive/README.md`](archive/README.md) | Why each archived file is kept | Archived |
| `archive/ai-generated-specs/` | The two AI-generated frontend specs (not authoritative, D4) | Archived |
| `archive/planning-notes-sep-2026/` | Three working notes of 19–21 Sep | Archived |
