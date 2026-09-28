"""
What happened, as readable events (proposals P11 and P20; ported from the
frontend's historyEvents in ripple-ui/src/model.js so the Inbox and the check-in
summary read the same words as before).

Two sources, both stored facts:
1. The change log: every workflow change (a deliverable's lifecycle, a
   dependency's state, an acknowledgement, a gate, a criterion, a handoff
   version, an impediment). The package's status history was imported into it.
2. Consecutive progress updates of a deliverable: a forecast that moved, or
   progress that moved when the forecast did not.

Severity: 3 needs attention now, 2 worth a look, 1 routine. Every date movement
is reported in calendar days and in working days (D01). Nothing here is stored;
the notification service decides who is told about which event.
"""
from __future__ import annotations

import datetime as dt

from .data import Data

STATE_WORDS = {
    "DRAFT": "Draft", "PROPOSED": "Proposed", "ACCEPTED": "Accepted", "IN_PROGRESS": "In progress",
    "DELIVERED": "Delivered", "CLOSED": "Closed", "CANCELLED": "Cancelled", "PENDING": "Pending",
    "ACKNOWLEDGED": "Acknowledged", "RECEIVED": "Received", "DISPUTED": "Disputed", "DECLARED": "Declared",
    "CONFIRMED": "Confirmed", "SATISFIED": "Satisfied", "REJECTED": "Rejected", "PLANNED": "Planned",
    "OPEN": "Open", "PASSED": "Passed", "FAILED": "Failed", "WAIVED": "Waived", "REACHED": "Reached",
    "MET": "Met", "NOT_MET": "Not met", "AGREED": "Agreed", "CHANGED": "Changed", "RETIRED": "Retired",
    "ESCALATED": "Escalated", "RESOLVED": "Resolved", "REQUESTED": "Requested", "IN": "In",
}


def word(code: str | None) -> str:
    return STATE_WORDS.get(code or "", (code or "").replace("_", " ").capitalize() or "None")


def fmt_date(d: dt.date | None) -> str:
    """"Mar 10", the way the screens print a date."""
    return d.strftime("%b ") + str(d.day) if d else "Not set"


def movement_text(cal, before: dt.date, after: dt.date) -> tuple[str, dict]:
    delta = cal.days_between(before, after)
    sign = lambda n: ("+" if n > 0 else "") + str(n)
    text = (f"Forecast {fmt_date(before)} → {fmt_date(after)} "
            f"({sign(delta['calendar_days'])} calendar days, {sign(delta['working_days'])} working days)")
    return text, delta


def _record_project(data: Data, table: str, record_id: str):
    """The project a changed record belongs to, and the deliverable it concerns."""
    if table == "deliverables" and record_id in data.deliverables:
        return data.deliverables[record_id].project_id, record_id
    if table == "dependencies":
        dep = data.dependency(record_id)
        return (dep.project_id, dep.downstream_id) if dep else (None, None)
    if table == "deliverable_consumers":
        cc = next((c for c in data.consumers if c.consumer_id == record_id), None)
        return (data.deliverables[cc.deliverable_id].project_id, cc.deliverable_id) if cc else (None, None)
    if table == "milestones" and record_id in data.milestones:
        return data.milestones[record_id].project_id, None
    if table == "handoffs":
        ho = next((h for h in data.handoffs if h.handoff_id == record_id), None)
        dep = data.dependency(ho.dependency_id) if ho else None
        return (dep.project_id, dep.downstream_id) if dep else (None, None)
    if table == "impediments":
        im = next((i for i in data.impediments if i.impediment_id == record_id), None)
        return (data.deliverables[im.deliverable_id].project_id, im.deliverable_id) if im else (None, None)
    if table == "acceptance_criteria":
        ac = next((a for a in data.criteria if a.criterion_id == record_id), None)
        if ac and ac.deliverable_id:
            return data.deliverables[ac.deliverable_id].project_id, ac.deliverable_id
        if ac and ac.milestone_id:
            return data.milestones[ac.milestone_id].project_id, None
    if table == "projects":
        return record_id, None
    if table == "resource_plans" and record_id in data.plans:
        return data.plans[record_id].project_id, None
    return None, None


def label(data: Data, deliverable_id: str | None) -> str:
    if not deliverable_id or deliverable_id not in data.deliverables:
        return ""
    d = data.deliverables[deliverable_id]
    return f"{d.planning_label or d.deliverable_id} {d.name}"


