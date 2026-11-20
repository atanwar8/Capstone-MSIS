"""
When planned hours cannot be worked, the forecast moves (19 Nov 2026, decided by
Aryan, the product owner; golden rule D07 amended, with D01, D02 and D12).

WHY. In a live demo Lena Fischer was marked away and the launch forecast did not
move: the service only flagged "away with hours planned" and left the program
manager to work out by hand what the lost hours meant downstream. Aryan: "when
someone is recorded absent ... we need to move the forecast itself automatically. If
we are able to find a cover for it, then it changes back to how much cover we found
for it", "dispersing the work should not be automatic", and then, for every staffing
change: someone MOVED OFF a project leaves work that waits (like an absence), and
someone DOUBLE-BOOKED above 1 FTE makes BOTH projects share the slip.

ONE RULE, per person and working day, from today on (the snapshot; the past is in the
check-ins):
- Needed: the person's planned hours on the project's open deliverables, from their
  assignments (effort fraction x their team's standard day).
- Staffed: their hours on the project from the active resource plans (allocations).
  Fewer staffed than needed means they were moved off or cut: the gap cannot be worked.
- Capacity: standard day x base capacity x availability (0 away, 0.5 half a day), and
  0 on days off and company holidays (capacity.capacity_on's rule).
- Booked: their staffed hours on every project that day. When booked is above
  capacity, each project gets its share of the capacity in proportion to what it
  booked, so double-booking slips both projects a little.
- Short: needed minus what this project can use. The day's short hours are spread over
  the person's assignments that day in proportion to their hours.
- Cover: hours from allocations that name the assignment and belong to someone else (a
  staffing request a manager approved; plans.save_allocation links it), on those days.
  Never automatic: a teammate with spare hours does not absorb the work by itself.
- What is left waits for the person: it is worked at their planned daily rate after
  both the planned window ends and their last short day. The deliverable's finish is
  the latest such date among its people; the dependency forecast carries it to every
  successor, checkpoint and go-live (services/schedule.py).
- Delivered, closed and cancelled work is not moved (D09).
- A forecast reported after the change wins: a team's check-in or a What-if the program
  manager applied (written as check-ins) after the person's latest absence or staffing
  change was made knowing it, so the change no longer pushes that deliverable. A What-if
  change always counts: nobody has reported on it yet.
Computed live (I-13): approving cover, editing an absence or a plan, or a team
reporting a new forecast changes it at the next read; nothing is stored here.

The What-if passes hypothetical absences (`extra_away`), hypothetical cover hours
(`extra_cover`) and a hypothetical set of allocations (`allocations`) to preview a
change before anyone records it.
"""
from __future__ import annotations

import datetime as dt
import math
from collections import defaultdict

from .data import Data

FIXED = {"CLOSED", "DELIVERED", "CANCELLED"}


def _day_hours(data: Data, person_id: str) -> float:
    p = data.persons[person_id]
    return data.teams[p.team_id].standard_day_hours if p.team_id in data.teams else 8.0


def _project_of_allocation(data: Data, a) -> str | None:
    pr = getattr(a, "project_id", None)
    if pr:
        return pr
    plan = data.plans.get(getattr(a, "plan_id", None))
    return plan.project_id if plan else None


def _days(start: dt.date, end: dt.date):
    day = start
    while day <= end:
        yield day
        day += dt.timedelta(days=1)


