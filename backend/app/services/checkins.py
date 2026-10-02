"""
Deliverable check-ins (charter F2; proposals P11, P12; golden rules D01, D04,
D07, D09, D12).

A check-in is what the deliverable form saves in one step: progress (N of M), a
forecast date, a reason, a note, the delivery state, the acceptance criteria and,
when capacity was lost, the resource change behind it. All of it is written in
one transaction with its change-log rows and its notifications.

Rules applied here, and where they come from:
- Only the owning team's manager, or that team's project manager on this
  project, enters a check-in (D06).
- Check-ins are appended, never overwritten; a correction is a new update that
  points at the one it corrects (implementation plan, ERD PROGRESS_UPDATE).
- A forecast on a weekend or holiday is recorded on the next working day (W5,
  6:57-8:00; D01), and the response says so.
- Every forecast that moves later notifies the program manager and every team
  downstream, with the differential: calendar and working days, the downstream
  deliverables that move and the launch before and after (W4 21:48; D12; slice-6
  pick Q6 a). An earlier forecast tells the affected teams only.
- Delivery-state changes follow the data package's own rules (doc 11): forward
  only, DRAFT -> PROPOSED -> ACCEPTED -> IN_PROGRESS -> DELIVERED -> CLOSED, and any
  open state -> CANCELLED (V-CMT-09); DELIVERED needs every criterion met or
  waived and the work complete (V-CMT-11); CLOSED needs every consumer to have
  confirmed receipt (V-CMT-12); the first check-in on accepted work starts it
  (V-CMT-13). A cancellation needs a note saying why (D09: an authorised record).
- Progress at 100 % does not close anything by itself (D09).
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit, notifications
from .data import Data
from .effort import dumps_change, parse_change, suggest_reforecast
from .errors import Conflict
from .events import fmt_date, movement_text
from .rights import Actor, grant, require
from .schedule import simulate

FORWARD = ["DRAFT", "PROPOSED", "ACCEPTED", "IN_PROGRESS", "DELIVERED", "CLOSED"]
TERMINAL = {"CLOSED", "CANCELLED"}
REASONS = {"ON_PLAN", "SCOPE_GREW", "CAPACITY_LOST", "DEPENDENCY_LATE", "QUALITY_REWORK", "EXTERNAL_INPUT_LATE",
           "ESTIMATE_REVISED", "OTHER"}
UNITS = {"ITEM", "ATTRIBUTE_GROUP", "ASSET_SET", "RULE", "SERVICE", "TEST_SUITE", "CHECKLIST_ITEM", "PERCENT", "OTHER"}


def check_transition(data: Data, deliverable_id: str, old: str, new: str, *, done, total, criteria_states: dict,
                     note: str | None) -> None:
    """Raise Conflict unless old -> new is allowed by V-CMT-09/11/12 (package doc 11)."""
    if old == new:
        return
    if old in TERMINAL:
        raise Conflict(f"The deliverable is {old.lower()}; it cannot change state")
    if new == "CANCELLED":
        if not (note or "").strip():
            raise ValueError("Say why the deliverable is cancelled; the note is the cancellation record")
        return
    if new not in FORWARD or old not in FORWARD or FORWARD.index(new) < FORWARD.index(old):
        raise Conflict(f"A deliverable moves forward only ({old.lower().replace('_', ' ')} to {new.lower().replace('_', ' ')} "
                       "would go back); moving back needs a rebaseline approval")
    if FORWARD.index(new) >= FORWARD.index("DELIVERED"):
        open_criteria = [cid for cid, st in criteria_states.items() if st not in ("MET", "WAIVED")]
        if open_criteria or total is None or (done or 0) < total:
            raise Conflict("Complete the work and meet (or waive) every acceptance criterion before delivering")
    if new == "CLOSED":
        waiting = [data.team_name(c.team_id) for c in data.consumers
                   if c.deliverable_id == deliverable_id and c.ack_state != "RECEIVED"]
        if waiting:
            raise Conflict(f"{', '.join(waiting)} {'has' if len(waiting) == 1 else 'have'} not confirmed receipt; "
                           "the deliverable closes when every consumer has")


def _acting_role(actor: Actor, d: m.Deliverable, latest, *, done, total, forecast_end, reason, lifecycle, criteria,
                 resource_change) -> str:
    """The role assignment a check-in is recorded under.

    A check-in is the owning team's (or its project manager's) right, edit_forecast (D06).
    One named exception, decided by Aneesh on 2 Oct 2026 ("cards move as Aryan intended"):
    the program manager may move a deliverable's stage forward from the Deliverables
    board. That move is a stage-only check-in: the lifecycle changes and nothing else
    does (progress, forecast and reason restated as they stand, no criteria, no resource
    change). It is recorded under the program manager's own role, and the owning team is
    told (record_checkin). Any other check-in by the program manager is refused as before.
    """
    g = grant(actor, "edit_forecast", d.owner_team_id, d.project_id)
    if g is not None:
        return g.role_assignment_id
    pm = actor.first("PROGRAM_MANAGER")
    if pm is not None and lifecycle not in (None, d.lifecycle) and not criteria and resource_change is None:
        same_progress = (done == (latest.done if latest else None) and total == (latest.total if latest else None))
        same_forecast = forecast_end == (latest.forecast_end if latest and latest.forecast_end else d.planned_end)
        same_reason = reason == (latest.reason if latest else "ON_PLAN")
        if same_progress and same_forecast and same_reason:
            return pm.role_assignment_id
    require(actor, "edit_forecast", d.owner_team_id, d.project_id)      # raises Forbidden with the usual message
    raise AssertionError("unreachable")


def record_checkin(session: Session, data: Data, actor: Actor, deliverable_id: str, *, done: float | None,
                   total: float | None, forecast_end: dt.date, reason: str = "ON_PLAN", note: str | None = None,
                   lifecycle: str | None = None, criteria: dict[str, str] | None = None,
                   resource_change: dict | None = None, based_on_update_id: str | None = None,
                   corrects_update_id: str | None = None) -> dict:
    d = session.get(m.Deliverable, deliverable_id)
    if d is None:
        raise LookupError(f"No deliverable {deliverable_id}")
    latest = data.latest_update(deliverable_id)
    role = _acting_role(actor, d, latest, done=done, total=total, forecast_end=forecast_end, reason=reason,
                        lifecycle=lifecycle, criteria=criteria, resource_change=resource_change)
    if done is not None and done < 0 or total is not None and total < 0:
        raise ValueError("Progress counts are zero or more")
    if done is not None and total is not None and done > total:
        raise ValueError("Completed units cannot exceed the total")
    if reason not in REASONS:
        raise ValueError(f"Reason must be one of {', '.join(sorted(REASONS))}")
    if based_on_update_id is not None and (latest.update_id if latest else None) != based_on_update_id:
        raise Conflict("Someone saved a newer check-in on this deliverable; reload it before saving yours")
    if corrects_update_id and not any(u.update_id == corrects_update_id for u in data.updates.get(deliverable_id, [])):
        raise LookupError(f"No check-in {corrects_update_id} on this deliverable")
    cal = data.calendar_of_team(d.owner_team_id)
    requested = forecast_end
    forecast_end = cal.roll_forward(forecast_end)
    notes = []
    if forecast_end != requested:
        notes.append(f"{fmt_date(requested)} is not a working day for {data.team_name(d.owner_team_id)}; "
                     f"recorded as {fmt_date(forecast_end)}")
    at = audit.now(session)
    # Acceptance criteria first, so the state rule sees the new states.
    crit_rows = {c.criterion_id: c for c in session.scalars(select(m.AcceptanceCriterion).where(
        m.AcceptanceCriterion.deliverable_id == deliverable_id))}
    states = {cid: c.state for cid, c in crit_rows.items()}
    for cid, st in (criteria or {}).items():
        if cid not in crit_rows:
            raise LookupError(f"No criterion {cid} on this deliverable")
        if st not in ("OPEN", "MET", "NOT_MET", "WAIVED"):
            raise ValueError("A criterion is OPEN, MET, NOT_MET or WAIVED")
        states[cid] = st
    new_state = lifecycle or d.lifecycle
    # V-CMT-13: the first check-in on accepted work starts it.
    first = not data.updates.get(deliverable_id)
    if lifecycle in (None, d.lifecycle) and d.lifecycle == "ACCEPTED" and first:
        new_state = "IN_PROGRESS"
    check_transition(data, deliverable_id, d.lifecycle, new_state, done=done, total=total, criteria_states=states, note=note)
    for cid, st in states.items():
        audit.set_field(session, crit_rows[cid], "state", st, table="acceptance_criteria", record_id=cid, actor=actor,
                        at=at, role_id=role)
    uid = audit.next_id(session, "PU")
    change = parse_change(resource_change)
    u = m.ProgressUpdate(update_id=uid, deliverable_id=deliverable_id, reported_by_role_assignment_id=role,
                         reported_by_person_id=actor.person_id, as_of=at, recorded_at=at, done=done, total=total,
                         unit=(latest.unit if latest else "PERCENT"), forecast_end=forecast_end, reason=reason, note=note,
                         corrects_update_id=corrects_update_id, resource_change=dumps_change(change))
    session.add(u)
    session.flush()
    moved_by_pm = new_state != d.lifecycle and grant(actor, "edit_forecast", d.owner_team_id, d.project_id) is None
    if new_state != d.lifecycle:
        auto = new_state == "IN_PROGRESS" and lifecycle in (None, d.lifecycle)
        audit.set_field(session, d, "lifecycle", new_state, table="deliverables", record_id=deliverable_id, actor=actor,
                        at=at, role_id=role, note=(f"first check-in {uid} (V-CMT-13)" if auto else note))
    audit.log_change(session, table="progress_updates", record_id=uid, field="forecast_end",
                     old=(latest.forecast_end if latest else d.planned_end), new=forecast_end, actor_user_id=actor.user_id,
                     acting_role_id=role, at=at, note=f"Check-in: {_n(done)} of {_n(total)}, {reason}")
    audit.bump_project(session, d.project_id)
    # The differential, computed on the facts as they stood before this check-in.
    before = latest.forecast_end if latest and latest.forecast_end else d.planned_end
    result = {"update_id": uid, "forecast_end": forecast_end.isoformat(), "lifecycle": new_state, "notes": notes,
              "notified": 0}
    if moved_by_pm:
        # D06 exception, D12: the owning team is told that the program manager moved its card.
        word = new_state.lower().replace("_", " ")
        rows = notifications.notify(session, Data(session), kind="forecast", source_type="progress_updates", source_id=uid,
                                    project_id=d.project_id, title=f"{d.planning_label} {d.name} moved to {word}",
                                    detail=f"Moved by {actor.name} on the Deliverables board", deliverable_id=deliverable_id,
                                    team_ids=[d.owner_team_id], severity=1, created_at=at, created_by=actor.user_id,
                                    exclude_person=actor.person_id)
        result["notified"] = len(rows)
    if forecast_end != before:
        text, delta = movement_text(cal, before, forecast_end)
        slipped = delta["calendar_days"] > 0
        detail = text
        if slipped:
            try:
                sim = simulate(data, d.project_id, {deliverable_id: forecast_end})
                n = len(sim["affected"])
                detail += f" · {n} downstream deliverable{'s' if n != 1 else ''}"
                if sim["launch_before"] != sim["launch_after"]:
                    detail += (f" · launch {fmt_date(dt.date.fromisoformat(sim['launch_before']))} → "
                               f"{fmt_date(dt.date.fromisoformat(sim['launch_after']))}")
                else:
                    detail += " · launch forecast unchanged"
                result["differential"] = {"affected": sim["affected"], "launch_before": sim["launch_before"],
                                          "launch_after": sim["launch_after"], "launch_delta": sim["launch_delta"]}
            except Exception:                                  # a cycle is reported elsewhere; the check-in still saves
                detail += " · downstream effect could not be computed"
        fresh = Data(session)
        rows = notifications.notify(session, fresh, kind="forecast", source_type="progress_updates", source_id=uid,
                                    project_id=d.project_id, title=f"{d.planning_label} {d.name} forecast moved",
                                    detail=detail, deliverable_id=deliverable_id, pm=slipped,
                                    severity=2 if slipped else 1, created_at=at, created_by=actor.user_id,
                                    exclude_person=actor.person_id)
        result["notified"] = len(rows)
        result["movement"] = delta
    return result


def preview_resource_change(data: Data, actor: Actor, deliverable_id: str, change: dict) -> dict:
    """The D04 re-forecast suggestion for a resource change, before anything is saved."""
    d = data.deliverables.get(deliverable_id)
    if d is None:
        raise LookupError(f"No deliverable {deliverable_id}")
    parsed = parse_change(change)
    if not parsed or not parsed.get("from") or not parsed.get("to"):
        raise ValueError("Choose who is away and the dates")
    if parsed["to"] < parsed["from"]:
        raise ValueError("The end date is before the start date")
    for key in ("away_person_id", "cover_person_id"):
        if parsed.get(key) and parsed[key] not in data.persons:
            raise LookupError(f"No person {parsed[key]}")
    return suggest_reforecast(data, deliverable_id, parsed)


def _n(x):
    return int(x) if isinstance(x, float) and x.is_integer() else x
