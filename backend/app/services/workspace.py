"""
The workspace: everything one person's screens load, in one response, redacted
for that person (golden rules D06, D09, D11).

The frontend was built on static JSON (ripple-ui/src/data: the bundle, the
history, the assignments and the allocations). The workspace returns the same
shapes, built from the database, so the existing components keep their data
access and the design does not change (D11: replace the data source behind the
screens, not the screens). Everything a screen should not recompute on its own
comes computed from the server: deliverable health and its reason, gate outcomes
and signers, attention items, the forecast schedule in working days (D01),
capacity windows, cost (privileged only), plans, notifications.

Redaction (D06): for anyone without a privileged role (program manager,
portfolio manager, leadership) the response omits the approved budget, cost,
rates, budget amounts in decisions, PRIVILEGED constraints (the hard stop and
the buffer policy) and scenario cost. They are left out of the payload, not
hidden by the screen.
"""
from __future__ import annotations

import datetime as dt
import json

from sqlalchemy.orm import Session

from . import admin, approvals, notifications
from .capacity import daily_arrays, team_window
from .cost import project_cost
from .data import Data
from .events import record_project
from .gates import gate_outcome, handoff_flags
from .health import all_health, attention_items, gate_health, project_completion, team_health
from .plans import plan_view
from .rights import BASE_VIEW, Actor
from .schedule import CycleError, forecast, launch_milestone, milestone_forecast

TABLE_ENTITY = {"deliverables": "COMMITMENT", "dependencies": "DEPENDENCY", "deliverable_consumers": "COMMITMENT_CONSUMER",
                "milestones": "MILESTONE", "acceptance_criteria": "ACCEPTANCE_CRITERION", "handoffs": "HANDOFF",
                "impediments": "IMPEDIMENT", "readiness_requirements": "PRODUCT_READINESS_REQUIREMENT",
                "launch_scopes": "LAUNCH_SCOPE", "projects": "LAUNCH_INITIATIVE"}
FIELD_OUT = {"lifecycle": "state_code", "recorded_state": "state_code", "ack_state": "ack_state_code", "state": "state_code"}
ORDER = ["PROGRAM_MANAGER", "LEADERSHIP", "PORTFOLIO_MANAGER", "TEAM_MANAGER", "PROJECT_MANAGER"]


def iso(x):
    return x.isoformat() if isinstance(x, (dt.date, dt.datetime)) else x


def role_row(r) -> dict:
    return {"id": r.role_assignment_id, "role": r.role, "team_id": r.team_id, "project_id": r.project_id,
            "milestone_id": r.milestone_id, "from": iso(r.from_date), "to": iso(r.to_date)}


def personas(data: Data) -> list[dict]:
    """The people who can act in the synthetic demo (managers and above), with their
    active roles, their view and the teams they answer for (D06, D11)."""
    out = []
    for p in data.persons.values():
        if not p.has_login:
            continue
        roles = data.active_roles(p.person_id)
        if not any(r.role in BASE_VIEW for r in roles):
            continue                                     # e.g. the reserved reviewer identity (ASM-0006)
        actor = Actor(p.person_id, p.user_id, p.name, roles)
        teams = sorted({r.team_id for r in roles if r.team_id and r.role in ("TEAM_MANAGER", "PROJECT_MANAGER", "PORTFOLIO_MANAGER")},
                       key=lambda t: data.teams[t].sort_order)
        rank = min((ORDER.index(r.role) for r in roles if r.role in ORDER), default=len(ORDER))
        first_team = min((data.teams[t].sort_order for t in teams), default=99)
        out.append({"person_id": p.person_id, "user_id": p.user_id, "name": p.name, "title": p.title, "view": actor.view,
                    "privileged": actor.privileged, "roles": [role_row(r) for r in roles], "teams": teams,
                    "_rank": (rank, first_team, p.user_id or p.person_id)})
    out.sort(key=lambda x: x.pop("_rank"))
    return out


