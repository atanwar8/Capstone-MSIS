"""D02: capacity, availability and allocations across two projects (seeded cases)."""
import datetime as dt
from types import SimpleNamespace

from app.services.capacity import check_request, peak_daily_demand, person_window
from app.services.data import Data

D = dt.date


def test_20h_plus_20h_is_exactly_full_not_over(session):
    """Will Hastings: 20 h on the launch + 20 h on Project B, weeks of 8 and 15 March."""
    w = person_window(Data(session), "RS-0023", D(2027, 3, 8), D(2027, 3, 12))
    assert w["demand_hours"] == 40 and w["capacity_hours"] == 40
    assert not w["over_capacity"] and w["utilization"] == 1.0
    assert w["by_project"] == {"LI-0001": 20.0, "PRJ-0002": 20.0}


def test_one_more_hour_warns_and_does_not_block(session):
    r = check_request(Data(session), "RS-0023", 1, D(2027, 3, 8), D(2027, 3, 12))
    assert r["after"]["demand_hours"] == 41 and r["after"]["over_capacity"] and r["blocks_save"] is False


def test_partly_assigned_person_still_has_hours(session):
    w = person_window(Data(session), "RS-0023", D(2027, 3, 22), D(2027, 3, 26))
    assert w["state"] == "ASSIGNED" and w["free_hours"] == 20


def test_non_overlapping_projects_are_never_simultaneous(session):
    """Ben Carter: 20 h on B (8-19 Mar) and 20 h on the launch (26 Apr-7 May)."""
    assert peak_daily_demand(Data(session), "RS-0002", D(2027, 3, 8), D(2027, 5, 7)) == 4.0


def test_part_time_person_is_over_capacity_below_40(session):
    """Chloe Dubois: part-time (20 h) and half on another program: 10 h available, 15 h asked."""
    w = person_window(Data(session), "RS-0003", D(2027, 3, 22), D(2027, 3, 26))
    assert w["capacity_hours"] == 10 and w["demand_hours"] == 15 and w["over_capacity"]


def test_demand_on_pto_days_stays_visible_as_a_conflict(session):
    """Xenia Popov: PTO to 19 March, Project B hours from 15 March."""
    w = person_window(Data(session), "RS-0024", D(2027, 3, 15), D(2027, 3, 19))
    assert w["capacity_hours"] == 0 and w["demand_hours"] == 20
    assert w["utilization"] is None                      # not 0 %: a conflict
    assert [c["kind"] for c in w["conflict_days"]] == ["AWAY_WITH_DEMAND"] * 5
    assert w["state"] == "AWAY"


def test_holiday_removes_the_day_without_moving_hours(session):
    """Gina Marino, 40 h a week on B; Memorial Day week has four working days."""
    w = person_window(Data(session), "RS-0033", D(2027, 5, 31), D(2027, 6, 4))
    assert w["capacity_hours"] == 32 and w["demand_hours"] == 32


def test_availability_fraction_is_applied_once_to_base_capacity(session):
    d = Data(session)
    w = person_window(d, "RS-0003", D(2027, 5, 10), D(2027, 5, 14))      # after the reduction ends: part-time only
    assert w["capacity_hours"] == 20


def test_unassigned_person(session):
    w = person_window(Data(session), "RS-0001", D(2027, 3, 8), D(2027, 3, 12))
    assert w["state"] == "UNASSIGNED" and w["demand_hours"] == 0


def test_reliability_week_is_sunday_to_thursday(session):
    d = Data(session)
    w = person_window(d, "RS-0036", D(2027, 3, 7), D(2027, 3, 13))
    assert w["capacity_hours"] == 40
    assert [x["date"] for x in w["days"] if x["working"]] == ["2027-03-07", "2027-03-08", "2027-03-09", "2027-03-10", "2027-03-11"]
