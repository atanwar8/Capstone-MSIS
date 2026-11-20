"""
What-if scenarios (golden rule D07; charter F4 and F5; ERD SCENARIO and
SCENARIO_CHANGE).

A scenario is a versioned proposal: a list of typed changes, computed against
a recorded project revision with the assumptions and rates of the day, stored
with its result as evidence. The five kinds of change the charter names (F5),
and the only fields a scenario may touch (D07: no arbitrary writes):

    deliverable.forecast_end   a team needs more (or less) time
    deliverable.start          a shifted start (the duration in working days is kept)
    dependency.add             a new dependency
    staffing.swap              one person replaced by another (a senior by a junior)
    staffing.add               another person added to a team's plan
    project.approved_budget    a budget change

What a result answers (F5): the teams affected, the revised dates of every
deliverable and gate that moves (calendar and working days, D01), the launch
against its target, the resulting status, the cost before and after and the
budget position (privileged roles only, D06), capacity flags for the people
named, what the scenario needs before it can be applied, and deterministic
options (D12).

States (D07): PROPOSED -> ACCEPTED | REJECTED -> APPLIED. A change is resubmitted
as a new revision. Applying:
- is the program manager's (D07), and is refused for a stale scenario (any fact
  the schedule is computed from changed since: forecasts, dependencies, planned
  and gate dates, holidays; see schedule_fingerprint) and for one already applied;
- needs leadership's approval first when it adds cost or changes the budget;
- needs the owning team manager's revised, accepted plan for a staffing change
  (the program manager cannot staff another manager's people);
- past the internal hard stop, needs the program manager's recorded reason; it is
  a confirmation, never a refusal on capacity grounds;
- writes the new forecasts of every deliverable that moves as check-ins that name
  the scenario, keeps the baseline dates, and tells every affected owner, all in
  one transaction; acknowledging or disputing does not undo it.
"""
from __future__ import annotations

import datetime as dt
import json
from types import SimpleNamespace

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit, notifications, suggestions
from .capacity import person_window
from .cost import project_cost
from .data import Data
from .effort import default_familiarity, ramp_curve, suggest_reforecast
from .errors import Conflict
from .events import fmt_date
from .ramp import FAMILIARITY, validate_curve
from .rights import Actor, Forbidden, require
from .schedule import CycleError, simulate
from .plans import window_pieces

CHANGE_TYPES = {
    ("deliverable", "forecast_end"): "A team needs more or less time",
    ("deliverable", "start"): "A shifted start",
    ("dependency", "add"): "A new dependency",
    ("staffing", "swap"): "One person replaced by another",
    ("staffing", "add"): "Another person added",
    ("project", "approved_budget"): "A budget change",
    # 19 Nov 2026 (Aryan): "what if someone takes off?" ahead of time. The absence is
    # previewed through the same rule a recorded one follows (services/absence.py);
    # it is never applied: the person's own manager records time away.
    ("person", "away"): "Someone away",
    # 20 Nov 2026 (Aryan): "what if I move someone from the refresh to the launch?"
    # Previewed with plans.move_person's own split (window_pieces); never applied: their
    # team manager makes the move (Move on the team page) and the forecast follows.
    ("person", "move"): "Someone moved to another project",
}


def _date(v, what: str) -> dt.date:
    try:
        return v if isinstance(v, dt.date) else dt.date.fromisoformat(str(v)[:10])
    except ValueError:
        raise ValueError(f"{what} must be a date (YYYY-MM-DD)")


