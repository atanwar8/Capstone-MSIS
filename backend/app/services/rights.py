"""
Who may do and see what (golden rule D06), enforced on the server.

What the sponsors said: seeing each other's work is fine; changing another team's
data is the problem (18 Sep, 26:55-27:15); budget, hard-stop dates and buffers
belong to the program or portfolio manager and leadership, and teams must not see
buffers (28:44-30:30); the users are managers and above, never engineers
(31:09-31:29); the program manager creates the project and staffs teams, the team
manager staffs people (23:16).

What D06 adds, approved 28 Sep 2026:
- Rights come from scoped role assignments, not from the P1/P2/P3 view.
- Budget, rates, buffers and the hard stop are returned only to the program
  manager, a portfolio manager or leadership; team-manager responses, exports,
  errors and scenario explanations omit them, not merely hide them.
- Leadership and portfolio managers are read-only for ordinary facts; leadership
  keeps its budget-approval right; a gate is signed only by its scoped approvers;
  a portfolio manager does not gain budget approval from its view.
- A team's project manager enters that team's progress and forecasts on their
  project, but not its staffing plan.
- A person's roles combine within their actual scopes (a manager of two teams
  edits both teams' plans).

Scopes. A team manager's role is scoped to the team, for every project (the
manager staffs people from their team whatever the project). A project manager's
role is scoped to a team on one project. A gate approver's role is scoped to one
gate. Program-wide roles have no team.

`grant()` returns the role assignment that allows an action, so every write can
record the acting role in the change log; `can()` is the yes/no form. This
mirrors ripple-ui/src/rights.js so the screens and the server agree.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass, field

from .data import Data

BASE_VIEW = {"PROGRAM_MANAGER": "P1", "TEAM_MANAGER": "P2", "PROJECT_MANAGER": "P2",
             "LEADERSHIP": "P3", "PORTFOLIO_MANAGER": "P3"}
PRIVILEGED_ROLES = {"PROGRAM_MANAGER", "PORTFOLIO_MANAGER", "LEADERSHIP"}
PM_ONLY = {"create_team", "create_project", "request_plan", "accept_plan", "apply_scenario", "change_dates",
           "edit_assumptions", "send_to_leadership", "decide_scenario", "edit_rates", "edit_cost_items",
           "reset_demo"}          # 19 Nov 2026: the app's Reset demo (services/demo.py)


class Forbidden(Exception):
    """Raised when an actor tries something their roles do not allow. The message
    never carries a restricted value (D06)."""


@dataclass
class Actor:
    person_id: str
    user_id: str | None
    name: str
    roles: list = field(default_factory=list)       # active RoleAssignment rows

    def has(self, role: str) -> bool:
        return any(r.role == role for r in self.roles)

    def first(self, role: str):
        return next((r for r in sorted(self.roles, key=lambda r: r.role_assignment_id) if r.role == role), None)

    def teams_with(self, *roles: str, project_id: str | None = None) -> set[str]:
        """Teams on which the actor holds one of `roles`; a project-scoped role
        counts only on its own project."""
        return {r.team_id for r in self.roles if r.role in roles and r.team_id
                and (project_id is None or r.project_id is None or r.project_id == project_id)}

    @property
    def view(self) -> str:
        if self.has("PROGRAM_MANAGER"):
            return "P1"
        if self.has("TEAM_MANAGER") or self.has("PROJECT_MANAGER"):
            return "P2"
        return "P3"

    @property
    def privileged(self) -> bool:
        return any(self.has(r) for r in PRIVILEGED_ROLES)


def actor_for(data: Data, user_or_person_id: str, on: dt.date | None = None) -> Actor:
    p = data.person_by_user.get(user_or_person_id) or data.persons.get(user_or_person_id)
    if p is None or not p.has_login:
        raise Forbidden("Unknown or non-login person")
    return Actor(p.person_id, p.user_id, p.name, data.active_roles(p.person_id, on))


def _team_role(actor: Actor, roles: tuple[str, ...], team_id: str | None, project_id: str | None):
    return next((r for r in sorted(actor.roles, key=lambda r: r.role_assignment_id)
                 if r.role in roles and r.team_id == team_id
                 and (r.project_id is None or project_id is None or r.project_id == project_id)), None)


def grant(actor: Actor, right: str, target: str | None = None, project_id: str | None = None):
    """The role assignment that allows `right` on `target`, or None."""
    if right in ("see_cost", "see_buffer", "see_hard_stop", "see_rates"):
        return next((r for r in actor.roles if r.role in PRIVILEGED_ROLES), None)
    if right in PM_ONLY:
        return actor.first("PROGRAM_MANAGER")
    if right in ("edit_plan", "add_person", "agree_handoff", "change_handoff"):   # the owning (or receiving) team's manager
        return _team_role(actor, ("TEAM_MANAGER",), target, None)
    if right == "edit_forecast":                         # check-ins: the team's manager or its project manager
        return (_team_role(actor, ("TEAM_MANAGER",), target, None)
                or _team_role(actor, ("PROJECT_MANAGER",), target, project_id))
    if right == "approve_budget":
        return actor.first("LEADERSHIP")
    if right == "sign_gate":
        return next((r for r in actor.roles if r.role == "GATE_APPROVER" and r.milestone_id == target), None)
    if right == "propose_scenario":                      # anyone who enters facts may ask a what-if
        return actor.first("PROGRAM_MANAGER") or actor.first("TEAM_MANAGER") or actor.first("PROJECT_MANAGER")
    if right in ("acknowledge", "act"):                  # P3 reads, it does not act on ordinary facts
        return None if actor.view == "P3" else (actor.roles[0] if actor.roles else None)
    return None


def can(actor: Actor, right: str, target: str | None = None, project_id: str | None = None) -> bool:
    return grant(actor, right, target, project_id) is not None


def require(actor: Actor, right: str, target: str | None = None, project_id: str | None = None) -> str | None:
    """Raise Forbidden unless allowed; return the acting role assignment ID."""
    g = grant(actor, right, target, project_id)
    if g is None:
        raise Forbidden(f"{actor.name} may not {right.replace('_', ' ')}" + (f" for {target}" if target else ""))
    return g.role_assignment_id


# -- what counts as restricted information (D06), in one place -------------------
RESTRICTED_ASSUMPTION_KEYS = {"rates.synthetic_levels"}


def restricted_assumption_ids(data: Data) -> set[str]:
    """Assumptions that carry a restricted value: those linked to the value of a
    PRIVILEGED constraint (the hard stop's date, the buffer's size: ASM-0025,
    ASM-0026) and the rate card (ASM-A03). The rule follows the data, so a new
    privileged constraint's assumption is withheld without a code change."""
    privileged = {c.constraint_id for c in data.constraints if c.visibility == "PRIVILEGED"}
    out = {ra.assumption_id for ra in data.record_assumptions
           if ra.target_type == "CONSTRAINT" and ra.target_id in privileged and ra.field_name in ("date_value", "numeric_value")}
    out |= {a.assumption_id for a in data.assumptions.values() if a.key in RESTRICTED_ASSUMPTION_KEYS}
    return out


def restricted_change(data: Data, table: str, record_id: str, field: str | None) -> bool:
    """A change-log row a non-privileged role must not receive: budgets, rates, cost
    lines, privileged constraints and restricted assumptions."""
    if table == "projects" and field == "approved_budget_cents":
        return True
    if table in ("rate_cards", "cost_items"):
        return True
    if table == "constraints":
        c = next((c for c in data.constraints if c.constraint_id == record_id), None)
        return c is None or c.visibility == "PRIVILEGED"
    if table == "assumptions":
        return record_id in restricted_assumption_ids(data)
    return False
