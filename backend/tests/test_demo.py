"""The PHP security patch demo, every combination, against the real API (19 Nov 2026).

The product owner asked for a demo that cannot break, whatever the presenters
do: other teams, a fifth team, other dates, other people away, the demo run
twice, a reset between runs. Each test below runs the same calls the screens
make (D11 project intake, D01/D02 availability and capacity, D07 scenarios,
D12 notifications, D06 rights, and the manual reset of services/demo.py).

  1. the fixtures: the workspace the browser boots from is today's API output,
     so the builder payloads below were made in the browser's connected mode;
  2. every builder combination (tests/fixtures/builder_payloads.json, written
     by ripple-ui/tests/demo.test.mjs from model.js createProject and
     projectPayload) is created by the service and opens on its target;
  3. the demo end to end, as scripted and in its variations;
  4. each team's manager records time away for their own people, and nobody
     else's;
  5. a what-if on every open deliverable of the launch answers and writes
     nothing, on fifteen dates each (weekends, a holiday, before the start, far
     out, random days), with the checkpoints kept in their planned order;
  6. the manual reset (python -m app.cli reset-demo) restores every table
     exactly, is idempotent, repeats IDs and tells browsers to forget their
     requests; the live site has no way to reset (no button, no endpoint).
"""
from __future__ import annotations

import json
import os
import pathlib

import pytest
from sqlalchemy import func, select

from app import models as m
from app.services.data import Data
from conftest import EXP_MGR, LEADER, PM, QA_MGR, SEARCH_MGR, SEC_MGR, as_

FIX = pathlib.Path(__file__).parent / "fixtures"
PAYLOADS = json.loads((FIX / "builder_payloads.json").read_text())
_WS_PATH = FIX / "workspace_baseline.json"
_WS = json.loads(_WS_PATH.read_text()) if _WS_PATH.exists() else None
OPEN_LAUNCH_WORK = sorted(
    (c["label"], c["id"]) for c in (_WS["project_data"]["LI-0001"]["commitments"] if _WS else [])
    if c["state"] not in ("DELIVERED", "CLOSED", "CANCELLED")
)

LAUNCH = "LI-0001"
ZOE, BRUNO, JONAS, XENIA = "RS-0026", "RS-0028", "RS-0036", None
TEAMS = [f"TM-{i:02d}" for i in range(1, 15)]


def counts(session) -> dict:
    out = {t.name: session.scalar(select(func.count()).select_from(t)) for t in m.Base.metadata.sorted_tables}
    # End the read so this session holds no locks: on Postgres the reset's
    # TRUNCATE waits for every open transaction on the tables it empties.
    session.rollback()
    return out


def deliverable(client, label: str, project=LAUNCH) -> dict:
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    return next(c for c in ws["project_data"][project]["commitments"] if c["label"] == label)


def preview(client, deliverable_id: str, date: str, project=LAUNCH) -> dict:
    r = client.post(f"/api/projects/{project}/scenarios/preview", headers=as_(PM),
                    json={"changes": [{"target_type": "deliverable", "target_id": deliverable_id,
                                       "field": "forecast_end", "value": date}]})
    assert r.status_code == 200, r.text
    return r.json()["schedule"]


def away(client, person: str, start: str, end: str, actor: str, fraction=0.0, reason="OTHER"):
    return client.post(f"/api/people/{person}/availability", headers=as_(actor),
                       json={"from_date": start, "to_date": end, "fraction": fraction, "reason": reason})


def reset(db_url) -> int:
    """The manual reset an agent runs on Supabase when asked (19 Nov 2026,
    docs/runbooks/reset-supabase.md): the CLI's reset-demo, here on the test's own
    database. Returns the exit code (0 = two projects back)."""
    from app import config
    from app.cli import main
    old = config.DATABASE_URL
    config.DATABASE_URL = db_url
    try:
        return main(["reset-demo"])
    finally:
        config.DATABASE_URL = old


