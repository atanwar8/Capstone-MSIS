"""
Capacity, availability and multi-project allocation (golden rule D02).

What the sponsors said (W4 18 Sep and W5 25 Sep 2026):
- An allocation is an individual's hours per week against a project; 40 hours
  is 100 %, e.g. 20 to project A and 20 to project B (18 Sep, 36:16-36:37).
- A person is assigned, unassigned or away, and a partly assigned person still
  has hours left (18 Sep, 34:39-35:09).
- 40 hours is full utilisation; beyond it is overtime (25 Sep, 11:33).
  Over-capacity is flagged, never refused (18 Sep, 21:04).

What D02 adds, approved 28 Sep 2026:
- Compare demand and available hours over the same dates on every view.
- Demand stays visible on PTO days so a booking conflict is not erased; zero
  capacity with positive demand is a conflict, not 0 % utilisation.
- Exactly full capacity is not over-capacity; a part-time person asked for 30 h
  against 20 h is over even below 40 h. Warnings never block a valid save.
- For a five-day pattern, 20 h/week is 4 h on each working day; a holiday removes
  that working day (no demand, no capacity) without moving the hours elsewhere.
- An availability fraction is relative to base capacity and applied once.
- Simultaneous peak demand comes from dated intervals, never from adding the
  peaks of projects that do not overlap.
"""
from __future__ import annotations

import datetime as dt
from collections import defaultdict

from .data import Data

EPS = 1e-6


def daterange(start: dt.date, end: dt.date):
    day = start
    while day <= end:
        yield day
        day += dt.timedelta(days=1)


def availability_on(data: Data, person_id: str, day: dt.date):
    """The availability period covering a day, if any. Overlapping periods are
    refused when written (D02), so at most one can match."""
    rows = [a for a in data.availability.get(person_id, []) if a.from_date <= day <= a.to_date]
    return rows[0] if rows else None


def capacity_on(data: Data, person_id: str, day: dt.date) -> float:
    """Hours a person can work on a day: standard day x base capacity x availability
    fraction, on the person's team's working days; zero on holidays and days off."""
    p = data.persons[person_id]
    cal = data.calendar_of_person(person_id)
    if not cal.is_working(day):
        return 0.0
    team = data.teams.get(p.team_id)
    std = team.standard_day_hours if team else 8.0
    a = availability_on(data, person_id, day)
    return std * p.base_capacity_fraction * (a.fraction if a else 1.0)


def weekly_capacity(data: Data, person_id: str) -> float:
    """Base weekly hours (no availability): the capacity a manager plans against."""
    p = data.persons[person_id]
    team = data.teams.get(p.team_id)
    std = team.standard_day_hours if team else 8.0
    cal = data.calendar_of_person(person_id)
    return round(std * len(cal.weekdays) * p.base_capacity_fraction, 4)


def demand_on(data: Data, person_id: str, day: dt.date, allocations=None) -> dict[str, float]:
    """Hours asked of a person on a day, per project. A weekly figure spreads evenly
    over the person's working weekdays; a holiday carries none; PTO days keep it."""
    cal = data.calendar_of_person(person_id)
    if not cal.is_working(day):
        return {}
    per_day = defaultdict(float)
    for a in (allocations if allocations is not None else data.active_allocations()):
        if a.person_id == person_id and a.from_date <= day <= a.to_date:
            project = getattr(a, "project_id", None) or data.project_of_plan(a.plan_id)
            per_day[project] += a.hours_per_week / len(cal.weekdays)
    return dict(per_day)