def team_rows(data: Data) -> list[dict]:
    out = []
    for t in sorted(data.teams.values(), key=lambda t: t.sort_order):
        mgr_ids = data.team_managers(t.team_id)
        managers = [{"person_id": pid, "name": data.persons[pid].name, "title": data.persons[pid].title} for pid in mgr_ids]
        members = []
        for p in data.members(t.team_id):
            members.append({"id": p.person_id, "name": p.name, "title": p.title, "seniority": p.level or "MID",
                            "team_id": t.team_id, "capacity": p.base_capacity_fraction, "is_unit": p.kind == "CAPACITY_POOL",
                            "user_id": p.user_id,
                            "skills": [{"skill": s["label"], "level": s["level"]} for s in data_skills(data, p.person_id)],
                            "availability": [{"id": a.availability_id, "from": iso(a.from_date), "to": iso(a.to_date),
                                              "fraction": a.fraction, "reason": a.reason, "description": a.description}
                                             for a in sorted(data.availability.get(p.person_id, []), key=lambda a: a.from_date)]})
        out.append({"id": t.team_id, "slug": t.slug, "name": t.name, "source_name": t.source_name, "label": t.planning_label,
                    "capability": t.capability, "team_type": t.team_type, "calendar_id": t.calendar_id,
                    "working_weekdays": sorted(data.calendars[t.calendar_id].weekdays), "icon": t.icon,
                    "sort_order": t.sort_order, "legacy_team_id": t.legacy_team_id, "managers": managers,
                    "manager": managers[0]["name"] if managers else None,
                    "manager_title": managers[0]["title"] if managers else None, "members": members})
    return out


def data_skills(data: Data, person_id: str) -> list[dict]:
    return getattr(data, "_skills", {}).get(person_id, [])


def load_skills(session: Session, data: Data) -> None:
    from sqlalchemy import select
    from .. import models as m
    labels = {s.skill_id: s.label for s in session.scalars(select(m.Skill))}
    out: dict[str, list] = {}
    for ps in session.scalars(select(m.PersonSkill).order_by(m.PersonSkill.person_skill_id)):
        out.setdefault(ps.person_id, []).append({"skill_id": ps.skill_id, "label": labels.get(ps.skill_id, ps.skill_id),
                                                 "level": ps.level})
    data._skills = out


def _absence_block(data: Data, project_id: str, fc: dict, launch: str | None, launch_date) -> dict:
    """19 Nov 2026 (Aryan; services/absence.py): the absences moving this forecast,
    and go-live without them, so the screens can say why the date moved."""
    away = [{"deliverable_id": d_id, "label": data.deliverables[d_id].planning_label or data.deliverables[d_id].name,
             "end": iso(v["end"]), **x}
            for d_id, v in fc.items() for x in v.get("away", [])]
    if not away or not launch:
        return {"absences": away, "launch_without_absences": iso(launch_date)}
    try:
        plain = forecast(data, project_id, with_absences=False)
        base = milestone_forecast(data, project_id, plain).get(launch)
    except CycleError:
        plain, base = {}, None
    # 20 Nov 2026: whether this waiting work moves its deliverable at all. Waiting hours
    # the deliverable's slack absorbs (Xenia Popov's PTO conflict on B-05) are listed
    # for the Assistant, but the go-live card names only the people who move something.
    for x in away:
        d_id = x["deliverable_id"]
        x["moves_deliverable"] = bool(d_id in plain and fc[d_id]["end"] > plain[d_id]["end"])
    return {"absences": sorted(away, key=lambda x: (x["end"], x["label"])), "launch_without_absences": iso(base)}


