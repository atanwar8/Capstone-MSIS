"""Staffing changes ripple into the forecast (19 Nov 2026, decided by Aryan;
services/absence.py, one rule for every shortfall).

Decided: someone MOVED OFF a project leaves work that waits, like an absence, until
cover is approved; someone DOUBLE-BOOKED above 1 FTE makes both projects share the
slip; extra hours that do not overlap move nothing. Every case runs through the API the
screens use (plan edits by the team manager, What-if previews by the program manager).

People: Kevin Wu (RS-0011, Content & Digital Assets, managed by USR-021) is on C-08 full
time 23-27 Nov (allocation ALC-0014 on plan RP-0013); Will Hastings (RS-0023, Experience,
managed by USR-017) is on C-21 half time 9 Nov - 4 Dec and has 20 h a week on the Search
refresh (ALC-B06, plan RP-B04) from 23 Nov. Baseline go-live: 8 Jan 2027.
"""
from __future__ import annotations

from conftest import EXP_MGR as GRACE, PM, SEARCH_MGR, SEC_MGR, as_

LAUNCH, REFRESH = "LI-0001", "PRJ-0002"
KEVIN, WILL, IVAN, CONTENT_MGR, EXP_MGR = "RS-0011", "RS-0023", "RS-0009", "USR-021", "USR-017"


def schedule(client, project=LAUNCH) -> dict:
    return client.get("/api/workspace", headers=as_(PM)).json()["project_data"][project]["schedule"]


def waiting(s) -> dict:
    return {a["label"]: (a["reason"], a["waiting_hours"]) for a in s["absences"]}


def alerts(client) -> list[str]:
    return [n["title"] for n in client.get("/api/notifications", headers=as_(PM)).json()]


def allocation(client, person, project) -> dict:
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    return next(a for a in ws["allocations"] if a["person_id"] == person and a["project_id"] == project)


def test_baseline_nothing_waits(client):
    s = schedule(client)
    assert s["absences"] == [] and s["launch_forecast"] == "2027-01-08"


def test_moved_off_a_project_their_work_waits_and_slack_can_absorb_it(client):
    """Kevin's C-08 week is removed from the plan: 4 working days (Thanksgiving is not
    one) x 8 h = 32 h are no longer staffed, so C-08 now ends 3 Dec. C-25.1 does not start
    until 7 Dec, so the slack absorbs it: go-live holds and no go-live alert is raised."""
    r = client.delete("/api/allocations/ALC-0014", headers=as_(CONTENT_MGR))
    assert r.status_code == 200, r.text
    s = schedule(client)
    assert waiting(s)["C-08"] == ("moved off", 32.0)
    assert next(a["end"] for a in s["absences"] if a["label"] == "C-08") == "2026-12-03"
    assert s["launch_forecast"] == "2027-01-08" and r.json()["forecast_moves"] == []


def test_moved_off_work_that_reaches_go_live_moves_it_and_says_so(client):
    """Lena's C-25.1 block (7-24 Dec, 20 h a week) is removed: 14 working days x 4 h =
    56 h unstaffed; worked after the window, C-25.1 ends 15 Jan and the cutover and go-live
    move. The program manager is told."""
    r = client.delete("/api/allocations/ALC-0016", headers=as_(CONTENT_MGR))
    assert r.status_code == 200, r.text
    s = schedule(client)
    assert waiting(s)["C-25.1"] == ("moved off", 56.0)
    assert s["launch_forecast"] > "2027-01-08"
    assert [m["reason"] for m in r.json()["forecast_moves"]] == ["moved off"]
    assert any(t == f"Lena Fischer's hours were cut: go-live moves to {_day(s['launch_forecast'])}" for t in alerts(client))


def _day(iso: str) -> str:
    import datetime as dt
    d = dt.date.fromisoformat(iso)
    return f"{d:%b} {d.day}"


def test_moved_off_then_covered_comes_back(client):
    assert client.delete("/api/allocations/ALC-0014", headers=as_(CONTENT_MGR)).status_code == 200
    plan = client.post(f"/api/projects/{LAUNCH}/plans", headers=as_(PM), json={"team_id": "TM-03"}).json()["plan_id"]
    r = client.post(f"/api/plans/{plan}/allocations", headers=as_(CONTENT_MGR), json={
        "person_id": IVAN, "hours_per_week": 40, "from_date": "2026-11-23", "to_date": "2026-11-27",
        "note": "Covering Kevin Wu (staffing request)", "covers_person_id": KEVIN})
    assert r.status_code == 200, r.text
    s = schedule(client)
    assert s["absences"] == [] and s["launch_forecast"] == "2027-01-08"