def person_window(data: Data, person_id: str, start: dt.date, end: dt.date, allocations=None) -> dict:
    """Everything a view needs about one person over one window, day by day, with
    the totals, the three-state word and the conflicts, computed in one place."""
    days, by_project = [], defaultdict(float)
    cap_total = dem_total = 0.0
    working = away_days = 0
    conflicts = []
    for day in daterange(start, end):
        cal = data.calendar_of_person(person_id)
        is_work = cal.is_working(day)
        cap = capacity_on(data, person_id, day)
        dem = demand_on(data, person_id, day, allocations)
        dsum = sum(dem.values())
        a = availability_on(data, person_id, day)
        if is_work:
            working += 1
            if a and a.fraction == 0:
                away_days += 1
        for k, v in dem.items():
            by_project[k] += v
        cap_total += cap
        dem_total += dsum
        if is_work and dsum > cap + EPS:
            conflicts.append({"date": day.isoformat(), "demand": round(dsum, 2), "capacity": round(cap, 2),
                              "kind": "AWAY_WITH_DEMAND" if cap == 0 else "OVER_CAPACITY"})
        days.append({"date": day.isoformat(), "working": is_work, "holiday": cal.is_holiday(day),
                     "capacity": round(cap, 2), "demand": round(dsum, 2),
                     "availability": ({"reason": a.reason, "fraction": a.fraction} if a else None)})
    if working and away_days == working:
        state = "AWAY"
    elif dem_total > EPS:
        state = "ASSIGNED"
    else:
        state = "UNASSIGNED"
    over = dem_total > cap_total + EPS
    return {
        "person_id": person_id, "from": start.isoformat(), "to": end.isoformat(),
        "capacity_hours": round(cap_total, 2), "demand_hours": round(dem_total, 2),
        "free_hours": round(max(0.0, cap_total - dem_total), 2),
        "utilization": (round(dem_total / cap_total, 4) if cap_total > EPS else None),
        "over_capacity": over, "over_by_hours": round(max(0.0, dem_total - cap_total), 2),
        "conflict_days": conflicts, "state": state,
        "by_project": {k: round(v, 2) for k, v in sorted(by_project.items())},
        "days": days, "computed": True,
    }


def peak_daily_demand(data: Data, person_id: str, start: dt.date, end: dt.date, allocations=None) -> float:
    """The highest demand on any single day in the window (simultaneous, not summed)."""
    return round(max((sum(demand_on(data, person_id, d, allocations).values()) for d in daterange(start, end)), default=0.0), 2)


def team_window(data: Data, team_id: str, start: dt.date, end: dt.date, allocations=None) -> dict:
    rows = [person_window(data, p.person_id, start, end, allocations) for p in data.members(team_id)]
    cap = sum(r["capacity_hours"] for r in rows)
    dem = sum(r["demand_hours"] for r in rows)
    return {"team_id": team_id, "from": start.isoformat(), "to": end.isoformat(),
            "capacity_hours": round(cap, 2), "demand_hours": round(dem, 2),
            "free_hours": round(max(0.0, cap - dem), 2),
            "utilization": round(dem / cap, 4) if cap > EPS else None,
            "over_capacity_people": [r["person_id"] for r in rows if r["over_capacity"]],
            "people": rows, "computed": True}


def check_request(data: Data, person_id: str, hours_per_week: float, start: dt.date, end: dt.date,
                  replacing_allocation_id: str | None = None) -> dict:
    """What a proposed allocation would do to a person over its own dates: the flag a
    manager sees before saving (never a refusal, 18 Sep 21:04)."""
    from types import SimpleNamespace
    current = [a for a in data.active_allocations() if a.allocation_id != replacing_allocation_id]
    before = person_window(data, person_id, start, end, current)
    proposed = SimpleNamespace(allocation_id="__proposed__", plan_id=None, project_id="__proposed__",
                               person_id=person_id, hours_per_week=hours_per_week, from_date=start, to_date=end)
    after = person_window(data, person_id, start, end, current + [proposed])
    return {"person_id": person_id, "before": {k: before[k] for k in ("capacity_hours", "demand_hours", "free_hours", "utilization")},
            "after": {k: after[k] for k in ("capacity_hours", "demand_hours", "free_hours", "utilization", "over_capacity", "over_by_hours")},
            "conflict_days": after["conflict_days"], "blocks_save": False, "computed": True}


def daily_arrays(data: Data, person_id: str, start: dt.date, end: dt.date) -> dict:
    """A person's capacity and demand for every day of a window, as arrays indexed
    by day (the Workload grid and the person sheet read these; one source)."""
    cap, dem, proj = [], [], defaultdict(list)
    active = data.active_allocations()
    n = 0
    for day in daterange(start, end):
        cap.append(round(capacity_on(data, person_id, day), 2))
        per = demand_on(data, person_id, day, active)
        dem.append(round(sum(per.values()), 2))
        for k in set(proj) | set(per):
            lst = proj[k]
            lst.extend([0.0] * (n - len(lst)))
            lst.append(round(per.get(k, 0.0), 2))
        n += 1
    for k in proj:
        proj[k].extend([0.0] * (n - len(proj[k])))
    return {"cap": cap, "dem": dem, "proj": dict(proj)}