def project_data(data: Data, project_id: str, actor: Actor) -> dict:
    p = data.projects[project_id]
    health = all_health(data, project_id)
    flags = handoff_flags(data)
    try:
        fc = forecast(data, project_id)
        ms_fc = milestone_forecast(data, project_id, fc)
        schedule_error = None
    except CycleError as e:
        fc, ms_fc, schedule_error = {}, {}, str(e)
    phases = sorted([x for x in data.phases.values() if x.project_id == project_id], key=lambda x: x.sequence)
    phase_label = {x.phase_id: x.planning_label for x in phases}
    mss = sorted([x for x in data.milestones.values() if x.project_id == project_id], key=lambda x: (x.planned_date, x.milestone_id))
    ds = sorted([x for x in data.deliverables.values() if x.project_id == project_id],
                key=lambda d: (d.planned_start, d.planning_label or "", d.deliverable_id))
    imps = [i for i in data.impediments if i.deliverable_id in {d.deliverable_id for d in ds}]
    commitments = []
    for d in ds:
        u = data.latest_update(d.deliverable_id)
        commitments.append({
            "id": d.deliverable_id, "label": d.planning_label, "name": d.name, "outcome": d.outcome_description,
            "phase_id": d.phase_id, "phase_label": phase_label.get(d.phase_id), "owner_team_id": d.owner_team_id,
            "owner_team_name": data.team_name(d.owner_team_id), "parent_id": d.parent_id,
            "planned_start": iso(d.planned_start), "planned_end": iso(d.planned_end),
            "effort_hours": d.effort_hours, "effort_value": (d.effort_hours / 40.0) if d.effort_hours else None,
            "effort_unit": "PERSON_WEEK" if d.effort_hours else None, "state": d.lifecycle,
            "latest_update": ({"update_id": u.update_id, "as_of": iso(u.as_of), "done": u.done, "total": u.total, "unit": u.unit,
                               "forecast": iso(u.forecast_end), "reason": u.reason, "narrative": u.note,
                               "resource_change": u.resource_change, "scenario_id": u.scenario_id} if u else None),
            "acceptance_criteria": [{"id": c.criterion_id, "text": c.condition_text, "state": c.state}
                                    for c in data.criteria if c.deliverable_id == d.deliverable_id],
            "consumers": [{"id": c.consumer_id, "team_id": c.team_id, "team_name": data.team_name(c.team_id),
                           "ack_state": c.ack_state, "purpose": c.purpose}
                          for c in sorted(data.consumers, key=lambda c: c.consumer_id) if c.deliverable_id == d.deliverable_id],
            "feeds_milestones": sorted(data.feeds.get(d.deliverable_id, [])),
            "impediment_ids": [i.impediment_id for i in imps if i.deliverable_id == d.deliverable_id],
            "assignment_count": sum(1 for a in data.assignments if a.deliverable_id == d.deliverable_id),
            "health": health[d.deliverable_id],
            "forecast": ({"start": iso(fc[d.deliverable_id]["start"]), "end": iso(fc[d.deliverable_id]["end"]),
                          "driver": fc[d.deliverable_id]["driver"]} if d.deliverable_id in fc else None),
        })
    milestones = []
    for x in mss:
        go = gate_outcome(data, x.milestone_id)
        milestones.append({"id": x.milestone_id, "label": x.planning_label, "name": x.name, "phase_id": x.phase_id,
                           "kind": x.kind, "planned_date": iso(x.planned_date), "state": x.recorded_state,
                           "closes_phase": x.closes_phase,
                           "criteria": [{"id": c.criterion_id, "text": c.condition_text, "state": c.state}
                                        for c in data.criteria if c.milestone_id == x.milestone_id],
                           "outcome": go["outcome"], "outcome_reason": go.get("reason"), "signers": go.get("signers", []),
                           "health": gate_health(data, x.milestone_id, health),
                           "forecast": iso(ms_fc.get(x.milestone_id))})
    deps = [e for e in data.dependencies if e.project_id == project_id]
    dep_ids = {e.dependency_id for e in deps}
    constraints = [c for c in data.constraints if c.project_id == project_id and (actor.privileged or c.visibility != "PRIVILEGED")]
    launch = launch_milestone(data, project_id)
    target = next((c for c in data.constraints if c.project_id == project_id and c.kind == "TARGET_DATE"), None)
    launch_date = ms_fc.get(launch) if launch else None
    late = bool(target and launch_date and launch_date > target.date_value)
    comp = project_completion(data, project_id)
    counts = {k: 0 for k in ("blocked", "at_risk", "on_plan", "done", "cancelled")}
    for h in health.values():
        counts[h["level"]] += 1
    # Charter F6: the status turns red on its own when the forecast launch passes the
    # target. That is the only project-level judgement made here (D09: no new
    # thresholds); the deliverable counts are reported beside it, not folded into it.
    status_level = "done" if comp["complete"] else "late" if late else "on_time"
    cal = data.calendars["MON_FRI"]
    out = {
        "id": project_id, "phases": [{"id": x.phase_id, "label": x.planning_label, "name": x.name, "order": x.sequence,
                                      "planned_start": iso(x.start_date), "planned_end": iso(x.end_date)} for x in phases],
        "milestones": milestones, "commitments": commitments,
        "dependencies": [{"id": e.dependency_id, "label": _dep_label(data, e), "name": e.name, "predecessor": e.upstream_id,
                          "successor": e.downstream_id, "type": e.type, "required_predecessor_state": e.required_predecessor_state,
                          "lag_days": e.lag_days, "schedule_bearing": e.schedule_bearing, "state": e.state} for e in deps],
        "handoffs": [{"id": h.handoff_id, "name": h.name, "dependency_id": h.dependency_id, "kind": h.kind,
                      "version_no": h.version_no, "previous_version_id": h.previous_version_id,
                      "terms_summary": h.terms_summary, "state": h.state, "changed_on": iso(h.changed_on),
                      "contract_changed_unagreed": bool(flags.get(h.handoff_id))}
                     for h in sorted(data.handoffs, key=lambda h: (h.dependency_id, h.version_no)) if h.dependency_id in dep_ids],
        "approvals": [_approval_row(a, actor) for a in sorted(data.approvals, key=lambda a: (a.decided_at, a.approval_id))
                      if _approval_project(data, a) == project_id],
        "impediments": [{"id": i.impediment_id, "name": i.name, "description": i.description, "commitment_id": i.deliverable_id,
                         "kind": i.kind, "caused_by_dependency_id": i.caused_by_dependency_id, "blocking_team_id": i.blocking_team_id,
                         "external": i.external_cause, "raised_on": iso(i.raised_on), "target_resolution": iso(i.target_resolution),
                         "state": i.state, "likelihood": i.likelihood, "impact": i.impact} for i in imps],
        "constraints": [{"id": c.constraint_id, "name": c.name, "kind": c.kind, "date_value": iso(c.date_value),
                         "numeric_value": c.numeric_value, "numeric_unit": c.unit, "visibility": c.visibility,
                         "rationale": c.rationale} for c in constraints],
        "readiness_requirements": [{"requirement_id": r.requirement_id, "display_name": r.name, "domain_code": r.domain_code,
                                    "responsible_team_id": r.responsible_team_id, "acceptance_condition": r.acceptance_condition,
                                    "state_code": r.state} for r in data.requirements
                                   if _requirement_project(data, r) == project_id],
        "attention": attention_items(data, project_id),
        "team_health": {t: team_health(data, t, project_id, health) for t in data.project_teams.get(project_id, [])},
        "schedule": {"launch_milestone": launch, "launch_forecast": iso(launch_date), "target": iso(target.date_value) if target else None,
                     "late": late, **({"launch_vs_target": cal.days_between(target.date_value, launch_date)} if target and launch_date else {}),
                     "error": schedule_error, **_absence_block(data, project_id, fc, launch, launch_date)},
        "status": {"level": status_level, "counts": counts, "total": len(health), "completion": comp,
                   "reason": (comp["reason"] if comp["complete"] else
                              f"Launch forecast {iso(launch_date)} is after the target {iso(target.date_value)}" if late else
                              f"Launch forecast {iso(launch_date)} is on or before the target"
                              if target and launch_date else "No target date"), "computed": True},
    }
    out["pending_decisions"] = [_approval_row(a, actor) for a in approvals.pending(data, project_id)]   # amounts for privileged only
    if actor.privileged:
        out["cost"] = project_cost(data, project_id)
    return out


