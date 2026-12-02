"""Staffing requests on the service (1 Dec 2026, decided by Aryan; services/staffing_requests.py).

The program manager's "Request person" (the Assistant's cover) is a fact of the
service: only the program manager sends one; the program manager sees every
request and a team manager those for their teams' people; only the asked person's
own team manager decides (D06). Approving books one cover allocation per week on
the person's team plan, naming whose work it covers, so the forecast comes back by
the hours covered (services/absence.py).

The demo's case: Anika Rao (RS-0027, Experience) is on PTO Mon 7 - Fri 18 Dec
(the seeded request TOR-0001, approved by Grace Kim USR-017), so go-live moves from
Fri 8 Jan to Mon 18 Jan 2027. Yusuf Kaya (RS-0025, same team) covers her 80 h.
"""
from __future__ import annotations

from sqlalchemy import select

from app import models as m
from conftest import EXP_MGR, PM, as_

ANIKA, YUSUF, IVAN, ELENA, LAUNCH = "RS-0027", "RS-0025", "RS-0009", "USR-021", "LI-0001"
WEEKS = [{"from_date": "2026-12-07", "to_date": "2026-12-11", "hours": 40},
         {"from_date": "2026-12-14", "to_date": "2026-12-18", "hours": 40}]


def golive(client) -> str:
    return client.get("/api/workspace", headers=as_(PM)).json()["project_data"][LAUNCH]["schedule"]["launch_forecast"]


def anika_away(client):
    r = client.post("/api/time-off/TOR-0001/decide", headers=as_(EXP_MGR), json={"decision": "APPROVED"})
    assert r.status_code == 200, r.text


def send(client, who=PM, person=YUSUF, weeks=WEEKS, covers=ANIKA):
    return client.post("/api/staffing-requests", headers=as_(who), json={
        "project_id": LAUNCH, "person_id": person, "covers_person_id": covers, "reason": "away", "weeks": weeks})


def decide(client, who, rid="STF-0001", decision="APPROVED"):
    return client.post(f"/api/staffing-requests/{rid}/decide", headers=as_(who), json={"decision": decision})


def test_the_demo_starts_with_no_staffing_request(client):
    assert client.get("/api/staffing-requests", headers=as_(PM)).json() == []


def test_cover_requested_and_approved_brings_go_live_back(client, session):
    anika_away(client)
    assert golive(client) == "2027-01-18"
    r = send(client)
    assert r.status_code == 200, r.text
    out = r.json()
    assert (out["request_id"], out["person_name"], out["covers_name"], out["hours"], out["state"], out["requested_by"]) == \
        ("STF-0001", "Yusuf Kaya", "Anika Rao", 80, "PENDING", "Maya Thompson")
    assert (out["from_date"], out["to_date"]) == ("2026-12-07", "2026-12-18")
    assert golive(client) == "2027-01-18"                     # asked is not covered
    d = decide(client, EXP_MGR)
    assert d.status_code == 200, d.text
    assert (d.json()["state"], d.json()["decided_by"], len(d.json()["allocation_ids"])) == ("APPROVED", "Grace Kim", 2)
    rows = [session.get(m.Allocation, a) for a in d.json()["allocation_ids"]]
    # Cover is linked to the covered person's work (the allocation's assignment_ids, plans.save_allocation).
    assert [(a.person_id, str(a.from_date), str(a.to_date), a.hours_per_week) for a in rows] == [
        (YUSUF, "2026-12-07", "2026-12-11", 40.0), (YUSUF, "2026-12-14", "2026-12-18", 40.0)]
    anikas = {x.assignment_id for x in session.scalars(select(m.Assignment)) if x.person_id == ANIKA}
    assert all(a.assignment_ids and set(a.assignment_ids) <= anikas for a in rows)
    assert golive(client) == "2027-01-08"
    logged = session.scalars(select(m.ChangeLog).where(m.ChangeLog.table_name == "staffing_requests")).all()
    assert [(x.field, x.changed_by) for x in logged] == [(None, PM), ("state", EXP_MGR)]


def test_denying_books_nothing(client):
    anika_away(client)
    send(client)
    d = decide(client, EXP_MGR, decision="DENIED")
    assert (d.json()["state"], d.json()["allocation_ids"]) == ("DENIED", [])
    assert golive(client) == "2027-01-18"


def test_who_sends_sees_and_decides(client):
    anika_away(client)
    refused = send(client, who=EXP_MGR)
    assert refused.status_code == 403 and "Only the program manager" in refused.json()["detail"]
    assert send(client).status_code == 200
    assert [r["request_id"] for r in client.get("/api/staffing-requests", headers=as_(PM)).json()] == ["STF-0001"]
    assert [r["request_id"] for r in client.get("/api/staffing-requests", headers=as_(EXP_MGR)).json()] == ["STF-0001"]
    assert client.get("/api/staffing-requests", headers=as_(ELENA)).json() == []   # not her team's person
    assert decide(client, ELENA).status_code == 403
    assert decide(client, PM).status_code == 403                                   # the PM asks, the manager decides
    assert decide(client, EXP_MGR).status_code == 200
    again = decide(client, EXP_MGR, decision="DENIED")
    assert again.status_code == 409 and "already approved" in again.json()["detail"]
    assert decide(client, EXP_MGR, rid="STF-9999").status_code == 404


def test_another_teams_person_goes_to_their_own_manager(client):
    anika_away(client)
    assert send(client, person=IVAN).status_code == 200             # Ivan Petrov, Content & Digital Assets
    assert [r["person_name"] for r in client.get("/api/staffing-requests", headers=as_(ELENA)).json()] == ["Ivan Petrov"]
    assert client.get("/api/staffing-requests", headers=as_(EXP_MGR)).json() == []
    assert decide(client, EXP_MGR).status_code == 403
    assert decide(client, ELENA).status_code == 200


def test_bad_and_duplicate_requests_are_refused(client):
    assert send(client, weeks=[]).status_code == 422
    assert send(client, weeks=[{"from_date": "2026-12-11", "to_date": "2026-12-07", "hours": 8}]).status_code == 422
    assert send(client, weeks=[{"from_date": "2026-12-07", "to_date": "2026-12-11", "hours": 0}]).status_code == 422
    assert send(client, weeks=WEEKS + [{"from_date": "2026-12-10", "to_date": "2026-12-12", "hours": 8}]).status_code == 422
    assert send(client, covers=YUSUF).status_code == 422                  # nobody covers their own work
    assert send(client, person="RS-9999").status_code == 404
    assert send(client).status_code == 200
    dup = send(client, weeks=[{"from_date": "2026-12-14", "to_date": "2026-12-18", "hours": 8}])
    assert dup.status_code == 409 and "still waiting" in dup.json()["detail"]
