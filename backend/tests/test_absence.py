"""Absences move the forecast (19 Nov 2026, decided by Aryan; services/absence.py).

A recorded absence moves the forecast by itself: the absent person's planned hours
on their working days away wait for their return, unless cover is found. Cover is
never automatic: it comes from an allocation that names the absent person's work
(a staffing request a manager approved). The What-if previews an absence before it
is recorded and is never applied. A forecast reported after the absence wins.

The people: Lena Fischer (RS-0012, Content & Digital Assets, managed by Elena
Vasquez USR-021) is on C-08 (23-27 Nov) and C-25.1 (7-24 Dec), half time (4 h a day).
Julia Moreau (RS-0010) and Ivan Petrov (RS-0009) are her teammates, free then; the
team's launch plan is RP-0013. Baseline go-live: Fri 8 Jan 2027.
"""
from __future__ import annotations

from sqlalchemy import func, select

from app import models as m
from conftest import PM, as_

LENA, JULIA, IVAN, ELENA, LAUNCH = "RS-0012", "RS-0010", "RS-0009", "USR-021", "LI-0001"


def schedule(client) -> dict:
    return client.get("/api/workspace", headers=as_(PM)).json()["project_data"][LAUNCH]["schedule"]


def away(client, start, end, fraction=0.0, person=LENA, actor=ELENA):
    return client.post(f"/api/people/{person}/availability", headers=as_(actor),
                       json={"from_date": start, "to_date": end, "fraction": fraction, "reason": "LEAVE"})


def cover(client, person, start, end, hours=20, covers=LENA):
    return client.post("/api/plans/RP-0013/allocations", headers=as_(ELENA),
                       json={"person_id": person, "hours_per_week": hours, "from_date": start, "to_date": end,
                             "note": "Covering Lena Fischer (staffing request)", "covers_person_id": covers})


def waiting(s) -> dict:
    return {a["label"]: (a["waiting_hours"], a["cover_hours"], a["end"]) for a in s["absences"]}


def preview_away(client, start, end, cover_hours=0, fraction=0.0):
    r = client.post(f"/api/projects/{LAUNCH}/scenarios/preview", headers=as_(PM), json={"changes": [
        {"target_type": "person", "target_id": LENA, "field": "away",
         "value": {"from": start, "to": end, "fraction": fraction, "cover_hours": cover_hours}}]})
    assert r.status_code == 200, r.text
    return r.json()["schedule"]


def counts(session) -> dict:
    out = {t.name: session.scalar(select(func.count()).select_from(t)) for t in m.Base.metadata.sorted_tables}
    session.rollback()
    return out


def test_the_baseline_has_no_absence_effect(client):
    s = schedule(client)
    assert s["absences"] == [] and s["launch_forecast"] == s["launch_without_absences"] == "2027-01-08"


def test_a_recorded_absence_moves_go_live_by_itself(client):
    r = away(client, "2026-11-23", "2027-02-12")
    assert r.status_code == 200, r.text
    s = schedule(client)
    # C-08: four working days (Thanksgiving is not one) x 4 h; C-25.1: fourteen x 4 h.
    assert waiting(s) == {"C-08": (16.0, 0.0, "2027-02-18"), "C-25.1": (56.0, 0.0, "2027-03-04")}
    assert (s["launch_without_absences"], s["launch_forecast"]) == ("2027-01-08", "2027-03-17")
    note = next(n for n in client.get("/api/notifications", headers=as_(PM)).json() if "Lena" in n["title"])
    assert note["title"] == "Lena Fischer is away: go-live moves to Mar 17"
    assert note["detail"] == ("Leave Nov 23 – Feb 12: 72 h planned on C-08 and C-25.1 wait for Lena, with no cover; "
                              "5 deliverables move, go-live Jan 8 → Mar 17")


def test_cover_brings_the_forecast_back_by_what_it_covers(client):
    assert away(client, "2026-11-23", "2027-02-12").status_code == 200
    assert cover(client, JULIA, "2026-12-07", "2026-12-24").status_code == 200      # all of C-25.1's 56 h
    s = schedule(client)
    assert waiting(s) == {"C-08": (16.0, 0.0, "2027-02-18")}     # C-25.1 still waits on C-08
    assert s["launch_forecast"] == "2027-03-17"
    assert cover(client, IVAN, "2026-11-23", "2026-11-27").status_code == 200       # C-08's 16 h too
    s = schedule(client)
    assert s["absences"] == [] and s["launch_forecast"] == "2027-01-08"