def _dep_label(data: Data, e) -> str:
    up, down = data.deliverables.get(e.upstream_id), data.deliverables.get(e.downstream_id)
    return f"{up.planning_label if up else e.upstream_id} → {down.planning_label if down else e.downstream_id}"


def _approval_project(data: Data, a) -> str | None:
    t = a.target_type
    if t == "MILESTONE" and a.target_id in data.milestones:
        return data.milestones[a.target_id].project_id
    if t in ("COMMITMENT", "DELIVERABLE") and a.target_id in data.deliverables:
        return data.deliverables[a.target_id].project_id
    if t == "IMPEDIMENT":
        im = next((i for i in data.impediments if i.impediment_id == a.target_id), None)
        return data.deliverables[im.deliverable_id].project_id if im else None
    if t == "PROJECT":
        return a.target_id
    if t == "SCENARIO":
        s = data.scenarios.get(a.target_id)
        return s.project_id if s else None
    if t == "CONSTRAINT":
        c = next((c for c in data.constraints if c.constraint_id == a.target_id), None)
        return c.project_id if c else None
    if t == "LAUNCH_SCOPE":
        return getattr(data, "_scope_project", {}).get(a.target_id)
    return None


def _requirement_project(data: Data, r) -> str | None:
    return getattr(data, "_scope_project", {}).get(r.launch_scope_id)