def parse_changes(data: Data, project_id: str, raw: list[dict]) -> list[dict]:
    """Validate every change against the allowlist and the project (D07)."""
    if project_id not in data.projects:
        raise LookupError(f"No project {project_id}")
    if not raw:
        raise ValueError("A scenario needs at least one change")
    out = []
    for c in raw:
        key = (c.get("target_type"), c.get("field"))
        if key not in CHANGE_TYPES:
            raise ValueError(f"{key[0]}.{key[1]} is not a change a scenario can make")
        v, tid = c.get("value"), c.get("target_id")
        if key[0] == "deliverable":
            d = data.deliverables.get(tid)
            if d is None or d.project_id != project_id:
                raise ValueError(f"{tid} is not a deliverable of this project")
            if d.lifecycle in ("CLOSED", "DELIVERED", "CANCELLED"):
                raise Conflict(f"{d.planning_label} is {d.lifecycle.lower()}; finished work is not moved")
            v = _date(v, "The date")
        elif key == ("dependency", "add"):
            up, down = data.deliverables.get(v.get("upstream_id")), data.deliverables.get(v.get("downstream_id"))
            if not up or not down or up.project_id != project_id or down.project_id != project_id:
                raise ValueError("A new dependency links two deliverables of this project")
            if up.deliverable_id == down.deliverable_id:
                raise ValueError("A deliverable cannot depend on itself")
            v = {"upstream_id": up.deliverable_id, "downstream_id": down.deliverable_id, "lag_days": int(v.get("lag_days") or 0)}
            if v["lag_days"] < 0:
                raise ValueError("Lag is zero or more working days")
        elif key == ("staffing", "swap"):
            a = next((x for x in data.active_allocations(project_id) if x.allocation_id == tid), None)
            if a is None:
                raise ValueError(f"{tid} is not an active allocation of this project")
            pid = v.get("person_id")
            p = data.persons.get(pid)
            if p is None:
                raise LookupError(f"No person {pid}")
            team = data.plans[a.plan_id].team_id
            if p.team_id != team:
                raise ValueError(f"{p.name} is not in {data.team_name(team)}; their own manager staffs them")
            # D04: a blank familiarity is resolved by the default-familiarity assumption
            # (ASM-A06, familiar) when the re-forecast runs, and the explanation says so.
            fam = v.get("familiarity") or "UNSPECIFIED"
            if fam not in FAMILIARITY:
                raise ValueError("Familiarity is FAMILIAR, NEW_TO_PROJECT or left unspecified")
            start = _date(v.get("from") or max(a.from_date, data.as_of + dt.timedelta(days=1)), "The swap date")
            if not (a.from_date <= start <= a.to_date):
                raise ValueError(f"The swap date falls outside the allocation ({fmt_date(a.from_date)} to {fmt_date(a.to_date)})")
            # Q11 (D04, D12): the manager may set the ramp-up curve for this scenario only;
            # it is validated like the program-wide default and stored with the change.
            curve = validate_curve(v["ramp_curve"]) if v.get("ramp_curve") is not None else None
            v = {"person_id": pid, "familiarity": fam, "from": start, **({"ramp_curve": curve} if curve else {})}
        elif key == ("staffing", "add"):
            if tid not in data.teams:
                raise LookupError(f"No team {tid}")
            pid = v.get("person_id")
            if pid is not None:
                p = data.persons.get(pid)
                if p is None:
                    raise LookupError(f"No person {pid}")
                if p.team_id != tid:
                    raise ValueError(f"{p.name} is not in {data.team_name(tid)}; their own manager staffs them")
            hours = float(v.get("hours_per_week") or 0)
            if hours <= 0:
                raise ValueError("Hours per week must be more than zero")
            start, end = _date(v.get("from"), "The start"), _date(v.get("to"), "The end")
            if end < start:
                raise ValueError("The end date is before the start date")
            fam = v.get("familiarity") or "UNSPECIFIED"          # D04: blank follows ASM-A06 (familiar)
            dlv = v.get("deliverable_id")
            if dlv and (dlv not in data.deliverables or data.deliverables[dlv].project_id != project_id):
                raise ValueError(f"{dlv} is not a deliverable of this project")
            v = {"person_id": pid, "hours_per_week": hours, "from": start, "to": end, "familiarity": fam, "deliverable_id": dlv}
        elif key == ("person", "away"):
            p = data.persons.get(tid)
            if p is None:
                raise LookupError(f"No person {tid}")
            v = v or {}
            start, end = _date(v.get("from"), "The first day away"), _date(v.get("to"), "The last day away")
            if end < start:
                raise ValueError("The last day away is before the first")
            fraction = float(v.get("fraction") or 0)
            if not (0 <= fraction < 1):
                raise ValueError("The share still worked is from 0 (fully away) to less than 1")
            cover = float(v.get("cover_hours") or 0)
            if cover < 0:
                raise ValueError("Cover hours are zero or more")
            v = {"from": start, "to": end, "fraction": fraction, "cover_hours": cover}
        elif key == ("person", "move"):
            p = data.persons.get(tid)
            if p is None:
                raise LookupError(f"No person {tid}")
            v = v or {}
            src, dst = v.get("from_project"), v.get("to_project")
            if src not in data.projects or dst not in data.projects:
                raise LookupError("A move names the project the person leaves and the one they join")
            if src == dst:
                raise ValueError("Choose two different projects")
            if project_id not in (src, dst):
                raise ValueError("A move previewed here leaves or joins this project")
            start, end = _date(v.get("from"), "The first day moved"), _date(v.get("to"), "The last day moved")
            if end < start:
                raise ValueError("The last day moved is before the first")
            if start <= data.as_of:
                raise ValueError(f"A move starts after today ({fmt_date(data.as_of)})")
            hours = v.get("hours_per_week")
            hours = None if hours in (None, "") else float(hours)
            if hours is not None and hours <= 0:
                raise ValueError("Hours per week to move must be more than zero, or blank for all of them")
            if not any(a.person_id == tid and a.project_id == src and a.from_date <= end and start <= a.to_date
                       for a in (_alloc_copy(x, data) for x in data.active_allocations())):
                raise ValueError(f"{p.name} has no hours on {data.projects[src].short_name or src} between "
                                 f"{fmt_date(start)} and {fmt_date(end)}")
            v = {"from_project": src, "to_project": dst, "from": start, "to": end, "hours_per_week": hours}
        elif key == ("project", "approved_budget"):
            if tid != project_id:
                raise ValueError("A budget change targets this project")
            v = int(v)
            if v < 0:
                raise ValueError("A budget is zero or more")
        out.append({"target_type": key[0], "target_id": tid, "field": key[1], "value": v})
    return out