# -- 1. the fixtures are today's -------------------------------------------------------------
def test_the_workspace_fixture_is_todays_api_output(client):
    """ripple-ui/tests/demo.test.mjs boots model.js from this file, as the browser
    boots from GET /api/workspace; if the API changes, regenerate both fixtures
    (RIPPLE_WRITE_FIXTURES=1 pytest -k fixture, then node tests/demo.test.mjs --write)."""
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    # When the data was seeded differs per seed; the browser only compares it.
    assert ws["meta"].pop("seeded_at")
    if os.environ.get("RIPPLE_WRITE_FIXTURES"):
        _WS_PATH.write_text(json.dumps(ws, sort_keys=True) + "\n")
    assert _WS is not None and json.loads(_WS_PATH.read_text()) == ws


def test_there_are_builder_combinations_to_test():
    assert len(PAYLOADS) >= 60 and PAYLOADS[0]["label"].startswith("PHP security patch")


# -- 2. every builder combination -------------------------------------------------------------
@pytest.mark.parametrize("case", PAYLOADS, ids=[c["label"] for c in PAYLOADS])
def test_every_builder_combination_is_created_on_target(client, case):
    body = case["payload"]
    r = client.post("/api/projects", json=body, headers=as_(PM))
    assert r.status_code == 200, r.text
    out = r.json()
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    s = ws["project_data"][out["project_id"]]["schedule"]
    assert s["error"] is None
    assert s["late"] is False and s["launch_forecast"] == body["target"], s
    # Every participating team is asked for its resource plan (D02).
    assert len(out["plans"]) == len(set(body["team_ids"]))
    # A what-if on the new project's first deliverable answers.
    first = body["deliverables"][0]["key"]
    assert preview(client, out["keys"][f"d:{first}"], body["target"], out["project_id"]) is not None


def test_a_handoff_loop_is_refused_by_the_service(client):
    body = json.loads(json.dumps(PAYLOADS[0]["payload"]))
    d = body["dependencies"][0]
    body["dependencies"].append({"upstream": d["downstream"], "downstream": d["upstream"], "lag_days": 0})
    r = client.post("/api/projects", json=body, headers=as_(PM))
    assert r.status_code in (409, 422) and r.status_code != 500


@pytest.mark.parametrize("actor", [EXP_MGR, QA_MGR, LEADER])
def test_only_the_program_manager_builds_a_project(client, actor):
    assert client.post("/api/projects", json=PAYLOADS[0]["payload"], headers=as_(actor)).status_code == 403


