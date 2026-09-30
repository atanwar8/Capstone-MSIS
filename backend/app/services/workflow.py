"""
Sign-offs, interface contracts, acknowledgements and impediments (golden rules
D06, D08, D12; the data package's transition rules in doc 11).

- Gate sign-off (D08): only a gate approver scoped to that gate signs it. A
  decision is appended; a later decision by the same approver corrects the
  earlier one, which stays in history. QUALIFIED, WAIVED and REJECTED need a
  rationale. The gate's outcome is computed from the sign-offs and its policy.
  When the outcome changes, the program manager and the feeding teams are told.
- Interface contracts (D08): the upstream team's manager proposes new terms as a
  new version; the agreed version becomes CHANGED and stays; the new version waits
  for the receiving team's manager to agree it. Both owner managers and the
  program manager are told of a change.
- Acknowledgements (V-CC-02): the consuming team's manager moves PENDING ->
  ACKNOWLEDGED -> RECEIVED, or disputes with a reason; a dispute is shown to the
  program manager and the owner and changes nothing else (D07).
- Impediments: the owning team's manager or the program manager raises a blocker
  or a risk against a deliverable, escalates or resolves it.
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit, notifications
from .data import Data
from .errors import Conflict
from .gates import gate_outcome
from .rights import Actor, Forbidden, grant, require

SIGN_OUTCOMES = {"APPROVED", "QUALIFIED", "WAIVED", "REJECTED"}
ACK_NEXT = {"PENDING": {"ACKNOWLEDGED", "DISPUTED"}, "ACKNOWLEDGED": {"RECEIVED", "DISPUTED"},
            "DISPUTED": {"ACKNOWLEDGED"}, "RECEIVED": set()}
IMPEDIMENT_NEXT = {"OPEN": {"ESCALATED", "RESOLVED", "ACCEPTED"}, "ESCALATED": {"RESOLVED", "ACCEPTED", "OPEN"},
                   "RESOLVED": set(), "ACCEPTED": set()}


def sign_gate(session: Session, data: Data, actor: Actor, milestone_id: str, outcome: str, rationale: str | None) -> dict:
    ms = session.get(m.Milestone, milestone_id)
    if ms is None or ms.kind != "GATE":
        raise LookupError(f"No gate {milestone_id}")
    role = require(actor, "sign_gate", milestone_id)
    if outcome not in SIGN_OUTCOMES:
        raise ValueError("A sign-off is APPROVED, QUALIFIED, WAIVED or REJECTED")
    if outcome != "APPROVED" and not (rationale or "").strip():
        raise ValueError("Give the rationale for a qualified, waived or rejected sign-off")
    before = gate_outcome(data, milestone_id)["outcome"]
    prior = sorted([a for a in data.approvals if a.kind == "GATE_OUTCOME" and a.target_id == milestone_id
                    and a.approver_role_assignment_id == role], key=lambda a: (a.decided_at, a.approval_id))
    at = audit.now(session)
    apr = m.Approval(approval_id=audit.next_id(session, "APR"), target_type="MILESTONE", target_id=milestone_id,
                     kind="GATE_OUTCOME", approver_role_assignment_id=role, approver_person_id=actor.person_id,
                     outcome=outcome, rationale=rationale, decided_at=at,
                     corrects_approval_id=prior[-1].approval_id if prior else None)
    session.add(apr)
    audit.log_change(session, table="approvals", record_id=apr.approval_id, field="outcome", old=prior[-1].outcome if prior else None,
                     new=outcome, actor_user_id=actor.user_id, acting_role_id=role, at=at, note=rationale)
    session.flush()
    fresh = Data(session)
    after = gate_outcome(fresh, milestone_id)
    if after["outcome"] != before:
        teams = sorted({fresh.deliverables[d].owner_team_id for d in fresh.feeders.get(milestone_id, [])})
        notifications.notify(session, fresh, kind="gate", source_type="approvals", source_id=apr.approval_id,
                             project_id=ms.project_id, title=f"Gate {ms.planning_label} {ms.name}: {after['outcome'].lower().replace('_', ' ')}",
                             detail=after.get("reason"), team_ids=teams, pm=True,
                             severity=3 if after["outcome"] in ("REJECTED", "NEEDS_DECISION") else 2, created_at=at,
                             created_by=actor.user_id, exclude_person=actor.person_id)
    audit.bump_project(session, ms.project_id)
    return {"approval_id": apr.approval_id, "gate": after}


def _latest_version(session: Session, dependency_id: str):
    rows = list(session.scalars(select(m.Handoff).where(m.Handoff.dependency_id == dependency_id).order_by(m.Handoff.version_no)))
    return rows[-1] if rows else None


def change_contract(session: Session, data: Data, actor: Actor, dependency_id: str, terms: str, kind: str | None = None) -> dict:
    """Propose new terms on a dependency: a new handoff version (D08)."""
    dep = session.get(m.Dependency, dependency_id)
    if dep is None:
        raise LookupError(f"No dependency {dependency_id}")
    up = data.deliverables[dep.upstream_id]
    down = data.deliverables[dep.downstream_id]
    role = grant(actor, "change_handoff", up.owner_team_id) or grant(actor, "change_dates")
    if role is None:
        raise Forbidden(f"{actor.name} may not change the contract owned by {data.team_name(up.owner_team_id)}")
    if not (terms or "").strip():
        raise ValueError("State the new terms")
    at = audit.now(session)
    latest = _latest_version(session, dependency_id)
    if latest and latest.state == "PROPOSED" and latest.version_no > 1:
        raise Conflict(f"Version {latest.version_no} is still waiting for {data.team_name(down.owner_team_id)} to agree it")
    if latest and latest.state in ("AGREED", "PROPOSED"):
        audit.set_field(session, latest, "state", "CHANGED", table="handoffs", record_id=latest.handoff_id, actor=actor,
                        at=at, role_id=role.role_assignment_id, note="Terms changed; a new version awaits agreement")
        latest.changed_on = at
    new = m.Handoff(handoff_id=audit.next_id(session, "HO"), dependency_id=dependency_id,
                    kind=kind or (latest.kind if latest else "INTERFACE_CONTRACT"),
                    version_no=(latest.version_no + 1) if latest else 1,
                    previous_version_id=latest.handoff_id if latest else None, terms_summary=terms.strip(),
                    state="PROPOSED", changed_on=at, name=latest.name if latest else f"Contract {up.planning_label} → {down.planning_label}")
    session.add(new)
    audit.log_change(session, table="handoffs", record_id=new.handoff_id, field="state", old=None, new="PROPOSED",
                     actor_user_id=actor.user_id, acting_role_id=role.role_assignment_id, at=at, note=terms.strip())
    session.flush()
    fresh = Data(session)
    notifications.notify(session, fresh, kind="handoff", source_type="handoffs", source_id=new.handoff_id,
                         project_id=dep.project_id, title=f"{new.name}: version {new.version_no} proposed",
                         detail=f"{terms.strip()} · {data.team_name(down.owner_team_id)} has not agreed it yet",
                         deliverable_id=dep.downstream_id, team_ids=[up.owner_team_id], pm=True, severity=3,
                         created_at=at, created_by=actor.user_id, exclude_person=actor.person_id)
    audit.bump_project(session, dep.project_id)
    return {"handoff_id": new.handoff_id, "version": new.version_no}


def agree_contract(session: Session, data: Data, actor: Actor, handoff_id: str) -> dict:
    """The receiving team's manager agrees the latest version (per version, D08)."""
    ho = session.get(m.Handoff, handoff_id)
    if ho is None:
        raise LookupError(f"No handoff {handoff_id}")
    dep = session.get(m.Dependency, ho.dependency_id)
    down = data.deliverables[dep.downstream_id]
    role = require(actor, "agree_handoff", down.owner_team_id)
    latest = _latest_version(session, ho.dependency_id)
    if latest.handoff_id != handoff_id:
        raise Conflict(f"Version {ho.version_no} has been replaced by version {latest.version_no}; agree the latest one")
    if ho.state != "PROPOSED":
        raise Conflict(f"Version {ho.version_no} is {ho.state.lower()}, not waiting for agreement")
    at = audit.now(session)
    audit.set_field(session, ho, "state", "AGREED", table="handoffs", record_id=handoff_id, actor=actor, at=at, role_id=role,
                    note=f"Agreed version {ho.version_no}")
    session.flush()
    fresh = Data(session)
    up = fresh.deliverables[dep.upstream_id]
    notifications.notify(session, fresh, kind="handoff_agreed", source_type="handoffs", source_id=handoff_id,
                         project_id=dep.project_id, title=f"{ho.name}: version {ho.version_no} agreed",
                         detail=f"{fresh.team_name(down.owner_team_id)} agreed the terms", team_ids=[up.owner_team_id],
                         pm=False, severity=1, created_at=at, created_by=actor.user_id, exclude_person=actor.person_id)
    return {"handoff_id": handoff_id, "state": "AGREED"}