def schedule_fingerprint(data: Data, project_id: str) -> str:
    """A hash of every fact a project's schedule is computed from: deliverable states,
    planned and forecast dates, dependencies, milestone dates and holidays. A
    scenario is stale when this has changed since it was computed (D07). Staffing
    plans are not in it: a team manager's revised plan, which a staffing change
    requires, does not make the scenario stale."""
    import hashlib
    ds = sorted((d.deliverable_id, d.lifecycle, d.planned_start.isoformat(), d.planned_end.isoformat(),
                 data.forecast_end(d.deliverable_id).isoformat())
                for d in data.deliverables.values() if d.project_id == project_id)
    deps = sorted((e.dependency_id, e.upstream_id, e.downstream_id, e.lag_days, e.schedule_bearing, e.type)
                  for e in data.dependencies if e.project_id == project_id)
    mss = sorted((x.milestone_id, x.planned_date.isoformat()) for x in data.milestones.values() if x.project_id == project_id)
    hol = sorted(h.observed_date.isoformat() for h in data.holidays)
    return hashlib.sha256(json.dumps([ds, deps, mss, hol]).encode()).hexdigest()


def _alloc_copy(a, data: Data) -> SimpleNamespace:
    return SimpleNamespace(allocation_id=a.allocation_id, plan_id=a.plan_id, team_id=data.plans[a.plan_id].team_id,
                           project_id=data.plans[a.plan_id].project_id, person_id=a.person_id,
                           hours_per_week=a.hours_per_week, from_date=a.from_date, to_date=a.to_date,
                           familiarity=a.familiarity, join_date=a.join_date,
                           assignment_ids=list(a.assignment_ids or []))