def test_partial_cover_shrinks_the_wait_in_proportion(client):
    assert away(client, "2026-12-07", "2026-12-24").status_code == 200              # all of C-25.1, back 28 Dec
    s = schedule(client)
    assert waiting(s) == {"C-25.1": (56.0, 0.0, "2027-01-15")}     # 14 working days from 28 Dec
    assert s["launch_forecast"] == "2027-01-22"
    assert cover(client, JULIA, "2026-12-07", "2026-12-17").status_code == 200      # 9 days x 4 h = 36 h of 56
    s = schedule(client)
    assert waiting(s) == {"C-25.1": (20.0, 36.0, "2027-01-04")}    # 20 h left: 5 working days
    assert s["launch_forecast"] == "2027-01-11"


def test_partly_away_loses_only_what_no_longer_fits(client):
    """19 Nov 2026 (one rule for every shortfall): Lena is planned half time (4 h a day)
    on C-25.1. At half availability (4 h a day) her work still fits and nothing waits; at
    a quarter (2 h a day) 2 h a day do not fit: 14 working days x 2 h = 28 h wait."""
    assert away(client, "2026-12-07", "2026-12-24", fraction=0.5).status_code == 200
    assert "C-25.1" not in waiting(schedule(client))
    r = client.post(f"/api/people/{LENA}/availability", headers=as_(ELENA),
                    json={"from_date": "2026-12-28", "to_date": "2026-12-31", "fraction": 0.25, "reason": "LEAVE"})
    assert r.status_code == 200 and "C-25.1" not in waiting(schedule(client))   # after her window: nothing


def test_a_quarter_available_loses_the_hours_that_do_not_fit(client):
    assert away(client, "2026-12-07", "2026-12-24", fraction=0.25).status_code == 200
    assert waiting(schedule(client))["C-25.1"][:2] == (28.0, 0.0)


def test_an_absence_outside_her_work_moves_nothing(client):
    assert away(client, "2027-01-11", "2027-01-22").status_code == 200
    s = schedule(client)
    assert s["absences"] == [] and s["launch_forecast"] == "2027-01-08"


def test_a_forecast_reported_after_the_absence_wins(client):
    assert away(client, "2026-12-07", "2026-12-24").status_code == 200
    assert schedule(client)["launch_forecast"] == "2027-01-22"
    r = client.post("/api/deliverables/CMT-0035/checkins", headers=as_(ELENA), json={
        "done": 0, "total": 10, "forecast_end": "2026-12-24", "reason": "ON_PLAN",
        "note": "Covered inside the team", "based_on_update_id": None})
    assert r.status_code == 200, r.text
    s = schedule(client)
    assert s["absences"] == [] and s["launch_forecast"] == "2027-01-08"


def test_a_what_if_absence_previews_the_same_and_writes_nothing(client, session):
    before = counts(session)
    s = preview_away(client, "2026-11-23", "2027-02-12")
    assert (s["launch_before"], s["launch_after"]) == ("2027-01-08", "2027-03-17")
    assert {a["label"] for a in s["affected"] if a["away"]} == {"C-08", "C-25.1"}
    assert preview_away(client, "2026-11-23", "2027-02-12", cover_hours=40)["launch_after"] == "2027-03-03"
    assert counts(session) == before
    assert schedule(client)["launch_forecast"] == "2027-01-08"


def test_a_what_if_absence_is_never_applied(client):
    sc = client.post(f"/api/projects/{LAUNCH}/scenarios", headers=as_(PM), json={"question": "Lena away?", "changes": [
        {"target_type": "person", "target_id": LENA, "field": "away", "value": {"from": "2026-12-07", "to": "2026-12-24"}}]})
    assert sc.status_code == 200, sc.text
    r = client.post(f"/api/scenarios/{sc.json()['scenario_id']}/apply", json={}, headers=as_(PM))
    assert r.status_code == 409 and "preview only" in r.json()["detail"]


def test_bad_what_if_absences_are_refused(client):
    for value in ({"from": "2026-12-24", "to": "2026-12-07"}, {"from": "2026-12-07", "to": "2026-12-24", "fraction": 1},
                  {"from": "2026-12-07", "to": "2026-12-24", "cover_hours": -1}, {"from": "soon", "to": "2026-12-24"}):
        r = client.post(f"/api/projects/{LAUNCH}/scenarios/preview", headers=as_(PM), json={"changes": [
            {"target_type": "person", "target_id": LENA, "field": "away", "value": value}]})
        assert r.status_code == 422, (value, r.status_code)
    r = client.post(f"/api/projects/{LAUNCH}/scenarios/preview", headers=as_(PM), json={"changes": [
        {"target_type": "person", "target_id": "RS-9999", "field": "away", "value": {"from": "2026-12-07", "to": "2026-12-24"}}]})
    assert r.status_code == 404