# -- 3. the demo end to end -------------------------------------------------------------------
def run_demo(client, *, who_away=ZOE, share=0.0, payload=None, staff=True) -> dict:
    """The demo as the steps run it; returns what the screens would show."""
    seen = {}
    r = client.post("/api/projects", json=payload or PAYLOADS[0]["payload"], headers=as_(PM))
    assert r.status_code == 200, r.text
    seen["project"] = r.json()["project_id"]
    # Employee asks; the team manager approves, which records the time off.
    assert away(client, BRUNO, "2026-12-07", "2026-12-08", EXP_MGR, reason="PTO").status_code == 200
    # The team manager moves someone onto the patch.
    r = away(client, who_away, "2026-11-23", "2026-12-04", EXP_MGR, fraction=share)
    assert r.status_code == 200, r.text
    seen["conflict_days"] = r.json()["conflict_days"]
    notes = client.get("/api/notifications", headers=as_(PM)).json()
    # 19 Nov 2026 (services/absence.py): the alert says what the absence does to go-live.
    note = next((n for n in notes if " is away" in n["title"] and n["project_id"] == LAUNCH), None)
    seen["note"] = note
    if note:
        assert client.post(f"/api/notifications/{note['id']}/respond", json={"state": "ACKNOWLEDGED"},
                           headers=as_(PM)).status_code == 200
    if staff:
        plan = client.post(f"/api/projects/{LAUNCH}/plans", json={"team_id": "TM-09", "note": "Cover for the patch"},
                           headers=as_(PM))
        assert plan.status_code == 200, plan.text
        mgr = client.get("/api/personas").json()
        amara = next(p["user_id"] for p in mgr if any(r["role"] == "TEAM_MANAGER" and r["team_id"] == "TM-09" for r in p["roles"]))
        alloc = client.post(f"/api/plans/{plan.json()['plan_id']}/allocations", headers=as_(amara),
                            json={"person_id": JONAS, "hours_per_week": 40, "from_date": "2026-11-23", "to_date": "2026-11-27"})
        assert alloc.status_code == 200, alloc.text
    c21 = deliverable(client, "C-21")["id"]
    a, b = preview(client, c21, "2026-12-18"), preview(client, c21, "2026-12-10")
    seen["option_a"], seen["option_b"] = a["launch_after"], b["launch_after"]
    sc = client.post(f"/api/projects/{LAUNCH}/scenarios", headers=as_(PM), json={
        "changes": [{"target_type": "deliverable", "target_id": c21, "field": "forecast_end", "value": "2026-12-10"}],
        "question": "What if C-21 moves to Dec 11?"})
    assert sc.status_code == 200, sc.text
    applied = client.post(f"/api/scenarios/{sc.json()['scenario_id']}/apply", json={}, headers=as_(PM))
    assert applied.status_code == 200, applied.text
    seen["moved"] = len(applied.json()["moved"])
    return seen


def test_the_demo_as_scripted(client, session, db_url):
    before = counts(session)
    seen = run_demo(client)
    # AM-35: Zoe's absence (23 Nov – 4 Dec) holds Thanksgiving, so 9 working days clash, not 10.
    assert seen["conflict_days"] == 9
    # Zoe's 72 h on C-21 (9 working days x 8 h) wait for her, so go-live moves by itself
    # (19 Nov 2026, services/absence.py); the What-if below is then applied and wins.
    assert seen["note"]["title"] == "Zoe Bennett is away: go-live moves to Jan 15"
    assert seen["note"]["detail"] == ("Away Nov 23 – Dec 4: 72 h planned on C-21 wait for Zoe, with no cover; "
                                      "6 deliverables move, go-live Jan 8 → Jan 15")
    # C-21 to 18 Dec: the test exit C-25.5 slips 7 working days across New Year's Day, so the
    # cutover and go-live land on 18 Jan. C-21 to 10 Dec keeps the test exit off 4 Jan, the
    # cutover's first day, so go-live holds (11 Dec would now reach it, across New Year's Day).
    assert (seen["option_a"], seen["option_b"]) == ("2027-01-18", "2027-01-08")
    assert seen["moved"] == 3
    assert reset(db_url) == 0
    session.expire_all()
    assert counts(session) == before


def test_the_demo_runs_twice_with_a_reset_between_and_shows_the_same(client, db_url):
    first = run_demo(client)
    assert reset(db_url) == 0
    second = run_demo(client)
    for k in ("project", "conflict_days", "option_a", "option_b", "moved"):
        assert first[k] == second[k], k


def test_the_demo_with_half_a_week_away(client):
    seen = run_demo(client, share=0.5)
    assert seen["option_a"] == "2027-01-18" and seen["moved"] == 3


def test_the_demo_with_bruno_on_the_patch_instead_of_zoe(client):
    r = client.post("/api/projects", json=PAYLOADS[0]["payload"], headers=as_(PM))
    assert r.status_code == 200
    out = away(client, BRUNO, "2026-11-23", "2026-12-04", EXP_MGR)
    assert out.status_code == 200 and out.json()["conflict_days"] >= 0


FIFTH = [c for c in PAYLOADS if c["label"].startswith("PHP patch with a fifth team")][:4]