def evaluate(data: Data, project_id: str, changes: list[dict]) -> dict:
    """The full, unredacted result of a set of parsed changes (stored as evidence)."""
    project = data.projects[project_id]
    overrides, starts, edges, explanations, notes = {}, {}, [], [], []
    all_allocs = [_alloc_copy(a, data) for a in data.active_allocations()]       # every project, for capacity
    budget_after = project.approved_budget_cents
    named: dict[str, tuple[dt.date, dt.date]] = {}
    away_rows, away_cover, staffing_changed = [], {}, False
    for ch in changes:
        t, f, v = ch["target_type"], ch["field"], ch["value"]
        if (t, f) == ("deliverable", "forecast_end"):
            overrides[ch["target_id"]] = v
        elif (t, f) == ("deliverable", "start"):
            starts[ch["target_id"]] = v
        elif (t, f) == ("dependency", "add"):
            edges.append(SimpleNamespace(dependency_id="proposed", project_id=project_id, type="FINISH_TO_START",
                                         schedule_bearing=True, **v))
        elif (t, f) == ("staffing", "swap"):
            a = next(x for x in all_allocs if x.allocation_id == ch["target_id"])
            old, start = a.person_id, v["from"]
            if start > a.from_date:             # the old person keeps the part before the swap
                all_allocs.append(SimpleNamespace(**{**vars(a), "allocation_id": a.allocation_id + ":before",
                                                     "to_date": start - dt.timedelta(days=1)}))
            a.person_id, a.from_date, a.familiarity, a.join_date = v["person_id"], start, v["familiarity"], start
            # 19 Nov 2026 (absence.py): the new person's hours cover the old person's assigned
            # work from the swap date, so the old person's planned hours do not also wait.
            a.assignment_ids = sorted(x.assignment_id for x in data.assignments if x.person_id == old
                                      and x.from_date <= a.to_date and x.to_date >= start
                                      and data.deliverables[x.deliverable_id].project_id == project_id)
            staffing_changed = True
            named[v["person_id"]] = (start, a.to_date)
            touched = sorted({x.deliverable_id for x in data.assignments if x.person_id == old
                              and x.from_date <= a.to_date and x.to_date >= start
                              and data.deliverables[x.deliverable_id].project_id == project_id})
            if not touched:
                notes.append(f"{data.persons[old].name} is not named on any deliverable's work breakdown in this window, "
                             "so no date effect is computed; cost and capacity still change")
            for d_id in touched:
                s = suggest_reforecast(data, d_id, {"away_person_id": old, "cover_person_id": v["person_id"], "from": start,
                                                    "to": max(a.to_date, data.forecast_end(d_id)),
                                                    "cover_familiarity": v["familiarity"],
                                                    "ramp_curve": v.get("ramp_curve")})
                explanations.append(s)
                if s.get("suggested") and s["extra_working_days"]:
                    new = dt.date.fromisoformat(s["suggested"])
                    overrides[d_id] = max(overrides.get(d_id, new), new)
        elif (t, f) == ("staffing", "add"):
            row = SimpleNamespace(allocation_id="proposed", plan_id=None, team_id=ch["target_id"], project_id=project_id,
                                  person_id=v["person_id"], hours_per_week=v["hours_per_week"], from_date=v["from"],
                                  to_date=v["to"], familiarity=v["familiarity"], join_date=v["from"])
            all_allocs.append(row)
            staffing_changed = True
            if v["person_id"]:
                named[v["person_id"]] = (v["from"], v["to"])
        elif (t, f) == ("person", "away"):
            away_rows.append(SimpleNamespace(person_id=ch["target_id"], from_date=v["from"], to_date=v["to"],
                                             fraction=v["fraction"]))
            if v["cover_hours"]:
                away_cover[ch["target_id"]] = away_cover.get(ch["target_id"], 0) + v["cover_hours"]
        elif (t, f) == ("person", "move"):
            pid, s_, e_ = ch["target_id"], v["from"], v["to"]
            team = data.persons[pid].team_id
            dst_plan = next((pl.plan_id for pl in data.plans.values() if pl.project_id == v["to_project"]
                             and pl.team_id == team and pl.active), None)
            kept, moved = [], []
            work = data.calendar_of_person(pid).is_working
            for a in all_allocs:
                before, inside, after = window_pieces(a.from_date, a.to_date, s_, e_, work)
                if a.person_id != pid or a.project_id != v["from_project"] or inside is None:
                    kept.append(a)
                    continue
                take = a.hours_per_week if v["hours_per_week"] is None else min(v["hours_per_week"], a.hours_per_week)
                for piece, hours in ((before, a.hours_per_week), (inside, a.hours_per_week - take), (after, a.hours_per_week)):
                    if piece and hours > 0:
                        kept.append(SimpleNamespace(**{**vars(a), "allocation_id": f"{a.allocation_id}:{piece[0]}",
                                                       "from_date": piece[0], "to_date": piece[1], "hours_per_week": hours}))
                if take > 0:
                    moved.append((*inside, take))
            all_allocs = kept
            for ms, me, h in moved:          # the same hours, on the same days, on the project they join
                all_allocs.append(SimpleNamespace(allocation_id=f"moved:{ms}", plan_id=dst_plan, team_id=team,
                                                  project_id=v["to_project"], person_id=pid, hours_per_week=h,
                                                  from_date=ms, to_date=me, familiarity="UNSPECIFIED", join_date=None,
                                                  assignment_ids=[]))
            staffing_changed = True
            named[pid] = (s_, e_)
        elif (t, f) == ("project", "approved_budget"):
            budget_after = v
    try:
        hypo = (away_rows, away_cover, all_allocs if staffing_changed else None)
        sim = simulate(data, project_id, overrides, starts, edges, hypo if (away_rows or staffing_changed) else None)
    except CycleError as e:
        raise ValueError(str(e) + " The proposed dependency would create a loop.")
    # 19 Nov 2026 (absence.py): a change to someone who also works on another project
    # moves that project too (double-booking shares the slip); say how far.
    elsewhere = []
    if away_rows or staffing_changed:
        touched = {r.person_id for r in away_rows} | set(named)
        for pr in sorted(data.projects):
            if pr == project_id or not any(a.person_id in touched and a.deliverable_id in data.deliverables
                                           and data.deliverables[a.deliverable_id].project_id == pr for a in data.assignments):
                continue
            try:
                o = simulate(data, pr, None, None, None, hypo)
            except CycleError:
                continue
            if o["launch_after"] != o["launch_before"]:
                elsewhere.append({"project_id": pr, "name": data.projects[pr].name,
                                  "launch_before": o["launch_before"], "launch_after": o["launch_after"]})
    mine = [a for a in all_allocs if a.project_id == project_id]
    cost_before = project_cost(data, project_id)
    cost_after = project_cost(data, project_id, allocations=mine, approved_budget_cents=budget_after)
    capacity = []
    for pid, (start, end) in sorted(named.items()):
        w = person_window(data, pid, start, end, allocations=all_allocs)
        capacity.append({"person_id": pid, "name": data.persons[pid].name, "from": start.isoformat(), "to": end.isoformat(),
                         "capacity_hours": w["capacity_hours"], "demand_hours": w["demand_hours"],
                         "over_capacity": w["over_capacity"], "over_by_hours": w["over_by_hours"],
                         "conflict_days": len(w["conflict_days"])})
    target = next((c for c in data.constraints if c.project_id == project_id and c.kind == "TARGET_DATE"), None)
    hard = next((c for c in data.constraints if c.project_id == project_id and c.kind == "HARD_STOP"), None)
    launch_after = dt.date.fromisoformat(sim["launch_after"]) if sim["launch_after"] else None
    cal = data.calendars["MON_FRI"]
    status = []
    for x in sim["affected"] + list(sim["sources"].values()):
        d = data.deliverables[x["id"]]
        after = dt.date.fromisoformat(x["after"])
        status.append({"id": d.deliverable_id, "level": "at_risk" if after > d.planned_end else "on_plan",
                       "reason": (f"Forecast {fmt_date(after)} past planned end {fmt_date(d.planned_end)}"
                                  if after > d.planned_end else "Within its planned window")})
    staffing_teams = sorted({ch["target_id"] if ch["field"] == "add" else
                             data.plans[next(a for a in data.active_allocations(project_id)
                                             if a.allocation_id == ch["target_id"]).plan_id].team_id
                             for ch in changes if ch["target_type"] == "staffing"})
    teams = sorted({data.deliverables[x["id"]].owner_team_id for x in sim["affected"] + list(sim["sources"].values())}
                   | set(staffing_teams))
    options = []
    for x in sorted(status, key=lambda s: s["id"]):
        if x["level"] == "at_risk":
            for o in suggestions.for_slip(data, x["id"], dt.date.fromisoformat(sim["after_ends"][x["id"]]))[:2]:
                options.append({**o, "deliverable_id": x["id"]})
    for c in capacity:
        if c["over_capacity"]:
            for o in suggestions.for_overload(data, c["person_id"], dt.date.fromisoformat(c["from"]),
                                              dt.date.fromisoformat(c["to"]))["options"][1:4]:
                options.append({**o, "person_id_over": c["person_id"]})
    added_cost = cost_after["forecast_total"] - cost_before["forecast_total"]
    budget_changed = budget_after != project.approved_budget_cents
    _, ramp_id = ramp_curve(data)
    _, familiarity_id = default_familiarity(data)
    return {
        "project_id": project_id, "base_project_revision": project.revision,
        "schedule_fingerprint": schedule_fingerprint(data, project_id),
        "schedule": {"sources": sim["sources"], "affected": sim["affected"], "gates": sim["gates"],
                     "launch_milestone": sim["launch_milestone"], "launch_before": sim["launch_before"],
                     "launch_after": sim["launch_after"], "launch_delta": sim["launch_delta"],
                     "after_ends": sim["after_ends"], "explanations": explanations, "notes": notes,
                     "elsewhere": elsewhere},
        "target": {"date": target.date_value.isoformat() if target and target.date_value else None,
                   "late": bool(target and launch_after and launch_after > target.date_value),
                   **(cal.days_between(target.date_value, launch_after) if target and launch_after else {})},
        "hard_stop": {"date": hard.date_value.isoformat() if hard and hard.date_value else None,
                      "exceeded": bool(hard and launch_after and launch_after > hard.date_value)},
        "status": status, "teams_affected": teams, "capacity": capacity, "options": options,
        "cost": {"before": {k: cost_before[k] for k in ("labour", "non_labour", "forecast_total", "approved_budget", "budget_outcome")},
                 "after": {k: cost_after[k] for k in ("labour", "non_labour", "forecast_total", "approved_budget", "budget_outcome")},
                 "added": added_cost, "estimated_part_after": cost_after["labour_estimated_part"]},
        "needs": {"leadership_approval": added_cost > 0 or budget_changed,
                  "revised_plans": staffing_teams,
                  "hard_stop_confirmation": bool(hard and launch_after and launch_after > hard.date_value)},
        "inputs": {"assumption_ids": sorted(filter(None, [ramp_id, familiarity_id, "ASM-A01", "ASM-A02", "ASM-A03", "ASM-A04"])),
                   "rate_card_ids": sorted(r.rate_card_id for r in data.rate_cards), "as_of": data.as_of.isoformat()},
        "computed": True,
    }


