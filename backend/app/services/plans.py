"""
Resource plans and allocations (ERD v2 RESOURCE_PLAN and ALLOCATION; golden rules
D02, D03, D06, D07, D11).

The sponsors' flow (18 Sep, 23:16 and 32:25): the program manager creates the
project and staffs teams onto it; each team's manager staffs people and states
their hours; the program manager accepts. In states:

    REQUESTED --(team manager submits)--> IN --(program manager accepts)--> ACCEPTED

- While a plan is REQUESTED or IN, its team manager adds, changes and removes
  allocations on it; each change is logged and bumps the allocation's revision.
- Changing an ACCEPTED plan opens a new revision (a copy, state IN, the old one
  kept); when the program manager accepts the new revision, the old one becomes
  SUPERSEDED. One active revision per project and team; history is never lost.
- The active revision's hours are the demand every view reads (D02: keep demand
  visible), whether or not it has been accepted yet.

What the rules add:
- An allocation is a person's hours per week on a project for a dated interval
  (D02). The same person may not have two overlapping intervals on the same
  project; different projects may overlap and are summed.
- A person is staffed by the manager of their own team (D06, D11).
- Over capacity is flagged, never refused (18 Sep, 21:04; D02). The flag
  names the days and the figures, and the program manager and the team are told.
- An unnamed request is allowed while planning, priced as an estimate, and must
  be named before the plan is accepted (D03).
"""
from __future__ import annotations

import datetime as dt
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit, notifications
from .absence import change_effect, snapshot
from .capacity import person_window
from .data import Data
from .events import fmt_date
from .errors import Conflict
from .rights import Actor, Forbidden, require


EDITABLE = ("REQUESTED", "IN")
# The words the screens use for an availability record (ripple-ui model.js AVAILABILITY_WORDS).
AWAY_WORDS = {"PTO": "PTO", "LEAVE": "leave", "TRAINING": "training", "ONBOARDING": "onboarding",
              "PARTIAL_ALLOCATION": "part-time", "OTHER": "away"}


# -- reading ------------------------------------------------------------------
def active_plan(data: Data, project_id: str, team_id: str):
    return next((p for p in data.plans.values() if p.project_id == project_id and p.team_id == team_id and p.active), None)


def capacity_flag(data: Data, allocation) -> dict | None:
    """The over-capacity or away-with-demand flag for one allocation's person over
    the allocation's own dates, across every project, or None when all is well."""
    if allocation.person_id is None:
        return None
    w = person_window(data, allocation.person_id, allocation.from_date, allocation.to_date)
    if not w["conflict_days"]:
        return None
    person = data.persons[allocation.person_id]
    away = [c for c in w["conflict_days"] if c["kind"] == "AWAY_WITH_DEMAND"]
    over = [c for c in w["conflict_days"] if c["kind"] == "OVER_CAPACITY"]
    plan = data.plans.get(allocation.plan_id)
    project = data.projects[plan.project_id] if plan else None
    where = project.short_name or project.name if project else "this project"
    parts = []
    if over:
        parts.append(f"{fmt_date(dt.date.fromisoformat(over[0]['date']))} to {fmt_date(dt.date.fromisoformat(over[-1]['date']))}: "
                     f"{len(over)} working days over capacity across projects "
                     f"({w['demand_hours']:.0f} h asked, {w['capacity_hours']:.0f} h available in the window)")
    if away:
        reasons = sorted({(d['availability'] or {}).get('reason') or 'OTHER' for d in w['days']
                          if d['date'] in {c['date'] for c in away}})
        parts.append(f"{len(away)} working days with hours booked while away ({', '.join(AWAY_WORDS.get(r, r.lower()) for r in reasons)}), "
                     f"{fmt_date(dt.date.fromisoformat(away[0]['date']))} to {fmt_date(dt.date.fromisoformat(away[-1]['date']))}")
    title = (f"Hours booked while {person.name} is away" if away and not over
             else f"{person.name} is over capacity")
    detail = (f"{allocation.hours_per_week:g} h a week on {where}. " + "; ".join(parts) +
              ". Saved as entered; the manager decides what to change.")
    return {"title": title, "detail": detail, "person_id": allocation.person_id, "over_days": len(over),
            "away_days": len(away), "over_by_hours": w["over_by_hours"], "computed": True}