def test_moved_to_another_project_the_old_one_waits_the_new_one_holds(client):
    assert client.delete("/api/allocations/ALC-0014", headers=as_(CONTENT_MGR)).status_code == 200
    r = client.post("/api/plans/RP-B06/allocations", headers=as_(CONTENT_MGR), json={
        "person_id": KEVIN, "hours_per_week": 40, "from_date": "2026-11-23", "to_date": "2026-11-27"})
    assert r.status_code == 200, r.text
    assert waiting(schedule(client))["C-08"] == ("moved off", 32.0)
    refresh = schedule(client, REFRESH)
    # Kevin's new hours wait for nobody on the refresh (only Xenia's PTO conflict, there from the seed).
    assert {a["person_id"] for a in refresh["absences"]} == {"RS-0024"}
    assert refresh["launch_forecast"] == refresh["launch_without_absences"] == "2027-02-26"


def test_double_booked_both_projects_share_the_slip(client):
    """Will goes from 20 to 40 h a week on the refresh while half time on C-21: 60 h
    booked against 40, so the launch keeps 20/60 of his 8 h a day (2.67 h) of the 4 h
    planned: 1.33 h a day wait, on the 10 working days from today (Fri 20 Nov) to 4 Dec,
    Thanksgiving off. His refresh work (4 h a day of the 5.33 h it keeps) still fits."""
    b06 = allocation(client, WILL, REFRESH)
    r = client.put(f"/api/allocations/{b06['allocation_id']}", headers=as_(EXP_MGR), json={
        "person_id": WILL, "hours_per_week": 40, "from_date": b06["from"], "to_date": b06["to"]})
    assert r.status_code == 200, r.text
    reason, hours = waiting(schedule(client))["C-21"]
    assert reason == "double-booked" and abs(hours - 13.33) < 0.01
    assert schedule(client)["launch_forecast"] >= "2027-01-08"


def test_extra_work_that_does_not_overlap_moves_nothing(client):
    """Extra hours for Will on the refresh after his launch work there ended (C-21 ends
    4 Dec; his next launch work is 4-8 Jan) do not touch the launch."""
    plan = "RP-B04"
    r = client.post(f"/api/plans/{plan}/allocations", headers=as_(EXP_MGR), json={
        "person_id": WILL, "hours_per_week": 20, "from_date": "2027-01-11", "to_date": "2027-01-22"})
    assert r.status_code in (200, 409), r.text          # 409: his refresh entry already covers it; either way
    s = schedule(client)
    assert s["absences"] == [] and s["launch_forecast"] == "2027-01-08"


def test_a_what_if_shows_what_extra_work_does_to_the_other_project(client):
    """Previewed from the refresh: 40 more hours a week for Will, 23 Nov - 4 Dec. The
    refresh has no assigned work to slip, but the launch does, and the preview says so."""
    r = client.post(f"/api/projects/{REFRESH}/scenarios/preview", headers=as_(PM), json={"changes": [
        {"target_type": "staffing", "target_id": "TM-07", "field": "add",
         "value": {"person_id": WILL, "hours_per_week": 40, "from": "2026-11-23", "to": "2026-12-04"}}]})
    assert r.status_code == 200, r.text
    elsewhere = {e["project_id"]: e for e in r.json()["schedule"]["elsewhere"]}
    assert LAUNCH in elsewhere and elsewhere[LAUNCH]["launch_after"] > elsewhere[LAUNCH]["launch_before"]
    assert schedule(client)["launch_forecast"] == "2027-01-08"         # a preview stores nothing


def test_a_swap_covers_the_old_persons_work(client):
    """What-if: Ivan (familiar, same team) takes Kevin's C-08 week. The old person's
    planned hours are covered, so nothing waits and go-live holds."""
    r = client.post(f"/api/projects/{LAUNCH}/scenarios/preview", headers=as_(PM), json={"changes": [
        {"target_type": "staffing", "target_id": "ALC-0014", "field": "swap",
         "value": {"person_id": IVAN, "familiarity": "FAMILIAR", "from": "2026-11-23"}}]})
    assert r.status_code == 200, r.text
    s = r.json()["schedule"]
    assert s["launch_after"] == s["launch_before"] == "2027-01-08"
    assert not any(a.get("away") for a in s["affected"])