def redact(result: dict, actor: Actor) -> dict:
    """What a team manager may see of a result: no cost, budget, rates or hard stop
    (D06: omitted, not hidden)."""
    if actor.privileged:
        return result
    r = json.loads(json.dumps(result, default=str))
    r.pop("cost", None)
    r.pop("hard_stop", None)
    needs = r.get("needs", {})
    needs.pop("hard_stop_confirmation", None)
    r["redacted"] = ["cost", "budget", "hard_stop"]
    return r


def _changes_of(session: Session, scenario_id: str) -> list[dict]:
    rows = session.scalars(select(m.ScenarioChange).where(m.ScenarioChange.scenario_id == scenario_id)
                           .order_by(m.ScenarioChange.change_id))
    out = []
    for r in rows:
        v = json.loads(r.proposed_value) if r.proposed_value else None
        out.append({"target_type": r.target_type, "target_id": r.target_id, "field": r.field, "value": v})
    return out


def scenario_view(session: Session, data: Data, s: m.Scenario, actor: Actor) -> dict:
    by = data.person_by_user.get(s.requested_by)
    return {"scenario_id": s.scenario_id, "revision": s.revision, "previous_revision_id": s.previous_revision_id,
            "project_id": s.project_id, "requested_by": s.requested_by, "requested_by_name": by.name if by else None,
            "source": s.source, "question": s.question, "state": s.state, "created_at": s.created_at.isoformat(),
            "base_project_revision": s.base_project_revision,
            "stale": s.state in ("PROPOSED", "ACCEPTED") and
                     (s.result or {}).get("schedule_fingerprint") != schedule_fingerprint(data, s.project_id),
            "decided_by": s.decided_by, "decided_at": s.decided_at.isoformat() if s.decided_at else None,
            "decision_note": s.decision_note, "applied_by": s.applied_by,
            "applied_at": s.applied_at.isoformat() if s.applied_at else None,
            "confirmation_reason": s.confirmation_reason if actor.privileged else None,
            "changes": _redact_changes(_changes_of(session, s.scenario_id), actor),
            "budget_approval": _budget_state(data, s.scenario_id, actor),
            "result": redact(s.result or {}, actor), "computed": True}


def _redact_changes(changes: list[dict], actor: Actor) -> list[dict]:
    return [c for c in changes if actor.privileged or c["field"] != "approved_budget"]