def acknowledge(session: Session, data: Data, actor: Actor, consumer_id: str, state: str, note: str | None = None) -> dict:
    cc = session.get(m.DeliverableConsumer, consumer_id)
    if cc is None:
        raise LookupError(f"No consumer link {consumer_id}")
    role = require(actor, "agree_handoff", cc.team_id)            # the consuming team's manager (V-CC-02)
    if state not in ACK_NEXT.get(cc.ack_state, set()):
        raise Conflict(f"{cc.ack_state.lower()} cannot move to {state.lower()}")
    if state == "DISPUTED" and not (note or "").strip():
        raise ValueError("Say what is disputed")
    at = audit.now(session)
    d = data.deliverables[cc.deliverable_id]
    audit.set_field(session, cc, "ack_state", state, table="deliverable_consumers", record_id=consumer_id, actor=actor,
                    at=at, role_id=role, note=note)
    session.flush()
    if state == "DISPUTED":
        fresh = Data(session)
        notifications.notify(session, fresh, kind="ack", pm_reason="dispute", source_type="deliverable_consumers",
                             source_id=consumer_id, revision=len([r for r in fresh.change_log if r.record_id == consumer_id]),
                             project_id=d.project_id, title=f"{fresh.team_name(cc.team_id)} disputes {d.planning_label} {d.name}",
                             detail=note, deliverable_id=cc.deliverable_id, team_ids=[cc.team_id], pm=True, severity=3,
                             created_at=at, created_by=actor.user_id, exclude_person=actor.person_id)
    return {"consumer_id": consumer_id, "ack_state": state}