def plan_view(data: Data, plan, include_cost: bool) -> dict:
    """A plan with its allocations, flags and (for privileged roles only) cost."""
    from .cost import allocation_cost, cents_to_display
    rows = sorted((a for a in data.allocations if a.plan_id == plan.plan_id), key=lambda a: (a.from_date, a.allocation_id))
    out_rows, total_hours, total_cents = [], 0.0, Decimal(0)
    for a in rows:
        c = allocation_cost(data, a)
        total_hours += float(c["hours"])
        total_cents += c["cents"]
        p = data.persons.get(a.person_id) if a.person_id else None
        row = {"allocation_id": a.allocation_id, "person_id": a.person_id, "person_name": p.name if p else None,
               "level": p.level if p else None, "hours_per_week": a.hours_per_week, "from": a.from_date.isoformat(),
               "to": a.to_date.isoformat(), "source": a.source, "familiarity": a.familiarity,
               "join_date": a.join_date.isoformat() if a.join_date else None, "note": a.note, "revision": a.revision,
               "planned_hours": round(float(c["hours"]), 2), "estimated": c["estimated"],
               "flag": capacity_flag(data, a)}
        if include_cost:
            row["cost"] = cents_to_display(c["cents"])
        out_rows.append(row)
    out = {"plan_id": plan.plan_id, "project_id": plan.project_id, "team_id": plan.team_id, "revision": plan.revision,
           "state": plan.state, "active": plan.active, "requested_by": plan.requested_by,
           "requested_at": plan.requested_at.isoformat() if plan.requested_at else None,
           "entered_by": plan.entered_by, "entered_at": plan.entered_at.isoformat() if plan.entered_at else None,
           "accepted_by": plan.accepted_by, "accepted_at": plan.accepted_at.isoformat() if plan.accepted_at else None,
           "note": plan.note, "source": plan.source, "allocations": out_rows,
           "planned_hours": round(total_hours, 2), "unnamed": sum(1 for r in out_rows if r["person_id"] is None),
           "flags": sum(1 for r in out_rows if r["flag"]), "computed": True}
    if include_cost:
        out["cost"] = cents_to_display(total_cents)
    return out


# -- writing ------------------------------------------------------------------
def _project_window_check(data: Data, project_id: str, start: dt.date, end: dt.date) -> list[str]:
    p = data.projects[project_id]
    warnings = []
    if start < p.start_date or end > p.target_date:
        warnings.append(f"Outside the project's dates ({fmt_date(p.start_date)} to {fmt_date(p.target_date)}); saved as entered")
    return warnings


def request_plan(session: Session, data: Data, actor: Actor, project_id: str, team_id: str, note: str | None = None) -> m.ResourcePlan:
    """The program manager asks a team for its plan (and staffs the team onto the
    project if it is not on it yet). Asking again for a team that already has an
    active plan returns that plan: the request is not duplicated."""
    role = require(actor, "request_plan")
    if project_id not in data.projects:
        raise LookupError(f"No project {project_id}")
    if team_id not in data.teams:
        raise LookupError(f"No team {team_id}")
    existing = active_plan(data, project_id, team_id)
    if existing:
        return session.get(m.ResourcePlan, existing.plan_id)
    at = audit.now(session)
    if team_id not in data.project_teams.get(project_id, []):
        session.add(m.ProjectTeam(project_id=project_id, team_id=team_id))
    plan = m.ResourcePlan(plan_id=audit.next_id(session, "RP"), project_id=project_id, team_id=team_id, revision=1,
                          state="REQUESTED", active=True, requested_by=actor.user_id, requested_at=at, note=note,
                          source="ENTERED")
    session.add(plan)
    audit.log_change(session, table="resource_plans", record_id=plan.plan_id, field="state", old=None, new="REQUESTED",
                     actor_user_id=actor.user_id, acting_role_id=role, at=at, note=note or "Plan requested")
    session.flush()
    notifications.notify(session, data, kind="plan_requested", source_type="resource_plans", source_id=plan.plan_id,
                         project_id=project_id, title=f"Plan requested: {data.teams[team_id].name} on "
                                                          f"{data.projects[project_id].short_name or data.projects[project_id].name}",
                         detail=note, team_ids=[team_id], severity=2, created_at=at, created_by=actor.user_id,
                         exclude_person=actor.person_id)
    return plan


