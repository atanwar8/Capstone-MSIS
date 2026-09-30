"""
Rates, forecast labour cost and budget (golden rule D03).

What the sponsors said: budget impact is an hourly rate times hours, summed over
the people (18 Sep, 17:11-18:21); hours are internal project allocation, not
client billing (25 Sep, 22:55-25:19); a project is judged done or not, and
under, at or over budget, with tools, licences, consultants and overhead in the
budget too (25 Sep, 24:46-25:19).

What D03 adds, approved 28 Sep 2026:
- Synthetic rates: lead $150, senior $120, mid $90, junior $60; the contract pool
  $100. Versioned by effective date; read and changed by privileged roles only.
- Forecast labour cost = dated planned allocation hours x each person's rate on
  that day. Productivity factors never reduce paid hours. A named person is
  never priced at a blended team rate.
- An unnamed (provisional) request is priced as a clearly labelled estimate at
  the team's mean rate and must be resolved before its plan is accepted.
- An allocation on a PTO day stays planned demand and cost until a manager
  revises it, and is flagged.
- Money is exact (integer cents, Decimal arithmetic) and rounded only at the
  displayed total. Exact equality with the approved budget is "met"; there is no
  hidden tolerance. Actual spend is not recorded yet, so it is "unavailable",
  never zero.
"""
from __future__ import annotations

import datetime as dt
from decimal import ROUND_HALF_UP, Decimal
from collections import defaultdict

from .capacity import availability_on, daterange
from .data import Data


def rate_cents(data: Data, level: str, day: dt.date) -> int:
    rows = [r for r in data.rate_cards if r.level == level and r.effective_from <= day and (r.effective_to is None or r.effective_to >= day)]
    if not rows:
        raise LookupError(f"No rate for level {level} on {day}")
    return sorted(rows, key=lambda r: r.effective_from)[-1].hourly_rate_cents


def person_rate_level(data: Data, person_id: str) -> str:
    p = data.persons[person_id]
    return "POOL" if p.kind == "CAPACITY_POOL" else (p.level or "MID")


def team_mean_rate_cents(data: Data, team_id: str, day: dt.date) -> Decimal:
    """The estimate for an unnamed request only (D03): the mean of the team's members' rates."""
    members = data.members(team_id)
    if not members:
        return Decimal(rate_cents(data, "MID", day))
    return sum(Decimal(rate_cents(data, person_rate_level(data, m.person_id), day)) for m in members) / len(members)


def price_hours(data: Data, person_id: str | None, team_id: str, hours_per_week: float,
                start: dt.date, end: dt.date) -> dict:
    """Exact cost of a weekly block of hours over dated working days (cents, Decimal).
    Allocations, plan previews and scenario previews all price through here, so a
    preview and the saved figure always agree."""
    cal = data.calendar_of_person(person_id) if person_id else data.calendar_of_team(team_id)
    per_day_hours = Decimal(str(hours_per_week)) / Decimal(len(cal.weekdays))
    total, hours, pto_days = Decimal(0), Decimal(0), []
    for day in daterange(start, end):
        if not cal.is_working(day):
            continue
        if person_id:
            r = Decimal(rate_cents(data, person_rate_level(data, person_id), day))
            a = availability_on(data, person_id, day)
            if a and a.fraction == 0:
                pto_days.append(day.isoformat())
        else:
            r = team_mean_rate_cents(data, team_id, day)
        total += per_day_hours * r
        hours += per_day_hours
    return {"cents": total, "hours": hours, "estimated": person_id is None, "unresolved_pto_days": pto_days}


def allocation_team(data: Data, allocation) -> str:
    """The team whose plan holds an allocation (a what-if row may carry team_id itself)."""
    return getattr(allocation, "team_id", None) or data.plans[allocation.plan_id].team_id


def allocation_cost(data: Data, allocation) -> dict:
    """Exact cost of one allocation over its interval."""
    c = price_hours(data, allocation.person_id, allocation_team(data, allocation), allocation.hours_per_week,
                    allocation.from_date, allocation.to_date)
    return {"allocation_id": allocation.allocation_id, **c}


def cents_to_display(cents: Decimal) -> int:
    """Whole dollars for display, rounded half up, only at the total (D03)."""
    return int((Decimal(cents) / 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def project_cost(data: Data, project_id: str, allocations=None, approved_budget_cents: int | None | str = "current") -> dict:
    """Forecast labour + non-labour against the approved budget, with every input
    exposed so the figure can be explained (and redacted as a whole for team managers).
    A what-if passes its own `allocations` and `approved_budget_cents`."""
    project = data.projects[project_id]
    labour = Decimal(0)
    estimated = Decimal(0)
    hours = Decimal(0)
    by_team, by_person = defaultdict(Decimal), defaultdict(Decimal)
    flags = []
    for a in (allocations if allocations is not None else data.active_allocations(project_id)):
        c = allocation_cost(data, a)
        team = allocation_team(data, a)
        labour += c["cents"]
        hours += c["hours"]
        by_team[team] += c["cents"]
        if c["estimated"]:
            estimated += c["cents"]
        else:
            by_person[a.person_id] += c["cents"]
        if c["unresolved_pto_days"]:
            flags.append({"kind": "PTO_DEMAND", "allocation_id": a.allocation_id, "person_id": a.person_id,
                          "days": c["unresolved_pto_days"],
                          "note": "Planned hours fall on days the person is away; they stay in the forecast until a manager revises them"})
        if c["estimated"]:
            flags.append({"kind": "UNNAMED_ESTIMATE", "allocation_id": a.allocation_id, "team_id": team,
                          "note": "Unnamed hours priced at the team's mean rate; name the people before the plan is accepted"})
    non_labour = sum((Decimal(ci.amount_cents) for ci in data.cost_items if ci.project_id == project_id), Decimal(0))
    forecast = labour + non_labour
    budget = project.approved_budget_cents if approved_budget_cents == "current" else approved_budget_cents
    total_display = cents_to_display(forecast)
    if budget is None:
        outcome = "NO_APPROVED_BUDGET"
    else:
        budget_display = cents_to_display(Decimal(budget))
        outcome = "UNDER" if total_display < budget_display else ("MET" if total_display == budget_display else "OVER")
    return {
        "project_id": project_id,
        "labour": cents_to_display(labour), "labour_estimated_part": cents_to_display(estimated),
        "non_labour": cents_to_display(non_labour), "forecast_total": total_display,
        "planned_hours": float(round(hours, 2)),
        "approved_budget": cents_to_display(Decimal(budget)) if budget is not None else None,
        "budget_outcome": outcome,
        "actual_spend": None, "actual_spend_note": "Actual expenses are not recorded yet; shown as unavailable, never zero",
        "by_team": {k: cents_to_display(v) for k, v in sorted(by_team.items())},
        "by_person": {k: cents_to_display(v) for k, v in sorted(by_person.items())},
        "flags": flags,
        "non_labour_items": [{"cost_item_id": ci.cost_item_id, "kind": ci.kind, "description": ci.description,
                              "amount": cents_to_display(Decimal(ci.amount_cents))}
                             for ci in data.cost_items if ci.project_id == project_id],
        "computed": True,
    }


def hours_cost(data: Data, person_id: str | None, team_id: str, hours_per_week: float, start: dt.date, end: dt.date) -> int:
    """Whole-dollar price of a proposed block of hours (plan and scenario previews)."""
    return cents_to_display(price_hours(data, person_id, team_id, hours_per_week, start, end)["cents"])
