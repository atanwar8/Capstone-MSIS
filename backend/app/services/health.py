"""
Derived health, attention items and project completion (golden rule D09).

Health is never stored (invariant I-13). For the first integration the server
keeps the frontend's precedence and labels exactly (public/ripple.logic.js), so
the screens read the same words; these thresholds are recorded as POC
assumptions, not sponsor facts. What changes (D08, D09): a gate counts as passed
only when its sign-offs roll up to PASSED, not because a state was typed.

Precedence per deliverable: cancelled -> closed (done) -> open blocker (blocked)
-> at risk (a forecast past the planned end, an open or escalated risk, feeding
an overdue unpassed gate, or past its end undelivered) -> done (delivered, or
accepted and 100 % complete) -> on plan.

20 Nov 2026 (Aryan: "C-15 shows that it's late because someone is away"): the
forecast past the planned end includes Ripple's own, not only a team's check-in:
when someone's planned hours wait for them (away, moved off, double-booked;
services/absence.py) and that pushes the deliverable past its planned end, it is
at risk, and the reason names them, so the status beside a date that moved says
why it moved.
"""
from __future__ import annotations

from .data import Data
from .gates import gate_outcome, handoff_flags

DONE, ON_PLAN, AT_RISK, BLOCKED, CANCELLED = "done", "on_plan", "at_risk", "blocked", "cancelled"


def _gate_passed(data: Data, milestone_id: str, cache: dict) -> bool:
    if milestone_id not in cache:
        cache[milestone_id] = gate_outcome(data, milestone_id)["outcome"] == "PASSED"
    return cache[milestone_id]


def _waiting(data: Data, deliverable_id: str, cache: dict) -> dict | None:
    """The shortfall that pushes this deliverable (absence.effects), one call per project."""
    from .absence import effects
    pr = data.deliverables[deliverable_id].project_id
    key = ("waits", pr)
    if key not in cache:
        try:
            cache[key] = effects(data, pr)
        except Exception:                       # a schedule that cannot be computed has no shortfalls to show
            cache[key] = {}
    return cache[key].get(deliverable_id)


def deliverable_health(data: Data, deliverable_id: str, cache: dict | None = None) -> dict:
    cache = {} if cache is None else cache
    c = data.deliverables[deliverable_id]
    as_of = data.as_of
    if c.lifecycle == "CANCELLED":
        return {"level": CANCELLED, "reason": "Deliverable cancelled", "computed": True}
    if c.lifecycle == "CLOSED":
        return {"level": DONE, "reason": "Closed", "computed": True}
    imps = [i for i in data.impediments if i.deliverable_id == deliverable_id]
    blockers = [i for i in imps if i.kind == "BLOCKER" and i.state == "OPEN"]
    if blockers:
        return {"level": BLOCKED, "reason": "Open blocker: " + blockers[0].name,
                "impediments": [i.impediment_id for i in blockers], "computed": True}
    reasons = []
    u = data.latest_update(deliverable_id)
    if u and u.forecast_end and u.forecast_end > c.planned_end:
        reasons.append(f"Forecast {u.forecast_end.isoformat()} past planned end {c.planned_end.isoformat()}")
    w = _waiting(data, deliverable_id, cache)
    if w and w["end"] and w["end"] > c.planned_end and not (u and u.forecast_end and u.forecast_end >= w["end"]):
        who = "; ".join(f"{x['name']} {x['reason']}, {x['waiting_hours']:g} h waiting" for x in w["people"] if x["waiting_hours"] > 0)
        reasons.append(f"{who}: forecast {w['end'].isoformat()} past planned end {c.planned_end.isoformat()}")
    risks = [i for i in imps if i.kind == "RISK" and i.state in ("OPEN", "ESCALATED")]
    if risks:
        reasons.append("Open risk: " + risks[0].name)
    for ms_id in data.feeds.get(deliverable_id, []):
        ms = data.milestones[ms_id]
        if ms.kind == "GATE" and ms.planned_date < as_of and not _gate_passed(data, ms_id, cache):
            reasons.append("Feeds overdue gate " + (ms.planning_label or ms.milestone_id))
    if c.planned_end < as_of and c.lifecycle not in ("DELIVERED", "ACCEPTED"):
        reasons.append("Past planned end, not delivered")
    if reasons:
        return {"level": AT_RISK, "reason": "; ".join(reasons), "impediments": [i.impediment_id for i in risks], "computed": True}
    if c.lifecycle == "DELIVERED" or (c.lifecycle == "ACCEPTED" and u and u.total and u.done is not None and u.done >= u.total):
        return {"level": DONE, "reason": "Delivered / accepted-and-complete on plan", "computed": True}
    return {"level": ON_PLAN, "reason": "In window, forecast within planned end", "computed": True}


def all_health(data: Data, project_id: str | None = None) -> dict[str, dict]:
    cache: dict = {}
    return {k: deliverable_health(data, k, cache) for k, d in data.deliverables.items()
            if project_id is None or d.project_id == project_id}


def team_health(data: Data, team_id: str, project_id: str, health: dict) -> str:
    levels = [health[d.deliverable_id]["level"] for d in data.deliverables.values()
              if d.owner_team_id == team_id and d.project_id == project_id and d.lifecycle != "CANCELLED"]
    if BLOCKED in levels:
        return BLOCKED
    if AT_RISK in levels:
        return AT_RISK
    if levels and all(l == DONE for l in levels):
        return DONE
    return ON_PLAN