def _open_for_edit(session: Session, data: Data, actor: Actor, plan_id: str, at: dt.datetime) -> tuple[m.ResourcePlan, str]:
    """The revision the team manager may write to: the plan itself while REQUESTED
    or IN; a new revision (copied allocations, state IN) when it was ACCEPTED; the
    revision already opened from it when the accepted plan is no longer active."""
    plan = session.get(m.ResourcePlan, plan_id)
    if plan is None:
        raise LookupError(f"No plan {plan_id}")
    role = require(actor, "edit_plan", plan.team_id)
    if not plan.active:
        # An edit addressed to the accepted plan (or one of its rows) after a new
        # revision was opened from it goes to that open revision, so a manager who
        # changes several people in one save revises the plan once, not once per row.
        current = session.scalars(select(m.ResourcePlan).where(
            m.ResourcePlan.project_id == plan.project_id, m.ResourcePlan.team_id == plan.team_id,
            m.ResourcePlan.active.is_(True))).first()
        if plan.state == "ACCEPTED" and current is not None and current.state in EDITABLE \
                and current.revision > plan.revision:
            return current, role
        raise Conflict(f"{plan_id} is an older revision; edit the active one")
    if plan.state in EDITABLE:
        return plan, role
    if plan.state != "ACCEPTED":
        raise Conflict(f"{plan_id} is {plan.state}")
    new = m.ResourcePlan(plan_id=audit.next_id(session, "RP"), project_id=plan.project_id, team_id=plan.team_id,
                         revision=plan.revision + 1, state="IN", active=True, requested_by=plan.requested_by,
                         requested_at=plan.requested_at, entered_by=actor.user_id, entered_at=at,
                         note=f"Revision of {plan.plan_id}", source="ENTERED")
    plan.active = False
    session.add(new)
    session.flush()
    for a in session.scalars(select(m.Allocation).where(m.Allocation.plan_id == plan.plan_id)):
        session.add(m.Allocation(allocation_id=audit.next_id(session, "ALC"), plan_id=new.plan_id, person_id=a.person_id,
                                 hours_per_week=a.hours_per_week, from_date=a.from_date, to_date=a.to_date,
                                 source=a.source, familiarity=a.familiarity, join_date=a.join_date,
                                 assignment_ids=a.assignment_ids, note=a.note, revision=1))
    audit.log_change(session, table="resource_plans", record_id=new.plan_id, field="state", old=None, new="IN",
                     actor_user_id=actor.user_id, acting_role_id=role, at=at,
                     note=f"New revision {new.revision} of the accepted plan {plan.plan_id}; awaits acceptance")
    session.flush()
    return new, role


