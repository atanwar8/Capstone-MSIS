"""
The API endpoints, grouped by what the screens do. Each read builds one facts
snapshot (services.data.Data); each write runs one service call in one
transaction (deps.write) and answers with what the screen needs to refresh.
Rights are checked in the services (D06); these handlers do not decide anything.
"""
from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from sqlalchemy.orm import Session

from ..db import get_session
from ..services import (admin, approvals, capacity as capacity_svc, checkins, events, intake, notifications, plans,
                        scenarios, suggestions, workflow, workspace)
from ..services.cost import project_cost
from ..services.data import Data
from ..services.rights import Actor, Forbidden, can
from ..services import assistant as assistant_svc
from ..services import staffing_requests, timeoff
from ..services.timeoff import Requester
from .deps import get_actor, get_requester, write
from . import schemas as S

router = APIRouter(prefix="/api")


def fresh(session: Session) -> Data:
    return Data(session)


# -- reading --------------------------------------------------------------------
@router.get("/health", tags=["meta"])
def health(session: Session = Depends(get_session)):
    """Liveness: the demo date, the number of projects, and that the data is synthetic (no header needed)."""
    d = Data(session)
    return {"ok": True, "as_of": d.as_of.isoformat(), "projects": len(d.projects), "synthetic": True}


@router.get("/personas", tags=["meta"])
def list_personas(session: Session = Depends(get_session)):
    """Who can be chosen in the synthetic demo's persona switcher (no header needed)."""
    return workspace.personas(Data(session))