def effects(data: Data, project_id: str, extra_away: list | None = None,
            extra_cover: dict[str, float] | None = None, allocations: list | None = None) -> dict[str, dict]:
    """deliverable_id -> {"end": the finish the shortfalls force (None when covered),
    "people": [...]} for every open deliverable of the project that a shortfall touches.
    `extra_away`: What-if periods (objects with person_id, from_date, to_date, fraction).
    `extra_cover`: What-if cover hours per person, used across their short hours in date
    order. `allocations`: the What-if's own set of allocations (every project), in place
    of the active plans."""
    hypothetical = allocations is not None
    allocs = list(allocations) if hypothetical else list(data.active_allocations())
    away = defaultdict(list)
    for pid, rows in data.availability.items():
        away[pid].extend(r for r in rows if r.fraction < 1)
    for r in extra_away or []:
        away[r.person_id].append(r)
    what_if_people = {r.person_id for r in extra_away or []}
    if hypothetical:                                   # people whose staffing the What-if changes
        real = {(a.person_id, _project_of_allocation(data, a), a.from_date, a.to_date, a.hours_per_week)
                for a in data.active_allocations()}
        what_if_people |= {a.person_id for a in allocs
                           if (a.person_id, _project_of_allocation(data, a), a.from_date, a.to_date, a.hours_per_week) not in real}

    mine = [a for a in data.assignments
            if a.deliverable_id in data.deliverables and data.deliverables[a.deliverable_id].project_id == project_id
            and data.deliverables[a.deliverable_id].lifecycle not in FIXED and a.person_id in data.persons]
    people = {a.person_id for a in mine}
    if not people:
        return {}

    # Staffed hours per person, project and day, for the people who matter here.
    staffed: dict[tuple, float] = defaultdict(float)
    for a in allocs:
        if a.person_id not in people:
            continue
        pr = _project_of_allocation(data, a)
        cal = data.calendar_of_person(a.person_id)
        per = a.hours_per_week / max(1, len(cal.weekdays))
        for day in _days(max(a.from_date, data.as_of), a.to_date):
            if cal.is_working(day):
                staffed[(a.person_id, pr, day)] += per
    booked: dict[tuple, float] = defaultdict(float)
    for (pid, _pr, day), h in staffed.items():
        booked[(pid, day)] += h

    def capacity(pid: str, day: dt.date) -> tuple[float, bool]:
        cal = data.calendar_of_person(pid)
        if not cal.is_working(day):
            return 0.0, False
        on = [r.fraction for r in away.get(pid, []) if r.from_date <= day <= r.to_date]
        return _day_hours(data, pid) * data.persons[pid].base_capacity_fraction * (min(on) if on else 1.0), bool(on)

    # Needed hours per assignment and day, and the short hours each one carries.
    per_day = {a.assignment_id: a.effort_fraction * _day_hours(data, a.person_id) for a in mine}
    by_person_day: dict[tuple, list] = defaultdict(list)
    for a in mine:
        cal = data.calendar_of_person(a.person_id)
        for day in _days(max(a.from_date, data.as_of), a.to_date):
            if cal.is_working(day) and per_day[a.assignment_id] > 0:
                by_person_day[(a.person_id, day)].append(a)
    lost: dict[str, float] = defaultdict(float)
    lost_days: dict[str, set] = defaultdict(set)
    reasons: dict[str, set] = defaultdict(set)
    for (pid, day), rows in by_person_day.items():
        need = sum(per_day[a.assignment_id] for a in rows)
        cap, is_away = capacity(pid, day)
        have = staffed.get((pid, project_id, day), 0.0)
        total = booked.get((pid, day), 0.0)
        usable = have if total <= cap + 1e-9 else (have * cap / total if total > 0 else 0.0)
        short = need - usable
        if short <= 1e-6:
            continue
        why = "away" if is_away and cap + 1e-9 < need else "moved off" if have + 1e-9 < need else "double-booked"
        for a in rows:
            lost[a.assignment_id] += short * per_day[a.assignment_id] / need
            lost_days[a.assignment_id].add(day)
            reasons[a.assignment_id].add(why)

    # When each person's latest absence or staffing change was recorded (first entry per record).
    recorded: dict[str, dt.datetime] = {}
    for c in data.change_log:
        if c.table_name in ("availability", "allocations"):
            recorded.setdefault(c.record_id, c.changed_at)
    changed_at: dict[str, dt.datetime] = {}
    for pid in people:
        ids = [r.availability_id for r in data.availability.get(pid, [])] + \
              [a.allocation_id for a in data.allocations if a.person_id == pid]
        times = [recorded[i] for i in ids if i in recorded]
        if times:
            changed_at[pid] = max(times)

    cover_left = dict(extra_cover or {})
    out: dict[str, dict] = {}
    for a in sorted(mine, key=lambda x: (x.from_date, x.deliverable_id, x.assignment_id)):
        if lost[a.assignment_id] <= 1e-9:
            continue
        d = data.deliverables[a.deliverable_id]
        u = data.latest_update(d.deliverable_id)
        if (a.person_id not in what_if_people and u is not None and u.forecast_end
                and a.person_id in changed_at and u.recorded_at > changed_at[a.person_id]):
            continue                                   # reported after the change: the report wins
        days = lost_days[a.assignment_id]
        total_lost = lost[a.assignment_id]
        covered = min(total_lost, _cover_hours(data, a, days, allocs))
        if cover_left.get(a.person_id):
            take = min(cover_left[a.person_id], total_lost - covered)
            covered += take
            cover_left[a.person_id] -= take
        left = total_lost - covered
        pcal = data.calendar_of_person(a.person_id)
        rs = reasons[a.assignment_id]
        away_rows = [r for r in away.get(a.person_id, []) if r.from_date <= max(days) and min(days) <= r.to_date]
        # Back: after the last short day and, when they are away, after the absence ends
        # (Lena away to 12 Feb does C-08's waiting hours from 15 Feb, not from 30 Nov).
        back = pcal.next_working_day(max([max(days)] + [r.to_date for r in away_rows]))
        person = {"person_id": a.person_id, "name": data.persons[a.person_id].name, "assignment_id": a.assignment_id,
                  "reason": "away" if "away" in rs else "moved off" if "moved off" in rs else "double-booked",
                  "away_from": (min(r.from_date for r in away_rows) if away_rows else min(days)).isoformat(),
                  "away_to": (max(r.to_date for r in away_rows) if away_rows else max(days)).isoformat(),
                  "back": back.isoformat(), "lost_hours": round(total_lost, 2), "cover_hours": round(covered, 2),
                  "waiting_hours": round(left, 2), "end": None}
        if left > 1e-6:
            cal = data.calendar_of_team(d.owner_team_id)
            extra = math.ceil(left / per_day[a.assignment_id] - 1e-9)
            end = max(cal.add_working_days(a.to_date, extra), cal.end_for_duration(cal.roll_forward(back), extra))
            person["end"] = end.isoformat()
            e = out.setdefault(d.deliverable_id, {"end": end, "people": []})
            e["end"] = max(e["end"] or end, end)
            e["people"].append(person)
        else:
            out.setdefault(d.deliverable_id, {"end": None, "people": []})["people"].append(person)
    return out


