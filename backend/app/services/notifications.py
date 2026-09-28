"""
In-app notifications (golden rule D12). The routing rule is ported from the
frontend's eventRecipients (ripple-ui/src/model.js) so the Inbox reads the same.

Who is told about an event:
- The affected teams, always. For an event about a deliverable: its owning team,
  every team whose deliverable depends on it, and every team that consumes it;
  plus any team the event names. "A team" means the people responsible for it:
  its team manager, its project manager on that project, and the portfolio
  manager over it (the first line each team has; engineer sponsor, 18 Sep,
  23:42). A manager of two affected teams receives one notification (D12).
- The program manager when a gate moves, an interface contract changes, a
  dispute is raised, a blocker or escalation is raised, a forecast slips (every
  slip: slice-6 pick Q6 a, and the engineering-manager sponsor, 18 Sep, 21:48),
  a capacity flag is raised, or a scenario is applied.
- Leadership when a decision is asked of them (an extra budget).
The person who caused the event is not told about their own action.

Every row is unique per event type + source record + revision + recipient (a
database constraint), so re-running the seed or retrying an apply never sends
the same notification twice (D12, D07). Acknowledging or disputing records who
and when; it never undoes the change it is about (D07).
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit
from .data import Data
from .rights import Actor, require

PM_REASONS = {
    "gate": "the program manager because a gate moved",
    "handoff": "the program manager because a contract changed",
    "dispute": "the program manager because a dispute was raised",
    "impediment": "the program manager because a blocker or escalation was raised",
    "forecast": "the program manager because a forecast slipped",
    "capacity": "the program manager because a plan puts someone over capacity",
    "scenario": "the program manager because a scenario was applied",
    "plan": "the program manager because a plan is ready for acceptance",
    "scenario_proposed": "the program manager because a what-if was proposed",
    "decision_made": "the program manager because leadership decided a budget request",
}


def affected_teams(data: Data, deliverable_id: str) -> list[str]:
    """The owner, every downstream owner, and every consuming team of a deliverable."""
    d = data.deliverables[deliverable_id]
    teams = [d.owner_team_id]
    for dep in data.dependencies:
        if dep.upstream_id == deliverable_id and dep.downstream_id in data.deliverables:
            teams.append(data.deliverables[dep.downstream_id].owner_team_id)
    teams += [cc.team_id for cc in data.consumers if cc.deliverable_id == deliverable_id]
    return list(dict.fromkeys(teams))                 # keep order, drop repeats


def responsible_people(data: Data, team_ids: list[str], project_id: str | None) -> dict[str, list[str]]:
    """person_id -> the affected teams they answer for (manager, project manager, portfolio)."""
    out: dict[str, list[str]] = {}
    on = data.as_of
    for r in data.roles:
        if r.team_id not in team_ids or not (r.from_date <= on and (r.to_date is None or r.to_date >= on)):
            continue
        if r.role == "TEAM_MANAGER" or r.role == "PORTFOLIO_MANAGER" or \
                (r.role == "PROJECT_MANAGER" and (r.project_id is None or r.project_id == project_id)):
            out.setdefault(r.person_id, [])
            if r.team_id not in out[r.person_id]:
                out[r.person_id].append(r.team_id)
    return out


def route(data: Data, *, kind: str, project_id: str | None, deliverable_id: str | None = None,
          team_ids: list[str] | None = None, pm: bool = False, leadership: bool = False,
          pm_reason: str | None = None, people: list[str] | None = None) -> dict:
    """Recipients and the rule sentence for one event (computed, never stored on its own)."""
    teams = affected_teams(data, deliverable_id) if deliverable_id else []
    for t in team_ids or []:
        if t not in teams:
            teams.append(t)
    why = ["the owner and every team downstream"] if deliverable_id else (["the teams concerned"] if teams else [])
    recipients: dict[str, set[str]] = {p: {"TEAM"} for p in responsible_people(data, teams, project_id)}
    if pm:
        why.append(PM_REASONS.get(pm_reason or kind, "the program manager"))
        for p in data.people_with_role("PROGRAM_MANAGER"):
            recipients.setdefault(p, set()).add("PM")
    if leadership:
        why.append("leadership because a decision is requested")
        for p in data.people_with_role("LEADERSHIP"):
            recipients.setdefault(p, set()).add("LEADERSHIP")
    if people:
        why.append("the person who asked")
        for p in people:
            recipients.setdefault(p, set()).add("REQUESTER")
    return {"team_ids": teams, "recipients": recipients,
            "rule": "; ".join(why) or "no one: routine change kept in the activity log"}


def notify(session: Session, data: Data, *, kind: str, source_type: str, source_id: str, revision: int = 1,
           project_id: str | None, title: str, detail: str | None = None, deliverable_id: str | None = None,
           team_ids: list[str] | None = None, pm: bool = False, leadership: bool = False, severity: int = 2,
           created_at: dt.datetime, created_by: str | None = None, exclude_person: str | None = None,
           pm_reason: str | None = None, people: list[str] | None = None) -> list[m.Notification]:
    """Write one notification per recipient, skipping any that already exist."""
    r = route(data, kind=kind, project_id=project_id, deliverable_id=deliverable_id, team_ids=team_ids,
              pm=pm, leadership=leadership, pm_reason=pm_reason, people=people)
    existing = {n.recipient_person_id for n in session.scalars(select(m.Notification).where(
        m.Notification.event_type == kind, m.Notification.source_type == source_type,
        m.Notification.source_id == source_id, m.Notification.revision == revision))}
    rows = []
    for person_id in sorted(r["recipients"]):
        if person_id == exclude_person or person_id in existing:
            continue
        n = m.Notification(notification_id=audit.next_id(session, "NTF", 6), recipient_person_id=person_id,
                           project_id=project_id, event_type=kind, source_type=source_type, source_id=source_id,
                           revision=revision, title=title, detail=detail, rule=r["rule"],
                           audience="+".join(sorted(r["recipients"][person_id])), team_ids=r["team_ids"],
                           severity=severity, deliverable_id=deliverable_id, created_at=created_at,
                           created_by=created_by, ack_state="UNREAD")
        session.add(n)
        rows.append(n)
    session.flush()
    return rows


def as_dict(n: m.Notification, data: Data) -> dict:
    by = data.person_by_user.get(n.created_by) if n.created_by else None
    acker = data.person_by_user.get(n.ack_by) if n.ack_by else None
    return {"id": n.notification_id, "kind": n.event_type, "title": n.title, "detail": n.detail, "rule": n.rule,
            "audience": n.audience, "team_ids": n.team_ids or [], "severity": n.severity,
            "project_id": n.project_id, "deliverable_id": n.deliverable_id, "source_type": n.source_type,
            "source_id": n.source_id, "revision": n.revision, "at": n.created_at.isoformat(),
            "by_name": by.name if by else None, "ack_state": n.ack_state, "ack_by_name": acker.name if acker else None,
            "ack_at": n.ack_at.isoformat() if n.ack_at else None, "ack_note": n.ack_note}


def feed(session: Session, data: Data, actor: Actor, project_id: str | None = None) -> list[dict]:
    """The actor's own notifications, newest first."""
    q = select(m.Notification).where(m.Notification.recipient_person_id == actor.person_id)
    if project_id:
        q = q.where(m.Notification.project_id == project_id)
    rows = session.scalars(q.order_by(m.Notification.created_at.desc(), m.Notification.notification_id.desc()))
    return [as_dict(n, data) for n in rows]


