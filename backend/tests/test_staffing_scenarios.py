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

from conftest import PM, as_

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
    assert refresh["absences"] == [] and refresh["launch_forecast"] == refresh["launch_without_absences"]


def test_double_booked_both_projects_share_the_slip(client):
    """Will goes from 20 to 40 h a week on the refresh while half time on C-21: 60 h
    booked against 40, so the launch keeps 20/60 of his 8 h a day (2.67 h) of the 4 h
    planned: 1.33 h a day wait, on the 9 working days 23 Nov - 4 Dec (Thanksgiving off)."""
    b06 = allocation(client, WILL, REFRESH)
    r = client.put(f"/api/allocations/{b06['allocation_id']}", headers=as_(EXP_MGR), json={
        "person_id": WILL, "hours_per_week": 40, "from_date": b06["from"], "to_date": b06["to"]})
    assert r.status_code == 200, r.text
    reason, hours = waiting(schedule(client))["C-21"]
    assert reason == "double-booked" and abs(hours - 12.0) < 0.01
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
