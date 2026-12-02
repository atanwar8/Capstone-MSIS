# Every scenario Ripple handles, and the test that runs it

Teams today manage dependencies, timeline revisions and staffing in spreadsheets and slide decks, so nobody sees what one change does to everything else. This page lists the situations a cross-team launch runs into, what Ripple does in each (**the ripple**), where a person sees it, and the automated test that runs it against the real service every time the suite runs (`cd backend && python -m pytest -q`). Dates are the synthetic launch's: today Fri 20 Nov 2026, go-live Fri 8 Jan 2027.

One rule decides every people change (19 Nov 2026, decided by Aryan; `backend/app/services/absence.py`): for each person and working day, the hours planned for them on a project's deliverables are compared with what they can actually give it. Time away lowers what they have; being moved off lowers what the project is staffed for; being double-booked above their hours splits what they have between the projects in proportion. **Whatever does not fit waits for them**, and the forecast moves at once: the deliverable, every successor, the checkpoints in order, go-live. **Cover counts only when a manager approves it**, by exactly the hours covered. A forecast a team reports, or a What-if the program manager applies, after the change wins over it.

## 1. People and staffing

| # | Scenario | The ripple | Where you see it | Test |
|---|---|---|---|---|
| P1 | Nothing changes (nobody takes time off, nobody moves) | Go-live holds on 8 Jan; nothing waits | Go-live card "On target" | `test_staffing_scenarios::test_baseline_nothing_waits`, `test_absence::test_the_baseline_has_no_absence_effect` |
| P2 | Someone is **moved off** a project (their hours there are cut or removed) | Their planned hours there wait; the deliverable finishes later; successors and go-live follow unless slack absorbs it | Alert "… hours were cut: go-live moves to …" and card "… moved off, was Jan 8" when go-live moves | `test_moved_off_a_project_their_work_waits_and_slack_can_absorb_it`, `test_moved_off_work_that_reaches_go_live_moves_it_and_says_so` |
| P3 | Someone **moves from one project to another** | The project they left: as P2. The project they join: their hours are booked there; nothing of theirs waits | Both projects' cards; the person's Workload | `test_moved_to_another_project_the_old_one_waits_the_new_one_holds` |
| P4 | Someone moved off, then **cover is approved** | The waiting hours are covered; go-live comes back | Card back to "On target" | `test_moved_off_then_covered_comes_back` |
| P5 | Someone gets **extra work** on another project in the same weeks (**double-booked** above 1 FTE) | Their hours are split between the projects in proportion to the bookings, so both share the slip: on each project with assigned work the hours that no longer fit wait | Capacity flag; card "… double-booked, was …"; alert "… is double-booked: go-live moves to …" when go-live moves | `test_double_booked_both_projects_share_the_slip` |
| P6 | Extra work that **does not overlap** their current work | Nothing moves | — | `test_extra_work_that_does_not_overlap_moves_nothing` |
| P7 | Someone is **staffed exactly full** on two projects (20 h + 20 h) | Full, not over: nothing waits, no warning | Workload | `test_capacity::test_20h_plus_20h_is_exactly_full_not_over` |
| P8 | One hour more than full | Saved with a warning, never refused | Capacity flag on the plan | `test_capacity::test_one_more_hour_warns_and_does_not_block`, `test_workflows::test_over_capacity_is_saved_with_a_flag` |
| P9 | A part-time person is booked beyond their part | Over capacity below 40 h is still over | Workload | `test_capacity::test_part_time_person_is_over_capacity_below_40` |
| P10 | Someone is **swapped** for a familiar colleague (What-if) | The new person covers the old person's work; go-live holds | What-if | `test_a_swap_covers_the_old_persons_work` |
| P11 | Someone is swapped for a person **new to the project** | Only the ramp-up curve slows it (50, 75, 90, 100 % by week, D04); no seniority multiplier | What-if explanation | `test_a_swap_to_someone_new_to_the_project_slows_it_by_the_ramp_up_only`, `test_workflows::test_resource_change_preview_uses_ramp_up_not_seniority` |
| P12 | A What-if: extra work for someone, previewed from the other project | The preview also says what happens to the project they already work on | What-if "elsewhere" | `test_a_what_if_shows_what_extra_work_does_to_the_other_project` |
| P13 | Hours requested without a name (unnamed) | Priced at the team's mean rate; the plan cannot be accepted until named | Plan, cost | `test_cost::test_unnamed_request_is_an_estimate_at_the_team_mean`, `test_workflows::test_unnamed_request_blocks_acceptance` |
| P14 | A person from another team is entered on a plan | Refused: their own manager staffs them | Error message | `test_workflows::test_another_teams_person_is_refused` |
| P15 | Two overlapping entries for the same person on one project | Refused: change the existing entry instead | Error message | `test_workflows::test_overlapping_interval_on_the_same_project_is_refused` |
| P16 | An accepted plan is edited | A new revision opens, history kept, it needs accepting again | Plan history | `test_workflows::test_editing_an_accepted_plan_keeps_history_and_needs_acceptance` |
| P17 | Someone **moves from the Search refresh to the launch** (all their hours, Nov 23 – Dec 31; their team manager's Move) | Their refresh work waits (Will Hastings, 108 h on B-06); B-06 → test exit → release → refresh go-live Feb 26 → Mar 15; the launch, which gains them, holds | Team page toast; alert "… moved to Product launch: go-live moves to …"; refresh card "… moved off, was Feb 26"; Dependencies "Waiting on someone" | `test_staffing_scenarios::test_moving_someone_off_the_refresh_ripples_through_the_refresh`; browser `rehearse-ripple.mjs` |
| P18 | Someone **moves from the launch to the Search refresh** | The launch waits for them (C-21); go-live Jan 8 → Jan 15; the refresh holds | Same | `test_moving_someone_off_the_launch_ripples_through_the_launch` |
| P19 | **Part** of their hours move (10 of 20 h a week) | Only the moved hours wait | Same | `test_moving_part_of_their_hours_leaves_the_rest` |
| P20 | Cover approved after a move | The project they left comes back on its date | Assistant "Work left by a move" → Request person → their manager approves | `test_cover_after_a_move_brings_the_refresh_back`; `rehearse-ripple.mjs` |
| P21 | A move by the wrong person, the past, the same project, no hours, no plan on the other project | Refused with a reason (403, 422, 404, 409) | Error message | `test_only_their_own_manager_moves_someone`, `test_a_move_is_refused_with_a_reason` |
| P22 | A move on a **project built in the app** | Accepting a team's plan writes that team's work breakdown; a move off it then waits on it; a move onto it ripples in the project left | As above | `test_accepting_a_plan_on_a_new_project_writes_its_work_breakdown`, `test_a_move_off_a_new_project_ripples_through_it`, `test_a_move_onto_a_new_project_ripples_through_the_one_left` |
| P23 | The same manager runs two teams (Rahul Menon: Search and Merchandising) | One person: one sign-in row naming both teams; the team rows say "also manages …" | Sign-in, Team progress | browser `rehearse-ripple.mjs` (Grace Kim, "Experience and Platform") |

## 2. Time off and availability

| # | Scenario | The ripple | Where you see it | Test |
|---|---|---|---|---|
| T1 | Someone takes **PTO or leave with planned work** | Their hours on those days wait for their return; go-live moves | Alert "… is away: go-live moves to …"; card "… away, was Jan 8" | `test_absence::test_a_recorded_absence_moves_go_live_by_itself` |
| T2 | Someone takes time off **with no planned work** then | Nothing moves | — | `test_absence::test_an_absence_outside_her_work_moves_nothing` |
| T3 | Away for one day or the first week of a longer piece of work | Only the hours of those days wait, after the planned end | Card | `test_absence::test_any_absence_obeys_the_rules_for_every_person` (one day, first week, all of it) |
| T4 | **Partly available** (a reduced week) | Only the hours that no longer fit wait: half available with half-time work loses nothing; a quarter available loses the rest | Card | `test_absence::test_partly_away_loses_only_what_no_longer_fits`, `test_a_quarter_available_loses_the_hours_that_do_not_fit` |
| T5 | Long leave past the project's end (maternity, illness) | The work finishes after they return | Card, What-if | `test_absence::test_a_recorded_absence_moves_go_live_by_itself` (away to 12 Feb) |
| T6 | Time off over a weekend or a company holiday | No hours lost on non-working days | — | `test_demo::test_a_single_weekend_day_records_without_a_clash`, `test_capacity::test_holiday_removes_the_day_without_moving_hours` |
| T7 | Overlapping time off for the same person | Refused with the reason; nothing broken | Error message | `test_demo::test_time_off_that_overlaps_an_existing_absence_is_refused_not_broken` |
| T8 | Bad dates, shares, reasons, unknown person | Refused with a reason (422 / 404) | Error message | `test_demo::test_bad_time_off_is_refused_with_a_reason`, `test_an_unknown_reason_is_refused`, `test_time_off_for_an_unknown_person_is_not_found` |
| T9 | **Time off ahead of time** (What-if "Someone is away") | The same rule as recorded time off; nothing stored; never applied | What-if | `test_absence::test_a_what_if_absence_previews_the_same_and_writes_nothing`, `test_a_what_if_absence_is_never_applied` |
| T10 | A What-if absence overlapping a recorded one | Each day counted once | What-if | `test_absence::test_an_overlapping_what_if_counts_each_day_once` |
| T11 | Time off on finished work | Delivered work never moves | — | `test_absence::test_delivered_work_is_not_moved` |
| T12 | A team reports a new forecast after the absence | Their report wins | Card | `test_absence::test_a_forecast_reported_after_the_absence_wins` |
| T13 | Every person with open work, any absence, any cover | Never earlier than without it; more cover never later; full cover restores; outside their work nothing | — | `test_absence::test_any_absence_obeys_the_rules_for_every_person` (32 people x 4 windows x 2 shares x 5 cover levels) |
| T14 | Only the person's own manager records their time off | Other managers refused, for all 14 teams | Error message | `test_demo::test_each_team_manager_records_time_away_for_their_people`, `test_another_teams_manager_cannot` |
| T15 | **A time-off request waiting** (1 Dec 2026): an engineer asks, their manager approves | Approving records the time off, so it ripples as T1: Anika Rao's PTO Dec 7 – 18 moves go-live Jan 8 → Jan 18 | Team page Requests; alert; card | `test_timeoff::test_approving_records_the_time_off_and_moves_go_live` |
| T16 | A request denied, decided twice, sent for someone else, overlapping, or seen by the wrong person | Denied records nothing; a second decision 409; only the person (or their manager) sends; only their own manager decides; others see only their own | Error message | `test_timeoff::test_denying_records_nothing`, `test_only_the_persons_own_manager_decides_once`, `test_an_engineer_asks_for_themselves_only`, `test_bad_and_overlapping_requests_are_refused`, `test_who_sees_which_requests` |

## 3. Cover

1 Dec 2026: the program manager's request for cover and the team manager's decision are records of the service (`services/staffing_requests.py`): only the program manager sends one; only the asked person's own team manager decides; approving books one cover allocation per week, all or nothing (`test_staffing_requests::test_cover_requested_and_approved_brings_go_live_back`, `test_who_sends_sees_and_decides`, `test_another_teams_person_goes_to_their_own_manager`, `test_denying_books_nothing`, `test_bad_and_duplicate_requests_are_refused`).

| # | Scenario | The ripple | Where you see it | Test / check |
|---|---|---|---|---|
| C1 | **No cover** found | All the hours wait | Card, alert | `test_absence::test_a_recorded_absence_moves_go_live_by_itself` |
| C2 | **Full cover** approved | Go-live back exactly | Card | `test_absence::test_cover_brings_the_forecast_back_by_what_it_covers` |
| C3 | **Partial cover** (60 of 80 hours) | Only the uncovered hours wait | Card | `test_absence::test_partial_cover_shrinks_the_wait_in_proportion` |
| C4 | Cover for every week someone is away, in one request | The Assistant lists the weeks earliest first; one approval covers them all | Assistant, team manager's requests | browser rehearsal `docs/ui-review/tools/rehearse-away.mjs` (17 checks) |
| C5 | Cover requested but **denied** | Nothing is written; the hours still wait | Team manager's requests | browser-only request (`ripple-ui/src/staffing.ts`) |
| C6 | Someone tries to cover their own work | Refused | Error message | `test_absence::test_nobody_covers_their_own_work` |

## 4. Schedule, dependencies and checkpoints

| # | Scenario | The ripple | Where you see it | Test |
|---|---|---|---|---|
| S1 | A team reports a **slip** | Successors, checkpoints and go-live move; the program manager is told the difference | Alert, card, Timeline | `test_workflows::test_slip_notifies_the_pm_with_the_differential` |
| S2 | A slip **absorbed by slack** | Nothing downstream moves | What-if "absorbed" | `test_demo::test_any_date_on_any_open_deliverable_gives_a_consistent_answer` |
| S3 | A deliverable **finishes early** | Go-live never comes earlier than planned | What-if | `test_demo::test_any_date_on_any_open_deliverable_gives_a_consistent_answer` |
| S4 | Two upstream deliverables | The controlling one decides, slips are not added | — | `test_schedule_gates_health::test_two_predecessors_use_the_controlling_one_not_the_sum` |
| S5 | An informational (non-schedule) link | Never moves dates | — | `test_informational_link_does_not_move_dates` |
| S6 | A **late checkpoint** (release readiness) | Later checkpoints and go-live wait in order | What-if, Checkpoints | `test_demo::test_a_late_test_exit_moves_go_live_through_the_checkpoints` |
| S7 | A late cutover plan or test exit | Reaches the launch | — | `test_a_late_cutover_plan_or_test_exit_reaches_the_launch` |
| S8 | A **new dependency** proposed | Previewed; a loop is refused | What-if | `test_workflows::test_new_dependency_cycle_is_rejected`, `test_schedule_gates_health::test_a_cycle_is_an_error` |
| S9 | A handoff **contract changes** | Waits for the receiver, history kept, both managers and the program manager told | Dependencies | `test_workflows::test_contract_change_waits_for_the_receiver_and_keeps_history`, `test_new_terms_notify_both_owner_managers_and_the_pm` |
| S10 | A handoff is **disputed** | The program manager is told; nothing else changes | Attention items | `test_workflows::test_dispute_reaches_the_pm_and_changes_nothing_else` |
| S11 | Finished or **cancelled** work | Never moved | — | `test_finished_or_cancelled_work_is_not_moved` |
| S12 | A forecast on a weekend or holiday | Rolls to the next working day | — | `test_workflows::test_weekend_forecast_rolls_to_monday`, `test_calendar::*` |
| S13 | A team working Sunday to Thursday | Its own week | — | `test_calendar::test_reliability_works_sunday_to_thursday` |
| S14 | A check-in based on an old one | Refused (stale) | Error message | `test_workflows::test_stale_check_in_is_refused` |

## 5. What-if and decisions

| # | Scenario | The ripple | Test |
|---|---|---|---|
| W1 | Preview a date on any open deliverable, any date | Consistent, checkpoints in order, nothing stored | `test_demo::test_any_date_on_any_open_deliverable_gives_a_consistent_answer` (25 deliverables, up to 15 dates each) |
| W2 | Apply a What-if | Forecasts written as check-ins, teams told, never applied twice | `test_workflows::test_apply_writes_forecasts_notifies_and_is_not_repeated` |
| W3 | Apply a What-if computed on old facts | Refused | `test_workflows::test_stale_scenario_is_refused` |
| W4 | Apply past the internal hard stop | Needs a reason; program manager only | `test_workflows::test_only_the_pm_applies_and_past_the_hard_stop_needs_a_reason` |
| W5 | A What-if that adds cost | Leadership approves first | `test_workflows::test_extra_cost_needs_leadership_first` |
| W6 | A team manager's preview | Cost and buffer redacted | `test_workflows::test_team_manager_preview_is_redacted` |
| W7 | **Move someone** between projects (What-if) | Both projects' ripple in one answer; the same split as the real move; nothing stored; never applied | What-if "Move someone" | `test_the_what_if_previews_exactly_what_the_move_does_and_stores_nothing`, `test_a_what_if_move_is_never_applied` |
| W8 | A deliverable Ripple forecasts late because someone's work waits | At risk, with the reason ("Lena Fischer away, 56 h waiting: forecast … past planned end …"), on the row, the team and the checkpoint | Dependencies, Team progress | browser `rehearse-ripple.mjs` (C-25.1) |
| W9 | **Dependencies report**: "<deliverable> needed by <deliverable>", each end's scheduled date against plan and why it moved; filters Team, Status (Late, Blocked, At risk, Waiting on someone), text | — | Dependencies tab | browser `rehearse-ripple.mjs` (B-06, C-25.1) |

## 6. Projects, cost and rights

| # | Scenario | The ripple | Test |
|---|---|---|---|
| J1 | **Build a new project** (any teams, any handoffs, 71 combinations) | Created on target; each team asked for a plan | `test_demo::test_every_builder_combination_is_created_on_target` |
| J2 | A handoff loop in the builder | Refused | `test_demo::test_a_handoff_loop_is_refused_by_the_service` |
| J3 | Two projects share people | Capacity counted across both, day by day | `test_capacity::test_non_overlapping_projects_are_never_simultaneous` |
| B1 | Cost is hours times named rates; budget outcome exact | — | `test_cost::*` |
| B2 | Time off on costed hours | Costed and flagged | `test_cost::test_pto_demand_is_costed_and_flagged` |
| R1 | Who may do what (program manager, team managers, project manager, leadership read-only, employees) | Enforced on the server | `test_rights_api::*` |
| R2 | The demo is reset | Only by hand, never from the site; every table back exactly | `test_demo::test_reset_*`, `test_the_live_site_cannot_reset` |

## Where the forecast can and cannot move

The forecast moves when someone's **assigned work** is affected: who does how much of which deliverable. The launch and the Search refresh come with it (the refresh since 20 Nov 2026). A project built in the app gets it when the program manager **accepts** a team's plan (each named person's accepted hours become work on that team's deliverables in those weeks, P22). Until its plans are accepted, a new project carries only hours per person: there, time away and double-booking show as capacity clashes and Assistant suggestions, but no deliverable's date can move, because nothing yet says which deliverable the hours are for.

## Run them

```sh
cd backend && python -m pytest -q                                   # everything (352 + 1 Postgres-only)
python -m pytest -q tests/test_absence.py tests/test_staffing_scenarios.py   # the people rule only
cd ../ripple-ui && node ../docs/ui-review/tools/rehearse-ripple.mjs --base http://127.0.0.1:5174   # the demo in a browser, 26 checks (local only)
```