def respond(session: Session, data: Data, actor: Actor, notification_id: str, state: str, note: str | None) -> m.Notification:
    """Acknowledge or dispute one's own notification. A dispute tells the program
    manager (a visible issue), and changes nothing else (D07, D08)."""
    if state not in ("ACKNOWLEDGED", "DISPUTED"):
        raise ValueError("A notification is acknowledged or disputed")
    n = session.get(m.Notification, notification_id)
    if n is None or n.recipient_person_id != actor.person_id:
        raise LookupError("No such notification for this person")
    require(actor, "acknowledge")
    if state == "DISPUTED" and not (note or "").strip():
        raise ValueError("Say what is disputed, so the program manager can act on it")
    at = audit.now(session)
    old = n.ack_state
    n.ack_state, n.ack_by, n.ack_at, n.ack_note = state, actor.user_id, at, (note or None)
    audit.log_change(session, table="notifications", record_id=n.notification_id, field="ack_state", old=old,
                     new=state, actor_user_id=actor.user_id, acting_role_id=None, at=at, note=note)
    if state == "DISPUTED":
        notify(session, data, kind="dispute", source_type="notifications", source_id=n.notification_id,
               project_id=n.project_id, title=f"{actor.name} disputes: {n.title}", detail=note,
               deliverable_id=None, team_ids=None, pm=True, severity=3, created_at=at, created_by=actor.user_id,
               exclude_person=actor.person_id)
    return n


def unread_count(session: Session, actor: Actor) -> int:
    return len(list(session.scalars(select(m.Notification.notification_id).where(
        m.Notification.recipient_person_id == actor.person_id, m.Notification.ack_state == "UNREAD"))))
