"""Time-off requests on the service (1 Dec 2026, decided by Aryan; services/timeoff.py).

A request for time away is a fact of the service: an engineer (no login, D05) may
send one for themselves only; the program manager sees every request, a team
manager their teams', anyone else their own; only the person's own team manager
decides (D06). Approving records the time off through intake.add_availability,
so the forecast moves exactly as when the manager enters it by hand.

The demo's waiting request (seeds/time_off_requests.json, W13 sponsor review):
Anika Rao (RS-0027, Experience TM-07, managed by Grace Kim USR-017) asks for PTO
Mon 7 – Fri 18 Dec. She has 80 h planned on C-25.5 in those weeks; approving it
moves go-live from Fri 8 Jan to Mon 18 Jan 2027.
"""
from __future__ import annotations

from sqlalchemy import select

from app import models as m
from conftest import EXP_MGR, PM, as_

ANIKA, LENA, CARLA, ELENA, LAUNCH = "RS-0027", "RS-0012", "RS-0029", "USR-021", "LI-0001"


def requests(client, who):
    r = client.get("/api/time-off", headers=as_(who))
    assert r.status_code == 200, r.text
    return r.json()


def decide(client, who, rid="TOR-0001", decision="APPROVED"):
    return client.post(f"/api/time-off/{rid}/decide", headers=as_(who), json={"decision": decision})


def ask(client, who, person, start, end, reason="PTO", note=None):
    return client.post("/api/time-off", headers=as_(who),
                       json={"person_id": person, "from_date": start, "to_date": end, "reason": reason, "note": note})


def golive(client) -> str:
    return client.get("/api/workspace", headers=as_(PM)).json()["project_data"][LAUNCH]["schedule"]["launch_forecast"]


def test_the_demo_starts_with_anikas_request_waiting(client):
    (r,) = requests(client, EXP_MGR)
    assert (r["request_id"], r["person_name"], r["state"], r["from_date"], r["to_date"], r["reason"]) == \
        ("TOR-0001", "Anika Rao", "PENDING", "2026-12-07", "2026-12-18", "PTO")
    assert golive(client) == "2027-01-08"


def test_who_sees_which_requests(client):
    assert [r["request_id"] for r in requests(client, PM)] == ["TOR-0001"]          # the program manager: all
    assert [r["request_id"] for r in requests(client, ANIKA)] == ["TOR-0001"]       # the engineer: their own
    assert requests(client, LENA) == []                                              # another engineer: none
    assert requests(client, ELENA) == []                                             # another team's manager: none


def test_approving_records_the_time_off_and_moves_go_live(client, session):
    r = decide(client, EXP_MGR)
    assert r.status_code == 200, r.text
    out = r.json()
    assert (out["state"], out["decided_by"]) == ("APPROVED", "Grace Kim")
    av = session.get(m.Availability, out["availability_id"])
    assert (av.person_id, str(av.from_date), str(av.to_date), av.fraction, av.reason) == \
        (ANIKA, "2026-12-07", "2026-12-18", 0.0, "PTO")
    assert golive(client) == "2027-01-18"
    titles = [n["title"] for n in client.get("/api/workspace", headers=as_(PM)).json()["notifications"]]
    assert "Anika Rao is away: go-live moves to Jan 18" in titles
    logged = session.scalars(select(m.ChangeLog).where(m.ChangeLog.table_name == "time_off_requests")).all()
    assert [(x.field, x.new_value, x.changed_by) for x in logged] == [("state", "APPROVED", EXP_MGR)]


def test_denying_records_nothing(client, session):
    out = decide(client, EXP_MGR, decision="DENIED").json()
    assert (out["state"], out["availability_id"]) == ("DENIED", None)
    assert not [a for a in session.scalars(select(m.Availability)) if a.person_id == ANIKA]
    assert golive(client) == "2027-01-08"


def test_only_the_persons_own_manager_decides_once(client):
    assert decide(client, ELENA).status_code == 403          # another team's manager
    assert decide(client, PM).status_code == 403             # the program manager asks, the team manager decides
    assert decide(client, ANIKA).status_code == 403          # an engineer has no right to decide (no login)
    assert decide(client, EXP_MGR).status_code == 200
    again = decide(client, EXP_MGR, decision="DENIED")
    assert again.status_code == 409 and "already approved" in again.json()["detail"]
    assert decide(client, EXP_MGR, rid="TOR-9999").status_code == 404


def test_an_engineer_asks_for_themselves_only(client):
    r = ask(client, LENA, LENA, "2026-12-21", "2026-12-23", note="Moving house")
    assert r.status_code == 200, r.text
    assert (r.json()["state"], r.json()["team_id"], r.json()["note"]) == ("PENDING", "TM-03", "Moving house")
    assert ask(client, LENA, ANIKA, "2026-12-21", "2026-12-23").status_code == 403
    assert [x["person_name"] for x in requests(client, ELENA)] == ["Lena Fischer"]   # her manager sees it
    assert [x["person_name"] for x in requests(client, EXP_MGR)] == ["Anika Rao"]    # Grace does not


def test_a_manager_may_ask_for_their_own_people(client):
    assert ask(client, EXP_MGR, CARLA, "2026-12-28", "2026-12-30", reason="TRAINING").status_code == 200
    assert ask(client, ELENA, CARLA, "2027-01-04", "2027-01-05").status_code == 403


def test_bad_and_overlapping_requests_are_refused(client):
    assert ask(client, ANIKA, ANIKA, "2026-12-10", "2026-12-08").status_code == 422          # end before start
    assert client.post("/api/time-off", headers=as_(ANIKA), json={
        "person_id": ANIKA, "from_date": "2026-12-21", "to_date": "2026-12-22", "reason": "ONBOARDING"}).status_code == 422
    clash = ask(client, ANIKA, ANIKA, "2026-12-14", "2026-12-21")
    assert clash.status_code == 409 and "still waiting" in clash.json()["detail"]             # overlaps TOR-0001
    decide(client, EXP_MGR)
    taken = ask(client, ANIKA, ANIKA, "2026-12-17", "2026-12-22")
    assert taken.status_code == 409 and "already has pto" in taken.json()["detail"]          # overlaps the approved PTO
    assert client.get("/api/time-off").status_code == 401                                    # no persona
    assert client.get("/api/time-off", headers=as_("RS-9999")).status_code == 403            # unknown person