def save_allocation(session: Session, data: Data, actor: Actor, plan_id: str, *, person_id: str | None,
                    hours_per_week: float, from_date: dt.date, to_date: dt.date, familiarity: str = "UNSPECIFIED",
                    join_date: dt.date | None = None, note: str | None = None, allocation_id: str | None = None,
                    expected_revision: int | None = None, covers_person_id: str | None = None) -> dict:
    """Add an allocation, or replace one (`allocation_id`). Returns the saved row,
    the plan it now lives on, any capacity flag and any warnings. Never refuses
    because of capacity; refuses invalid input, another team's person, an
    overlapping interval on the same project, and a stale edit."""
    if hours_per_week is None or hours_per_week < 0:
        raise ValueError("Hours per week must be zero or more")
    if to_date < from_date:
        raise ValueError("The end date is before the start date")
    if familiarity not in ("UNSPECIFIED", "FAMILIAR", "NEW_TO_PROJECT"):
        raise ValueError("Familiarity is FAMILIAR, NEW_TO_PROJECT or left unspecified")
    at = audit.now(session)
    old_person = next((a.person_id for a in data.allocations if a.allocation_id == allocation_id), None) if allocation_id else None
    pre = snapshot(data, [p for p in (person_id, old_person) if p])        # before anything is written
    plan, role = _open_for_edit(session, data, actor, plan_id, at)
    if person_id is not None:
        person = session.get(m.Person, person_id)
        if person is None:
            raise LookupError(f"No person {person_id}")
        if person.team_id != plan.team_id:
            raise Forbidden(f"{person.name} is not in {data.teams[plan.team_id].name}; their own manager staffs them")
        if person.resource_id is None and person.kind != "CAPACITY_POOL":
            raise ValueError(f"{person.name} is not an allocatable resource")
    # The row being replaced may live on the old revision (copied into the new one).
    target = None
    if allocation_id:
        target = session.get(m.Allocation, allocation_id)
        if target is None:
            raise LookupError(f"No allocation {allocation_id}")
        if target.plan_id != plan.plan_id:                 # edited through a new revision: find its copy
            target = next((a for a in session.scalars(select(m.Allocation).where(m.Allocation.plan_id == plan.plan_id))
                           if a.person_id == target.person_id and a.from_date == target.from_date
                           and a.to_date == target.to_date), None)
        elif expected_revision is not None and target.revision != expected_revision:
            raise Conflict(f"{allocation_id} changed since it was read (revision {target.revision}); reload and try again")
    siblings = [a for a in session.scalars(select(m.Allocation).where(m.Allocation.plan_id == plan.plan_id))
                if a.person_id == person_id and person_id is not None and (target is None or a.allocation_id != target.allocation_id)]
    for a in siblings:
        if a.from_date <= to_date and from_date <= a.to_date:
            raise Conflict(f"{data.persons[person_id].name} already has {a.hours_per_week:g} h a week on this project from "
                           f"{fmt_date(a.from_date)} to {fmt_date(a.to_date)}; change that entry instead of adding an overlapping one")
    source = "PROVISIONAL" if person_id is None else "ENTERED"
    # 19 Nov 2026 (services/absence.py): cover for someone away names the absent
    # person's assignments on this project in the window, so its hours count against
    # the hours waiting for them and the forecast comes back by that much.
    covers = None
    if covers_person_id:
        if covers_person_id not in data.persons:
            raise LookupError(f"No person {covers_person_id}")
        if covers_person_id == person_id:
            raise ValueError("A person cannot cover their own work")
        covers = sorted(a.assignment_id for a in data.assignments if a.person_id == covers_person_id
                        and data.deliverables[a.deliverable_id].project_id == plan.project_id
                        and a.from_date <= to_date and from_date <= a.to_date)
    if target is None:
        target = m.Allocation(allocation_id=audit.next_id(session, "ALC"), plan_id=plan.plan_id, person_id=person_id,
                              hours_per_week=hours_per_week, from_date=from_date, to_date=to_date, source=source,
                              familiarity=familiarity, join_date=join_date, note=note, revision=1,
                              assignment_ids=covers)
        session.add(target)
        audit.log_change(session, table="allocations", record_id=target.allocation_id, field=None, old=None,
                         new=f"{person_id or 'unnamed'} {hours_per_week:g} h/week {from_date}..{to_date}",
                         actor_user_id=actor.user_id, acting_role_id=role, at=at, note=note or "Allocation added")
    else:
        for field, value in (("person_id", person_id), ("hours_per_week", hours_per_week), ("from_date", from_date),
                             ("to_date", to_date), ("familiarity", familiarity), ("join_date", join_date),
                             ("note", note), ("source", source)):
            audit.set_field(session, target, field, value, table="allocations", record_id=target.allocation_id,
                            actor=actor, at=at, role_id=role)
        target.revision += 1
    if plan.entered_by is None:
        plan.entered_by, plan.entered_at = actor.user_id, at
    audit.bump_project(session, plan.project_id)
    session.flush()
    fresh = Data(session)
    saved = session.get(m.Allocation, target.allocation_id)
    flag = capacity_flag(fresh, saved)
    if flag and plan.state == "IN":
        # D12: a capacity flag on a submitted plan tells the program manager and the team.
        notifications.notify(session, fresh, kind="capacity", source_type="allocations", source_id=saved.allocation_id,
                             revision=saved.revision, project_id=plan.project_id, title=flag["title"], detail=flag["detail"],
                             team_ids=[plan.team_id], pm=True, severity=2, created_at=at, created_by=actor.user_id,
                             exclude_person=actor.person_id)
    moved = _staffing_effects(session, pre, fresh, actor, at, [p for p in {person_id, old_person} if p])
    return {"allocation_id": saved.allocation_id, "plan_id": plan.plan_id, "plan_revision": plan.revision,
            "revision": saved.revision, "flag": flag, "blocks_save": False, "forecast_moves": moved,
            "warnings": _project_window_check(fresh, plan.project_id, from_date, to_date)}