@router.get("/workspace", tags=["read"])
def get_workspace(actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return workspace.build(session, Data(session), actor)


@router.get("/capacity", tags=["read"])
def get_capacity(start: dt.date = Query(alias="from"), end: dt.date = Query(alias="to"), team: list[str] | None = Query(default=None),
                 actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    if (end - start).days > 184:
        raise HTTPException(status_code=422, detail="Ask for at most six months at a time")
    return workspace.capacity(Data(session), start, end, team)


@router.get("/people/{person_id}/window", tags=["read"])
def person_window(person_id: str, start: dt.date = Query(alias="from"), end: dt.date = Query(alias="to"),
                  actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    d = Data(session)
    if person_id not in d.persons:
        raise HTTPException(status_code=404, detail=f"No person {person_id}")
    return capacity_svc.person_window(d, person_id, start, end)


@router.post("/allocations/check", tags=["plans"])
def check_allocation(body: S.AllocationCheck, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    """The flag a manager sees before saving (never a refusal, W4 21:04)."""
    return capacity_svc.check_request(Data(session), body.person_id, body.hours_per_week, body.from_date, body.to_date,
                                      body.replacing_allocation_id)


@router.get("/projects/{project_id}/cost", tags=["read"])
def get_cost(project_id: str, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    if not can(actor, "see_cost"):
        raise Forbidden(f"{actor.name} may not see cost")
    d = Data(session)
    if project_id not in d.projects:
        raise HTTPException(status_code=404, detail=f"No project {project_id}")
    return project_cost(d, project_id)


@router.get("/projects/{project_id}/events", tags=["read"])
def get_events(project_id: str, since: dt.datetime | None = None, until: dt.datetime | None = None,
               actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    """What changed, for the check-in summary (P11)."""
    return events.history_events(Data(session), project_id, since, until, privileged=actor.privileged)


@router.get("/suggestions/overload", tags=["read"])
def overload(person_id: str, start: dt.date = Query(alias="from"), end: dt.date = Query(alias="to"),
             add_hours_per_week: float = 0.0,
             actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    d = Data(session)
    if person_id not in d.persons:
        raise HTTPException(status_code=404, detail=f"No person {person_id}")
    return suggestions.for_overload(d, person_id, start, end, add_hours_per_week)


# -- check-ins and deliverable work ------------------------------------------------
@router.post("/deliverables/{deliverable_id}/checkins", tags=["work"])
def post_checkin(deliverable_id: str, body: S.CheckIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, checkins.record_checkin, session, fresh(session), actor, deliverable_id, done=body.done,
                 total=body.total, forecast_end=body.forecast_end, reason=body.reason, note=body.note,
                 lifecycle=body.lifecycle, criteria=body.criteria,
                 resource_change=body.resource_change.as_dict() if body.resource_change else None,
                 based_on_update_id=body.based_on_update_id, corrects_update_id=body.corrects_update_id)


@router.post("/deliverables/{deliverable_id}/resource-change/preview", tags=["work"])
def preview_resource_change(deliverable_id: str, body: S.ResourceChange, actor: Actor = Depends(get_actor),
                            session: Session = Depends(get_session)):
    return checkins.preview_resource_change(Data(session), actor, deliverable_id, body.as_dict())


@router.post("/deliverables/{deliverable_id}/impediments", tags=["work"])
def post_impediment(deliverable_id: str, body: S.ImpedimentIn, actor: Actor = Depends(get_actor),
                    session: Session = Depends(get_session)):
    return write(session, workflow.raise_impediment, session, fresh(session), actor, deliverable_id, kind=body.kind,
                 name=body.name, description=body.description, caused_by_dependency_id=body.caused_by_dependency_id,
                 target_resolution=body.target_resolution)


@router.post("/impediments/{impediment_id}/state", tags=["work"])
def post_impediment_state(impediment_id: str, body: S.ImpedimentState, actor: Actor = Depends(get_actor),
                          session: Session = Depends(get_session)):
    return write(session, workflow.update_impediment, session, fresh(session), actor, impediment_id, body.state, body.note)


@router.post("/milestones/{milestone_id}/signoffs", tags=["work"])
def post_signoff(milestone_id: str, body: S.SignIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, workflow.sign_gate, session, fresh(session), actor, milestone_id, body.outcome, body.rationale)


@router.post("/dependencies/{dependency_id}/contract", tags=["work"])
def post_contract(dependency_id: str, body: S.ContractIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, workflow.change_contract, session, fresh(session), actor, dependency_id, body.terms, body.kind)


@router.post("/handoffs/{handoff_id}/agree", tags=["work"])
def post_agree(handoff_id: str, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, workflow.agree_contract, session, fresh(session), actor, handoff_id)


@router.post("/consumers/{consumer_id}/ack", tags=["work"])
def post_ack(consumer_id: str, body: S.AckIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, workflow.acknowledge, session, fresh(session), actor, consumer_id, body.state, body.note)


# -- resource plans and allocations --------------------------------------------------
@router.post("/projects/{project_id}/plans", tags=["plans"])
def post_plan_request(project_id: str, body: S.PlanRequest, actor: Actor = Depends(get_actor),
                      session: Session = Depends(get_session)):
    plan = write(session, plans.request_plan, session, fresh(session), actor, project_id, body.team_id, body.note)
    return {"plan_id": plan.plan_id, "state": plan.state}


@router.post("/plans/{plan_id}/allocations", tags=["plans"])
def post_allocation(plan_id: str, body: S.AllocationIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, plans.save_allocation, session, fresh(session), actor, plan_id, person_id=body.person_id,
                 hours_per_week=body.hours_per_week, from_date=body.from_date, to_date=body.to_date,
                 familiarity=body.familiarity, join_date=body.join_date, note=body.note, covers_person_id=body.covers_person_id)


@router.put("/allocations/{allocation_id}", tags=["plans"])
def put_allocation(allocation_id: str, body: S.AllocationIn, actor: Actor = Depends(get_actor),
                   session: Session = Depends(get_session)):
    d = fresh(session)
    a = next((x for x in d.allocations if x.allocation_id == allocation_id), None)
    if a is None:
        raise HTTPException(status_code=404, detail=f"No allocation {allocation_id}")
    return write(session, plans.save_allocation, session, d, actor, a.plan_id, person_id=body.person_id,
                 hours_per_week=body.hours_per_week, from_date=body.from_date, to_date=body.to_date,
                 familiarity=body.familiarity, join_date=body.join_date, note=body.note, allocation_id=allocation_id,
                 expected_revision=body.expected_revision)


@router.delete("/allocations/{allocation_id}", tags=["plans"])
def delete_allocation(allocation_id: str, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, plans.remove_allocation, session, fresh(session), actor, allocation_id)


@router.post("/people/{person_id}/move", tags=["plans"])
def post_move(person_id: str, body: S.MoveIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    """Move someone's hours from one project to another for a window; their own team manager only."""
    return write(session, plans.move_person, session, fresh(session), actor, person_id,
                 from_project_id=body.from_project_id, to_project_id=body.to_project_id, from_date=body.from_date,
                 to_date=body.to_date, hours_per_week=body.hours_per_week, note=body.note)


@router.post("/plans/{plan_id}/submit", tags=["plans"])
def post_submit(plan_id: str, body: S.Note, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    plan = write(session, plans.submit_plan, session, fresh(session), actor, plan_id, body.note)
    return {"plan_id": plan.plan_id, "state": plan.state}


@router.post("/plans/{plan_id}/accept", tags=["plans"])
def post_accept(plan_id: str, body: S.Accept, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    plan = write(session, plans.accept_plan, session, fresh(session), actor, plan_id, body.expected_revision)
    return {"plan_id": plan.plan_id, "state": plan.state}


@router.get("/plans/{plan_id}", tags=["plans"])
def get_plan(plan_id: str, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    d = Data(session)
    if plan_id not in d.plans:
        raise HTTPException(status_code=404, detail=f"No plan {plan_id}")
    return plans.plan_view(d, d.plans[plan_id], actor.privileged)


# -- scenarios and leadership decisions --------------------------------------------
@router.post("/projects/{project_id}/scenarios/preview", tags=["scenarios"])
def post_preview(project_id: str, body: S.ScenarioIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return scenarios.preview(Data(session), actor, project_id, [c.model_dump() for c in body.changes])


@router.post("/projects/{project_id}/scenarios", tags=["scenarios"])
def post_scenario(project_id: str, body: S.ScenarioIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    s = write(session, scenarios.create, session, fresh(session), actor, project_id, [c.model_dump() for c in body.changes],
              body.question, "MANAGER", body.previous_id)
    return scenarios.scenario_view(session, Data(session), s, actor)


@router.get("/projects/{project_id}/scenarios", tags=["scenarios"])
def list_scenarios(project_id: str, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    d = Data(session)
    return [scenarios.scenario_view(session, d, s, actor)
            for s in sorted(d.scenarios.values(), key=lambda s: s.scenario_id, reverse=True) if s.project_id == project_id]


@router.post("/scenarios/{scenario_id}/decide", tags=["scenarios"])
def post_decide(scenario_id: str, body: S.Decision, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    s = write(session, scenarios.decide, session, fresh(session), actor, scenario_id, body.outcome, body.note)
    return scenarios.scenario_view(session, Data(session), s, actor)


@router.post("/scenarios/{scenario_id}/apply", tags=["scenarios"])
def post_apply(scenario_id: str, body: S.ApplyIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, scenarios.apply, session, fresh(session), actor, scenario_id, body.confirmation_reason)


@router.post("/projects/{project_id}/budget-requests", tags=["decisions"])
def post_budget_request(project_id: str, body: S.Note, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    a = write(session, approvals.request_budget, session, fresh(session), actor, project_id, body.note)
    return {"approval_id": a.approval_id, "outcome": a.outcome}


@router.post("/decisions/{approval_id}", tags=["decisions"])
def post_budget_decision(approval_id: str, body: S.Decision, actor: Actor = Depends(get_actor),
                         session: Session = Depends(get_session)):
    a = write(session, approvals.decide_budget, session, fresh(session), actor, approval_id, body.outcome, body.note)
    return {"approval_id": a.approval_id, "outcome": a.outcome}


@router.post("/people/{person_id}/offer", tags=["notifications"])
def post_offer(person_id: str, body: S.OfferIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    rows = write(session, notifications.offer, session, fresh(session), actor, person_id, body.kind, body.from_date,
                 body.to_date, body.note)
    return {"notified": len(rows)}


@router.post("/handoffs/{handoff_id}/remind", tags=["work"])
def post_remind(handoff_id: str, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return write(session, workflow.remind_contract, session, fresh(session), actor, handoff_id)


# -- notifications --------------------------------------------------------------------
@router.get("/notifications", tags=["notifications"])
def get_notifications(project_id: str | None = None, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return notifications.feed(session, Data(session), actor, project_id)


@router.post("/notifications/{notification_id}/respond", tags=["notifications"])
def post_respond(notification_id: str, body: S.NotificationResponse, actor: Actor = Depends(get_actor),
                 session: Session = Depends(get_session)):
    n = write(session, notifications.respond, session, fresh(session), actor, notification_id, body.state, body.note)
    return notifications.as_dict(n, Data(session))


# -- structured entry ---------------------------------------------------------------------
@router.post("/teams", tags=["intake"])
def post_team(body: S.TeamIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    t = write(session, intake.create_team, session, fresh(session), actor, **body.model_dump())
    return {"team_id": t.team_id, "slug": t.slug}


@router.post("/teams/{team_id}/people", tags=["intake"])
def post_person(team_id: str, body: S.PersonIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    p = write(session, intake.add_person, session, fresh(session), actor, team_id=team_id, **body.model_dump())
    return {"person_id": p.person_id}


@router.post("/teams/{team_id}/people/import", tags=["intake"])
def import_people(team_id: str, body: S.ImportIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    """h53: check (apply false) or add (apply true) the people in a file, all or nothing (D11)."""
    return write(session, intake.import_people, session, fresh(session), actor, team_id=team_id, rows=body.rows, apply=body.apply)


@router.post("/teams/import", tags=["intake"])
def import_teams(body: S.ImportIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    """h53: check (apply false) or create (apply true) the teams in a file, all or nothing (D11)."""
    return write(session, intake.import_teams, session, fresh(session), actor, rows=body.rows, apply=body.apply)


@router.post("/people/{person_id}/availability", tags=["intake"])
def post_availability(person_id: str, body: S.AvailabilityIn, actor: Actor = Depends(get_actor),
                      session: Session = Depends(get_session)):
    return write(session, intake.add_availability, session, fresh(session), actor, person_id=person_id, **body.model_dump())


# -- time-off requests (1 Dec 2026; services/timeoff.py) ---------------------------------
@router.get("/time-off", tags=["time off"])
def list_time_off(who: Requester = Depends(get_requester), session: Session = Depends(get_session)):
    """The requests the acting person may see: all (program manager), their teams' (team manager), or their own."""
    return timeoff.visible(session, Data(session), who)


@router.post("/time-off", tags=["time off"])
def post_time_off(body: S.TimeOffIn, who: Requester = Depends(get_requester), session: Session = Depends(get_session)):
    """Send a request for time away: for yourself (an engineer may, without a login), or as their team manager."""
    return write(session, timeoff.create, session, fresh(session), who, **body.model_dump())


@router.post("/time-off/{request_id}/decide", tags=["time off"])
def decide_time_off(request_id: str, body: S.TimeOffDecisionIn, actor: Actor = Depends(get_actor),
                    session: Session = Depends(get_session)):
    """Approve or deny a waiting request (the person's team manager). Approving records the time off."""
    return write(session, timeoff.decide, session, fresh(session), actor, request_id, body.decision)


# -- staffing requests (1 Dec 2026; services/staffing_requests.py) ------------------------
@router.get("/staffing-requests", tags=["plans"])
def list_staffing_requests(actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    """The requests for cover the acting person may see: all (program manager) or their teams' (team manager)."""
    return staffing_requests.visible(session, Data(session), actor)


@router.post("/staffing-requests", tags=["plans"])
def post_staffing_request(body: S.StaffingRequestIn, actor: Actor = Depends(get_actor),
                          session: Session = Depends(get_session)):
    """Ask for a person to cover work on a project, week by week (the program manager)."""
    payload = body.model_dump()
    payload["weeks"] = [{**w, "from_date": w["from_date"].isoformat(), "to_date": w["to_date"].isoformat()}
                        for w in payload["weeks"]]
    return write(session, staffing_requests.create, session, fresh(session), actor, **payload)


@router.post("/staffing-requests/{request_id}/decide", tags=["plans"])
def decide_staffing_request(request_id: str, body: S.TimeOffDecisionIn, actor: Actor = Depends(get_actor),
                            session: Session = Depends(get_session)):
    """Approve or deny a waiting request (the person's team manager). Approving books the cover, week by week."""
    return write(session, staffing_requests.decide, session, fresh(session), actor, request_id, body.decision)


@router.post("/projects", tags=["intake"])
def post_project(body: S.ProjectIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    payload = body.model_dump()
    payload["start"], payload["target"] = body.start.isoformat(), body.target.isoformat()
    return write(session, intake.create_project, session, fresh(session), actor, payload)


# -- assumptions, rates, cost lines -----------------------------------------------------------
@router.get("/assumptions", tags=["admin"])
def get_assumptions(include_superseded: bool = False, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    return admin.assumptions(Data(session), include_superseded, privileged=actor.privileged)


@router.put("/assumptions/{key}", tags=["admin"])
def put_assumption(key: str, body: S.AssumptionIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    a = write(session, admin.update_assumption, session, fresh(session), actor, key, body.value, body.statement, body.rationale)
    return {"assumption_id": a.assumption_id, "supersedes_id": a.supersedes_id}


@router.get("/rates", tags=["admin"])
def get_rates(actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    if not can(actor, "see_rates"):
        raise Forbidden(f"{actor.name} may not see rates")
    return admin.rates(Data(session))


@router.post("/rates", tags=["admin"])
def post_rate(body: S.RateIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    r = write(session, admin.set_rate, session, fresh(session), actor, body.level, body.hourly_rate, body.effective_from)
    return {"rate_card_id": r.rate_card_id}


@router.post("/projects/{project_id}/cost-items", tags=["admin"])
def post_cost_item(project_id: str, body: S.CostItemIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    ci = write(session, admin.add_cost_item, session, fresh(session), actor, project_id, body.kind, body.description,
               body.amount, body.planned_on)
    return {"cost_item_id": ci.cost_item_id}


@router.delete("/cost-items/{cost_item_id}", tags=["admin"])
def delete_cost_item(cost_item_id: str, actor: Actor = Depends(get_actor), session: Session = Depends(get_session)):
    write(session, admin.remove_cost_item, session, fresh(session), actor, cost_item_id)
    return {"removed": cost_item_id}


# -- the project assistant (9 Oct 2026) ------------------------------------------------
def _visitor_llm(base: str | None, model: str | None, key: str | None) -> dict | None:
    """The visitor's own model settings from the request headers (bring your own
    key, 15 Oct 2026); used for this call only, never stored or logged."""
    try:
        return assistant_svc.visitor_settings(base, model, key)
    except assistant_svc.AssistantUnavailable as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.get("/assistant/status", tags=["assistant"])
def get_assistant_status(actor: Actor = Depends(get_actor),
                         x_ripple_llm_base: str | None = Header(default=None),
                         x_ripple_llm_model: str | None = Header(default=None),
                         x_ripple_llm_key: str | None = Header(default=None)):
    """Whether a model service is reachable with the visitor's key (headers) or the
    server's (backend/.env); never returns the key."""
    return assistant_svc.status(_visitor_llm(x_ripple_llm_base, x_ripple_llm_model, x_ripple_llm_key))


@router.post("/assistant", tags=["assistant"])
def post_assistant(body: S.AssistantIn, actor: Actor = Depends(get_actor), session: Session = Depends(get_session),
                   x_ripple_llm_base: str | None = Header(default=None),
                   x_ripple_llm_model: str | None = Header(default=None),
                   x_ripple_llm_key: str | None = Header(default=None)):
    """A program manager's question about a project, answered by the configured model
    from the facts the app sends. Proposes only (D12): nothing is written."""
    if not can(actor, "request_plan"):
        raise HTTPException(status_code=403, detail="The project assistant is for the program manager")
    if body.project_id not in Data(session).projects:
        raise HTTPException(status_code=404, detail=f"No project {body.project_id}")
    override = _visitor_llm(x_ripple_llm_base, x_ripple_llm_model, x_ripple_llm_key)
    try:
        return assistant_svc.ask(body.question, body.facts, [t.model_dump() for t in body.history], override)
    except assistant_svc.AssistantUnavailable as e:
        raise HTTPException(status_code=503, detail=str(e))
