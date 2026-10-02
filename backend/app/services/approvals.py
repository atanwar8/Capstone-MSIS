"""
Leadership budget decisions (charter F14; golden rules D03, D06, D07; proposal P19).

Two kinds of request reach leadership, both as an APPROVAL of kind
BUDGET_APPROVAL with outcome PENDING:
- the program manager sends a project's plan roll-up with a note ("send to
  leadership"): the amount is the forecast total at that moment;
- a what-if that adds cost (raised by the scenario service): the amount is the
  added cost.
Leadership approves or rejects. Decisions are appended: the decision is a new
approval row that corrects the pending one, which stays in history. Approving a
project roll-up sets the project's approved budget; approving a scenario's extra
cost lets the program manager apply it (D07). Only leadership decides budgets
(D06: a portfolio manager does not gain this right from its read-only view), and
only privileged roles see the amounts.
"""
from __future__ import annotations

from sqlalchemy.orm import Session

from .. import models as m
from . import audit, notifications
from .cost import project_cost
from .data import Data
from .errors import Conflict
from .rights import Actor, require


def project_of_request(data: Data, a) -> str | None:
    if a.target_type == "PROJECT":
        return a.target_id
    s = data.scenarios.get(a.target_id) if a.target_type == "SCENARIO" else None
    return s.project_id if s else None


def pending(data: Data, project_id: str | None = None) -> list:
    """Budget requests still waiting for a decision, oldest first."""
    corrected = {a.corrects_approval_id for a in data.approvals if a.corrects_approval_id}
    return sorted([a for a in data.approvals if a.kind == "BUDGET_APPROVAL" and a.outcome == "PENDING"
                   and a.approval_id not in corrected
                   and (project_id is None or project_of_request(data, a) == project_id)],
                  key=lambda a: (a.decided_at, a.approval_id))


def request_budget(session: Session, data: Data, actor: Actor, project_id: str, note: str | None = None) -> m.Approval:
    """The program manager sends the plan roll-up to leadership (P19)."""
    role = require(actor, "send_to_leadership")
    if project_id not in data.projects:
        raise LookupError(f"No project {project_id}")
    if any(a.target_type == "PROJECT" for a in pending(data, project_id)):
        raise Conflict("A budget request for this project is already waiting for leadership")
    cost = project_cost(data, project_id)          # includes any labelled estimate for unnamed hours (D03)
    at = audit.now(session)
    apr = m.Approval(approval_id=audit.next_id(session, "APR"), target_type="PROJECT", target_id=project_id,
                     kind="BUDGET_APPROVAL", approver_role_assignment_id=None, approver_person_id=None, outcome="PENDING",
                     rationale=note, amount_cents=cost["forecast_total"] * 100, requested_by=actor.user_id, decided_at=at)
    session.add(apr)
    audit.log_change(session, table="approvals", record_id=apr.approval_id, field="outcome", old=None, new="PENDING",
                     actor_user_id=actor.user_id, acting_role_id=role, at=at, note=note or "Plan roll-up sent to leadership")
    session.flush()
    p = data.projects[project_id]
    notifications.notify(session, Data(session), kind="decision", source_type="approvals", source_id=apr.approval_id,
                         project_id=project_id, title=f"Budget decision requested: {p.short_name or p.name}",
                         detail=note or "The program manager sent the resource plan roll-up for approval",
                         team_ids=[], leadership=True, severity=3, created_at=at, created_by=actor.user_id,
                         exclude_person=actor.person_id)
    return apr


def decide_budget(session: Session, data: Data, actor: Actor, approval_id: str, outcome: str, note: str | None = None) -> m.Approval:
    """Leadership approves or rejects a pending budget request. A reason is kept
    when given; D07 does not require one for either outcome, so none is demanded."""
    role = require(actor, "approve_budget")
    req = session.get(m.Approval, approval_id)
    if req is None or req.kind != "BUDGET_APPROVAL":
        raise LookupError(f"No budget request {approval_id}")
    if req.outcome != "PENDING" or any(a.corrects_approval_id == approval_id for a in data.approvals):
        raise Conflict(f"{approval_id} has already been decided")
    if outcome not in ("APPROVED", "REJECTED"):
        raise ValueError("A budget decision is APPROVED or REJECTED")
    at = audit.now(session)
    dec = m.Approval(approval_id=audit.next_id(session, "APR"), target_type=req.target_type, target_id=req.target_id,
                     kind="BUDGET_APPROVAL", approver_role_assignment_id=role, approver_person_id=actor.person_id,
                     outcome=outcome, rationale=note, amount_cents=req.amount_cents, requested_by=req.requested_by,
                     decided_at=at, corrects_approval_id=approval_id)
    session.add(dec)
    audit.log_change(session, table="approvals", record_id=dec.approval_id, field="outcome", old="PENDING", new=outcome,
                     actor_user_id=actor.user_id, acting_role_id=role, at=at, note=note)
    if req.target_type == "PROJECT" and outcome == "APPROVED":
        p = session.get(m.Project, req.target_id)
        audit.set_field(session, p, "approved_budget_cents", req.amount_cents, table="projects", record_id=p.project_id,
                        actor=actor, at=at, role_id=role, note=f"Budget approved ({dec.approval_id})")
    session.flush()
    requester = data.person_by_user.get(req.requested_by)
    notifications.notify(session, Data(session), kind="decision_made", source_type="approvals", source_id=dec.approval_id,
                         project_id=project_of_request(data, req), title=f"Leadership {outcome.lower()} the budget request",
                         detail=note or "No note given", team_ids=[], pm=True, pm_reason="decision_made", severity=2, created_at=at,
                         created_by=actor.user_id, exclude_person=actor.person_id,
                         people=[requester.person_id] if requester else None)
    return dec