def history_events(data: Data, project_id: str | None = None, since: dt.datetime | None = None,
                   until: dt.datetime | None = None, privileged: bool = True) -> list[dict]:
    """Every recorded change as a readable event, newest first. `since` < at <= `until`.
    Restricted changes (budgets, rates, cost lines, privileged constraints) are left
    out for non-privileged readers (D06)."""
    from .rights import restricted_change
    in_window = lambda at: (since is None or at > since) and (until is None or at <= until)
    names = {p.user_id: p.name for p in data.persons.values() if p.user_id}
    out: list[dict] = []
    for h in data.change_log:
        if not in_window(h.changed_at):
            continue
        if not privileged and restricted_change(data, h.table_name, h.record_id, h.field):
            continue
        proj, d_id = _record_project(data, h.table_name, h.record_id)
        if project_id and proj != project_id:
            continue
        ev = {"id": h.log_id, "at": h.changed_at.isoformat(), "source": h.source, "by": h.changed_by,
              "by_name": names.get(h.changed_by), "note": h.note, "from": h.old_value, "to": h.new_value,
              "table": h.table_name, "record_id": h.record_id, "project_id": proj, "deliverable_id": d_id,
              "severity": 1, "kind": "other", "title": f"{h.table_name.replace('_', ' ')} {h.record_id}",
              "detail": f"{word(h.old_value)} → {word(h.new_value)}"}
        t, to = h.table_name, h.new_value
        if t == "deliverables" and h.field == "lifecycle" and d_id:
            ev.update(kind="state", title=label(data, d_id),
                      severity=3 if to == "CANCELLED" else 2 if to == "DELIVERED" else 1)
        elif t == "dependencies" and h.field == "state":
            dep = data.dependency(h.record_id)
            if not dep:
                continue
            up, down = data.deliverables.get(dep.upstream_id), data.deliverables.get(dep.downstream_id)
            ev.update(kind="dependency", title=f"Dependency {up.planning_label if up else ''} → {down.planning_label if down else ''}",
                      severity=3 if to == "REJECTED" else 1)
        elif t == "deliverable_consumers" and h.field == "ack_state":
            cc = next((c for c in data.consumers if c.consumer_id == h.record_id), None)
            if not cc:
                continue
            verb = {"ACKNOWLEDGED": "acknowledged", "RECEIVED": "confirmed receipt of", "DISPUTED": "disputes",
                    "PENDING": "has not acknowledged"}.get(to, (to or "").lower())
            ev.update(kind="ack", team_id=cc.team_id, title=f"{data.team_name(cc.team_id)} {verb} {label(data, d_id)}",
                      detail=h.note or ev["detail"], severity=3 if to == "DISPUTED" else 1)
        elif t == "milestones" and h.record_id in data.milestones:
            ms = data.milestones[h.record_id]
            ev.update(kind="gate", milestone_id=ms.milestone_id, title=f"Gate {ms.planning_label} {ms.name}",
                      severity=3 if to == "FAILED" else 2 if to == "OPEN" else 1)
        elif t == "acceptance_criteria":
            ac = next((a for a in data.criteria if a.criterion_id == h.record_id), None)
            if not ac:
                continue
            ev.update(kind="criterion", milestone_id=ac.milestone_id,
                      title=f"Criterion {word(to).lower()}: {ac.condition_text}",
                      detail=label(data, d_id) if d_id else (data.milestones[ac.milestone_id].name if ac.milestone_id else ""))
        elif t == "handoffs":
            ho = next((x for x in data.handoffs if x.handoff_id == h.record_id), None)
            if not ho:
                continue
            ev.update(kind="handoff", handoff_id=ho.handoff_id, title=ho.name or f"Handoff {ho.handoff_id}",
                      detail=h.note or ev["detail"], severity=3 if to == "CHANGED" else 1)
        elif t == "impediments":
            im = next((i for i in data.impediments if i.impediment_id == h.record_id), None)
            if not im:
                continue
            verb = "raised" if to == "OPEN" and not h.old_value else word(to).lower()
            ev.update(kind="impediment", impediment_id=im.impediment_id,
                      title=f"{'Blocker' if im.kind == 'BLOCKER' else 'Risk'} {verb}: {im.name}", detail=im.description,
                      severity=1 if to == "RESOLVED" else 3 if (im.kind == "BLOCKER" or to == "ESCALATED") else 2)
        out.append(ev)
    # Forecast and progress moves between consecutive updates of each deliverable.
    for d_id, rows in data.updates.items():
        d = data.deliverables.get(d_id)
        if not d or (project_id and d.project_id != project_id):
            continue
        corrected = {u.corrects_update_id for u in rows if u.corrects_update_id}
        live = [u for u in rows if u.update_id not in corrected]
        cal = data.calendar_of_team(d.owner_team_id)
        for prev, u in zip(live, live[1:]):
            if not in_window(u.as_of):
                continue
            reporter = data.persons.get(u.reported_by_person_id) if u.reported_by_person_id else None
            base = {"at": u.as_of.isoformat(), "source": "ENTERED", "by_name": reporter.name if reporter else None,
                    "project_id": d.project_id, "deliverable_id": d_id, "title": label(data, d_id),
                    "reason": u.reason, "note": u.note, "update_id": u.update_id}
            if prev.forecast_end and u.forecast_end and u.forecast_end != prev.forecast_end:
                text, delta = movement_text(cal, prev.forecast_end, u.forecast_end)
                out.append({**base, "id": u.update_id + ":forecast", "kind": "forecast", "detail": text,
                            "from": prev.forecast_end.isoformat(), "to": u.forecast_end.isoformat(),
                            "delta": delta["calendar_days"], "working_delta": delta["working_days"],
                            "severity": 2 if delta["calendar_days"] > 0 else 1})
            elif u.done != prev.done:
                unit = (u.unit or "item").lower().replace("_", " ")
                out.append({**base, "id": u.update_id + ":progress", "kind": "progress",
                            "detail": f"{_n(prev.done)} → {_n(u.done)} of {_n(u.total)} {unit}s",
                            "from": prev.done, "to": u.done, "severity": 1})
    return sorted(out, key=lambda e: (e["at"], e["id"]), reverse=True)


def _n(x):
    return int(x) if isinstance(x, float) and x.is_integer() else x
