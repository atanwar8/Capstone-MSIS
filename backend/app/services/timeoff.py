"""
Time-off requests (1 Dec 2026; Aryan: "yes, server-side").

WHY. A request for time away used to live in the browser it was made in
(ripple-ui/src/timeoff.ts, localStorage). On the shared site a request sent from
an engineer's computer never reached the manager's, and a demo could not start
with a request already waiting (W13 sponsor review: "perhaps you have that
preceded already, and you just show John approving it"). The requests are now a
table of the service, like every other fact.

WHO MAY DO WHAT (D05, D06, enforced here, never in the browser):
  - Send: an engineer has no login (D05), so the demo's persona header names them
    by person ID; they may send a request for themselves only. A login person may
    send one for themselves, and a team manager for a person of a team they manage.
  - See: the program manager sees every request; a team manager the requests of
    the teams they manage; anyone else their own.
  - Decide: only the person's own team manager (the same right as recording their
    availability, rights "add_person"). Approving records the time off through
    intake.add_availability, in the same transaction, so the forecast, the alerts
    and the screens move exactly as when the manager enters it by hand
    (services/absence.py); the availability ID is kept on the request.

Every send and decision is written to the change log (D10).
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit, intake
from .data import Data
from .errors import Conflict
from .rights import Actor, Forbidden, actor_for, can, require

# The reasons a person may ask for; the others (onboarding, a partial allocation)
# are recorded by a manager directly (intake.REASONS).
REASONS = ("PTO", "LEAVE", "TRAINING", "OTHER")
STATES = ("PENDING", "APPROVED", "DENIED")


class Requester:
    """Who is asking: a login person (with their roles) or an engineer without a
    login, named by the demo's persona header (D05, D11)."""

    def __init__(self, person: m.Person, actor: Actor | None):
        self.person = person
        self.actor = actor

    @property
    def person_id(self) -> str:
        return self.person.person_id


def requester_for(data: Data, header_id: str) -> Requester:
    """Resolve the persona header: a user or person with a login becomes an Actor;
    a person without one may still act for themselves on their own requests."""
    p = data.person_by_user.get(header_id) or data.persons.get(header_id)
    if p is None or p.kind != "PERSON" or not p.active:
        raise Forbidden("Unknown person")
    return Requester(p, actor_for(data, header_id) if p.has_login else None)


def _view(data: Data, r: m.TimeOffRequest) -> dict:
    p = data.persons.get(r.person_id)
    decider = data.person_by_user.get(r.decided_by) if r.decided_by else None
    return {"request_id": r.request_id, "person_id": r.person_id, "person_name": p.name if p else r.person_id,
            "team_id": r.team_id, "from_date": r.from_date.isoformat(), "to_date": r.to_date.isoformat(),
            "reason": r.reason, "fraction": r.fraction, "note": r.note, "state": r.state,
            "requested_at": r.requested_at.isoformat(), "decided_by": decider.name if decider else r.decided_by,
            "decided_at": r.decided_at.isoformat() if r.decided_at else None, "availability_id": r.availability_id}


def visible(session: Session, data: Data, who: Requester) -> list[dict]:
    """The requests this person may see, newest first."""
    rows = list(session.scalars(select(m.TimeOffRequest).order_by(m.TimeOffRequest.requested_at.desc(),
                                                                   m.TimeOffRequest.request_id.desc())))
    a = who.actor
    if a is not None and a.has("PROGRAM_MANAGER"):
        keep = rows
    else:
        teams = a.teams_with("TEAM_MANAGER") if a is not None else set()
        keep = [r for r in rows if r.person_id == who.person_id or (r.team_id in teams)]
    return [_view(data, r) for r in keep]


def create(session: Session, data: Data, who: Requester, *, person_id: str, from_date: dt.date, to_date: dt.date,
           reason: str, fraction: float = 0.0, note: str | None = None) -> dict:
    """Send a request for time away. Returns the request as the screens read it."""
    p = data.persons.get(person_id)
    if p is None or p.kind != "PERSON":
        raise LookupError(f"No person {person_id}")
    role = None
    if person_id != who.person_id:
        # Only the person's own team manager may ask on their behalf.
        if who.actor is None or not can(who.actor, "add_person", p.team_id):
            raise Forbidden(f"{who.person.name} may only ask for their own time off")
        role = require(who.actor, "add_person", p.team_id)
    if to_date < from_date:
        raise ValueError("The end date is before the start date")
    if not (0 <= fraction <= 1):
        raise ValueError("The available share is between 0 (away) and 1 (full)")
    if reason not in REASONS:
        raise ValueError(f"Reason is one of {', '.join(REASONS)}")
    for a in data.availability.get(person_id, []):
        if a.from_date <= to_date and from_date <= a.to_date:
            raise Conflict(f"{p.name} already has {a.reason.lower().replace('_', ' ')} from {a.from_date} to {a.to_date}")
    for r in session.scalars(select(m.TimeOffRequest).where(m.TimeOffRequest.person_id == person_id,
                                                             m.TimeOffRequest.state == "PENDING")):
        if r.from_date <= to_date and from_date <= r.to_date:
            raise Conflict(f"{p.name} already asked for {r.from_date} to {r.to_date}; that request is still waiting")
    at = audit.now(session)
    row = m.TimeOffRequest(request_id=audit.next_id(session, "TOR"), person_id=person_id, team_id=p.team_id,
                           from_date=from_date, to_date=to_date, reason=reason, fraction=fraction,
                           note=(note or "").strip() or None, state="PENDING", requested_at=at)
    session.add(row)
    audit.log_change(session, table="time_off_requests", record_id=row.request_id, field=None, old=None,
                     new=f"PENDING {reason} {fraction:g} {from_date}..{to_date}",
                     actor_user_id=who.actor.user_id if who.actor else who.person_id, acting_role_id=role, at=at,
                     note=row.note)
    session.flush()
    return _view(data, row)


def decide(session: Session, data: Data, actor: Actor, request_id: str, decision: str) -> dict:
    """Approve or deny a waiting request (the person's own team manager only).
    Approving records the time off (intake.add_availability) in the same transaction."""
    r = session.get(m.TimeOffRequest, request_id)
    if r is None:
        raise LookupError(f"No request {request_id}")
    if decision not in ("APPROVED", "DENIED"):
        raise ValueError("The decision is APPROVED or DENIED")
    p = data.persons.get(r.person_id)
    if not can(actor, "add_person", p.team_id if p else r.team_id):
        raise Forbidden(f"Only {p.name if p else 'the person'}'s team manager may decide this request")
    role = require(actor, "add_person", p.team_id if p else r.team_id)
    if r.state != "PENDING":
        raise Conflict(f"This request was already {r.state.lower()}")
    out: dict = {}
    if decision == "APPROVED":
        out = intake.add_availability(session, data, actor, person_id=r.person_id, from_date=r.from_date,
                                      to_date=r.to_date, fraction=r.fraction, reason=r.reason,
                                      description=r.note or f"Approved request {r.request_id}")
        r.availability_id = out["availability_id"]
    at = audit.now(session)
    audit.log_change(session, table="time_off_requests", record_id=r.request_id, field="state", old=r.state,
                     new=decision, actor_user_id=actor.user_id, acting_role_id=role, at=at)
    r.state, r.decided_by, r.decided_at = decision, actor.user_id, at
    session.flush()
    return {**_view(Data(session), r), **{k: v for k, v in out.items() if k != "availability_id"}}