def _cover_hours(data: Data, assignment, days: set[dt.date], allocs: list) -> float:
    """Approved cover for one assignment on its short days: allocations of the same
    project that list the assignment and belong to someone else."""
    project_id = data.deliverables[assignment.deliverable_id].project_id
    hours = 0.0
    for al in allocs:
        if al.person_id in (None, assignment.person_id) or assignment.assignment_id not in (getattr(al, "assignment_ids", None) or []):
            continue
        if _project_of_allocation(data, al) != project_id:
            continue
        cal = data.calendar_of_person(al.person_id)
        per = al.hours_per_week / max(1, len(cal.weekdays))
        for day in days:
            if al.from_date <= day <= al.to_date and cal.is_working(day):
                on = [r.fraction for r in data.availability.get(al.person_id, []) if r.from_date <= day <= r.to_date]
                hours += per * (min(on) if on else 1.0)
    return hours


def snapshot(data: Data, person_ids) -> dict:
    """The forecast of every project where these people have assigned work, taken BEFORE
    a change is written. A Data object reads live records, so after a plan edit (which can
    supersede the plan in place) it no longer shows the state before (19 Nov 2026)."""
    from .schedule import CycleError, forecast, launch_milestone, milestone_forecast
    people = set(person_ids)
    out = {}
    for pr in data.projects:
        if not any(a.person_id in people and a.deliverable_id in data.deliverables
                   and data.deliverables[a.deliverable_id].project_id == pr for a in data.assignments):
            continue
        try:
            fc = forecast(data, pr)
        except CycleError:
            continue
        launch = launch_milestone(data, pr)
        out[pr] = (fc, milestone_forecast(data, pr, fc)[launch] if launch else None)
    return out


def change_effect(before, after: Data, project_id: str, person_id: str) -> dict | None:
    """What a recorded change to one person (time away, a plan edit) does to one
    project's forecast: the person's waiting hours there, the cause, the deliverables
    that move, and go-live before and after. None when it moves nothing new. `before` is
    a snapshot() taken before the change (or a Data object read before it)."""
    from .schedule import CycleError, forecast, launch_milestone, milestone_forecast
    if isinstance(before, dict):
        if project_id not in before:
            return None
        b, before_launch = before[project_id]
    else:
        try:
            b = forecast(before, project_id)
        except CycleError:
            return None
        before_launch = None
    try:
        a = forecast(after, project_id)
    except CycleError:
        return None
    new = [(d_id, x) for d_id, v in a.items() for x in v.get("away", []) if x["person_id"] == person_id
           and x not in b.get(d_id, {}).get("away", [])]
    launch = launch_milestone(after, project_id)
    if not new or launch is None:
        return None
    # A deliverable built in the app has no planning code; its name stands in (20 Nov 2026).
    labels = sorted({after.deliverables[d_id].planning_label or after.deliverables[d_id].name for d_id, _ in new})
    causes = {x["reason"] for _, x in new}
    return {"waiting": round(sum(x["waiting_hours"] for _, x in new), 1),
            "covered": round(sum(x["cover_hours"] for _, x in new), 1),
            "labels": " and ".join(labels) if len(labels) < 3 else ", ".join(labels[:-1]) + " and " + labels[-1],
            "reason": "away" if "away" in causes else "moved off" if "moved off" in causes else "double-booked",
            "moved": sum(1 for d_id in a if d_id in b and a[d_id]["end"] > b[d_id]["end"]),
            "before": before_launch or milestone_forecast(before, project_id, b)[launch],
            "after": milestone_forecast(after, project_id, a)[launch]}
