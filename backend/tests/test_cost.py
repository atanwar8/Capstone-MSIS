"""D03: named rates times dated hours; estimates; exact budget comparison."""
import datetime as dt
from decimal import Decimal
from types import SimpleNamespace

from app.services.cost import cents_to_display, price_hours, project_cost, team_mean_rate_cents
from app.services.data import Data

D = dt.date


def test_named_senior_and_junior_are_priced_individually(session):
    d = Data(session)
    # A week without a company holiday (AM-35: the week of 21 Dec holds Christmas Day).
    senior = price_hours(d, "RS-0024", "TM-12", 10, D(2026, 12, 14), D(2026, 12, 18))
    junior = price_hours(d, "RS-0030", "TM-12", 10, D(2026, 12, 14), D(2026, 12, 18))
    assert senior["cents"] == Decimal(10 * 12000) and junior["cents"] == Decimal(10 * 6000)
    mean = team_mean_rate_cents(d, "TM-12", D(2026, 12, 14))
    assert senior["cents"] + junior["cents"] != 20 * mean          # never the team's blended rate


def test_unnamed_request_is_an_estimate_at_the_team_mean(session):
    c = project_cost(Data(session), "PRJ-0002")
    assert c["labour_estimated_part"] > 0
    assert any(f["kind"] == "UNNAMED_ESTIMATE" for f in c["flags"])


def test_pto_demand_is_costed_and_flagged(session):
    c = project_cost(Data(session), "PRJ-0002")
    pto = [f for f in c["flags"] if f["kind"] == "PTO_DEMAND"]
    assert pto and pto[0]["person_id"] == "RS-0024" and len(pto[0]["days"]) == 5


def test_non_labour_lines_count_and_actuals_are_unavailable(session):
    c = project_cost(Data(session), "PRJ-0002")
    assert c["non_labour"] == 16800
    assert c["forecast_total"] == c["labour"] + c["non_labour"]
    assert c["actual_spend"] is None


def test_budget_outcome_is_exact(session):
    d = Data(session)
    c = project_cost(d, "PRJ-0002")
    total = c["forecast_total"] * 100
    assert project_cost(d, "PRJ-0002", approved_budget_cents=total)["budget_outcome"] == "MET"
    assert project_cost(d, "PRJ-0002", approved_budget_cents=total - 100)["budget_outcome"] == "OVER"
    assert project_cost(d, "PRJ-0002", approved_budget_cents=total + 100)["budget_outcome"] == "UNDER"
    # A project with no approved budget reads so (the launch has one since decision A, so pass none).
    assert project_cost(d, "LI-0001", approved_budget_cents=None)["budget_outcome"] == "NO_APPROVED_BUDGET"


def test_rounding_only_at_the_displayed_total():
    assert cents_to_display(Decimal("50")) == 1 and cents_to_display(Decimal("49.99")) == 0


def test_launch_labour_equals_hours_times_named_rates(session):
    d = Data(session)
    c = project_cost(d, "LI-0001")
    # 4,518 h before AM-35; the calendar now holds Thanksgiving, Christmas and New Year's
    # Day, and each of the 25 allocations whose window holds one loses its daily hours for
    # it (8 h at 40 h a week, 4 h at 20 h): 196 h, so 4,322 h.
    assert c["labour_estimated_part"] == 0 and c["planned_hours"] == 4322.0
