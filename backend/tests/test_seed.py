"""D10: a lossless, deterministic import."""
import json
import sqlite3

from sqlalchemy import func, select, text

from app import models as m
from app.seed import seed


def test_seed_counts_and_integrity(session):
    assert session.scalar(select(func.count()).select_from(m.Team)) == 14
    assert session.scalar(select(func.count()).select_from(m.Deliverable)) == 50       # 40 launch + 10 Project B
    assert session.scalar(select(func.count()).select_from(m.Handoff)) == 19           # 17 + 2
    assert session.scalar(select(func.count()).select_from(m.ChangeLog)) >= 489 + 26
    # SQLite checks foreign keys only when asked; Postgres refuses a broken key
    # at insert time, so a seed that loaded there has already passed this check.
    if session.bind.dialect.name == "sqlite":
        assert not session.execute(text("PRAGMA foreign_key_check")).fetchall()


def test_every_package_row_is_imported(session):
    run = session.scalars(select(m.ImportRun)).one()
    pk = run.report["package_row_counts"]
    rows = run.report["row_counts"]
    assert rows["deliverables"] - 10 == pk["commitments"]
    assert rows["dependencies"] - 12 == pk["dependencies"]
    assert rows["progress_updates"] == pk["progress_updates"]
    assert rows["assignments"] - 10 == pk["assignments"]     # the Search refresh's ten (seeds/project_b.json, 20 Nov 2026)
    assert rows["availability"] == pk["availability_periods"]
    assert rows["approvals"] - 2 == pk["approvals"]          # APR-B01 (Search refresh) and APR-A01 (launch budget)
    assert rows["role_assignments"] - 6 == pk["role_assignments"]
    assert run.report["warnings"] == []


def test_allocations_match_the_frontend_exactly(session):
    """Every derived launch allocation equals the frontend's allocations.json, except
    the Reliability rows whose windows the package corrected (AM-31, finding F1): those
    end one day earlier, on Thursday, and the report names each one. AM-35 moved four
    of AM-31's six rows from Fri 1 Jan (New Year's Day) to Thu 31 Dec in both copies, so
    they agree now; the two ending Thu 21 Jan remain AM-31's own correction."""
    run = session.scalars(select(m.ImportRun)).one()
    parity = run.report["allocation_parity"]
    assert parity["checked"] and parity["rows"] == 69 and parity["differences"] == []
    fixed = parity["corrected_by_amendment"]
    assert len(fixed) == 2 and {x["amendment"] for x in fixed} == {"AM-31"}
    assert {(x["frontend_to"], x["package_to"]) for x in fixed} == {("2027-01-22", "2027-01-21")}


def test_allocation_hours_equal_assignment_hours_no_double_count(session):
    """69 derived allocations carry exactly the assignments' hours (D10: never a second total)."""
    from app.services.data import Data
    from app.services.capacity import daterange
    d = Data(session)
    by_alloc = by_asg = 0.0
    for a in d.active_allocations("LI-0001"):
        cal = d.calendar_of_person(a.person_id)
        by_alloc += sum(a.hours_per_week / 5 for day in daterange(a.from_date, a.to_date) if cal.is_working(day))
    for a in d.assignments:
        if d.deliverables[a.deliverable_id].project_id != "LI-0001":
            continue                                        # the launch's work breakdown only
        cal = d.calendar_of_person(a.person_id)
        by_asg += sum(a.effort_fraction * 8 for day in daterange(a.from_date, a.to_date) if cal.is_working(day))
    assert round(by_alloc, 6) == round(by_asg, 6)


def test_reseeding_does_nothing(session):
    before = session.scalar(select(func.count()).select_from(m.ChangeLog))
    out = seed(session)
    assert out.get("skipped")
    assert session.scalar(select(func.count()).select_from(m.ChangeLog)) == before


def test_two_fresh_seeds_are_identical(tmp_path):
    """Deterministic: same inputs, same rows (the import time aside)."""
    from app.cli import seed_database
    dumps = []
    for i in range(2):
        url = f"sqlite:///{tmp_path}/s{i}.db"
        seed_database(url)
        con = sqlite3.connect(f"{tmp_path}/s{i}.db")
        tables = [r[0] for r in con.execute("select name from sqlite_master where type='table' and name not in ('import_runs','alembic_version') order by name")]
        dumps.append({t: con.execute(f"select * from {t} order by 1").fetchall() for t in tables})
        con.close()
    assert dumps[0] == dumps[1]


def test_hands_on_managers_are_one_person_with_the_managers_name(session):
    p = session.get(m.Person, "RS-0019")
    assert p.user_id == "USR-016" and p.name == "Rahul Menon" and p.has_login
    assert session.get(m.Person, "USR-016") is None


def test_team_managers_are_team_scoped_and_shared_managers_run_two_teams(session):
    ras = session.scalars(select(m.RoleAssignment).where(m.RoleAssignment.role == "TEAM_MANAGER",
                                                         m.RoleAssignment.person_id == "RS-0019")).all()
    assert sorted(r.team_id for r in ras) == ["TM-06", "TM-11"]
    assert all(r.project_id is None for r in ras)


def test_buffer_policy_stays_privileged_and_pool_is_labelled(session):
    assert session.get(m.Constraint, "CN-0003").visibility == "PRIVILEGED"
    assert session.get(m.Person, "RS-CU01").kind == "CAPACITY_POOL"


def test_launch_has_an_approved_budget_and_an_outcome(session):
    """Decision A (29 Sep 2026): the launch carries a synthetic approved budget with the
    leadership approval behind it, so its budget outcome can be shown (D03)."""
    from app.services.cost import project_cost
    from app.services.data import Data
    d = Data(session)
    apr = session.get(m.Approval, "APR-A01")
    assert apr.outcome == "APPROVED" and apr.amount_cents == 48000000 and apr.approver_role_assignment_id == "RA-0002"
    c = project_cost(d, "LI-0001")
    assert c["approved_budget"] == 480000 and c["budget_outcome"] == "UNDER"



def test_no_text_names_a_date_from_before_the_calendar_move(client):
    """AM-35 moved the calendar back 105 days and AM-36 the dates written in words (20 Nov
    2026: a blocker on a November deliverable still said "forecast (10 Mar)"). Nothing the
    workspace shows may still name the old calendar's months, February to June, in words."""
    import json
    import re
    from conftest import PM, as_
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    old = re.findall(r'[^"]{0,50}\b\d{1,2}(?:\s*[–-]\s*\d{1,2})?\s+(?:Feb|Mar|Apr|May|Jun)\b[^"]{0,20}|[^"]{0,40}Memorial[^"]{0,20}',
                     json.dumps(ws, ensure_ascii=False))
    assert old == []
