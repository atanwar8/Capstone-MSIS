"""
Deterministic suggestions (golden rule D12; charter F16; W5 12:11: flag a
resource becoming overloaded and suggest another with room; the manager can
reject or override).

Every suggestion here comes from the same calculations the screens use
(capacity, schedule, cost), names its inputs, and applies nothing. A later
language assistant may phrase these, but may not invent people, hours or dates,
and may not apply anything itself (D12). Suggestions only name people and hours
the asking person may already see; cost appears only for privileged roles (D06).
"""
from __future__ import annotations

import datetime as dt

from .capacity import check_request, person_window
from .data import Data
from .events import fmt_date


def free_people(data: Data, team_ids: list[str], start: dt.date, end: dt.date, min_hours: float = 0.0,
                exclude: set | None = None) -> list[dict]:
    """People in the given teams with free hours over the window, most free first."""
    out = []
    for t in team_ids:
        for p in data.members(t):
            if p.person_id in (exclude or set()):
                continue
            w = person_window(data, p.person_id, start, end)
            if w["free_hours"] + 1e-9 >= max(min_hours, 0.01):
                out.append({"person_id": p.person_id, "name": p.name, "team_id": t, "level": p.level,
                            "kind": p.kind, "free_hours": w["free_hours"], "capacity_hours": w["capacity_hours"],
                            "state": w["state"], "window": {"from": start.isoformat(), "to": end.isoformat()}})
    return sorted(out, key=lambda r: (-r["free_hours"], r["person_id"]))


def sibling_teams(data: Data, team_id: str) -> list[str]:
    """Teams run by the same manager (the four split teams share one, D05)."""
    managers = set(data.team_managers(team_id))
    return [t for t in data.teams if t != team_id and managers & set(data.team_managers(t))]


def for_overload(data: Data, person_id: str, start: dt.date, end: dt.date, add_hours_per_week: float = 0.0) -> dict:
    """Options when a person is over capacity in a window (W4 33:58: override,
    cut to half, move the work, or put someone else on it). h34 (R6): with
    `add_hours_per_week`, the hours a manager is still typing count as if booked,
    through the same check the form shows (capacity.check_request), so the
    options match the warning before anything is saved."""
    p = data.persons[person_id]
    w = person_window(data, person_id, start, end)
    over = check_request(data, person_id, add_hours_per_week, start, end)["after"]["over_by_hours"] \
        if add_hours_per_week else w["over_by_hours"]
    options = [{"kind": "keep", "text": f"Keep it: {p.name} is {over:g} h over from {fmt_date(start)} to {fmt_date(end)}; "
                                        "the save is not blocked and the manager decides"}]
    if over > 0:
        options.append({"kind": "reduce_hours", "text": f"Reduce {p.name}'s hours in this window by {over:g} h in total"})
        others = [k for k in w["by_project"]]
        if len(others) > 1:
            options.append({"kind": "reduce_competing_work",
                            "text": f"{p.name} is booked on {len(others)} projects in this window; "
                                    "lower the hours on the one that can wait",
                            "by_project": w["by_project"]})
    candidates = free_people(data, [p.team_id], start, end, min_hours=over, exclude={person_id})
    if not candidates and p.team_id:
        candidates = free_people(data, sibling_teams(data, p.team_id), start, end, min_hours=over, exclude={person_id})
    for c in candidates[:3]:
        options.append({"kind": "move_to_person", "person_id": c["person_id"],
                        "text": f"Move {over:g} h to {c['name']} ({(c['level'] or 'pool').lower()}), "
                                f"{c['free_hours']:g} h free in the window",
                        "inputs": c})
    options.append({"kind": "what_if", "text": "Try the change in What-if before deciding"})
    return {"person_id": person_id, "window": {"from": start.isoformat(), "to": end.isoformat()},
            "over_by_hours": over, "options": options, "computed": True,
            "rule": "Options come from capacity over the same dates; nothing is applied"}


def for_slip(data: Data, deliverable_id: str, after_end: dt.date) -> list[dict]:
    """Options when a deliverable's forecast moves past its planned end."""
    d = data.deliverables[deliverable_id]
    out = []
    blockers = [i for i in data.impediments if i.deliverable_id == deliverable_id and i.state in ("OPEN", "ESCALATED")]
    for b in blockers:
        out.append({"kind": "remove_blocker", "text": f"Resolve {'the blocker' if b.kind == 'BLOCKER' else 'the risk'}: {b.name}",
                    "impediment_id": b.impediment_id})
    start = max(data.as_of, d.planned_start)
    people = free_people(data, [d.owner_team_id], start, after_end, min_hours=8,
                         exclude={a.person_id for a in data.assignments if a.deliverable_id == deliverable_id})
    for c in people[:2]:
        out.append({"kind": "add_person", "person_id": c["person_id"],
                    "text": f"Add {c['name']} ({(c['level'] or 'pool').lower()}), {c['free_hours']:g} h free until "
                            f"{fmt_date(after_end)}; if new to the project, expect 50, 75, 90, 100 % by week",
                    "inputs": c})
    out.append({"kind": "accept_date", "text": "Accept the later date and tell the teams downstream"})
    return out