def _budget_state(data: Data, scenario_id: str, actor: Actor) -> dict | None:
    rows = sorted([a for a in data.approvals if a.target_type == "SCENARIO" and a.target_id == scenario_id
                   and a.kind == "BUDGET_APPROVAL"], key=lambda a: (a.decided_at, a.approval_id))
    if not rows:
        return None
    last = rows[-1]
    out = {"approval_id": last.approval_id, "outcome": last.outcome}
    if actor.privileged:
        out["amount"] = (last.amount_cents or 0) // 100
    return out


def preview(data: Data, actor: Actor, project_id: str, raw_changes: list[dict]) -> dict:
    require(actor, "propose_scenario")
    changes = parse_changes(data, project_id, raw_changes)
    return redact(evaluate(data, project_id, changes), actor)


def create(session: Session, data: Data, actor: Actor, project_id: str, raw_changes: list[dict], question: str | None = None,
           source: str = "MANAGER", previous_id: str | None = None) -> m.Scenario:
    """Save a proposed scenario with its computed result; ask leadership when it adds cost."""
    require(actor, "propose_scenario")
    if not actor.privileged and any(c.get("field") == "approved_budget" for c in raw_changes):
        raise Forbidden(f"{actor.name} may not propose a budget change")
    changes = parse_changes(data, project_id, raw_changes)
    result = evaluate(data, project_id, changes)
    at = audit.now(session)
    prev = session.get(m.Scenario, previous_id) if previous_id else None
    if previous_id and prev is None:
        raise LookupError(f"No scenario {previous_id}")
    s = m.Scenario(scenario_id=audit.next_id(session, "SCN"), revision=(prev.revision + 1) if prev else 1,
                   previous_revision_id=prev.scenario_id if prev else None, project_id=project_id,
                   requested_by=actor.user_id, source=source, question=question, state="PROPOSED", created_at=at,
                   base_project_revision=result["base_project_revision"], assumption_ids=result["inputs"]["assumption_ids"],
                   rate_card_ids=result["inputs"]["rate_card_ids"], result=json.loads(json.dumps(result, default=str)))
    session.add(s)
    session.flush()
    for i, ch in enumerate(changes, 1):
        session.add(m.ScenarioChange(change_id=f"{s.scenario_id}-{i:02d}", scenario_id=s.scenario_id,
                                     target_type=ch["target_type"], target_id=ch["target_id"] or project_id,
                                     field=ch["field"], proposed_value=json.dumps(ch["value"], default=str)))
    audit.log_change(session, table="scenarios", record_id=s.scenario_id, field="state", old=None, new="PROPOSED",
                     actor_user_id=actor.user_id, acting_role_id=None, at=at, note=question)
    session.flush()
    fresh = Data(session)
    if actor.view != "P1":
        notifications.notify(session, fresh, kind="scenario_proposed", pm_reason="scenario_proposed",
                             source_type="scenarios", source_id=s.scenario_id, revision=s.revision, project_id=project_id,
                             title=f"What-if proposed by {actor.name}", detail=question or _summary(fresh, changes),
                             team_ids=[], pm=True, severity=2, created_at=at, created_by=actor.user_id,
                             exclude_person=actor.person_id)
    if result["needs"]["leadership_approval"]:
        amount = max(0, result["cost"]["added"]) * 100
        apr = m.Approval(approval_id=audit.next_id(session, "APR"), target_type="SCENARIO", target_id=s.scenario_id,
                         kind="BUDGET_APPROVAL", approver_role_assignment_id=None, approver_person_id=None,
                         outcome="PENDING", rationale=question, amount_cents=amount, requested_by=actor.user_id,
                         decided_at=at)
        session.add(apr)
        session.flush()
        notifications.notify(session, Data(session), kind="decision", source_type="approvals", source_id=apr.approval_id,
                             project_id=project_id, title=f"Decision requested: {question or _summary(fresh, changes)}",
                             detail="A what-if that adds cost needs leadership approval before it is applied",
                             team_ids=[], leadership=True, severity=3, created_at=at, created_by=actor.user_id,
                             exclude_person=actor.person_id)
    return s


def _summary(data: Data, changes: list[dict]) -> str:
    parts = []
    for c in changes:
        if c["target_type"] == "deliverable":
            d = data.deliverables[c["target_id"]]
            parts.append(f"{d.planning_label} {'finish' if c['field'] == 'forecast_end' else 'start'} {fmt_date(c['value'])}")
        elif c["target_type"] == "dependency":
            parts.append(f"new dependency {data.deliverables[c['value']['upstream_id']].planning_label} → "
                         f"{data.deliverables[c['value']['downstream_id']].planning_label}")
        elif c["field"] == "swap":
            parts.append(f"{data.persons[c['value']['person_id']].name} takes over {c['target_id']}")
        elif c["field"] == "add":
            who = data.persons[c["value"]["person_id"]].name if c["value"]["person_id"] else "an unnamed engineer"
            parts.append(f"add {who}, {c['value']['hours_per_week']:g} h a week")
        elif c["field"] == "away":
            v = c["value"]
            parts.append(f"{data.persons[c['target_id']].name} away {fmt_date(v['from'])} to {fmt_date(v['to'])}"
                         + (f", {v['cover_hours']:g} h covered" if v["cover_hours"] else ", no cover"))
        elif c["field"] == "move":
            v = c["value"]
            name = lambda pr: data.projects[pr].short_name or data.projects[pr].name
            hours = "all their hours" if v["hours_per_week"] is None else f"{v['hours_per_week']:g} h a week"
            parts.append(f"{data.persons[c['target_id']].name} moves {hours} from {name(v['from_project'])} to "
                         f"{name(v['to_project'])}, {fmt_date(v['from'])} to {fmt_date(v['to'])}")
        else:
            parts.append("budget change")
    return "; ".join(parts)