def remove_allocation(session: Session, data: Data, actor: Actor, allocation_id: str) -> dict:
    a = session.get(m.Allocation, allocation_id)
    if a is None:
        raise LookupError(f"No allocation {allocation_id}")
    at = audit.now(session)
    pre = snapshot(data, [a.person_id] if a.person_id else [])           # before anything is written
    plan, role = _open_for_edit(session, data, actor, a.plan_id, at)
    if plan.plan_id != a.plan_id:                          # a new revision was opened: remove the copy
        a = next((x for x in session.scalars(select(m.Allocation).where(m.Allocation.plan_id == plan.plan_id))
                  if x.person_id == a.person_id and x.from_date == a.from_date and x.to_date == a.to_date), None)
    if a is not None:
        audit.log_change(session, table="allocations", record_id=a.allocation_id, field=None,
                         old=f"{a.person_id or 'unnamed'} {a.hours_per_week:g} h/week {a.from_date}..{a.to_date}", new=None,
                         actor_user_id=actor.user_id, acting_role_id=role, at=at, note="Allocation removed")
        person = a.person_id
        session.delete(a)
        session.flush()
        moved = _staffing_effects(session, pre, Data(session), actor, at, [person] if person else [])
    else:
        moved = []
    audit.bump_project(session, plan.project_id)
    return {"plan_id": plan.plan_id, "removed": allocation_id, "forecast_moves": moved}


def _staffing_words(name: str, e: dict) -> tuple[str, str]:
    """The alert for a staffing change that moves go-live, in plain words per cause."""
    moved = f"{e['moved']} deliverable{'' if e['moved'] == 1 else 's'} move, go-live {fmt_date(e['before'])} → {fmt_date(e['after'])}"
    cover = f" ({e['covered']:g} h covered)" if e["covered"] else ", with no cover"
    if e["reason"] == "moved off":
        return (f"{name}'s hours were cut: go-live moves to {fmt_date(e['after'])}",
                f"{e['waiting']:g} h planned for {name} on {e['labels']} are no longer staffed{cover}; {moved}")
    if e["reason"] == "double-booked":
        return (f"{name} is double-booked: go-live moves to {fmt_date(e['after'])}",
                f"{name} is booked above their hours: {e['waiting']:g} h planned on {e['labels']} do not fit{cover}; {moved}")
    return (f"{name} is away: go-live moves to {fmt_date(e['after'])}",
            f"{e['waiting']:g} h planned for {name} on {e['labels']} wait for their return{cover}; {moved}")


def _staffing_effects(session: Session, before: dict, after: Data, actor: Actor, at, people: list[str]) -> list[dict]:
    """19 Nov 2026 (absence.py): a plan edit that moves someone off a project, or books
    them above 1 FTE, moves the forecast of every project where their assigned work now
    waits. The program manager is told what moved, as for time away (D12)."""
    out = []
    for pid in people:
        p = after.persons.get(pid)
        if p is None:
            continue
        for pr in sorted(after.projects):
            e = change_effect(before, after, pr, pid)
            if not e or e["after"] <= e["before"]:
                continue
            title, detail = _staffing_words(p.name, e)
            notifications.notify(session, after, kind="capacity", pm_reason="capacity", source_type="allocations",
                                 source_id=pid, project_id=pr, title=title, detail=detail, team_ids=[p.team_id], pm=True,
                                 severity=2, created_at=at, created_by=actor.user_id, exclude_person=actor.person_id)
            out.append({"project_id": pr, "person_id": pid, "launch_before": e["before"].isoformat(),
                        "launch_after": e["after"].isoformat(), "reason": e["reason"]})
    return out


