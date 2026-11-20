"""
Absences move the forecast (19 Nov 2026, decided by Aryan, the product owner;
golden rule D07 amended for absences, with D01, D02 and D12).

WHY. In a live demo Lena Fischer was marked away and the launch forecast did not
move: the service only flagged "away with hours planned" and left the program
manager to work out, by hand, what the lost hours meant downstream. Aryan: "when
someone is recorded absent … we need to move the forecast itself automatically. If
we are able to find a cover for it, then it changes back to how much cover we found
for it" and "dispersing the work should not be automatic".

THE RULE, per assignment (a person's planned share of one deliverable):
- Lost hours: the person's planned hours (effort fraction x their team's standard
  day) on each of their working days inside both the assignment window and a period
  away, times the share of the day they are away (1 - the availability fraction).
  Holidays and days off are not working days, so they never count (D01, D02).
- Cover: hours from allocations that name this assignment and belong to someone
  else (a staffing request the Assistant raised and the cover's manager approved;
  plans.save_allocation links them), on the same days. Never automatic: a teammate
  with spare hours does not absorb the work until a manager says so.
- What is left waits for the person: it is worked at their planned daily rate,
  after both the planned window ends and they are back. The deliverable's finish is
  the latest such date among its people, and the dependency forecast carries it to
  every successor, checkpoint and go-live (services/schedule.py).
- Delivered, closed and cancelled work is not moved (D09).
- A forecast reported after the absence was recorded wins: a team's check-in or a
  What-if the program manager applied (written as check-ins) is made knowing the
  absence, so the absence no longer pushes that deliverable (D07, D09). A What-if
  absence always counts: nobody has reported on it yet.
The forecast is computed live (I-13): approving cover, editing the absence or a team
reporting a new forecast changes it at the next read; nothing is stored here.

The What-if passes a hypothetical absence (`extra_away`) and hypothetical cover
hours (`extra_cover`) to preview an absence before anyone records it.
"""
from __future__ import annotations

import datetime as dt
import math
from collections import defaultdict

from .capacity import availability_on
from .data import Data

FIXED = {"CLOSED", "DELIVERED", "CANCELLED"}


def _day_hours(data: Data, person_id: str) -> float:
    p = data.persons[person_id]
    return data.teams[p.team_id].standard_day_hours if p.team_id in data.teams else 8.0


def _cover_hours(data: Data, assignment, days: set[dt.date]) -> float:
    """Approved cover for one assignment on the days its person is away: allocations
    of the same project that list the assignment and belong to someone else."""
    project_id = data.deliverables[assignment.deliverable_id].project_id
    hours = 0.0
    for al in data.active_allocations(project_id):
        if al.person_id in (None, assignment.person_id) or assignment.assignment_id not in (al.assignment_ids or []):
            continue
        cal = data.calendar_of_person(al.person_id)
        per_day = al.hours_per_week / max(1, len(cal.weekdays))
        for day in days:
            if al.from_date <= day <= al.to_date and cal.is_working(day):
                av = availability_on(data, al.person_id, day)
                hours += per_day * (av.fraction if av else 1.0)
    return hours


def effects(data: Data, project_id: str, extra_away: list | None = None,
            extra_cover: dict[str, float] | None = None) -> dict[str, dict]:
    """deliverable_id -> {"end": the finish the absences force, "people": [...]} for
    every open deliverable of the project that an absence delays. `extra_away` holds
    What-if periods (objects with person_id, from_date, to_date, fraction);
    `extra_cover` maps a person to What-if cover hours, used across their lost hours
    in date order."""
    away = defaultdict(list)
    for pid, rows in data.availability.items():
        away[pid].extend(r for r in rows if r.fraction < 1)
    for r in extra_away or []:
        away[r.person_id].append(r)
    cover_left = dict(extra_cover or {})
    recorded: dict[str, dt.datetime] = {}
    for c in data.change_log:                      # when each absence was recorded (first entry)
        if c.table_name == "availability":
            recorded.setdefault(c.record_id, c.changed_at)
    out: dict[str, dict] = {}
    for a in sorted(data.assignments, key=lambda x: (x.from_date, x.deliverable_id, x.assignment_id)):
        d = data.deliverables.get(a.deliverable_id)
        if d is None or d.project_id != project_id or d.lifecycle in FIXED or a.person_id not in data.persons:
            continue
        rows = [r for r in away.get(a.person_id, []) if r.from_date <= a.to_date and a.from_date <= r.to_date]
        per_day = a.effort_fraction * _day_hours(data, a.person_id)
        if not rows or per_day <= 0:
            continue
        known = [recorded.get(getattr(r, "availability_id", None)) for r in rows]
        u = data.latest_update(d.deliverable_id)
        if u is not None and u.forecast_end and all(k is not None and u.recorded_at > k for k in known):
            continue                               # reported after every absence here: the report wins
        pcal = data.calendar_of_person(a.person_id)
        lost, days = 0.0, set()
        day = max(a.from_date, min(r.from_date for r in rows))
        while day <= min(a.to_date, max(r.to_date for r in rows)):
            on = [r.fraction for r in rows if r.from_date <= day <= r.to_date]
            if on and pcal.is_working(day):      # a day counts once, at its lowest availability
                lost += per_day * (1 - min(on))
                days.add(day)
            day += dt.timedelta(days=1)
        if lost <= 1e-9:
            continue
        covered = min(lost, _cover_hours(data, a, days))
        if cover_left.get(a.person_id):
            take = min(cover_left[a.person_id], lost - covered)
            covered += take
            cover_left[a.person_id] -= take
        left = lost - covered
        back = pcal.next_working_day(max(r.to_date for r in rows))
        person = {"person_id": a.person_id, "name": data.persons[a.person_id].name, "assignment_id": a.assignment_id,
                  "away_from": min(r.from_date for r in rows).isoformat(), "away_to": max(r.to_date for r in rows).isoformat(),
                  "back": back.isoformat(), "lost_hours": round(lost, 2), "cover_hours": round(covered, 2),
                  "waiting_hours": round(left, 2), "end": None}
        if left > 1e-9:
            cal = data.calendar_of_team(d.owner_team_id)
            extra = math.ceil(left / per_day - 1e-9)
            end = max(cal.add_working_days(a.to_date, extra), cal.end_for_duration(cal.roll_forward(back), extra))
            person["end"] = end.isoformat()
            e = out.setdefault(d.deliverable_id, {"end": end, "people": []})
            e["end"] = max(e["end"], end)
            e["people"].append(person)
        else:
            out.setdefault(d.deliverable_id, {"end": None, "people": []})["people"].append(person)
    return out