def test_a_swap_to_someone_new_to_the_project_slows_it_by_the_ramp_up_only(client):
    """The same swap with someone NEW to the project: no hours wait for Kevin, and the
    only delay is the ramp-up curve (D04), shown in the explanation."""
    r = client.post(f"/api/projects/{LAUNCH}/scenarios/preview", headers=as_(PM), json={"changes": [
        {"target_type": "staffing", "target_id": "ALC-0014", "field": "swap",
         "value": {"person_id": IVAN, "familiarity": "NEW_TO_PROJECT", "from": "2026-11-23"}}]})
    assert r.status_code == 200, r.text
    s = r.json()["schedule"]
    assert not any(a.get("away") for a in s["affected"])
    assert any("new to this project" in (e.get("explanation") or "") for e in s["explanations"])


# -- the demo: moving someone between the two projects (20 Nov 2026, decided by Aryan) ----------
# Will Hastings (RS-0023, Experience, managed by Grace Kim) works half on the launch's C-21
# and half on the refresh's filter panel B-06 (ASG-B08) until 4 Dec, then half on B-06 to
# 31 Dec. The refresh started on 16 Nov: its brief B-01 is delivered.
WILL_ = "RS-0023"


def move(client, person, frm, to, start, end, hours=None, who=GRACE):
    return client.post(f"/api/people/{person}/move", headers=as_(who), json={
        "from_project_id": frm, "to_project_id": to, "from_date": start, "to_date": end, "hours_per_week": hours})


def rows(client, person) -> list:
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    return sorted((a["project_id"], a["from"], a["to"], a["hours_per_week"]) for a in ws["allocations"] if a["person_id"] == person)


def test_the_refresh_is_under_way_and_both_projects_are_on_target(client):
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    refresh = ws["project_data"][REFRESH]
    assert refresh["status"]["counts"]["done"] == 1                 # B-01, the brief, delivered 20 Nov
    assert ws["project_data"][LAUNCH]["schedule"]["launch_forecast"] == "2027-01-08"
    assert refresh["schedule"]["launch_forecast"] == "2027-02-26"
    # The only work waiting at the start is the conflict the seed keeps on purpose: Xenia
    # Popov booked on the service change while on PTO (30 Nov - 4 Dec), absorbed by slack.
    assert waiting(refresh["schedule"]) == {"B-05": ("away", 20.0)}
    will = rows(client, WILL_)
    assert (LAUNCH, "2026-11-09", "2026-12-04", 20.0) in will and (REFRESH, "2026-11-16", "2026-12-31", 20.0) in will


def test_moving_someone_off_the_refresh_ripples_through_the_refresh(client):
    """Grace moves all of Will's refresh hours to the launch, 30 Nov - 31 Dec: his 92 h on
    the filter panel wait for him (23 working days x 4 h), so B-06 ends 3 Feb, the test exit
    and the release follow, and the refresh's go-live moves to 9 Mar. The launch, which gains
    his hours, does not move. One alert names the move."""
    r = move(client, WILL_, REFRESH, LAUNCH, "2026-11-30", "2026-12-31")
    assert r.status_code == 200, r.text
    assert r.json()["forecast_moves"] == [{"project_id": REFRESH, "person_id": WILL_, "launch_before": "2027-02-26",
                                           "launch_after": "2027-03-09", "reason": "moved off"}]
    s = schedule(client, REFRESH)
    assert waiting(s)["B-06"] == ("moved off", 92.0) and s["launch_forecast"] == "2027-03-09"
    assert schedule(client)["launch_forecast"] == "2027-01-08"
    # The rows are split at the window's edges, on working days; nothing outside it changes.
    will = rows(client, WILL_)
    assert (REFRESH, "2026-11-16", "2026-11-27", 20.0) in will
    assert (LAUNCH, "2026-11-30", "2026-12-04", 40.0) in will and (LAUNCH, "2026-12-07", "2026-12-31", 20.0) in will
    assert not any(p == REFRESH and t > "2026-11-27" for p, f, t, h in will)
    assert alerts(client)[0] == "Will Hastings moved to Product launch: go-live moves to Mar 9"


def test_moving_someone_off_the_launch_ripples_through_the_launch(client):
    """The other way: Will's launch hours go to the refresh, 23 Nov - 4 Dec, so C-21 waits
    for him and the launch's go-live moves to 15 Jan; the refresh does not move."""
    r = move(client, WILL_, LAUNCH, REFRESH, "2026-11-23", "2026-12-04")
    assert r.status_code == 200, r.text
    assert schedule(client)["launch_forecast"] == "2027-01-15"
    assert waiting(schedule(client))["C-21"][0] == "moved off"
    assert schedule(client, REFRESH)["launch_forecast"] == "2027-02-26"
    assert alerts(client)[0] == "Will Hastings moved to Search refresh: go-live moves to Jan 15"