def submit_plan(session: Session, data: Data, actor: Actor, plan_id: str, note: str | None = None) -> m.ResourcePlan:
    """The team manager sends the plan to the program manager (REQUESTED -> IN)."""
    plan = session.get(m.ResourcePlan, plan_id)
    if plan is None:
        raise LookupError(f"No plan {plan_id}")
    role = require(actor, "edit_plan", plan.team_id)
    if not plan.active or plan.state not in EDITABLE:
        raise Conflict(f"{plan_id} is {plan.state}; only a requested or entered plan can be submitted")
    at = audit.now(session)
    if plan.state == "REQUESTED":
        audit.set_field(session, plan, "state", "IN", table="resource_plans", record_id=plan_id, actor=actor, at=at,
                        role_id=role, note=note or "Plan entered")
    plan.entered_by, plan.entered_at = actor.user_id, at
    if note:
        plan.note = note
    session.flush()
    fresh = Data(session)
    notifications.notify(session, fresh, kind="plan", pm_reason="plan", source_type="resource_plans", source_id=plan_id,
                         revision=plan.revision, project_id=plan.project_id,
                         title=f"Plan in: {fresh.teams[plan.team_id].name}, revision {plan.revision}",
                         detail=note, team_ids=[], pm=True, severity=2, created_at=at, created_by=actor.user_id,
                         exclude_person=actor.person_id)
    for a in (x for x in fresh.allocations if x.plan_id == plan_id):
        flag = capacity_flag(fresh, a)
        if flag:
            notifications.notify(session, fresh, kind="capacity", source_type="allocations", source_id=a.allocation_id,
                                 revision=a.revision, project_id=plan.project_id, title=flag["title"], detail=flag["detail"],
                                 team_ids=[plan.team_id], pm=True, severity=2, created_at=at, created_by=actor.user_id,
                                 exclude_person=actor.person_id)
    return plan


def accept_plan(session: Session, data: Data, actor: Actor, plan_id: str, expected_revision: int | None = None) -> m.ResourcePlan:
    """The program manager accepts an entered plan (IN -> ACCEPTED). Refused while a
    request is still unnamed (D03). Capacity flags do not block (D02). Accepting a
    new revision supersedes the previous accepted one, which is kept."""
    plan = session.get(m.ResourcePlan, plan_id)
    if plan is None:
        raise LookupError(f"No plan {plan_id}")
    role = require(actor, "accept_plan")
    if expected_revision is not None and plan.revision != expected_revision:
        raise Conflict("The plan changed since it was read; reload and try again")
    if plan.state != "IN" or not plan.active:
        raise Conflict(f"{plan_id} is {plan.state}; only an entered plan can be accepted")
    unnamed = list(session.scalars(select(m.Allocation).where(
        m.Allocation.plan_id == plan_id, m.Allocation.person_id.is_(None))))
    if unnamed:
        what = "; ".join(f"{a.hours_per_week:g} h a week from {fmt_date(a.from_date)} to {fmt_date(a.to_date)}" for a in unnamed)
        raise Conflict(f"Name the people for the unnamed request{'s' if len(unnamed) > 1 else ''} ({what}) before "
                       "accepting; an unnamed request is only an estimate")
    at = audit.now(session)
    audit.set_field(session, plan, "state", "ACCEPTED", table="resource_plans", record_id=plan_id, actor=actor, at=at, role_id=role)
    plan.accepted_by, plan.accepted_at = actor.user_id, at
    for old in session.scalars(select(m.ResourcePlan).where(m.ResourcePlan.project_id == plan.project_id,
                                                            m.ResourcePlan.team_id == plan.team_id,
                                                            m.ResourcePlan.plan_id != plan_id,
                                                            m.ResourcePlan.state == "ACCEPTED")):
        audit.set_field(session, old, "state", "SUPERSEDED", table="resource_plans", record_id=old.plan_id, actor=actor,
                        at=at, role_id=role, note=f"Superseded by {plan_id}")
        old.active = False
    audit.bump_project(session, plan.project_id)
    return plan