def _approval_row(a, actor: Actor) -> dict:
    row = {"id": a.approval_id, "target_type": a.target_type, "target_id": a.target_id, "kind": a.kind, "outcome": a.outcome,
           "approver": a.approver_role_assignment_id, "approver_person_id": a.approver_person_id, "as_of": iso(a.decided_at),
           "rationale": a.rationale, "corrects": a.corrects_approval_id, "requested_by": a.requested_by}
    if a.kind == "BUDGET_APPROVAL" and actor.privileged:
        row["amount"] = (a.amount_cents or 0) // 100
    return row


def history_rows(data: Data, actor: Actor) -> dict:
    """The package history in the frontend's ripple.history.json shape, without
    restricted changes for non-privileged readers (D06)."""
    from .rights import restricted_change
    users = [{"id": p.user_id, "name": p.name, "title": p.title, "person_id": p.person_id, "active": p.active, "is_author": False}
             for p in sorted(data.persons.values(), key=lambda p: p.user_id or "") if p.user_id]
    roles = [{"id": r.role_assignment_id, "user_id": data.persons[r.person_id].user_id, "person_id": r.person_id, "role": r.role,
              "team_id": r.team_id, "milestone_id": r.milestone_id, "launch_id": r.project_id, "from": iso(r.from_date),
              "to": iso(r.to_date)} for r in sorted(data.roles, key=lambda r: r.role_assignment_id)]
    sh = []
    for h in data.change_log:
        entity = TABLE_ENTITY.get(h.table_name)
        # The screens' history is a list of state changes (status_history); other
        # field changes (a budget figure, an allocation) are not part of it.
        if not entity or h.field not in FIELD_OUT:
            continue
        if not actor.privileged and restricted_change(data, h.table_name, h.record_id, h.field):
            continue
        project_id, _ = record_project(data, h.table_name, h.record_id)
        sh.append({"id": h.log_id, "entity": entity, "record_id": h.record_id, "field": FIELD_OUT[h.field],
                   "from": h.old_value, "to": h.new_value, "by": h.changed_by, "by_role": h.acting_role_assignment_id,
                   "at": iso(h.changed_at), "source": h.source, "note": h.note, "project_id": project_id})
    consumers = [{"id": c.consumer_id, "commitment_id": c.deliverable_id, "team_id": c.team_id, "ack": c.ack_state}
                 for c in sorted(data.consumers, key=lambda c: c.consumer_id)]
    ups = []
    for d_id, rows in data.updates.items():
        for u in rows:
            ups.append({"id": u.update_id, "commitment_id": d_id, "as_of": iso(u.as_of), "done": u.done, "total": u.total,
                        "unit": u.unit, "forecast": iso(u.forecast_end), "reason": u.reason, "narrative": u.note,
                        "by_role": u.reported_by_role_assignment_id, "by_person": u.reported_by_person_id,
                        "corrects": u.corrects_update_id, "scenario_id": u.scenario_id, "resource_change": u.resource_change})
    ups.sort(key=lambda u: (u["as_of"], u["id"]))
    return {"users": users, "role_assignments": roles, "status_history": sh, "consumers": consumers, "progress_updates": ups}


def allocation_rows(data: Data) -> list[dict]:
    rows = []
    for a in sorted(data.active_allocations(), key=lambda a: a.allocation_id):
        plan = data.plans[a.plan_id]
        rows.append({"allocation_id": a.allocation_id, "plan_id": a.plan_id, "person_id": a.person_id,
                     "project_id": plan.project_id, "team_id": plan.team_id, "hours_per_week": a.hours_per_week,
                     "from": iso(a.from_date), "to": iso(a.to_date), "source": a.source, "familiarity": a.familiarity,
                     "join_date": iso(a.join_date), "note": a.note, "revision": a.revision,
                     "assignment_ids": a.assignment_ids or [], "plan_state": plan.state})
    return rows