@pytest.mark.parametrize("case", FIFTH, ids=[c["label"] for c in FIFTH])
def test_the_demo_with_a_fifth_team_on_the_patch(client, case):
    seen = run_demo(client, payload=case["payload"])
    assert (seen["option_a"], seen["option_b"], seen["moved"]) == ("2027-01-18", "2027-01-08", 3)


def test_the_demo_without_the_staffing_step(client):
    seen = run_demo(client, staff=False)
    assert seen["moved"] == 3


def test_time_off_that_overlaps_an_existing_absence_is_refused_not_broken(client):
    assert away(client, ZOE, "2026-11-23", "2026-12-04", EXP_MGR).status_code == 200
    again = away(client, ZOE, "2026-11-30", "2026-12-01", EXP_MGR, reason="PTO")
    assert again.status_code == 409 and "already has" in again.json()["detail"]


@pytest.mark.parametrize("start,end,fraction,reason", [
    ("2026-12-04", "2026-11-23", 0.0, "OTHER"),     # end before start
    ("2026-11-23", "2026-12-04", 1.5, "OTHER"),     # more than a full week
    ("2026-11-23", "2026-12-04", -0.1, "OTHER"),    # negative share
])
def test_bad_time_off_is_refused_with_a_reason(client, start, end, fraction, reason):
    r = away(client, ZOE, start, end, EXP_MGR, fraction=fraction, reason=reason)
    assert r.status_code == 422 and r.json()["detail"]


def test_an_unknown_reason_is_refused(client):
    assert away(client, ZOE, "2026-11-23", "2026-11-24", EXP_MGR, reason="HOLIDAY").status_code == 422


def test_time_off_for_an_unknown_person_is_not_found(client):
    assert away(client, "RS-9999", "2026-11-23", "2026-11-24", EXP_MGR).status_code == 404


def test_a_single_weekend_day_records_without_a_clash(client):
    r = away(client, ZOE, "2026-11-28", "2026-11-28", EXP_MGR, reason="PTO")
    assert r.status_code == 200 and r.json()["conflict_days"] == 0 and r.json()["notified"] == 0


# -- 4. every team's manager, their own people only --------------------------------------------
def _team_case(session, team_id):
    d = Data(session)
    person = next(p for p in sorted(d.persons.values(), key=lambda p: p.person_id)
                  if p.team_id == team_id and not getattr(p, "is_pool", False) and p.person_id not in d.team_managers(team_id))
    return person.person_id, d.team_managers(team_id)[0]


@pytest.mark.parametrize("team_id", TEAMS)
def test_each_team_manager_records_time_away_for_their_people(client, session, team_id):
    person, manager = _team_case(session, team_id)
    r = away(client, person, "2026-12-28", "2026-12-28", manager, reason="TRAINING")
    assert r.status_code == 200, r.text


@pytest.mark.parametrize("team_id", TEAMS)
def test_another_teams_manager_cannot(client, session, team_id):
    person, manager = _team_case(session, team_id)
    d = Data(session)
    other = next(t for t in TEAMS if t != team_id and manager not in d.team_managers(t) and d.team_managers(t))
    r = away(client, person, "2026-12-28", "2026-12-28", d.team_managers(other)[0], reason="TRAINING")
    assert r.status_code == 403


# -- 5. a what-if on every open deliverable writes nothing ---------------------------------------
@pytest.mark.parametrize("label,cid", OPEN_LAUNCH_WORK, ids=[l for l, _ in OPEN_LAUNCH_WORK])
def test_a_what_if_on_any_open_deliverable_answers_and_writes_nothing(client, session, label, cid):
    before = counts(session)
    c = next(x for x in _WS["project_data"][LAUNCH]["commitments"] if x["id"] == cid)
    end = (c.get("latest_update") or {}).get("forecast") or c["planned_end"]
    import datetime as dt
    later = (dt.date.fromisoformat(end) + dt.timedelta(days=14)).isoformat()
    s1, s2 = preview(client, cid, later), preview(client, cid, later)
    assert s1 == s2                                            # deterministic
    assert s1["launch_after"] >= s1["launch_before"]           # a later date never pulls go-live in
    session.expire_all()
    assert counts(session) == before                           # a preview stores nothing (D07)