def test_the_what_if_previews_exactly_what_the_move_does_and_stores_nothing(client):
    change = {"target_type": "person", "target_id": WILL_, "field": "move", "value": {
        "from_project": REFRESH, "to_project": LAUNCH, "from": "2026-11-30", "to": "2026-12-31", "hours_per_week": None}}
    here = client.post(f"/api/projects/{REFRESH}/scenarios/preview", headers=as_(PM), json={"changes": [change]}).json()
    assert here["schedule"]["launch_after"] == "2027-03-09"
    assert {a["label"] for a in here["schedule"]["affected"]} >= {"B-06", "B-08", "B-10"}
    there = client.post(f"/api/projects/{LAUNCH}/scenarios/preview", headers=as_(PM), json={"changes": [change]}).json()
    assert there["schedule"]["launch_after"] == "2027-01-08"
    assert {e["project_id"]: e["launch_after"] for e in there["schedule"]["elsewhere"]} == {REFRESH: "2027-03-09"}
    assert schedule(client, REFRESH)["launch_forecast"] == "2027-02-26"          # nothing stored
    assert move(client, WILL_, REFRESH, LAUNCH, "2026-11-30", "2026-12-31").json()["forecast_moves"][0]["launch_after"] == "2027-03-09"


def test_a_what_if_move_is_never_applied(client):
    change = {"target_type": "person", "target_id": WILL_, "field": "move", "value": {
        "from_project": REFRESH, "to_project": LAUNCH, "from": "2026-11-30", "to": "2026-12-31"}}
    sc = client.post(f"/api/projects/{REFRESH}/scenarios", headers=as_(PM), json={"changes": [change]}).json()
    r = client.post(f"/api/scenarios/{sc['scenario_id']}/apply", headers=as_(PM), json={})
    assert r.status_code == 409 and "preview only" in r.json()["detail"]


def test_moving_part_of_their_hours_leaves_the_rest(client):
    r = move(client, WILL_, REFRESH, LAUNCH, "2026-11-30", "2026-12-31", hours=10)
    assert r.status_code == 200, r.text
    assert waiting(schedule(client, REFRESH))["B-06"] == ("moved off", 46.0)       # half of the 92 h
    assert (REFRESH, "2026-11-30", "2026-12-31", 10.0) in rows(client, WILL_)


def test_cover_after_a_move_brings_the_refresh_back(client):
    """The Assistant's suggestion, approved: Yusuf Kaya (Experience, free from 30 Nov) takes
    Will's refresh hours, naming Will's work, so the refresh is back on 26 Feb."""
    plan = move(client, WILL_, REFRESH, LAUNCH, "2026-11-30", "2026-12-31").json()["from_plan_id"]
    r = client.post(f"/api/plans/{plan}/allocations", headers=as_(GRACE), json={
        "person_id": "RS-0025", "hours_per_week": 20, "from_date": "2026-11-30", "to_date": "2026-12-31",
        "note": "Covering Will Hastings (staffing request)", "covers_person_id": WILL_})
    assert r.status_code == 200, r.text
    s = schedule(client, REFRESH)
    assert "B-06" not in waiting(s) and s["launch_forecast"] == "2027-02-26"


def test_only_their_own_manager_moves_someone(client):
    assert move(client, WILL_, REFRESH, LAUNCH, "2026-11-30", "2026-12-31", who=PM).status_code == 403
    assert move(client, WILL_, REFRESH, LAUNCH, "2026-11-30", "2026-12-31", who=SEARCH_MGR).status_code == 403
    assert schedule(client, REFRESH)["launch_forecast"] == "2027-02-26"


def test_a_move_is_refused_with_a_reason(client):
    assert move(client, WILL_, REFRESH, REFRESH, "2026-11-30", "2026-12-31").status_code == 422
    assert move(client, WILL_, REFRESH, LAUNCH, "2026-11-16", "2026-12-31").status_code == 422     # the past stays
    r = move(client, WILL_, REFRESH, LAUNCH, "2027-02-01", "2027-02-05")                             # no hours then
    assert r.status_code == 422 and "has no hours" in r.json()["detail"]
    assert move(client, "RS-9999", REFRESH, LAUNCH, "2026-11-30", "2026-12-31").status_code == 404
    # A team with no plan on the project asked for: the program manager requests one first.
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    olivia = next(a["person_id"] for a in ws["allocations"] if a["project_id"] == LAUNCH and a["person_id"]
                  and next(m for t in ws["teams"] for m in t["members"] if m["id"] == a["person_id"])["name"] == "Olivia Grant")
    r = move(client, olivia, LAUNCH, REFRESH, "2026-11-30", "2026-12-04", who=SEC_MGR)
    assert r.status_code == 409 and "no plan on Search refresh" in r.json()["detail"]



