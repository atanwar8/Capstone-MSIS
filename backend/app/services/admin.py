"""
Assumptions, rates and non-labour cost lines (golden rules D03, D12; W4 19:39:
state the assumptions so they can be changed).

- Assumptions are versioned: a change writes a new version that supersedes the
  current one of the same key; the old version stays (state SUPERSEDED), so a
  scenario always names the exact version its numbers used (D12). The program
  manager maintains project-wide assumptions (D12).
- Rates are versioned by effective date: a new rate for a level starts on a date
  and closes the previous one the day before. Only the program manager changes
  rates, and only privileged roles read them (D03, D06).
- Non-labour cost lines (tools, licences, consultants, overhead) are entered by
  the program manager (D03; W5 25:19). A consultant is either a cost line or a
  person with allocations, never both.
"""
from __future__ import annotations

import datetime as dt
import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit
from .data import Data
from .errors import Conflict
from .rights import Actor, require, restricted_assumption_ids

LEVELS = ("JUNIOR", "MID", "SENIOR", "LEAD", "POOL")
COST_KINDS = ("TOOL", "LICENSE", "CONSULTANT", "OVERHEAD")


def _validate(key: str, value):
    if key == "ramp.new_to_project":
        if not (isinstance(value, list) and 1 <= len(value) <= 12 and all(isinstance(x, (int, float)) and 0 < x <= 1 for x in value)):
            raise ValueError("The ramp-up curve is a list of weekly shares between 0 and 1, e.g. [0.5, 0.75, 0.9, 1.0]")
        if any(b < a for a, b in zip(value, value[1:])) or value[-1] != 1:
            raise ValueError("The ramp-up curve rises week by week and ends at 1 (fully productive)")
    if key == "ramp.default_familiarity" and value not in ("FAMILIAR", "NEW_TO_PROJECT"):
        raise ValueError("The default is FAMILIAR or NEW_TO_PROJECT")
    return value


def assumptions(data: Data, include_superseded: bool = False, privileged: bool = True) -> list[dict]:
    """The assumption register; restricted entries are omitted for non-privileged roles (D06)."""
    hidden = set() if privileged else restricted_assumption_ids(data)
    rows = sorted((a for a in data.assumptions.values() if a.assumption_id not in hidden), key=lambda a: a.assumption_id)
    return [{"assumption_id": a.assumption_id, "key": a.key, "statement": a.statement, "rationale": a.rationale,
             "category": a.category, "value": json.loads(a.value) if a.value else None, "unit": a.unit,
             "state": a.state, "supersedes_id": a.supersedes_id, "stated_by": a.stated_by,
             "stated_on": a.stated_on.isoformat() if a.stated_on else None, "impact_if_wrong": a.impact_if_wrong}
            for a in rows if include_superseded or a.state != "SUPERSEDED"]


def update_assumption(session: Session, data: Data, actor: Actor, key: str, value, statement: str | None = None,
                      rationale: str | None = None) -> m.Assumption:
    role = require(actor, "edit_assumptions")
    current = sorted([a for a in data.assumptions.values() if a.key == key and a.state != "SUPERSEDED"],
                     key=lambda a: a.assumption_id)
    if not current:
        raise LookupError(f"No assumption {key}")
    old = session.get(m.Assumption, current[-1].assumption_id)
    value = _validate(key, value)
    at = audit.now(session)
    new = m.Assumption(assumption_id=audit.next_id(session, "ASM"), key=key, statement=statement or old.statement,
                       rationale=rationale or old.rationale, category=old.category, value=json.dumps(value), unit=old.unit,
                       scope_type=old.scope_type, scope_id=old.scope_id, state="STATED", supersedes_id=old.assumption_id,
                       stated_by=actor.user_id, stated_on=data.as_of, impact_if_wrong=old.impact_if_wrong)
    session.add(new)
    audit.set_field(session, old, "state", "SUPERSEDED", table="assumptions", record_id=old.assumption_id, actor=actor,
                    at=at, role_id=role, note=f"Superseded by {new.assumption_id}")
    audit.log_change(session, table="assumptions", record_id=new.assumption_id, field="value", old=old.value,
                     new=new.value, actor_user_id=actor.user_id, acting_role_id=role, at=at, note=key)
    for p in session.scalars(select(m.Project)):
        p.revision = (p.revision or 1) + 1
    return new


