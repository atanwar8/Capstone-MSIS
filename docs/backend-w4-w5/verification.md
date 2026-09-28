# Baseline verification — 28 September 2026

Checked in the new worktree based on `ffea96e`, before application changes. This branch adds review documentation and a read-only inventory script only.

| Check | Actual result | Limit |
|---|---|---|
| `cd ripple-ui && npm test` | PASS: 17 logic checks + 23 allocation checks + 31 rights checks = 71 | Existing behavior only; not W5 calendar/backend coverage |
| `cd ripple-ui && npm ci --ignore-scripts --no-audit --no-fund` | Installed 168 locked packages after a sandbox DNS failure was retried with network permission | No package manifest or lockfile change; lifecycle scripts disabled |
| `cd ripple-ui && npm run build` | PASS; Vite 8.3.0, 2,596 modules, production bundle generated | Existing large-chunk warning: JS about 1.32 MB / 337 KB gzip; not addressed by a documentation change |
| `cd ripple-ui && ./node_modules/.bin/tsc --noEmit` | PASS, no diagnostics | Existing compiler settings retained |
| `python3 ripple-data-foundation-v0.2/tests/validate_baseline.py` | 2,978 rows checked; 110 rule IDs implemented; **0 failures, 10 warnings** | Old fixture model, several explicitly unimplemented/human-review rules; not ERD v2/W5 compliance |
| `python3 docs/backend-w4-w5/audit_inventory.py` | Recorded deterministic counts/hashes; no duplicate IDs or unresolved references in the checked subset | See `inventory.json` for exact scope and migration discrepancies |

Existing fixture-validator warnings: nine commitments satisfy no readiness requirement (C-01, C-02, C-25.1 through C-25.5, C-26, C-28), and MS-G5 is not a phase-closing gate. These were reported, not silently repaired.

No browser interaction or visual regression suite was run against the application in this stage because no application file changed. GitHub Desktop was used to verify the correct repository, worktree and branch. Runtime localStorage was not inspected or migrated. No API/database exists from this stage, so no claim is made about backend persistence, authorization enforcement, database performance or new calculation correctness.

The current frontend/data files and package lock are unchanged. No push, merge, deployment or external message was performed.

## Stage 2 — backend, 28 September 2026

Checked on branch `codex/w4-w5-data-foundation` before the Stage 2 commit. Commands were run from `backend/` with Python 3.12.

| Check | Actual result | Limit |
|---|---|---|
| `python -m app.cli reset` | PKG-0003 imported, SHA-256 `ac2c2624…`. 3,562 rows in 45 tables, 0 warnings, 0 rejected rows | Synthetic data only |
| Allocation parity | The 69 derived launch allocations equal `ripple-ui/src/data/allocations.json` row for row: same ID, person, dates and hours | Proven again in every import report |
| Hours conservation | Allocation hours equal assignment hours exactly, so nothing is counted twice (D10) | `test_seed.py` |
| `python -m pytest -q` | **88 passed** in about 7 s | Service and API level; no browser |
| `alembic check` against a migrated database | "No new upgrade operations detected": the migration matches the models | One migration (0001) |
| Health parity with the frontend's RippleLogic | **40 of 40** deliverables and **11 of 11** gates give the same level on the launch | Same facts, D08 gate outcome computed |
| Forecast versus the frontend's calendar-day engine | Launch forecast the same (23 Apr). Seven deliverable finishes differ. Four follow from D01 (duration kept in working days after the C-05 slip). Three are the Reliability Friday-end finding F1 in decisions.md | New expected results, as the implementation plan requires |
| Redaction (D06) | For every non-privileged persona the workspace holds no hard stop, buffer, rate, cost, budget amount, restricted assumption (ASM-0025, ASM-0026, ASM-A03) or budget change in the history; the cost and rate endpoints answer 403 | `test_rights_api.py`, `test_synthetic.py` |
| Prohibited-name scan (hashed list) | 0 matches in the seed files, the import report and every persona's workspace. Docs name the team and the client as CLAUDE.md does; no sponsor name appears | `test_synthetic.py` |
| Workspace response | 0.13 s and about 400 KB for the program manager | Local machine, synthetic data (N10 allows seconds) |

Acceptance examples from the implementation plan, each a named test:

| Example | Test |
|---|---|
| 20 h + 20 h in one week is 40 h, 100 %, not over | `test_20h_plus_20h_is_exactly_full_not_over` |
| One more hour warns and saves | `test_one_more_hour_warns_and_does_not_block`, `test_over_capacity_is_saved_with_a_flag` |
| Non-overlapping projects are not simultaneous | `test_non_overlapping_projects_are_never_simultaneous` |
| Part-time or away with demand | `test_part_time_person_is_over_capacity_below_40`, `test_demand_on_pto_days_stays_visible_as_a_conflict` |
| Friday finish, Monday holiday, Tuesday start | `test_friday_finish_zero_lag_monday_holiday_gives_tuesday_start`, `test_release_after_memorial_day_starts_tuesday` |
| Two predecessors: the controlling one | `test_two_predecessors_use_the_controlling_one_not_the_sum` |
| Informational link or finished work does not move | `test_informational_link_does_not_move_dates`, `test_finished_or_cancelled_work_is_not_moved` |
| Named senior and junior priced individually | `test_named_senior_and_junior_are_priced_individually` |
| Same date, different resources: distinct scenarios | `test_scenario_ids_are_unique_for_the_same_date` |
| Stale scenario or retried apply | `test_stale_scenario_is_refused`, `test_apply_writes_forecasts_notifies_and_is_not_repeated` |
| Restricted fields omitted; unauthorised writes fail | `test_team_manager_payload_omits_every_restricted_value`, `test_unrelated_manager_cannot_edit_another_teams_check_in` |
| Changed terms await agreement; history kept | `test_contract_change_waits_for_the_receiver_and_keeps_history` |
| 100 % progress without the gate is not completion | `test_full_progress_without_the_gate_is_not_completion` |
| Fresh database and repeated seed | `test_two_fresh_seeds_are_identical`, `test_reseeding_does_nothing`, `test_seed_counts_and_integrity` |

Not yet checked at this stage: the frontend against the API (Stage 3), browser flows and screenshots.

## Stage 3 — the frontend connected to the backend, 28 September 2026

Checked on branch `codex/w4-w5-data-foundation` before the Stage 3 commit, on a freshly reset database (`python -m app.cli reset`, then the service restarted).

| Check | Actual result | Limit |
|---|---|---|
| `python -m pytest -q` (in `backend/`) | **93 passed**. Five tests are new since Stage 2: the offer to the program manager, the contract reminder, the workspace capacity arrays, apply moving only what the scenario moves, and several edits to an accepted plan opening one revision | One deprecation warning from the test client library, not from this code |
| `npm test` (in `ripple-ui/`) | PASS: 17 logic + 23 allocation + 31 rights = **71** | The offline logic; the connected screens are checked in the browser |
| `npx tsc --noEmit` | PASS, no diagnostics | Strict mode stays off |
| `npm run build` and `VITE_RIPPLE_API=off npx vite build` | Both PASS | The existing large-chunk warning remains |
| Screenshots (`docs/ui-review/build/s7-backend/`) | 19 pictures for P1, P2 and P3 at 1440 px and P1 at 375 px: **0 console errors, 0 views with horizontal overflow**; results for all four runs in `_results.json` | The small-target list names existing controls only (the sidebar "+" and the notification routing-rule buttons) |
| Service not running | The app shows "The Ripple service is not reachable" with a retry and the synthetic marker; it never falls back to the bundled data | Checked in the development server |

Flows exercised in the browser against the service, each with the result the golden rules require:

| Flow | Result |
|---|---|
| Check-in with a later forecast (D01, D12) | Saved as a new update; the program manager and the downstream managers were notified with the differential in calendar and working days |
| Resource change (D04) | The re-forecast comes from the server's ramp-up rule; a familiar cover gives no delay, a cover new to the project ramps 50, 75, 90, 100 % |
| What-if preview and apply (D01, D07) | The preview and the apply agree: four forecasts moved and each owner was notified. The refusal of a retried apply is covered by a backend test |
| Decision request (D07) | A what-if that adds hours opens a leadership decision; one that adds nothing does not, and the message says so |
| Resource plans (D02, D03, D06) | The program manager requests; the team manager names people and hours (anyone over capacity flagged, never refused); an unnamed request blocks acceptance with a message naming the hours and dates; the program manager accepts and sends the roll-up; leadership approves in the Inbox |
| Revising an accepted plan | Two people changed in one save land on one new revision; the accepted plan is kept unchanged until the new revision is accepted |
| Contract change (D08) | The program manager sees "Notify Reliability"; the Reliability manager sees "Agree v2"; after the agreement both actions disappear and the attention item clears |
| Entry forms (D11) | A team manager adds a person; a manager records PTO (overlaps refused, planned hours flagged as a conflict); the program manager creates a team |
| Persona switch (D06) | Each persona loads its own redacted workspace: a team manager sees no cost, rate, budget, buffer or hard stop on any screen; leadership and the portfolio manager are read-only |
| Offline build | `VITE_RIPPLE_API=off` runs the earlier design build on the bundled data, unchanged |

Fixed during the review before this commit:
- An edit sent to an accepted plan after a new revision had been opened from it was refused, so changing two people in one save failed half-way. The service now writes it to the open revision. There is a test, and it fails without the fix.
- The plan table cleared what a manager had typed when the server refused the save; it now keeps it.
- Against the backend, "Agree" and "Notify" on a contract now appear only while the latest version awaits agreement.
- The decision-request message now says whether leadership was asked.
- A declined budget request without a note now tells the program manager "No note given" instead of an empty line.
- A service that is not running now reads as unreachable, instead of "Request failed (500)" from the development server's forwarder.
- Project B has its own subtitle on the scope card.

Known limits, not fixed here:
- The frontend's own rights check (`ripple-ui/src/rights.js`) does not scope a project manager's forecast right to their project. The server does, and when it refuses, the app shows the server's reason. The button can therefore appear where the save will be refused.
- The screens that are not connected yet still read the bundled layout data: the builder canvas before a project is created, and the design lab.
- No automated browser test suite exists. The flows above were run by hand, and the pictures are evidence, not a regression test.

## Answered decisions built — 28 September 2026

Q9, Q10, Q11 and F1 built, and F2 drafted, after Aneesh answered them the same day (`decisions.md`).

| Check | Actual result |
|---|---|
| `python -m pytest -q` | **96 passed** (three new tests: Q9 signers, Q11 curve on a resource change, Q11 curve on a scenario swap with blank familiarity meaning familiar; the parity test now names the six AM-31 rows) |
| `npm test`, `npx tsc --noEmit` | 71 passed; no diagnostics |
| PKG-0003 rebuild (AM-31) | Upgrade script run twice: byte-identical output. Exactly 3 commitments and 6 assignments changed (end dates), plus 1 source, 9 record sources and 3 record assumptions; 3,147 → 3,160 rows. `verify_baseline.py` 66 PASS · 0 FAIL · 0 WARN · 3 INFO and `verify_semantics.py` 67 PASS · 0 FAIL · 2 WARN · 1 INFO, the same results as before. SQLite foreign-key check passed. Planned effort unchanged (AM-08 rounding) |
| F1 effect in the service | C-29 and C-30 forecast Thu 15 Apr, C-31 Thu 6 May (their planned ends); G4 16 Apr (was read as Sunday 18 Apr); launch 23 Apr unchanged. C-29 stays at risk for its own reason, the open contract risk IMP-0004 |
| Allocation parity | 69 rows; no unexplained difference. The six Reliability rows end one day earlier than the offline build's `allocations.json`, which keeps the older package's Friday ends, and the import report lists each as `corrected_by_amendment` AM-31 |

Browser checks against the service:
- **Q11.** As the Search manager on C-16 (capacity lost, a cover new to the project), the default curve gives +3 working days. Week 1 at 25 % gives +5, and the sentence says the curve was set for this change. A falling curve shows the server's reason, and the week inputs stay so it can be corrected.
- **Q10.** A dispute with a note reaches the program manager with the note; a one-click dispute reaches them as "No reason given". Leadership declined a support request with a note; the requester received it, and the decided row shows it. Leadership sees no note control on notifications (read-only).
- **Q9.** The canvas payload sends the program manager as a signer on both gates, with the QA and Security teams on go-live.

The demo database was reset to the corrected package afterwards.