def decide(session: Session, data: Data, actor: Actor, scenario_id: str, outcome: str, note: str | None = None) -> m.Scenario:
    """The program manager accepts or rejects a proposed scenario (D07)."""
    s = session.get(m.Scenario, scenario_id)
    if s is None:
        raise LookupError(f"No scenario {scenario_id}")
    role = require(actor, "decide_scenario")
    if outcome not in ("ACCEPTED", "REJECTED"):
        raise ValueError("A scenario is ACCEPTED or REJECTED")
    if s.state != "PROPOSED":
        raise Conflict(f"{scenario_id} is {s.state.lower()}; only a proposed scenario is decided")
    at = audit.now(session)
    audit.set_field(session, s, "state", outcome, table="scenarios", record_id=scenario_id, actor=actor, at=at, role_id=role, note=note)
    s.decided_by, s.decided_at, s.decision_note = actor.user_id, at, note
    session.flush()
    requester = data.person_by_user.get(s.requested_by)
    if requester and requester.person_id != actor.person_id:
        notifications.notify(session, Data(session), kind="scenario_decided", source_type="scenarios", source_id=scenario_id,
                             revision=s.revision, project_id=s.project_id,
                             title=f"What-if {outcome.lower()} by the program manager", detail=note,
                             people=[requester.person_id], severity=2, created_at=at, created_by=actor.user_id,
                             exclude_person=actor.person_id)
    return s


def _staffing_reflected(data: Data, project_id: str, ch: dict) -> str | None:
    """None when the owning team's accepted plan already holds this staffing change;
    otherwise the team that still has to enter and have accepted a revised plan."""
    if ch["field"] == "swap":
        src = next((a for a in data.allocations if a.allocation_id == ch["target_id"]), None)
        team = data.plans[src.plan_id].team_id if src else None
        person, start, end = ch["value"]["person_id"], dt.date.fromisoformat(str(ch["value"]["from"])), src.to_date if src else None
        need = 0.0
    else:
        team, person = ch["target_id"], ch["value"]["person_id"]
        start, end = dt.date.fromisoformat(str(ch["value"]["from"])), dt.date.fromisoformat(str(ch["value"]["to"]))
        need = float(ch["value"]["hours_per_week"])
    for a in data.active_allocations(project_id):
        plan = data.plans[a.plan_id]
        if plan.team_id == team and plan.state == "ACCEPTED" and a.person_id == person and person is not None \
                and a.from_date <= start and (end is None or a.to_date >= end) and a.hours_per_week + 1e-9 >= need:
            return None
    return team


