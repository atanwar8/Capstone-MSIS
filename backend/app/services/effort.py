"""
Productive effort and the re-forecast a resource change suggests (golden rule
D04). This replaces the frontend's cover-delay factor (model.js COVER_FACTOR);
the two are never applied together.

The model, in words:
- The work left on a deliverable is its planned effort in hours times the share
  not yet done (done of total in the latest check-in). With no check-in yet, the
  share left is the share of its planned working days not yet passed.
- The people doing it are the ones assigned to it (the package's work
  breakdown). D04: effort is counted against a deliverable only where people
  are explicitly assigned to it, so project-wide hours are never counted twice.
- Each working day, each assigned person adds effort fraction x their team's
  standard day x their availability that day x their contribution: 100 % when
  familiar with the project, or the ramp-up curve (50, 75, 90, 100 % by working
  week, ASM-A05) when new to it. Paid hours and cost are not affected.
- A resource change (someone away for a period, optionally covered by someone
  else) changes who contributes on which days. The suggestion is the number of
  extra working days the same remaining work then takes, added to the owning
  manager's current forecast. It is a proposal with its inputs shown; nothing
  changes until the manager saves a forecast (D04, D07).

No seniority multiplier is applied anywhere (D04).
"""
from __future__ import annotations

import datetime as dt
import json

from .capacity import availability_on
from .data import Data
from .events import fmt_date
from .ramp import DEFAULT_CURVE, contribution, curve_from_assumption

MAX_DAYS = 400   # a projection that runs longer than this is reported as "cannot finish"


def ramp_curve(data: Data) -> tuple[list[float], str | None]:
    """The current (latest, not superseded) ramp-up assumption and its ID."""
    rows = [a for a in data.assumptions.values() if a.key == "ramp.new_to_project" and a.state != "SUPERSEDED"]
    if not rows:
        return DEFAULT_CURVE, None
    a = sorted(rows, key=lambda a: a.assumption_id)[-1]
    return curve_from_assumption(a.value), a.assumption_id


def remaining_effort(data: Data, deliverable_id: str) -> dict:
    d = data.deliverables[deliverable_id]
    total_effort = d.effort_hours or 0.0
    u = data.latest_update(deliverable_id)
    cal = data.calendar_of_team(d.owner_team_id)
    if u and u.total:
        share = max(0.0, 1.0 - (u.done or 0) / u.total)
        basis = f"{_n(u.done)} of {_n(u.total)} done in the latest check-in"
    else:
        planned = max(1, cal.working_days(d.planned_start, d.planned_end))
        passed = cal.working_days(d.planned_start, data.as_of)
        share = max(0.0, 1.0 - passed / planned)
        basis = f"no check-in yet: {max(0, planned - passed)} of {planned} planned working days left"
    return {"hours": round(total_effort * share, 2), "effort_hours": total_effort, "share_left": round(share, 4),
            "basis": basis}


def _team_members_on(data: Data, deliverable_id: str) -> list:
    return [a for a in data.assignments if a.deliverable_id == deliverable_id]


def project_finish(data: Data, deliverable_id: str, start: dt.date, hours_left: float, change: dict | None = None) -> dict:
    """Walk the owner's working days from `start` until the remaining effort is done."""
    d = data.deliverables[deliverable_id]
    cal = data.calendar_of_team(d.owner_team_id)
    curve, _ = ramp_curve(data)
    rows = _team_members_on(data, deliverable_id)
    if not rows:
        return {"finish": None, "reason": "No one is assigned to this deliverable; assign people to get a suggestion"}
    away = change.get("away_person_id") if change else None
    cover = change.get("cover_person_id") if change else None
    c_from = change.get("from") if change else None
    c_to = change.get("to") if change else None
    cover_fam = (change or {}).get("cover_familiarity") or "UNSPECIFIED"
    done, day, n = 0.0, cal.roll_forward(start), 0
    last_assignment_end = max(a.to_date for a in rows)
    while done + 1e-9 < hours_left:
        if n > MAX_DAYS:
            return {"finish": None, "reason": "The remaining work does not finish within 400 working days at this staffing"}
        per_day = 0.0
        for a in rows:
            # After the planned assignment windows end, the same people keep working
            # at their last fraction: late work is not left unstaffed by the model.
            active = a.from_date <= day <= a.to_date or (day > last_assignment_end and a.to_date == last_assignment_end)
            if not active:
                continue
            person = data.persons[a.person_id]
            std = data.teams[person.team_id].standard_day_hours if person.team_id in data.teams else 8.0
            av = availability_on(data, a.person_id, day)
            frac = av.fraction if av else 1.0
            hours = a.effort_fraction * std * frac
            if away and a.person_id == away and c_from and c_to and c_from <= day <= c_to:
                hours = 0.0
                if cover:          # the cover takes over the away person's share, ramping up if new (D04)
                    cav = availability_on(data, cover, day)
                    hours = a.effort_fraction * std * (cav.fraction if cav else 1.0) * \
                        contribution(cover_fam, c_from, day, cal, curve)
            per_day += hours
        done += per_day
        if done + 1e-9 >= hours_left:
            break
        day = cal.next_working_day(day)
        n += 1
    return {"finish": day, "reason": None}