def gate_health(data: Data, milestone_id: str, health: dict) -> dict:
    ms = data.milestones[milestone_id]
    if ms.kind == "GATE" and gate_outcome(data, milestone_id)["outcome"] == "PASSED":
        return {"level": DONE, "reason": "Passed", "computed": True}
    order = [ON_PLAN, DONE, AT_RISK, BLOCKED]
    worst, why = ON_PLAN, "All feeders on plan"
    for d_id in data.feeders.get(milestone_id, []):
        h = health[d_id]
        if h["level"] in order and order.index(h["level"]) > order.index(worst):
            worst, why = h["level"], (data.deliverables[d_id].planning_label or d_id) + ": " + h["reason"]
    if ms.kind == "GATE" and ms.planned_date < data.as_of:
        return {"level": BLOCKED if worst == BLOCKED else AT_RISK,
                "reason": f"Gate overdue ({ms.planned_date.isoformat()}); {why}", "overdue": True, "computed": True}
    return {"level": worst, "reason": why, "computed": True}


def attention_items(data: Data, project_id: str) -> list[dict]:
    """The frictions a manager should look at first, severity-ranked (ported)."""
    out = []
    in_project = lambda d_id: data.deliverables[d_id].project_id == project_id
    for i in data.impediments:
        if not in_project(i.deliverable_id):
            continue
        if i.kind == "BLOCKER" and i.state == "OPEN":
            out.append({"severity": 3, "type": "blocker", "ref": i.deliverable_id, "title": i.name, "detail": i.description})
        if i.kind == "RISK" and i.state == "ESCALATED":
            out.append({"severity": 3, "type": "escalated_risk", "ref": i.deliverable_id, "title": i.name, "detail": i.description})
        if i.kind == "RISK" and i.state == "OPEN":
            out.append({"severity": 2, "type": "risk", "ref": i.deliverable_id, "title": i.name, "detail": i.description})
    for ms in data.milestones.values():
        if ms.project_id == project_id and ms.kind == "GATE" and ms.planned_date < data.as_of and gate_outcome(data, ms.milestone_id)["outcome"] != "PASSED":
            out.append({"severity": 3, "type": "gate_overdue", "ref": ms.milestone_id,
                        "title": f"Gate {ms.planning_label or ms.milestone_id} overdue", "detail": f"{ms.name} — due {ms.planned_date.isoformat()}"})
    flags = handoff_flags(data)
    for h in data.handoffs:
        dep = next(d for d in data.dependencies if d.dependency_id == h.dependency_id)
        if dep.project_id == project_id and flags.get(h.handoff_id) and h.state == "PROPOSED":
            out.append({"severity": 3, "type": "contract_unagreed", "ref": h.handoff_id,
                        "title": "Interface contract changed, receiver has not re-agreed", "detail": h.terms_summary})
    for cc in data.consumers:
        if not in_project(cc.deliverable_id):
            continue
        d = data.deliverables[cc.deliverable_id]
        team = data.teams[cc.team_id].name
        if cc.ack_state == "DISPUTED":
            out.append({"severity": 3, "type": "handoff_disputed", "ref": d.deliverable_id,
                        "title": f"{team} disputes {d.planning_label or d.deliverable_id}", "detail": d.name})
        elif cc.ack_state == "PENDING":
            out.append({"severity": 1, "type": "ack_pending", "ref": d.deliverable_id,
                        "title": f"{team} has not acknowledged {d.planning_label or d.deliverable_id}", "detail": d.name})
    corrected = {a.corrects_approval_id for a in data.approvals if a.corrects_approval_id}
    for a in data.approvals:
        target_project = (data.milestones[a.target_id].project_id if a.target_type == "MILESTONE" and a.target_id in data.milestones
                          else data.deliverables[a.target_id].project_id if a.target_id in data.deliverables else None)
        if a.outcome in ("QUALIFIED", "WAIVED") and target_project == project_id and a.approval_id not in corrected:
            out.append({"severity": 2, "type": "approval_" + a.outcome.lower(), "ref": a.target_id,
                        "title": f"{a.outcome} approval: {a.kind}", "detail": a.rationale})
    return sorted(out, key=lambda x: -x["severity"])


def project_completion(data: Data, project_id: str) -> dict:
    """D09: complete only when every non-cancelled deliverable is closed and every
    gate has passed. A date passing or 100 % progress alone is not completion;
    an empty project is not complete; a cancelled item stays in history."""
    ds = [d for d in data.deliverables.values() if d.project_id == project_id]
    gates = [x for x in data.milestones.values() if x.project_id == project_id and x.kind == "GATE"]
    open_ds = [d.deliverable_id for d in ds if d.lifecycle not in ("CLOSED", "CANCELLED")]
    open_gates = [g.milestone_id for g in gates if gate_outcome(data, g.milestone_id)["outcome"] != "PASSED"]
    complete = bool(ds) and not open_ds and not open_gates
    return {"complete": complete, "open_deliverables": len(open_ds), "open_gates": len(open_gates),
            "reason": ("No deliverables yet" if not ds else "Complete" if complete else
                       f"{len(open_ds)} deliverables not closed, {len(open_gates)} gates not passed"), "computed": True}
