"""
Staffing requests (1 Dec 2026; Aryan: "yes, do it here", after time-off requests moved).

WHY. The program manager's "Request person" (the Assistant's cover for someone
away, moved off or double-booked) was kept in the browser it was sent from
(ripple-ui/src/staffing.ts). On the shared site the team manager on another
computer never saw it. Requests are now a table of the service.

WHO MAY DO WHAT (D06, enforced here):
  - Send: the program manager only (the same right as asking a team for its plan,
    "request_plan"). Sending opens the person's team's resource plan on the project
    (plans.request_plan; an existing plan is reused, never duplicated).
  - See: the program manager every request; a team manager the requests for people
    of the teams they manage.
  - Decide: only the asked person's own team manager (the right that edits that
    team's plan, "edit_plan"). Approving writes one cover allocation per week on the
    plan (plans.save_allocation with covers_person_id), all in one transaction, so the
    hours covered count against the hours waiting for the covered person and the
    forecast comes back by that much (services/absence.py). Whether the person still
    has the hours that week is checked by the screen before it asks (staffing.ts
    approveStaffing); the service never refuses for capacity (D02), it flags it.

What the Assistant recommends (who, which weeks, how many hours) stays in the app
(staffing.ts recommendCoverWeeks): the service records what was asked and decided.
Every send and decision is written to the change log (D10).
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit, plans
from .data import Data
from .errors import Conflict
from .rights import Actor, Forbidden, can, require


def _day(d) -> str:
    return dt.date.fromisoformat(str(d)).strftime("%b %-d")


def _view(data: Data, r: m.StaffingRequest) -> dict:
    p, c = data.persons.get(r.person_id), data.persons.get(r.covers_person_id) if r.covers_person_id else None
    by, dec = data.person_by_user.get(r.requested_by), data.person_by_user.get(r.decided_by) if r.decided_by else None
    weeks = list(r.weeks or [])
    project = data.projects.get(r.project_id)
    return {"request_id": r.request_id, "project_id": r.project_id, "project_name": project.name if project else r.project_id,
            "plan_id": r.plan_id, "person_id": r.person_id, "person_name": p.name if p else r.person_id,
            "team_id": r.team_id, "covers_person_id": r.covers_person_id, "covers_name": c.name if c else None,
            "reason": r.reason, "moved_to": r.moved_to, "weeks": weeks, "hours": r.hours,
            "from_date": weeks[0]["from_date"] if weeks else None, "to_date": weeks[-1]["to_date"] if weeks else None,
            "note": r.note, "state": r.state, "requested_by": by.name if by else r.requested_by,
            "requested_at": r.requested_at.isoformat(), "decided_by": dec.name if dec else r.decided_by,
            "decided_at": r.decided_at.isoformat() if r.decided_at else None, "allocation_ids": r.allocation_ids or []}


def visible(session: Session, data: Data, actor: Actor) -> list[dict]:
    """The requests this person may see, newest first."""
    rows = list(session.scalars(select(m.StaffingRequest).order_by(m.StaffingRequest.requested_at.desc(),
                                                                   m.StaffingRequest.request_id.desc())))
    if not actor.has("PROGRAM_MANAGER"):
        teams = actor.teams_with("TEAM_MANAGER")
        rows = [r for r in rows if r.team_id in teams]
    return [_view(data, r) for r in rows]


def _weeks(weeks: list[dict]) -> list[dict]:
    """Validate the weeks asked: each a window with hours worked and the weekly rate to book."""
    if not weeks:
        raise ValueError("Ask for at least one week")
    out = []
    for w in weeks:
        start, end = dt.date.fromisoformat(str(w["from_date"])), dt.date.fromisoformat(str(w["to_date"]))
        hours, per_week = float(w["hours"]), float(w.get("per_week") or w["hours"])
        if end < start:
            raise ValueError("A week ends before it starts")
        if not (0 < hours <= 60) or not (0 < per_week <= 60):
            raise ValueError("Each week asks for more than 0 and at most 60 hours")
        out.append({"from_date": start.isoformat(), "to_date": end.isoformat(), "hours": hours, "per_week": per_week})
    out.sort(key=lambda w: w["from_date"])
    for a, b in zip(out, out[1:]):
        if b["from_date"] <= a["to_date"]:
            raise ValueError("The weeks asked overlap")
    return out


def create(session: Session, data: Data, actor: Actor, *, project_id: str, person_id: str, weeks: list[dict],
           covers_person_id: str | None = None, reason: str | None = None, moved_to: str | None = None,
           note: str | None = None) -> dict:
    """Send a request for a person to cover work on a project (the program manager)."""
    if not can(actor, "request_plan"):
        raise Forbidden("Only the program manager sends staffing requests")
    role = require(actor, "request_plan")
    if project_id not in data.projects:
        raise LookupError(f"No project {project_id}")
    p = data.persons.get(person_id)
    if p is None or p.kind != "PERSON" or p.resource_id is None:
        raise LookupError(f"No person {person_id} who can be staffed")
    c = None
    if covers_person_id:
        c = data.persons.get(covers_person_id)
        if c is None:
            raise LookupError(f"No person {covers_person_id}")
        if covers_person_id == person_id:
            raise ValueError("A person cannot cover their own work")
    ws = _weeks(weeks)
    start, end = ws[0]["from_date"], ws[-1]["to_date"]
    for r in session.scalars(select(m.StaffingRequest).where(m.StaffingRequest.project_id == project_id,
                                                             m.StaffingRequest.person_id == person_id,
                                                             m.StaffingRequest.state == "PENDING")):
        if r.weeks and r.weeks[0]["from_date"] <= end and start <= r.weeks[-1]["to_date"]:
            raise Conflict(f"{p.name} is already asked for on this project in those weeks; that request is still waiting")
    hours = round(sum(w["hours"] for w in ws), 2)
    span = f"{_day(start)} – {_day(end)}"
    plan = plans.request_plan(session, data, actor, project_id, p.team_id,
                              f"Staffing request: {p.name}, {hours:g}h {span}" + (f", covering {c.name}" if c else ""))
    at = audit.now(session)
    row = m.StaffingRequest(request_id=audit.next_id(session, "STF"), project_id=project_id, plan_id=plan.plan_id,
                            person_id=person_id, team_id=p.team_id, covers_person_id=covers_person_id,
                            reason=(reason or None), moved_to=(moved_to or None), weeks=ws, hours=hours,
                            note=(note or "").strip() or None, state="PENDING", requested_by=actor.user_id,
                            requested_at=at)
    session.add(row)
    audit.log_change(session, table="staffing_requests", record_id=row.request_id, field=None, old=None,
                     new=f"PENDING {p.name} {hours:g}h {start}..{end}" + (f" covering {c.name}" if c else ""),
                     actor_user_id=actor.user_id, acting_role_id=role, at=at, note=row.note)
    session.flush()
    return _view(Data(session), row)


def decide(session: Session, data: Data, actor: Actor, request_id: str, decision: str) -> dict:
    """Approve or deny a waiting request (the asked person's own team manager).
    Approving writes one cover allocation per week, all or nothing."""
    r = session.get(m.StaffingRequest, request_id)
    if r is None:
        raise LookupError(f"No request {request_id}")
    if decision not in ("APPROVED", "DENIED"):
        raise ValueError("The decision is APPROVED or DENIED")
    p = data.persons.get(r.person_id)
    team = p.team_id if p else r.team_id
    if not can(actor, "edit_plan", team):
        raise Forbidden(f"Only {p.name if p else 'the person'}'s team manager may decide this request")
    role = require(actor, "edit_plan", team)
    if r.state != "PENDING":
        raise Conflict(f"This request was already {r.state.lower()}")
    ids: list[str] = []
    if decision == "APPROVED":
        c = data.persons.get(r.covers_person_id) if r.covers_person_id else None
        plan_id = r.plan_id
        if plan_id is None:
            raise Conflict("This request has no resource plan to add to; ask the program manager to send it again")
        # An accepted plan opens a new revision on its first change, so each next week
        # goes to the plan the previous answer names.
        for w in r.weeks:
            out = plans.save_allocation(session, Data(session), actor, plan_id, person_id=r.person_id,
                                        hours_per_week=float(w.get("per_week") or w["hours"]),
                                        from_date=dt.date.fromisoformat(w["from_date"]),
                                        to_date=dt.date.fromisoformat(w["to_date"]),
                                        note=f"Covering {c.name if c else 'work'} (staffing request {r.request_id})",
                                        covers_person_id=r.covers_person_id)
            ids.append(out["allocation_id"])
            plan_id = out.get("plan_id") or plan_id
    at = audit.now(session)
    audit.log_change(session, table="staffing_requests", record_id=r.request_id, field="state", old=r.state,
                     new=decision, actor_user_id=actor.user_id, acting_role_id=role, at=at)
    r.state, r.decided_by, r.decided_at, r.allocation_ids = decision, actor.user_id, at, ids or None
    session.flush()
    return _view(Data(session), r)