def suggest_reforecast(data: Data, deliverable_id: str, change: dict) -> dict:
    """The D04 suggestion for a resource change on one deliverable (a proposal)."""
    d = data.deliverables[deliverable_id]
    cal = data.calendar_of_team(d.owner_team_id)
    curve, assumption_id = ramp_curve(data)
    current = data.forecast_end(deliverable_id)
    rem = remaining_effort(data, deliverable_id)
    start = cal.next_working_day(data.as_of) if data.as_of >= d.planned_start else d.planned_start
    base = project_finish(data, deliverable_id, start, rem["hours"])
    with_change = project_finish(data, deliverable_id, start, rem["hours"], change)
    inputs = {"remaining_hours": rem["hours"], "remaining_basis": rem["basis"], "effort_hours": rem["effort_hours"],
              "from": start.isoformat(), "curve": curve, "assumption_id": assumption_id,
              "cover_familiarity": change.get("cover_familiarity") or "UNSPECIFIED",
              "rule": ("Effort counts only for people assigned to this deliverable; after their planned windows the "
                       "last assigned people continue at the same fraction; no seniority multiplier (D04)")}
    if base["finish"] is None or with_change["finish"] is None:
        return {"deliverable_id": deliverable_id, "current_forecast": current.isoformat(), "suggested": None,
                "extra_working_days": None, "reason": base["reason"] or with_change["reason"], "inputs": inputs,
                "proposal": True, "computed": True}
    extra = cal.working_days(base["finish"] + dt.timedelta(days=1), with_change["finish"]) if with_change["finish"] > base["finish"] else 0
    suggested = cal.add_working_days(current, extra) if extra else current
    who = data.persons.get(change.get("away_person_id"))
    cov = data.persons.get(change.get("cover_person_id")) if change.get("cover_person_id") else None
    words = (f"{who.name if who else 'Someone'} away {fmt_date(change.get('from'))} to {fmt_date(change.get('to'))}"
             + (f", {cov.name} covering" + (" (new to this project: 50, 75, 90, 100 % by week)"
                                           if (change.get('cover_familiarity') == 'NEW_TO_PROJECT') else " (familiar with the project)")
                if cov else ", no cover"))
    return {"deliverable_id": deliverable_id, "current_forecast": current.isoformat(), "suggested": suggested.isoformat(),
            "extra_working_days": extra, **cal.days_between(current, suggested),
            "explanation": f"{words}: the remaining {rem['hours']:g} h take {extra} more working day{'s' if extra != 1 else ''}.",
            "projected_without_change": base["finish"].isoformat(), "projected_with_change": with_change["finish"].isoformat(),
            "inputs": inputs, "proposal": True, "computed": True}


def _n(x):
    return int(x) if isinstance(x, float) and x.is_integer() else x


def parse_change(raw: dict | None) -> dict | None:
    """Normalise a resource change from the API (ISO dates to dates)."""
    if not raw or not raw.get("away_person_id"):
        return None
    out = dict(raw)
    for k in ("from", "to"):
        if isinstance(out.get(k), str) and out[k]:
            out[k] = dt.date.fromisoformat(out[k])
    return out


def dumps_change(change: dict | None) -> dict | None:
    if not change:
        return None
    return json.loads(json.dumps(change, default=lambda v: v.isoformat() if isinstance(v, dt.date) else str(v)))
