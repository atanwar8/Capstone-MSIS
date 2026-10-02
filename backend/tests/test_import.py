"""h53 (30 Sep 2026): importing people and teams from a file (D11; W5 14:51-17:01).

Each import is the file version of an existing form with the same right and the
same checks; every row is checked first and nothing is added unless every row
passes."""
from sqlalchemy import func, select

from app import models as m
from conftest import PM, SEARCH_MGR, as_

PEOPLE = "/api/teams/TM-06/people/import"
TEAMS = "/api/teams/import"


def _count(session, model):
    return session.scalar(select(func.count()).select_from(model))


def test_people_file_is_checked_row_by_row_before_anything_is_added(client, session):
    rows = [
        {"name": "Lena Ortiz", "title": "Search Analyst", "level": "senior", "weekly_hours": "32"},
        {"name": "", "level": "Mid"},
        {"name": "Lena Ortiz", "level": "Mid"},
        {"name": "Owen Park", "level": "Principal"},
        {"name": "Ivy Chen", "level": "Junior", "weekly_hours": "45"},
    ]
    before = _count(session, m.Person)
    out = client.post(PEOPLE, json={"rows": rows}, headers=as_(SEARCH_MGR)).json()
    assert out["ready"] is False and out["added"] == 0
    assert [r["line"] for r in out["rows"]] == [2, 3, 4, 5, 6]            # file lines, after the header
    assert out["rows"][0]["problems"] == [] and out["rows"][0]["level"] == "SENIOR" and out["rows"][0]["weekly_hours"] == 32
    assert out["rows"][1]["problems"] == ["the name is missing"]
    assert out["rows"][2]["problems"] == ["Lena Ortiz appears twice in the file"]
    assert out["rows"][3]["problems"] == ["the level is Junior, Mid, Senior or Lead"]
    assert out["rows"][4]["problems"] == ["weekly hours are more than 0 and at most 40"]
    r = client.post(PEOPLE, json={"rows": rows, "apply": True}, headers=as_(SEARCH_MGR))
    assert r.status_code == 422 and "nothing was added" in r.json()["detail"]
    assert _count(session, m.Person) == before


def test_a_clean_people_file_adds_everyone_through_the_form_rules(client, session):
    rows = [{"name": "Lena Ortiz", "title": "Search Analyst", "level": "Senior", "weekly_hours": "32"},
            {"name": "Ivy Chen", "level": "junior"}]
    before, log_before = _count(session, m.Person), _count(session, m.ChangeLog)
    out = client.post(PEOPLE, json={"rows": rows, "apply": True}, headers=as_(SEARCH_MGR)).json()
    assert out["ready"] is True and out["added"] == 2
    assert _count(session, m.Person) == before + 2
    assert _count(session, m.ChangeLog) >= log_before + 2                 # one logged change per person, as the form
    ivy = session.scalars(select(m.Person).where(m.Person.name == "Ivy Chen")).one()
    assert ivy.team_id == "TM-06" and ivy.level == "JUNIOR" and ivy.base_capacity_fraction == 1.0 and not ivy.has_login
    again = client.post(PEOPLE, json={"rows": rows}, headers=as_(SEARCH_MGR)).json()
    assert again["rows"][0]["problems"] == ["Lena Ortiz is already in Search"]


def test_only_the_teams_own_manager_imports_its_people(client):
    rows = [{"name": "Lena Ortiz", "level": "Mid"}]
    assert client.post(PEOPLE, json={"rows": rows}, headers=as_(PM)).status_code == 403
    assert client.post("/api/teams/TM-01/people/import", json={"rows": rows}, headers=as_(SEARCH_MGR)).status_code == 403


def test_teams_file_needs_a_manager_who_can_log_in_and_only_the_pm_imports_it(client, session):
    rows = [
        {"name": "Localization", "type": "Delivery", "working_week": "Monday to Friday", "manager": "Rahul Menon"},
        {"name": "Search", "manager": "Rahul Menon"},
        {"name": "Accessibility", "type": "Review", "manager": "Nobody Here"},
    ]
    assert client.post(TEAMS, json={"rows": rows}, headers=as_(SEARCH_MGR)).status_code == 403
    out = client.post(TEAMS, json={"rows": rows}, headers=as_(PM)).json()
    assert out["ready"] is False
    assert out["rows"][0]["problems"] == [] and out["rows"][0]["manager_person_id"]
    assert out["rows"][1]["problems"] == ["a team called Search already exists"]
    assert out["rows"][2]["problems"] == ["the type is Delivery or Sign-off", "no one called Nobody Here can log in to manage a team"]
    before = _count(session, m.Team)
    out = client.post(TEAMS, json={"rows": rows[:1], "apply": True}, headers=as_(PM)).json()
    assert out["added"] == 1 and _count(session, m.Team) == before + 1


def test_an_empty_or_oversized_file_is_refused(client):
    assert client.post(PEOPLE, json={"rows": []}, headers=as_(SEARCH_MGR)).status_code == 422
    big = [{"name": f"Person {i}", "level": "Mid"} for i in range(201)]
    assert client.post(PEOPLE, json={"rows": big}, headers=as_(SEARCH_MGR)).status_code == 422
