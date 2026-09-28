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
  week, ASM-A05) when new to it. Paid hours and cost are not affected. A manager
  may set a different curve for one change (`ramp_curve`, Q11); it is used for
  that suggestion only, shown in its inputs and stored with the change, and the
  program-wide default is not touched (D04, D12). Blank familiarity follows the
  default-familiarity assumption (ASM-A06: familiar).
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
from .ramp import DEFAULT_CURVE, FAMILIARITY, contribution, curve_from_assumption, curve_words, validate_curve

MAX_DAYS = 400   # a projection that runs longer than this is reported as "cannot finish"


def ramp_curve(data: Data) -> tuple[list[float], str | None]:
    """The current (latest, not superseded) ramp-up assumption and its ID."""
    rows = [a for a in data.assumptions.values() if a.key == "ramp.new_to_project" and a.state != "SUPERSEDED"]
    if not rows:
        return DEFAULT_CURVE, None
    a = sorted(rows, key=lambda a: a.assumption_id)[-1]
    return curve_from_assumption(a.value), a.assumption_id


def default_familiarity(data: Data) -> tuple[str, str | None]:
    """What a blank familiarity means (D04: familiar, with the assumption shown):
    the current ramp.default_familiarity assumption (ASM-A06) and its ID."""
    rows = [a for a in data.assumptions.values() if a.key == "ramp.default_familiarity" and a.state != "SUPERSEDED"]
    if not rows:
        return "FAMILIAR", None
    a = sorted(rows, key=lambda a: a.assumption_id)[-1]
    try:
        value = json.loads(a.value) if a.value else "FAMILIAR"
    except (ValueError, TypeError):
        value = a.value
    return (value if value in ("FAMILIAR", "NEW_TO_PROJECT") else "FAMILIAR"), a.assumption_id


def resolved_familiarity(data: Data, familiarity: str | None) -> str:
    """FAMILIAR or NEW_TO_PROJECT: a stated value, or the default when blank."""
    return familiarity if familiarity in ("FAMILIAR", "NEW_TO_PROJECT") else default_familiarity(data)[0]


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
    curve = (change or {}).get("ramp_curve") or ramp_curve(data)[0]     # Q11: a curve set for this change wins
    rows = _team_members_on(data, deliverable_id)
    if not rows:
        return {"finish": None, "reason": "No one is assigned to this deliverable; assign people to get a suggestion"}
    away = change.get("away_person_id") if change else None
    cover = change.get("cover_person_id") if change else None
    c_from = change.get("from") if change else None
    c_to = change.get("to") if change else None
    cover_fam = resolved_familiarity(data, (change or {}).get("cover_familiarity"))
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
    default_curve, assumption_id = ramp_curve(data)
    curve = change.get("ramp_curve") or default_curve
    fam = resolved_familiarity(data, change.get("cover_familiarity"))
    current = data.forecast_end(deliverable_id)
    rem = remaining_effort(data, deliverable_id)
    start = cal.next_working_day(data.as_of) if data.as_of >= d.planned_start else d.planned_start
    base = project_finish(data, deliverable_id, start, rem["hours"])
    with_change = project_finish(data, deliverable_id, start, rem["hours"], change)
    inputs = {"remaining_hours": rem["hours"], "remaining_basis": rem["basis"], "effort_hours": rem["effort_hours"],
              "from": start.isoformat(), "curve": curve, "assumption_id": assumption_id,
              # Q11: where the curve came from; the default is kept beside an override.
              "curve_source": "CHANGE" if change.get("ramp_curve") else "ASSUMPTION", "default_curve": default_curve,
              "cover_familiarity": change.get("cover_familiarity") or "UNSPECIFIED", "cover_familiarity_used": fam,
              "default_familiarity_id": default_familiarity(data)[1],
              "rule": ("Effort counts only for people assigned to this deliverable; after their planned windows the "
                       "last assigned people continue at the same fraction; no seniority multiplier")}
    if base["finish"] is None or with_change["finish"] is None:
        return {"deliverable_id": deliverable_id, "current_forecast": current.isoformat(), "suggested": None,
                "extra_working_days": None, "reason": base["reason"] or with_change["reason"], "inputs": inputs,
                "proposal": True, "computed": True}
    extra = cal.working_days(base["finish"] + dt.timedelta(days=1), with_change["finish"]) if with_change["finish"] > base["finish"] else 0
    suggested = cal.add_working_days(current, extra) if extra else current
    who = data.persons.get(change.get("away_person_id"))
    cov = data.persons.get(change.get("cover_person_id")) if change.get("cover_person_id") else None
    words = (f"{who.name if who else 'Someone'} away {fmt_date(change.get('from'))} to {fmt_date(change.get('to'))}"
             + (f", {cov.name} covering" + (f" (new to this project: {curve_words(curve)}"
                                            + (", set for this change)" if change.get("ramp_curve") else ")")
                                            if fam == "NEW_TO_PROJECT" else " (familiar with the project)")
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
    if out.get("cover_familiarity") not in (None, "", *FAMILIARITY):
        raise ValueError("Familiarity is FAMILIAR, NEW_TO_PROJECT or left unspecified")
    if out.get("ramp_curve") is not None:
        out["ramp_curve"] = validate_curve(out["ramp_curve"])     # Q11: the same rule as the default
    return out


def dumps_change(change: dict | None) -> dict | None:
    if not change:
        return None
    return json.loads(json.dumps(change, default=lambda v: v.isoformat() if isinstance(v, dt.date) else str(v)))