def build(session: Session, data: Data, actor: Actor) -> dict:
    """The whole workspace for one actor."""
    from sqlalchemy import func, select
    from .. import models as m
    load_skills(session, data)
    data._scope_project = {ls.launch_scope_id: ls.project_id for ls in _scopes(session)}
    projects = []
    for p in sorted(data.projects.values(), key=lambda p: (p.snapshot_date is None, p.start_date, p.project_id)):
        row = {"id": p.project_id, "name": p.name, "short_name": p.short_name, "subtitle": p.subtitle, "description": p.description,
               "kind": p.kind, "state": p.state, "start": iso(p.start_date), "target": iso(p.target_date), "revision": p.revision,
               "team_ids": sorted(data.project_teams.get(p.project_id, []), key=lambda t: data.teams[t].sort_order),
               "planning_label": p.planning_label, "created_by": p.created_by, "is_baseline": p.snapshot_date is not None}
        if actor.privileged:
            row["approved_budget"] = (p.approved_budget_cents // 100) if p.approved_budget_cents is not None else None
        projects.append(row)
    payload = {
        "meta": {"synthetic": True, "as_of": iso(data.as_of), "generated_by": "ripple-backend",
                 "description": "Synthetic data only. No real company, team, person, system, date or metric.",
                 # 19 Nov 2026: when the data was last seeded (the newest import run).
                 # A manual reset (services/demo.py) seeds again, and a browser that
                 # sees a new value forgets its own requests (ripple-ui/src/api/live.ts).
                 "seeded_at": iso(session.scalar(select(func.max(m.ImportRun.started_at))))},
        "actor": next((x for x in personas(data) if x["person_id"] == actor.person_id), None),
        "personas": personas(data),
        "teams": team_rows(data),
        "projects": projects,
        "project_data": {p["id"]: project_data(data, p["id"], actor) for p in projects},
        "history": history_rows(data, actor),
        "assignments": [{"assignment_id": a.assignment_id, "resource_id": a.person_id, "commitment_id": a.deliverable_id,
                         "effective_from": iso(a.from_date), "effective_to": iso(a.to_date), "effort_fraction": a.effort_fraction}
                        for a in sorted(data.assignments, key=lambda a: a.assignment_id)],
        "allocations": allocation_rows(data),
        "plans": [plan_view(data, pl, actor.privileged) for pl in sorted(data.plans.values(), key=lambda x: x.plan_id) if pl.active],
        "notifications": notifications.feed(session, data, actor),
        "unread": notifications.unread_count(session, actor),
        "assumptions": admin.assumptions(data, privileged=actor.privileged),
        "calendars": {c: {"weekdays": sorted(cal.weekdays), "holidays": sorted(iso(h) for h in cal.holidays)}
                      for c, cal in data.calendars.items()},
    }
    payload["capacity"] = capacity_block(data)
    if actor.privileged:
        payload["rates"] = admin.rates(data)
    return json.loads(json.dumps(payload, default=iso))


def capacity_window(data: Data) -> tuple[dt.date, dt.date]:
    """From the Monday of the week before the earliest project start to two weeks
    after the latest target date, so the Workload grid can scroll a week either side."""
    start = min(p.start_date for p in data.projects.values())
    end = max(p.target_date for p in data.projects.values()) + dt.timedelta(days=14)
    start -= dt.timedelta(days=start.weekday() + 7)
    return start, end


def capacity_block(data: Data) -> dict:
    """Every allocatable person's daily capacity and demand over the window, by project
    (D02), in compact arrays: the Workload grid, the person sheet and the team cards
    read these instead of computing their own."""
    start, end = capacity_window(data)
    people = {}
    for t in data.teams:
        for p in data.members(t):
            people[p.person_id] = daily_arrays(data, p.person_id, start, end)
    return {"from": iso(start), "to": iso(end), "people": people, "computed": True}


def _scopes(session: Session):
    from sqlalchemy import select
    from .. import models as m
    return list(session.scalars(select(m.LaunchScope)))


def capacity(data: Data, start: dt.date, end: dt.date, team_ids: list[str] | None = None) -> dict:
    """Day-by-day capacity and demand for every person in the chosen teams (D02),
    for the Workload grid and the person sheet: one source for every view."""
    teams = team_ids or [t.team_id for t in sorted(data.teams.values(), key=lambda t: t.sort_order)]
    return {"from": iso(start), "to": iso(end), "teams": {t: team_window(data, t, start, end) for t in teams}, "computed": True}
