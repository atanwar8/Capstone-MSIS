"""D01 dependency timing, D08 gate roll-up, D09 health and completion."""
import datetime as dt
from types import SimpleNamespace

import pytest

from app import models as m
from app.services.data import Data
from app.services.gates import gate_outcome
from app.services.health import all_health, project_completion
from app.services.schedule import CycleError, forecast, simulate

D = dt.date


def test_release_after_memorial_day_starts_tuesday(session):
    fc = forecast(Data(session), "PRJ-0002")
    assert fc["DLV-0010"]["start"] == D(2027, 2, 16)


def test_two_predecessors_use_the_controlling_one_not_the_sum(session):
    d = Data(session)
    sim = simulate(d, "PRJ-0002", {"DLV-0008": D(2027, 2, 19), "DLV-0009": D(2027, 2, 17)})
    assert sim["after_ends"]["DLV-0010"] == "2027-03-04"           # Monday 22 Feb + 9 working days - 1


def test_a_late_cutover_plan_or_test_exit_reaches_the_launch(session):
    """PKG-0003 AM-32 (decision E, 29 Sep 2026) and AM-34 (30 Sep 2026): the cutover
    C-26 waits for its plan C-27 and for every test exit C-25.1..C-25.5, so either
    slip reaches the launch forecast, while the baseline launch stays 8 Jan."""
    d = Data(session)
    assert simulate(d, "LI-0001", {})["launch_after"] == "2027-01-08"
    assert simulate(d, "LI-0001", {"CMT-0027": D(2027, 1, 8)})["launch_after"] == "2027-01-15"
    sim = simulate(d, "LI-0001", {"CMT-0005": D(2026, 12, 4)})      # C-05 -> C-16 -> C-25.4 -> C-26
    assert sim["launch_after"] == "2027-01-15"
    assert {"C-25.4", "C-26"} <= {a["label"] for a in sim["affected"]}


def test_informational_link_does_not_move_dates(session):
    sim = simulate(Data(session), "PRJ-0002", {"DLV-0004": D(2027, 2, 5)})
    moved = {a["id"] for a in sim["affected"]}
    assert "DLV-0006" not in moved                                  # DEP-B04 is informational
    assert "DLV-0008" in moved


def test_finished_or_cancelled_work_is_not_moved(session):
    """Push the upstream of a delivered or closed deliverable far out: it stays put (D07)."""
    d = Data(session)
    fixed = [x for x in d.deliverables.values() if x.lifecycle in ("DELIVERED", "CLOSED")
             and any(e.downstream_id == x.deliverable_id and e.schedule_bearing for e in d.dependencies)]
    assert fixed, "the seed has finished work with an upstream dependency"
    target = fixed[0]
    up = next(e.upstream_id for e in d.dependencies if e.downstream_id == target.deliverable_id and e.schedule_bearing)
    sim = simulate(d, target.project_id, {up: D(2027, 3, 17)})
    assert target.deliverable_id not in {a["id"] for a in sim["affected"]}
    # and a cancelled deliverable is never scheduled forward either
    session.get(m.Deliverable, "DLV-0010").lifecycle = "CANCELLED"
    session.flush()
    sim = simulate(Data(session), "PRJ-0002", {"DLV-0008": D(2027, 3, 17)})
    assert "DLV-0010" not in {a["id"] for a in sim["affected"]}


def test_a_cycle_is_an_error(session):
    d = Data(session)
    edge = SimpleNamespace(dependency_id="x", project_id="PRJ-0002", upstream_id="DLV-0010", downstream_id="DLV-0001",
                           lag_days=0, schedule_bearing=True, type="FINISH_TO_START")
    with pytest.raises(CycleError):
        forecast(d, "PRJ-0002", extra_edges=[edge])


def test_qualified_sign_off_passes_only_where_policy_allows(session):
    d = Data(session)
    assert gate_outcome(d, "MS-G2C")["outcome"] == "PASSED"         # policy allows QUALIFIED (APR-0050 waiver)
    session.get(m.GatePolicy, "MS-G2C").allow_qualified = False
    session.flush()
    assert gate_outcome(Data(session), "MS-G2C")["outcome"] == "NEEDS_DECISION"


def test_gate_waiting_on_signers_is_pending_and_not_configured_is_not_passed(session):
    d = Data(session)
    assert gate_outcome(d, "MS-G4")["outcome"] == "PENDING"
    for r in session.query(m.RoleAssignment).filter_by(milestone_id="MS-G6").all():
        session.delete(r)
    session.flush()
    assert gate_outcome(Data(session), "MS-G6")["outcome"] == "NOT_CONFIGURED"


def test_health_keeps_the_existing_precedence(session):
    h = all_health(Data(session), "LI-0001")
    levels = {k: v["level"] for k, v in h.items()}
    assert levels["CMT-0017"] == "blocked"                          # open blocker
    assert sum(1 for v in levels.values() if v == "cancelled") == 1


def test_full_progress_without_the_gate_is_not_completion(session):
    d = Data(session)
    for dl in d.deliverables.values():
        if dl.project_id == "PRJ-0002":
            session.get(m.Deliverable, dl.deliverable_id).lifecycle = "CLOSED"
    session.flush()
    c = project_completion(Data(session), "PRJ-0002")
    assert c["complete"] is False and c["open_gates"] == 3


def test_attention_items_belong_to_their_project(session):
    from app.services.health import attention_items
    d = Data(session)
    b = attention_items(d, "PRJ-0002")
    assert not any(x["type"].startswith("approval_") for x in b)          # the launch's qualified G2C is not Project B's
    assert any(x["type"] == "contract_unagreed" and x["ref"] == "HO-B02" for x in b)
    assert any(x["type"].startswith("approval_") for x in attention_items(d, "LI-0001"))
