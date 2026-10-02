"""
One consistent, read-only view of the database for a calculation.

Every rule service takes a `Data` object instead of querying on its own, so one
request computes capacity, cost, health and schedule from the same facts (the
implementation plan: "no screen should compute a separate budget or capacity
answer from a different source"). The data set is small (tens of teams and
people, hundreds of rows), so loading it whole is simpler and fast enough; the
sponsors asked for correct queries over premature optimisation (W5, 10:15).
"""
from __future__ import annotations

import datetime as dt
from collections import defaultdict

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from .audit import business_as_of
from .calendar import WorkCalendar, build_calendar


class Data:
    def __init__(self, session: Session, as_of: dt.date | None = None):
        s = session
        all_ = lambda model: list(s.scalars(select(model)))
        self.projects = {p.project_id: p for p in all_(m.Project)}
        # The business as-of date ("today" for health and capacity): explicit, else
        # the one the seed recorded (the package snapshot), else a project's
        # snapshot, else the real date.
        snap = next((p.snapshot_date for p in self.projects.values() if p.snapshot_date), None)
        self.as_of = as_of or business_as_of(session) or snap or dt.date.today()
        self.project_teams = defaultdict(list)
        for pt in all_(m.ProjectTeam):
            self.project_teams[pt.project_id].append(pt.team_id)
        self.teams = {t.team_id: t for t in all_(m.Team)}
        self.persons = {p.person_id: p for p in all_(m.Person)}
        self.person_by_user = {p.user_id: p for p in self.persons.values() if p.user_id}
        self.roles = all_(m.RoleAssignment)
        self.project_roles = {r.code: r for r in all_(m.ProjectRole)}
        self.availability = defaultdict(list)
        for a in all_(m.Availability):
            self.availability[a.person_id].append(a)
        # Calendars: each calendar with its observed holidays (company-wide rows plus its own).
        holidays = all_(m.Holiday)
        self.holidays = holidays
        self.calendars = {}
        for c in all_(m.Calendar):
            dates = [h.observed_date for h in holidays if h.calendar_id in (None, c.calendar_id)]
            self.calendars[c.calendar_id] = build_calendar(c.calendar_id, c.working_weekdays, dates)
        self.rate_cards = all_(m.RateCard)
        self.phases = {p.phase_id: p for p in all_(m.Phase)}
        self.milestones = {x.milestone_id: x for x in all_(m.Milestone)}
        self.gate_policies = {g.milestone_id: g for g in all_(m.GatePolicy)}
        self.deliverables = {d.deliverable_id: d for d in all_(m.Deliverable)}
        self.feeds = defaultdict(list)          # deliverable -> milestones it feeds
        self.feeders = defaultdict(list)        # milestone -> deliverables feeding it
        for dm in all_(m.DeliverableMilestone):
            self.feeds[dm.deliverable_id].append(dm.milestone_id)
            self.feeders[dm.milestone_id].append(dm.deliverable_id)
        self.criteria = all_(m.AcceptanceCriterion)
        self.consumers = all_(m.DeliverableConsumer)
        self.dependencies = all_(m.Dependency)
        self.handoffs = all_(m.Handoff)
        self.assignments = all_(m.Assignment)
        self.impediments = all_(m.Impediment)
        self.approvals = all_(m.Approval)
        self.constraints = all_(m.Constraint)
        self.cost_items = all_(m.CostItem)
        self.assumptions = {a.assumption_id: a for a in all_(m.Assumption)}
        self.record_assumptions = all_(m.RecordAssumption)
        self.requirements = all_(m.ReadinessRequirement)
        self.plans = {p.plan_id: p for p in all_(m.ResourcePlan)}
        self.scenarios = {x.scenario_id: x for x in all_(m.Scenario)}
        self.allocations = all_(m.Allocation)
        self.change_log = sorted(all_(m.ChangeLog), key=lambda r: (r.changed_at, r.log_id))
        # Progress updates per deliverable in a deterministic order: as_of, recorded_at, id.
        self.updates = defaultdict(list)
        for u in sorted(all_(m.ProgressUpdate), key=lambda u: (u.as_of, u.recorded_at, u.update_id)):
            self.updates[u.deliverable_id].append(u)

    # -- small lookups used by every service ---------------------------------
    def calendar_of_team(self, team_id: str | None) -> WorkCalendar:
        team = self.teams.get(team_id) if team_id else None
        return self.calendars[team.calendar_id if team else "MON_FRI"]

    def calendar_of_person(self, person_id: str) -> WorkCalendar:
        p = self.persons.get(person_id)
        return self.calendar_of_team(p.team_id if p else None)

    def latest_update(self, deliverable_id: str):
        """The effective latest update: the last one not superseded by a correction."""
        rows = self.updates.get(deliverable_id, [])
        corrected = {u.corrects_update_id for u in rows if u.corrects_update_id}
        live = [u for u in rows if u.update_id not in corrected]
        return live[-1] if live else None

    def forecast_end(self, deliverable_id: str) -> dt.date:
        d = self.deliverables[deliverable_id]
        u = self.latest_update(deliverable_id)
        return u.forecast_end if u and u.forecast_end else d.planned_end

    def active_roles(self, person_id: str, on: dt.date | None = None):
        on = on or self.as_of
        return [r for r in self.roles if r.person_id == person_id and r.from_date <= on and (r.to_date is None or r.to_date >= on)]

    def team_managers(self, team_id: str, on: dt.date | None = None) -> list[str]:
        on = on or self.as_of
        return sorted({r.person_id for r in self.roles if r.role == "TEAM_MANAGER" and r.team_id == team_id
                       and r.from_date <= on and (r.to_date is None or r.to_date >= on)})

    def people_with_role(self, role: str, on: dt.date | None = None) -> list[str]:
        on = on or self.as_of
        return sorted({r.person_id for r in self.roles if r.role == role and r.from_date <= on and (r.to_date is None or r.to_date >= on)})

    def project_of_plan(self, plan_id: str) -> str:
        return self.plans[plan_id].project_id

    def active_allocations(self, project_id: str | None = None):
        """Allocations in each project's active plan revision (older revisions are history)."""
        out = []
        for a in self.allocations:
            plan = self.plans[a.plan_id]
            if plan.active and plan.state != "SUPERSEDED" and (project_id is None or plan.project_id == project_id):
                out.append(a)
        return out

    def project_of(self, deliverable_id: str) -> str:
        return self.deliverables[deliverable_id].project_id

    def dependency(self, dependency_id: str):
        return next((d for d in self.dependencies if d.dependency_id == dependency_id), None)

    def team_name(self, team_id: str | None) -> str:
        t = self.teams.get(team_id) if team_id else None
        return t.name if t else (team_id or "")

    def members(self, team_id: str):
        return sorted([p for p in self.persons.values() if p.team_id == team_id and p.active and
                       (p.resource_id or p.kind == "CAPACITY_POOL" or not p.has_login)], key=lambda p: p.person_id)