def test_a_late_test_exit_moves_go_live_through_the_checkpoints(client):
    """19 Nov 2026 (Aryan, trying dates in the What-if): C-25 "Test exit achieved"
    feeds only G4 Release readiness, and no deliverable waits on it. Moved to 3 Feb,
    G4 moved but go-live stayed on 8 Jan. Checkpoints are now chained in their
    planned order (services/schedule.py milestone_forecast), so G5 Go / No-go and
    go-live cannot come before release readiness."""
    s = preview(client, deliverable(client, "C-25")["id"], "2027-02-03")
    gates = {g["id"]: g for g in s["gates"]}
    assert s["affected"] == []                                 # still no other deliverable moves
    assert gates["MS-G4"]["after"] == gates["MS-G5"]["after"] == "2027-02-03"
    assert (s["launch_before"], s["launch_after"]) == ("2027-01-08", "2027-02-03")


def test_chaining_the_checkpoints_leaves_the_demo_and_the_baseline_as_they_were(client):
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    assert ws["project_data"][LAUNCH]["schedule"]["launch_forecast"] == "2027-01-08"
    c21 = deliverable(client, "C-21")["id"]
    assert preview(client, c21, "2026-12-18")["launch_after"] == "2027-01-18"     # across New Year's Day (AM-35)
    assert preview(client, c21, "2026-12-10")["launch_after"] == "2027-01-08"


def _sweep_dates(end: str) -> list[str]:
    """Dates a person might try: around the current forecast, weekends, a company
    holiday, before the project starts, far out, and six seeded random days."""
    import datetime as dt
    import random
    e = dt.date.fromisoformat(end)
    rnd = random.Random(f"ripple-{end}")
    days = [e - dt.timedelta(days=10), e + dt.timedelta(days=1), e + dt.timedelta(days=7), e + dt.timedelta(days=30),
            e + dt.timedelta(days=90), dt.date(2026, 11, 28), dt.date(2026, 12, 25), dt.date(2026, 9, 1),
            dt.date(2028, 1, 3)]
    days += [dt.date(2026, 9, 18) + dt.timedelta(days=rnd.randrange(365)) for _ in range(6)]
    return sorted({d.isoformat() for d in days})


@pytest.mark.parametrize("label,cid", OPEN_LAUNCH_WORK, ids=[l for l, _ in OPEN_LAUNCH_WORK])
def test_any_date_on_any_open_deliverable_gives_a_consistent_answer(client, session, label, cid):
    """Fifteen dates per open deliverable of the launch (fewer where two coincide):
    every answer keeps the checkpoints in order, go-live never comes before work that
    feeds a checkpoint planned before it, a later date never brings go-live earlier,
    and nothing is stored."""
    before = counts(session)
    c = next(x for x in _WS["project_data"][LAUNCH]["commitments"] if x["id"] == cid)
    end = (c.get("latest_update") or {}).get("forecast") or c["planned_end"]
    planned = {m["id"]: m["planned_date"] for m in _WS["project_data"][LAUNCH]["milestones"]}
    live = None
    previous = None
    for day in _sweep_dates(end):
        s = preview(client, cid, day)
        live = s["launch_milestone"]
        after = {g["id"]: g["after"] for g in s["gates"]}
        for g in s["gates"]:                                   # checkpoints stay in their planned order
            for e in s["gates"]:
                if planned[e["id"]] < planned[g["id"]]:
                    assert after[g["id"]] >= after[e["id"]], (day, e["id"], g["id"])
            assert after[g["id"]] >= planned[g["id"]]
        moved_end = s["sources"][cid]["after"]
        if any(planned[m] <= planned[live] for m in (c.get("feeds_milestones") or [])):
            assert s["launch_after"] >= moved_end, (day, s["launch_after"], moved_end)
        assert s["launch_after"] == after[live]
        if previous:
            assert s["launch_after"] >= previous, (day, previous)  # a later date never pulls go-live in
        previous = s["launch_after"]
    session.expire_all()
    assert counts(session) == before                           # previews store nothing (D07)