def apply(session: Session, data: Data, actor: Actor, scenario_id: str, confirmation_reason: str | None = None) -> dict:
    """Apply a reviewed scenario atomically (D07). See the module text for the checks."""
    s = session.get(m.Scenario, scenario_id)
    if s is None:
        raise LookupError(f"No scenario {scenario_id}")
    role = require(actor, "apply_scenario")
    if s.state == "APPLIED":
        raise Conflict(f"{scenario_id} was already applied on {s.applied_at.isoformat()}; it is not applied twice")
    if s.state == "REJECTED":
        raise Conflict(f"{scenario_id} was rejected; resubmit it as a new revision")
    project = session.get(m.Project, s.project_id)
    result = s.result or {}
    if result.get("schedule_fingerprint") != schedule_fingerprint(data, s.project_id):
        raise Conflict(f"Forecasts, dependencies or dates of this project have changed since {scenario_id} was computed; "
                       "recompute it as a new revision before applying")
    changes = _changes_of(session, scenario_id)
    if any(ch["target_type"] == "person" for ch in changes):
        raise Conflict("A What-if with someone away or moved is a preview only: their team manager records the time "
                       "away or makes the move, and the forecast then moves by itself")
    budget = _budget_state(data, scenario_id, actor)
    if result["needs"]["leadership_approval"] and not (budget and budget["outcome"] == "APPROVED"):
        raise Conflict("This scenario adds cost or changes the budget; leadership must approve it before it is applied")
    waiting = sorted({t for ch in changes if ch["target_type"] == "staffing"
                      for t in [_staffing_reflected(data, s.project_id, ch)] if t})
    if waiting:
        raise Conflict(f"{', '.join(data.team_name(t) for t in waiting)} must enter a revised plan with this staffing "
                       "change, and the program manager accept it, before the scenario is applied")
    if result["needs"]["hard_stop_confirmation"] and not (confirmation_reason or "").strip():
        raise Conflict("The launch would pass the internal limit; record the reason for applying anyway")
    at = audit.now(session)
    if s.state == "PROPOSED":
        audit.set_field(session, s, "state", "ACCEPTED", table="scenarios", record_id=scenario_id, actor=actor, at=at,
                        role_id=role, note="Accepted on apply")
        s.decided_by, s.decided_at = actor.user_id, at
    # 1. New forecasts for exactly the deliverables the scenario moves: its sources
    #    and the ones its changes push (the reviewed "affected" list), as check-ins
    #    naming the scenario. A deliverable whose computed date differs from its
    #    stored forecast for other reasons is not rewritten (D07: no silent
    #    rewriting of other teams' commitments).
    scenario_ids = set(result["schedule"]["sources"]) | {a["id"] for a in result["schedule"]["affected"]}
    before_ends = {d_id: data.forecast_end(d_id) for d_id in scenario_ids}
    explicit = {ch["target_id"] for ch in changes if ch["target_type"] == "deliverable"} | \
        {e["deliverable_id"] for e in result["schedule"]["explanations"] if e.get("suggested")}
    moved = []
    for d_id in sorted(scenario_ids):
        after = dt.date.fromisoformat(result["schedule"]["after_ends"][d_id])
        if after == before_ends[d_id]:
            continue
        latest = data.latest_update(d_id)
        u = m.ProgressUpdate(update_id=audit.next_id(session, "PU"), deliverable_id=d_id,
                             reported_by_role_assignment_id=role, reported_by_person_id=actor.person_id, as_of=at,
                             recorded_at=at, done=latest.done if latest else None, total=latest.total if latest else None,
                             unit=latest.unit if latest else None, forecast_end=after,
                             reason="ESTIMATE_REVISED" if d_id in explicit else "DEPENDENCY_LATE",
                             note=f"Forecast updated from scenario {scenario_id}, applied by the program manager",
                             scenario_id=scenario_id)
        session.add(u)
        audit.log_change(session, table="progress_updates", record_id=u.update_id, field="forecast_end",
                         old=before_ends[d_id], new=after, actor_user_id=actor.user_id, acting_role_id=role, at=at,
                         note=f"Scenario {scenario_id}")
        moved.append(d_id)
    # 2. A proposed dependency becomes a declared one.
    for ch in changes:
        if ch["target_type"] == "dependency":
            v = ch["value"]
            dep = m.Dependency(dependency_id=audit.next_id(session, "DEP"), project_id=s.project_id, upstream_id=v["upstream_id"],
                               downstream_id=v["downstream_id"], type="FINISH_TO_START", lag_days=v.get("lag_days", 0),
                               schedule_bearing=True, required_predecessor_state="DELIVERED", state="DECLARED",
                               name=f"Added by scenario {scenario_id}")
            session.add(dep)
            audit.log_change(session, table="dependencies", record_id=dep.dependency_id, field="state", old=None,
                             new="DECLARED", actor_user_id=actor.user_id, acting_role_id=role, at=at, note=f"Scenario {scenario_id}")
        if ch["field"] == "approved_budget":
            audit.set_field(session, project, "approved_budget_cents", int(ch["value"]), table="projects",
                            record_id=project.project_id, actor=actor, at=at, role_id=role, note=f"Scenario {scenario_id}")
    if budget and budget["outcome"] == "APPROVED" and project.approved_budget_cents is not None and \
            not any(ch["field"] == "approved_budget" for ch in changes):
        audit.set_field(session, project, "approved_budget_cents", project.approved_budget_cents + max(0, result["cost"]["added"]) * 100,
                        table="projects", record_id=project.project_id, actor=actor, at=at, role_id=role,
                        note=f"Extra budget approved for scenario {scenario_id}")
    audit.set_field(session, s, "state", "APPLIED", table="scenarios", record_id=scenario_id, actor=actor, at=at, role_id=role)
    s.applied_by, s.applied_at, s.confirmation_reason = actor.user_id, at, (confirmation_reason or None)
    audit.bump_project(session, s.project_id)
    session.flush()
    fresh = Data(session)
    sent = 0
    for d_id in moved:
        d = fresh.deliverables[d_id]
        before, after = before_ends[d_id], fresh.forecast_end(d_id)
        cal = fresh.calendar_of_team(d.owner_team_id)
        delta = cal.days_between(before, after)
        rows = notifications.notify(session, fresh, kind="scenario", source_type="scenarios", source_id=f"{scenario_id}:{d_id}",
                                    revision=s.revision, project_id=s.project_id,
                                    title=f"{d.planning_label} {d.name} moved by an applied scenario",
                                    detail=(f"{fmt_date(before)} → {fmt_date(after)} ({delta['calendar_days']:+d} calendar days, "
                                            f"{delta['working_days']:+d} working days) · scenario {scenario_id}"),
                                    deliverable_id=d_id, severity=2, created_at=at, created_by=actor.user_id,
                                    exclude_person=actor.person_id)
        sent += len(rows)
    return {"scenario_id": scenario_id, "state": "APPLIED", "moved": moved, "notified": sent}
