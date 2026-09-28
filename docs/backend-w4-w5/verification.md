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