def raise_impediment(session: Session, data: Data, actor: Actor, deliverable_id: str, *, kind: str, name: str,
                     description: str | None = None, caused_by_dependency_id: str | None = None,
                     target_resolution=None) -> dict:
    d = data.deliverables.get(deliverable_id)
    if d is None:
        raise LookupError(f"No deliverable {deliverable_id}")
    g = grant(actor, "edit_forecast", d.owner_team_id, d.project_id) or grant(actor, "change_dates")
    if g is None:
        raise Forbidden(f"{actor.name} may not raise impediments on {data.team_name(d.owner_team_id)}'s work")
    if kind not in ("BLOCKER", "RISK"):
        raise ValueError("An impediment is a BLOCKER or a RISK")
    if not (name or "").strip():
        raise ValueError("Name the impediment")
    at = audit.now(session)
    im = m.Impediment(impediment_id=audit.next_id(session, "IMP"), deliverable_id=deliverable_id, kind=kind, state="OPEN",
                      name=name.strip(), description=description, caused_by_dependency_id=caused_by_dependency_id,
                      raised_on=data.as_of, target_resolution=target_resolution)
    session.add(im)
    audit.log_change(session, table="impediments", record_id=im.impediment_id, field="state", old=None, new="OPEN",
                     actor_user_id=actor.user_id, acting_role_id=g.role_assignment_id, at=at, note=name)
    session.flush()
    fresh = Data(session)
    notifications.notify(session, fresh, kind="impediment", source_type="impediments", source_id=im.impediment_id,
                         project_id=d.project_id, title=f"{'Blocker' if kind == 'BLOCKER' else 'Risk'} raised: {name.strip()}",
                         detail=description, deliverable_id=deliverable_id, pm=(kind == "BLOCKER"),
                         severity=3 if kind == "BLOCKER" else 2, created_at=at, created_by=actor.user_id,
                         exclude_person=actor.person_id)
    audit.bump_project(session, d.project_id)
    return {"impediment_id": im.impediment_id}