# -- a project built in the app ripples too (20 Nov 2026: "if I keep adding projects, does it work?") ----
YUSUF = "RS-0025"


def build_project(client) -> tuple[str, dict]:
    """A small project as the builder sends it: Experience builds a checkout panel
    (7 Dec - 22 Jan), Q&A tests it (25 Jan - 12 Feb), go-live 26 Feb. Each team is asked
    for a plan; Grace staffs Yusuf Kaya 20 h a week on the build; Maya accepts it."""
    pm_person = next(p["person_id"] for p in client.get("/api/personas").json() if p["user_id"] == PM)
    proj = {"name": "Checkout refresh", "start": "2026-12-07", "target": "2027-02-26", "team_ids": ["TM-07", "TM-08"],
            "phases": [{"key": "p1", "name": "Build", "start": "2026-12-07", "end": "2027-01-22"},
                       {"key": "p2", "name": "Test", "start": "2027-01-25", "end": "2027-02-26"}],
            "milestones": [{"key": "NEW-LIVE", "name": "Checkout refresh live", "phase": "p2", "date": "2027-02-26",
                            "signer_person_ids": [pm_person]}],
            "deliverables": [{"key": "a", "name": "Checkout panel built", "owner_team_id": "TM-07", "phase": "p1",
                              "start": "2026-12-07", "end": "2027-01-22"},
                             {"key": "b", "name": "Checkout tested", "owner_team_id": "TM-08", "phase": "p2",
                              "start": "2027-01-25", "end": "2027-02-12", "feeds": ["NEW-LIVE"]}],
            "dependencies": [{"upstream": "a", "downstream": "b"}]}
    r = client.post("/api/projects", json=proj, headers=as_(PM))
    assert r.status_code == 200, r.text
    pid = r.json()["project_id"]
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    plan = next(p["plan_id"] for p in ws["plans"] if p["project_id"] == pid and p["team_id"] == "TM-07")
    r = client.post(f"/api/plans/{plan}/allocations", headers=as_(GRACE), json={
        "person_id": YUSUF, "hours_per_week": 20, "from_date": "2026-12-07", "to_date": "2027-01-22"})
    assert r.status_code == 200, r.text
    plan = r.json()["plan_id"]
    assert client.post(f"/api/plans/{plan}/submit", headers=as_(GRACE), json={}).status_code == 200
    r = client.post(f"/api/plans/{plan}/accept", headers=as_(PM), json={})
    assert r.status_code == 200, r.text
    return pid, client.get("/api/workspace", headers=as_(PM)).json()


def test_accepting_a_plan_on_a_new_project_writes_its_work_breakdown(client):
    pid, ws = build_project(client)
    built = {c["id"] for c in ws["project_data"][pid]["commitments"]}
    mine = [a for a in ws["assignments"] if a["resource_id"] == YUSUF and a["commitment_id"] in built]
    assert len(mine) == 1 and mine[0]["effective_from"] == "2026-12-07" and mine[0]["effective_to"] == "2027-01-22"
    s = schedule(client, pid)
    assert s["absences"] == [] and s["launch_forecast"] == "2027-02-26"


def test_a_move_off_a_new_project_ripples_through_it(client):
    """Grace moves Yusuf from the new project to the launch, 7 - 31 Dec: his 72 h on the
    build wait for him (18 working days x 4 h), so the build, the test and go-live move."""
    pid, _ = build_project(client)
    r = move(client, YUSUF, pid, LAUNCH, "2026-12-07", "2026-12-31")
    assert r.status_code == 200, r.text
    s = schedule(client, pid)
    assert waiting(s) and list(waiting(s).values())[0] == ("moved off", 72.0)
    assert s["launch_forecast"] > "2027-02-26"
    assert [m["project_id"] for m in r.json()["forecast_moves"]] == [pid]


def test_a_move_onto_a_new_project_ripples_through_the_one_left(client):
    """And the other way: Will moves from the launch to the new project, 23 Nov - 4 Dec;
    the launch slips, the new project (which gains him) does not."""
    pid, _ = build_project(client)
    plan = client.post(f"/api/projects/{pid}/plans", headers=as_(PM), json={"team_id": "TM-07"}).json()["plan_id"]
    assert plan
    r = move(client, WILL_, LAUNCH, pid, "2026-11-23", "2026-12-04")
    assert r.status_code == 200, r.text
    assert schedule(client)["launch_forecast"] == "2027-01-15"
    assert schedule(client, pid)["launch_forecast"] == "2027-02-26"