def test_nobody_covers_their_own_work(client):
    r = cover(client, LENA, "2027-01-11", "2027-01-15", covers=LENA)
    assert r.status_code == 422 and "own work" in r.json()["detail"]


def test_an_overlapping_what_if_counts_each_day_once(client):
    assert away(client, "2026-12-07", "2026-12-11").status_code == 200              # 20 h recorded
    s = preview_away(client, "2026-12-07", "2026-12-24")                             # 56 h in all, not 76
    lena = [x for a in s["affected"] for x in a["away"] if x["person_id"] == LENA]
    assert lena and lena[0]["lost_hours"] == 56.0


def test_delivered_work_is_not_moved(client, session):
    """C-04 is delivered; an absence in its October window reopens nothing (D09)."""
    from app.services.data import Data
    d = Data(session)
    mgr = d.team_managers(d.persons["RS-0008"].team_id)[0]
    session.rollback()
    assert away(client, "2026-10-19", "2026-10-23", person="RS-0008", actor=mgr).status_code == 200
    s = schedule(client)
    assert "C-04" not in waiting(s) and s["launch_forecast"] == "2027-01-08"


# -- every person, every kind of absence, every level of cover (19 Nov 2026) ----------------
def _people_with_open_work(session):
    from app.services.data import Data
    from app.services import absence as A
    d = Data(session)
    out = sorted({a.person_id for a in d.assignments if d.deliverables[a.deliverable_id].project_id == LAUNCH
                  and d.deliverables[a.deliverable_id].lifecycle not in A.FIXED})
    session.rollback()
    return out


def test_every_person_with_open_work_is_swept(session):
    assert len(_people_with_open_work(session)) == 32


def test_any_absence_obeys_the_rules_for_every_person(session):
    """For each of the 32 people with open assigned work on the launch: away for all of
    it, its first week, one day, and two weeks after it ends; fully and a quarter away; with
    no cover, a quarter, half, all and more than all of the lost hours covered. Go-live
    never comes earlier than without the absence, more cover never makes it later, full
    cover restores it exactly, a quarter away never loses more than a quarter of the
    hours, and an absence outside the person's work changes nothing."""
    import datetime as dt
    from types import SimpleNamespace as NS
    from app.services.data import Data
    from app.services import absence as A, schedule as Sch
    d = Data(session)
    base = Sch.simulate(d, LAUNCH)["launch_before"]
    broken = []
    for pid in _people_with_open_work(session):
        mine = [a for a in d.assignments if a.person_id == pid and d.deliverables[a.deliverable_id].project_id == LAUNCH
                and d.deliverables[a.deliverable_id].lifecycle not in A.FIXED]
        lo, hi = min(a.from_date for a in mine), max(a.to_date for a in mine)
        for name, (f, t) in {"all": (lo, hi), "first week": (lo, lo + dt.timedelta(days=4)), "one day": (lo, lo),
                             "outside": (hi + dt.timedelta(days=60), hi + dt.timedelta(days=70))}.items():
            rows = lambda share: [NS(person_id=pid, from_date=f, to_date=t, fraction=share)]
            lost = lambda share: sum(x["lost_hours"] for v in A.effects(d, LAUNCH, rows(share)).values()
                                     for x in v["people"] if x["person_id"] == pid)
            full, quarter = lost(0.0), lost(0.75)
            # A quarter away leaves 6 of 8 h a day: only planned hours above that wait.
            if quarter > full / 4 + 0.01 or quarter < -0.01:
                broken.append((pid, name, "a quarter away lost more than a quarter", full, quarter))
            if name == "outside" and full:
                broken.append((pid, name, "hours lost outside their work", full))
            previous = None
            for cover in (0, full / 4, full / 2, full, full + 100):
                after = Sch.simulate(d, LAUNCH, away=(rows(0.0), {pid: cover} if cover else None))["launch_after"]
                if after < base:
                    broken.append((pid, name, cover, "go-live earlier", after))
                if previous and after > previous:
                    broken.append((pid, name, cover, "more cover, later go-live", previous, after))
                if cover >= full and after != base:
                    broken.append((pid, name, cover, "full cover did not restore", after))
                previous = after
    session.rollback()
    assert broken == []