def rates(data: Data) -> list[dict]:
    return [{"rate_card_id": r.rate_card_id, "level": r.level, "hourly_rate": r.hourly_rate_cents / 100,
             "currency": r.currency, "effective_from": r.effective_from.isoformat(),
             "effective_to": r.effective_to.isoformat() if r.effective_to else None, "assumption_id": r.assumption_id}
            for r in sorted(data.rate_cards, key=lambda r: (r.level, r.effective_from))]


def set_rate(session: Session, data: Data, actor: Actor, level: str, hourly_rate: float, effective_from: dt.date | None = None) -> m.RateCard:
    role = require(actor, "edit_rates")
    if level not in LEVELS:
        raise ValueError(f"Level is one of {', '.join(LEVELS)}")
    if hourly_rate is None or hourly_rate <= 0:
        raise ValueError("The hourly rate is more than zero")
    start = effective_from or data.as_of
    at = audit.now(session)
    for r in session.scalars(select(m.RateCard).where(m.RateCard.level == level)):
        if r.effective_from >= start:
            raise Conflict(f"A {level.lower()} rate already starts on or after {start}; change that one instead")
        if r.effective_to is None or r.effective_to >= start:
            audit.set_field(session, r, "effective_to", start - dt.timedelta(days=1), table="rate_cards",
                            record_id=r.rate_card_id, actor=actor, at=at, role_id=role)
    card = m.RateCard(rate_card_id=audit.next_id(session, "RC"), level=level, hourly_rate_cents=int(round(hourly_rate * 100)),
                      currency="USD", effective_from=start, effective_to=None, assumption_id="ASM-A03")
    session.add(card)
    audit.log_change(session, table="rate_cards", record_id=card.rate_card_id, field="hourly_rate_cents", old=None,
                     new=card.hourly_rate_cents, actor_user_id=actor.user_id, acting_role_id=role, at=at,
                     note=f"{level} from {start}")
    return card


def add_cost_item(session: Session, data: Data, actor: Actor, project_id: str, kind: str, description: str, amount: float,
                  planned_on: dt.date | None = None) -> m.CostItem:
    role = require(actor, "edit_cost_items")
    if project_id not in data.projects:
        raise LookupError(f"No project {project_id}")
    if kind not in COST_KINDS:
        raise ValueError(f"Kind is one of {', '.join(COST_KINDS)}")
    if not (description or "").strip():
        raise ValueError("Describe the cost")
    if amount is None or amount < 0:
        raise ValueError("The amount is zero or more")
    at = audit.now(session)
    ci = m.CostItem(cost_item_id=audit.next_id(session, "CI"), project_id=project_id, kind=kind, description=description.strip(),
                    amount_cents=int(round(amount * 100)), planned_on=planned_on, created_by=actor.user_id, created_at=at)
    session.add(ci)
    audit.log_change(session, table="cost_items", record_id=ci.cost_item_id, field=None, old=None,
                     new=f"{kind} {ci.amount_cents}", actor_user_id=actor.user_id, acting_role_id=role, at=at, note=description)
    audit.bump_project(session, project_id)
    return ci


def remove_cost_item(session: Session, data: Data, actor: Actor, cost_item_id: str) -> None:
    role = require(actor, "edit_cost_items")
    ci = session.get(m.CostItem, cost_item_id)
    if ci is None:
        raise LookupError(f"No cost line {cost_item_id}")
    at = audit.now(session)
    audit.log_change(session, table="cost_items", record_id=cost_item_id, field=None, old=f"{ci.kind} {ci.amount_cents}",
                     new=None, actor_user_id=actor.user_id, acting_role_id=role, at=at, note="Cost line removed")
    audit.bump_project(session, ci.project_id)
    session.delete(ci)