# -- 6. The manual reset ---------------------------------------------------------------------------
def test_reset_restores_every_table_after_a_busy_demo(client, session, db_url):
    before = counts(session)
    run_demo(client)
    for case in PAYLOADS[1:4]:
        assert client.post("/api/projects", json=case["payload"], headers=as_(PM)).status_code == 200
    session.expire_all()
    assert counts(session) != before
    assert reset(db_url) == 0
    session.expire_all()
    assert counts(session) == before


def test_reset_twice_is_the_same_as_once(session, db_url):
    before = counts(session)
    assert reset(db_url) == 0 and reset(db_url) == 0
    session.expire_all()
    assert counts(session) == before


def test_after_a_reset_the_next_project_gets_the_same_id(client, db_url):
    first = client.post("/api/projects", json=PAYLOADS[0]["payload"], headers=as_(PM)).json()["project_id"]
    assert reset(db_url) == 0
    again = client.post("/api/projects", json=PAYLOADS[0]["payload"], headers=as_(PM)).json()["project_id"]
    assert first == again


def test_after_a_reset_the_baseline_screens_are_back(client, db_url):
    run_demo(client)
    assert reset(db_url) == 0
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    assert [p["id"] for p in ws["projects"]] == [p["id"] for p in _WS["projects"]]
    assert len(ws["notifications"]) == len(_WS["notifications"])
    assert ws["project_data"][LAUNCH]["schedule"]["launch_forecast"] == "2027-01-08"
    assert client.get("/api/health").json()["projects"] == 2


def test_after_a_reset_browsers_are_told_to_forget_their_requests(client, db_url):
    """Requests wait in each browser (ripple-ui/src/timeoff.ts, staffing.ts); a new
    meta.seeded_at makes the browser drop them on its next load (src/api/live.ts)."""
    import time
    first = client.get("/api/workspace", headers=as_(PM)).json()["meta"]["seeded_at"]
    assert client.get("/api/workspace", headers=as_(EXP_MGR)).json()["meta"]["seeded_at"] == first
    time.sleep(1.1)                       # the stamp has whole seconds
    assert reset(db_url) == 0
    assert client.get("/api/workspace", headers=as_(PM)).json()["meta"]["seeded_at"] > first


def test_the_reset_keeps_row_level_security(db_url, session):
    """Supabase keeps Row Level Security on every table, so its public REST API
    returns nothing (docs/deployment.md). The reset empties tables with TRUNCATE,
    which keeps it; the CLI checks the count before and after. Postgres only."""
    if not db_url.startswith("postgresql"):
        pytest.skip("Row Level Security exists on Postgres only")
    from sqlalchemy import text
    tables = [t.name for t in m.Base.metadata.sorted_tables]
    for t in tables:
        session.execute(text(f'alter table public."{t}" enable row level security'))
    session.commit()
    assert reset(db_url) == 0
    on = session.execute(text("select count(*) from pg_tables where schemaname = 'public' and rowsecurity")).scalar()
    session.rollback()
    assert on == len(tables)


@pytest.mark.parametrize("actor", [PM, EXP_MGR, SEARCH_MGR, QA_MGR, SEC_MGR, LEADER, None])
def test_the_live_site_cannot_reset(client, session, actor):
    """19 Nov 2026 (product owner): the reset is manual only, so nobody on the live
    site can wipe a demo in progress: no button and no endpoint, for anyone."""
    run_demo(client, staff=False)
    session.expire_all()
    during = counts(session)
    r = client.post("/api/demo/reset", headers=as_(actor) if actor else {})
    assert r.status_code in (404, 405)
    session.expire_all()
    assert counts(session) == during