def update_impediment(session: Session, data: Data, actor: Actor, impediment_id: str, state: str, note: str | None = None) -> dict:
    im = session.get(m.Impediment, impediment_id)
    if im is None:
        raise LookupError(f"No impediment {impediment_id}")
    d = data.deliverables[im.deliverable_id]
    g = grant(actor, "edit_forecast", d.owner_team_id, d.project_id) or grant(actor, "change_dates")
    if g is None:
        raise Forbidden(f"{actor.name} may not change impediments on {data.team_name(d.owner_team_id)}'s work")
    if state not in IMPEDIMENT_NEXT.get(im.state, set()):
        raise Conflict(f"{im.state.lower()} cannot move to {state.lower()}")
    at = audit.now(session)
    audit.set_field(session, im, "state", state, table="impediments", record_id=impediment_id, actor=actor, at=at,
                    role_id=g.role_assignment_id, note=note)
    if state == "ESCALATED":
        session.flush()
        fresh = Data(session)
        notifications.notify(session, fresh, kind="impediment", source_type="impediments", source_id=impediment_id,
                             revision=len([r for r in fresh.change_log if r.table_name == "impediments" and r.record_id == impediment_id]),
                             project_id=d.project_id, title=f"Escalated: {im.name}", detail=note,
                             deliverable_id=im.deliverable_id, pm=True, severity=3, created_at=at,
                             created_by=actor.user_id, exclude_person=actor.person_id)
    audit.bump_project(session, d.project_id)
    return {"impediment_id": impediment_id, "state": state}


def remind_contract(session: Session, data: Data, actor: Actor, handoff_id: str) -> dict:
    """Ask the receiving team again to agree the latest version (proposal P10,
    "Notify"). The program manager or the changing team's manager sends it; each
    reminder is its own notification."""
    ho = session.get(m.Handoff, handoff_id)
    if ho is None:
        raise LookupError(f"No handoff {handoff_id}")
    dep = session.get(m.Dependency, ho.dependency_id)
    up, down = data.deliverables[dep.upstream_id], data.deliverables[dep.downstream_id]
    g = grant(actor, "change_dates") or grant(actor, "edit_forecast", up.owner_team_id, up.project_id)
    if g is None:
        raise Forbidden(f"{actor.name} may not send this reminder")
    if ho.state != "PROPOSED":
        raise Conflict(f"Version {ho.version_no} is {ho.state.lower()}; there is nothing to re-agree")
    at = audit.now(session)
    rows = notifications.notify(session, data, kind="handoff", source_type="handoff_reminders",
                                source_id=handoff_id, revision=int(at.timestamp()), project_id=dep.project_id,
                                title=f"{data.team_name(down.owner_team_id)} asked to re-agree contract v{ho.version_no} on "
                                      f"{up.planning_label} → {down.planning_label}",
                                detail=ho.terms_summary, team_ids=[down.owner_team_id], pm=True, severity=3,
                                created_at=at, created_by=actor.user_id, exclude_person=actor.person_id)
    return {"handoff_id": handoff_id, "notified": len(rows)}
