"""
Database model for Ripple (SQLAlchemy 2.0, SQLite first).

Read this file top to bottom to understand what Ripple stores. It follows the
ERD v2 (25 Sep 2026; 22 entities) and keeps, as supporting tables, everything the
fourteen-team data package PKG-0003 carries, so the import loses nothing (golden
rule D10). The rules that decide what goes where:

- Facts are stored; judgements are computed. Health, gate outcome, a person's
  state, the cross-team flag, cost and scenario impact are never columns here
  (invariant I-13, rule D09). Workflow facts are stored: a deliverable's
  lifecycle, an approval's outcome, a plan's state, an acknowledgement.
- Every ID from the data package is kept as the primary key (CMT-0005, TM-11,
  RS-0019), so a record can always be traced back to its source row (D10).
- A person is one row whether they are an engineer, a manager or both (D05).
  `resource_id` and `user_id` keep the package's two identities; a hands-on
  manager has both (Aneesh, 28 Sep 2026: one person, the manager's name).
- Money is stored in integer cents; hours as floats; plain dates as dates; audit
  times as timestamps on the demo clock (services/audit.py) (D03, implementation plan).

The package's collections map as: launch_initiatives -> projects,
commitments -> deliverables (and commitment_* -> deliverable_*,
requirement_commitments -> requirement_deliverables), resources + users ->
persons, status_history -> change_log. Everything else keeps its package name.
The backend adds resource plans, allocations, cost lines, scenarios,
notifications, calendars, holidays, rate cards and gate policies.
"""
from __future__ import annotations

import datetime as dt
from typing import Optional

from sqlalchemy import (JSON, Boolean, CheckConstraint, Date, DateTime, Float, ForeignKey, Integer, String,
                        Text, UniqueConstraint)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


# ---------------------------------------------------------------------------
# Reference data (closed lists and labels) and provenance
# ---------------------------------------------------------------------------
class Enumeration(Base):
    """Every closed or open list of codes, with its label (package reference data)."""
    __tablename__ = "enumerations"
    enumeration: Mapped[str] = mapped_column(String(40), primary_key=True)
    code: Mapped[str] = mapped_column(String(60), primary_key=True)
    label: Mapped[str] = mapped_column(String(200))
    sort_order: Mapped[int] = mapped_column(Integer, default=0)


class ProjectRole(Base):
    """Roles a person can hold (program manager, team manager, gate approver, ...)."""
    __tablename__ = "project_roles"
    code: Mapped[str] = mapped_column(String(40), primary_key=True)
    label: Mapped[str] = mapped_column(String(120))
    persona_code: Mapped[str] = mapped_column(String(4))      # the view the role gives: P1, P2 or P3
    scope_type: Mapped[str] = mapped_column(String(20))       # PROGRAM, LAUNCH, TEAM or MILESTONE
    description: Mapped[Optional[str]] = mapped_column(Text)


class Skill(Base):
    __tablename__ = "skills"
    skill_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    code: Mapped[str] = mapped_column(String(60), unique=True)
    label: Mapped[str] = mapped_column(String(120))


class ReadinessDomain(Base):
    __tablename__ = "readiness_domains"
    code: Mapped[str] = mapped_column(String(40), primary_key=True)
    label: Mapped[str] = mapped_column(String(120))


class SourceReference(Base):
    """Where a value or a design choice comes from (transcript locator, team decision, ...)."""
    __tablename__ = "source_references"
    source_ref_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    source_type: Mapped[str] = mapped_column(String(40))
    title: Mapped[str] = mapped_column(Text)
    locator: Mapped[Optional[str]] = mapped_column(Text)
    source_date: Mapped[Optional[dt.date]] = mapped_column(Date)
    authority_note: Mapped[Optional[str]] = mapped_column(Text)
    note: Mapped[Optional[str]] = mapped_column(Text)


class RecordSource(Base):
    """Links any record (or one of its fields) to a source reference."""
    __tablename__ = "record_sources"
    record_source_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    target_type: Mapped[str] = mapped_column(String(40), index=True)
    target_id: Mapped[str] = mapped_column(String(40), index=True)
    field_name: Mapped[Optional[str]] = mapped_column(String(60))
    source_ref_id: Mapped[str] = mapped_column(ForeignKey("source_references.source_ref_id"))
    note: Mapped[Optional[str]] = mapped_column(Text)


class Assumption(Base):
    """A stated, versioned assumption (rule D12). A new version supersedes the old
    one through `supersedes_id`; the old row is kept with state SUPERSEDED, so a
    scenario can always name the exact version its numbers used."""
    __tablename__ = "assumptions"
    assumption_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    statement: Mapped[str] = mapped_column(Text)
    rationale: Mapped[Optional[str]] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(40))
    value: Mapped[Optional[str]] = mapped_column(Text)          # machine-readable value when the app uses one (JSON text)
    unit: Mapped[Optional[str]] = mapped_column(String(40))
    scope_type: Mapped[str] = mapped_column(String(20), default="GLOBAL")   # GLOBAL, PROJECT or TEAM
    scope_id: Mapped[Optional[str]] = mapped_column(String(40))
    key: Mapped[Optional[str]] = mapped_column(String(60), index=True)     # stable name for app-used assumptions, e.g. ramp.new_to_project
    state: Mapped[str] = mapped_column(String(20), default="STATED")
    supersedes_id: Mapped[Optional[str]] = mapped_column(ForeignKey("assumptions.assumption_id"))
    stated_by: Mapped[Optional[str]] = mapped_column(String(20))
    stated_on: Mapped[Optional[dt.date]] = mapped_column(Date)
    impact_if_wrong: Mapped[Optional[str]] = mapped_column(Text)


class RecordAssumption(Base):
    __tablename__ = "record_assumptions"
    record_assumption_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    target_type: Mapped[str] = mapped_column(String(40), index=True)
    target_id: Mapped[str] = mapped_column(String(40), index=True)
    field_name: Mapped[Optional[str]] = mapped_column(String(60))
    assumption_id: Mapped[str] = mapped_column(ForeignKey("assumptions.assumption_id"))


# ---------------------------------------------------------------------------
# Calendars (rule D01)
# ---------------------------------------------------------------------------
class Calendar(Base):
    """A working week. MON_FRI is the normal delivery calendar; SUN_THU is the
    reliability team's synthetic exception (ASM-0012)."""
    __tablename__ = "calendars"
    calendar_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    working_weekdays: Mapped[str] = mapped_column(String(20))   # ISO weekdays, comma-separated: 1=Mon ... 7=Sun


class Holiday(Base):
    """A company holiday. The six named on 25 Sep 2026 (W5, 8:40-9:14), with the
    approved observance rule stored as data so it can be edited per year:
    a Saturday holiday is observed Friday, a Sunday holiday Monday (D01)."""
    __tablename__ = "holidays"
    holiday_id: Mapped[str] = mapped_column(String(30), primary_key=True)
    calendar_id: Mapped[Optional[str]] = mapped_column(ForeignKey("calendars.calendar_id"))  # null = every calendar
    name: Mapped[str] = mapped_column(String(80))
    holiday_date: Mapped[dt.date] = mapped_column(Date)
    observed_date: Mapped[dt.date] = mapped_column(Date, index=True)
    assumption_id: Mapped[Optional[str]] = mapped_column(ForeignKey("assumptions.assumption_id"))


# ---------------------------------------------------------------------------
# Teams, people, roles, availability, rates (rules D02, D03, D05, D06)
# ---------------------------------------------------------------------------
class Team(Base):
    __tablename__ = "teams"
    team_id: Mapped[str] = mapped_column(String(10), primary_key=True)
    slug: Mapped[str] = mapped_column(String(40), unique=True)  # short key the frontend uses in URLs and state ("search", "qa")
    name: Mapped[str] = mapped_column(String(120))              # the name the application shows
    source_name: Mapped[str] = mapped_column(String(120))       # the data package's display name
    planning_label: Mapped[Optional[str]] = mapped_column(String(10))
    capability: Mapped[Optional[str]] = mapped_column(Text)
    team_type: Mapped[str] = mapped_column(String(20), default="DELIVERY")   # DELIVERY or SIGN_OFF (ERD TEAM.team_type)
    calendar_id: Mapped[str] = mapped_column(ForeignKey("calendars.calendar_id"))
    standard_day_hours: Mapped[float] = mapped_column(Float, default=8.0)
    icon: Mapped[Optional[str]] = mapped_column(String(40))
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    legacy_team_id: Mapped[Optional[str]] = mapped_column(String(10))   # the v0.2 team it came from (D05 import mapping)
    description: Mapped[Optional[str]] = mapped_column(Text)
    created_by: Mapped[Optional[str]] = mapped_column(String(20))
    created_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)


class Person(Base):
    """One person: an engineer, a manager, or both (D05). Engineers have no login;
    managers and above do (18 Sep, 31:09-31:29). The contract capacity pool is a
    PERSON row of kind CAPACITY_POOL, clearly labelled, never a human (D05)."""
    __tablename__ = "persons"
    person_id: Mapped[str] = mapped_column(String(20), primary_key=True)   # the package resource ID, or user ID when not a resource
    name: Mapped[str] = mapped_column(String(120))
    title: Mapped[Optional[str]] = mapped_column(String(160))
    kind: Mapped[str] = mapped_column(String(20), default="PERSON")        # PERSON or CAPACITY_POOL
    team_id: Mapped[Optional[str]] = mapped_column(ForeignKey("teams.team_id"), index=True)   # home team
    level: Mapped[Optional[str]] = mapped_column(String(10))               # JUNIOR, MID, SENIOR, LEAD (selects the rate, D03)
    base_capacity_fraction: Mapped[float] = mapped_column(Float, default=1.0)   # of the team's standard week
    has_login: Mapped[bool] = mapped_column(Boolean, default=False)
    resource_id: Mapped[Optional[str]] = mapped_column(String(20), unique=True)
    user_id: Mapped[Optional[str]] = mapped_column(String(20), unique=True)
    source_display_name: Mapped[Optional[str]] = mapped_column(Text)       # the package's role label, kept for traceability
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by: Mapped[Optional[str]] = mapped_column(String(20))
    created_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    __table_args__ = (CheckConstraint("base_capacity_fraction > 0 AND base_capacity_fraction <= 1", name="ck_person_capacity"),)


class PersonSkill(Base):
    __tablename__ = "person_skills"
    person_skill_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    person_id: Mapped[str] = mapped_column(ForeignKey("persons.person_id"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.skill_id"))
    level: Mapped[str] = mapped_column(String(20))


class RoleAssignment(Base):
    """A role held by a person in a scope, for a period (ERD ROLE_ASSIGNMENT).
    Scope references are typed foreign keys, not a generic scope_id (D06)."""
    __tablename__ = "role_assignments"
    role_assignment_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    person_id: Mapped[str] = mapped_column(ForeignKey("persons.person_id"), index=True)
    role: Mapped[str] = mapped_column(ForeignKey("project_roles.code"))
    project_id: Mapped[Optional[str]] = mapped_column(ForeignKey("projects.project_id"))
    team_id: Mapped[Optional[str]] = mapped_column(ForeignKey("teams.team_id"))
    milestone_id: Mapped[Optional[str]] = mapped_column(ForeignKey("milestones.milestone_id"))
    from_date: Mapped[dt.date] = mapped_column(Date)
    to_date: Mapped[Optional[dt.date]] = mapped_column(Date)


class Availability(Base):
    """A period when a person works less than their base capacity. The fraction is
    relative to base capacity and applied once (D02): a part-time person (0.5) on a
    0.5 availability period has 0.25 of a standard day."""
    __tablename__ = "availability"
    availability_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    person_id: Mapped[str] = mapped_column(ForeignKey("persons.person_id"), index=True)
    from_date: Mapped[dt.date] = mapped_column(Date)
    to_date: Mapped[dt.date] = mapped_column(Date)
    fraction: Mapped[float] = mapped_column(Float)            # 0 = away, 0.5 = half, 1 = full
    reason: Mapped[str] = mapped_column(String(30))           # PTO, LEAVE, TRAINING, ONBOARDING, PARTIAL_ALLOCATION, OTHER
    description: Mapped[Optional[str]] = mapped_column(Text)
    __table_args__ = (CheckConstraint("fraction >= 0 AND fraction <= 1", name="ck_availability_fraction"),
                      CheckConstraint("to_date >= from_date", name="ck_availability_dates"))


class TimeOffRequest(Base):
    """A person's request for time away, waiting for their team manager (1 Dec 2026,
    Aryan: requests move from each browser to the service, so a request made on one
    computer reaches the manager on another, and a demo can start with one waiting).
    An engineer has no login (D05) but may send a request for themselves only; only
    the person's own team manager decides it (D06). Approving writes the AVAILABILITY
    row through intake.add_availability, the same record the screens and the forecast
    read (services/absence.py), and links it here."""
    __tablename__ = "time_off_requests"
    request_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    person_id: Mapped[str] = mapped_column(ForeignKey("persons.person_id"), index=True)
    team_id: Mapped[Optional[str]] = mapped_column(ForeignKey("teams.team_id"), index=True)   # the person's team when asked
    from_date: Mapped[dt.date] = mapped_column(Date)
    to_date: Mapped[dt.date] = mapped_column(Date)
    reason: Mapped[str] = mapped_column(String(30))           # PTO, LEAVE, TRAINING, OTHER
    fraction: Mapped[float] = mapped_column(Float, default=0.0)   # share of the week still available (0 = away)
    note: Mapped[Optional[str]] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(20), default="PENDING")   # PENDING, APPROVED, DENIED
    requested_at: Mapped[dt.datetime] = mapped_column(DateTime)
    decided_by: Mapped[Optional[str]] = mapped_column(String(20))       # the deciding manager's user ID
    decided_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    availability_id: Mapped[Optional[str]] = mapped_column(ForeignKey("availability.availability_id"))
    __table_args__ = (CheckConstraint("fraction >= 0 AND fraction <= 1", name="ck_time_off_fraction"),
                      CheckConstraint("to_date >= from_date", name="ck_time_off_dates"),
                      CheckConstraint("state IN ('PENDING', 'APPROVED', 'DENIED')", name="ck_time_off_state"))


class StaffingRequest(Base):
    """The program manager's request for a person to cover someone's work on a
    project, waiting for that person's team manager (1 Dec 2026, Aryan: requests
    move from each browser to the service, as time off did). The Assistant names
    the person and the weeks (ripple-ui/src/staffing.ts recommendCoverWeeks);
    sending it opens the person's team's resource plan on the project
    (plans.request_plan). Approving writes one cover allocation per week on that
    plan, naming whose work it covers (plans.save_allocation, covers_person_id),
    so the forecast comes back by the hours covered (services/absence.py)."""
    __tablename__ = "staffing_requests"
    request_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    plan_id: Mapped[Optional[str]] = mapped_column(ForeignKey("resource_plans.plan_id"))   # the plan it was sent to
    person_id: Mapped[str] = mapped_column(ForeignKey("persons.person_id"), index=True)     # who is asked to cover
    team_id: Mapped[Optional[str]] = mapped_column(ForeignKey("teams.team_id"), index=True)  # their team when asked
    covers_person_id: Mapped[Optional[str]] = mapped_column(ForeignKey("persons.person_id"))  # whose work it covers
    reason: Mapped[Optional[str]] = mapped_column(String(40))      # away, moved off, double-booked (as the Assistant said it)
    moved_to: Mapped[Optional[str]] = mapped_column(String(160))   # for a move: the project the covered person went to
    weeks: Mapped[list] = mapped_column(JSON)                      # [{from_date, to_date, hours, per_week}]
    hours: Mapped[float] = mapped_column(Float)                    # the total asked
    note: Mapped[Optional[str]] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(20), default="PENDING")   # PENDING, APPROVED, DENIED
    requested_by: Mapped[str] = mapped_column(String(20))          # the program manager's user ID
    requested_at: Mapped[dt.datetime] = mapped_column(DateTime)
    decided_by: Mapped[Optional[str]] = mapped_column(String(20))
    decided_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    allocation_ids: Mapped[Optional[list]] = mapped_column(JSON)   # the cover allocations an approval wrote
    __table_args__ = (CheckConstraint("hours > 0", name="ck_staffing_hours"),
                      CheckConstraint("state IN ('PENDING', 'APPROVED', 'DENIED')", name="ck_staffing_state"))


class RateCard(Base):
    """Synthetic hourly rate per level, versioned by effective dates (D03). Only
    privileged roles read or change it; team managers never see pay values."""
    __tablename__ = "rate_cards"
    rate_card_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    level: Mapped[str] = mapped_column(String(10))           # JUNIOR, MID, SENIOR, LEAD or POOL
    hourly_rate_cents: Mapped[int] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(3), default="USD")
    effective_from: Mapped[dt.date] = mapped_column(Date)
    effective_to: Mapped[Optional[dt.date]] = mapped_column(Date)
    assumption_id: Mapped[Optional[str]] = mapped_column(ForeignKey("assumptions.assumption_id"))


# ---------------------------------------------------------------------------
# Projects and their plan structure
# ---------------------------------------------------------------------------
class Program(Base):
    __tablename__ = "programs"
    program_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(20))


class Project(Base):
    """A project (ERD PROJECT; the package's launch initiative). Created as often as
    needed; a program manager runs many. `revision` increases on every change that
    a scenario could be computed against, so a stale scenario is refused (D07)."""
    __tablename__ = "projects"
    project_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    program_id: Mapped[Optional[str]] = mapped_column(ForeignKey("programs.program_id"))
    name: Mapped[str] = mapped_column(Text)
    short_name: Mapped[Optional[str]] = mapped_column(String(80))
    subtitle: Mapped[Optional[str]] = mapped_column(String(160))
    kind: Mapped[str] = mapped_column(String(30), default="PRODUCT_LAUNCH")
    description: Mapped[Optional[str]] = mapped_column(Text)
    planning_label: Mapped[Optional[str]] = mapped_column(String(40))
    state: Mapped[str] = mapped_column(String(20), default="ACTIVE")
    start_date: Mapped[dt.date] = mapped_column(Date)
    target_date: Mapped[dt.date] = mapped_column(Date)
    approved_budget_cents: Mapped[Optional[int]] = mapped_column(Integer)   # set by a leadership approval (D03, D06)
    created_by: Mapped[Optional[str]] = mapped_column(String(20))
    created_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    revision: Mapped[int] = mapped_column(Integer, default=1)
    snapshot_date: Mapped[Optional[dt.date]] = mapped_column(Date)          # the as-of date the seed describes


class ProjectTeam(Base):
    """The teams a program manager has staffed onto a project (18 Sep, 23:16)."""
    __tablename__ = "project_teams"
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), primary_key=True)
    team_id: Mapped[str] = mapped_column(ForeignKey("teams.team_id"), primary_key=True)


class LaunchScope(Base):
    __tablename__ = "launch_scopes"
    launch_scope_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"))
    name: Mapped[str] = mapped_column(Text)
    family_ref: Mapped[str] = mapped_column(String(40))
    family_display_name: Mapped[str] = mapped_column(Text)
    channel_ref: Mapped[str] = mapped_column(String(40))
    state: Mapped[str] = mapped_column(String(20))


class ReadinessRequirement(Base):
    __tablename__ = "readiness_requirements"
    requirement_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    launch_scope_id: Mapped[str] = mapped_column(ForeignKey("launch_scopes.launch_scope_id"))
    domain_code: Mapped[str] = mapped_column(ForeignKey("readiness_domains.code"))
    responsible_team_id: Mapped[str] = mapped_column(ForeignKey("teams.team_id"))
    name: Mapped[str] = mapped_column(Text)
    acceptance_condition: Mapped[str] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(20))


class RequirementDeliverable(Base):
    __tablename__ = "requirement_deliverables"
    requirement_deliverable_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    requirement_id: Mapped[str] = mapped_column(ForeignKey("readiness_requirements.requirement_id"))
    deliverable_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"))


class Phase(Base):
    __tablename__ = "phases"
    phase_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    name: Mapped[str] = mapped_column(Text)
    planning_label: Mapped[Optional[str]] = mapped_column(String(10))
    sequence: Mapped[int] = mapped_column(Integer)
    start_date: Mapped[dt.date] = mapped_column(Date)
    end_date: Mapped[dt.date] = mapped_column(Date)


class Milestone(Base):
    """A gate or an event. The outcome of a gate is computed from its approvals
    and policy (D08, D09); `recorded_state` keeps the package's workflow fact."""
    __tablename__ = "milestones"
    milestone_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    phase_id: Mapped[str] = mapped_column(ForeignKey("phases.phase_id"))
    name: Mapped[str] = mapped_column(Text)
    planning_label: Mapped[Optional[str]] = mapped_column(String(10))
    kind: Mapped[str] = mapped_column(String(10))            # GATE or EVENT
    planned_date: Mapped[dt.date] = mapped_column(Date)
    recorded_state: Mapped[str] = mapped_column(String(20))  # PLANNED, OPEN, PASSED, FAILED, WAIVED / REACHED
    closes_phase: Mapped[bool] = mapped_column(Boolean, default=False)


class GatePolicy(Base):
    """What a gate needs to pass (D08): every required signer approved; a QUALIFIED
    or WAIVED outcome counts only where the policy allows it, with a rationale."""
    __tablename__ = "gate_policies"
    milestone_id: Mapped[str] = mapped_column(ForeignKey("milestones.milestone_id"), primary_key=True)
    allow_qualified: Mapped[bool] = mapped_column(Boolean, default=False)
    allow_waived: Mapped[bool] = mapped_column(Boolean, default=False)
    rationale: Mapped[Optional[str]] = mapped_column(Text)


class Deliverable(Base):
    """A team's deliverable (ERD DELIVERABLE; the package's commitment). One owning
    team. `lifecycle` is a workflow fact; health is computed (D09)."""
    __tablename__ = "deliverables"
    deliverable_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    phase_id: Mapped[str] = mapped_column(ForeignKey("phases.phase_id"))
    owner_team_id: Mapped[str] = mapped_column(ForeignKey("teams.team_id"), index=True)
    parent_id: Mapped[Optional[str]] = mapped_column(ForeignKey("deliverables.deliverable_id"))
    name: Mapped[str] = mapped_column(Text)
    planning_label: Mapped[Optional[str]] = mapped_column(String(20))
    outcome_description: Mapped[Optional[str]] = mapped_column(Text)
    planned_start: Mapped[dt.date] = mapped_column(Date)
    planned_end: Mapped[dt.date] = mapped_column(Date)
    effort_hours: Mapped[Optional[float]] = mapped_column(Float)
    lifecycle: Mapped[str] = mapped_column(String(20))       # DRAFT, PROPOSED, ACCEPTED, IN_PROGRESS, DELIVERED, CLOSED, CANCELLED
    __table_args__ = (CheckConstraint("planned_end >= planned_start", name="ck_deliverable_window"),)


class DeliverableMilestone(Base):
    """Deliverable feeds milestone. Many-to-many on purpose (D10): CMT-0027 feeds
    two gates and CMT-0040 feeds none, which a single milestone_id would lose."""
    __tablename__ = "deliverable_milestones"
    deliverable_milestone_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    deliverable_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    milestone_id: Mapped[str] = mapped_column(ForeignKey("milestones.milestone_id"), index=True)


class AcceptanceCriterion(Base):
    __tablename__ = "acceptance_criteria"
    criterion_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    deliverable_id: Mapped[Optional[str]] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    milestone_id: Mapped[Optional[str]] = mapped_column(ForeignKey("milestones.milestone_id"), index=True)
    condition_text: Mapped[str] = mapped_column(Text)
    evidence_expected: Mapped[Optional[str]] = mapped_column(Text)
    evidence_deliverable_id: Mapped[Optional[str]] = mapped_column(ForeignKey("deliverables.deliverable_id"))
    state: Mapped[str] = mapped_column(String(20))           # OPEN, MET, NOT_MET, WAIVED


class DeliverableConsumer(Base):
    """A team that needs a deliverable, with its acknowledgement (a fact)."""
    __tablename__ = "deliverable_consumers"
    consumer_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    deliverable_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    team_id: Mapped[str] = mapped_column(ForeignKey("teams.team_id"))
    purpose: Mapped[Optional[str]] = mapped_column(Text)
    ack_state: Mapped[str] = mapped_column(String(20))       # PENDING, ACKNOWLEDGED, RECEIVED, DISPUTED
    __table_args__ = (UniqueConstraint("deliverable_id", "team_id", name="uq_consumer_pair"),)


class Dependency(Base):
    __tablename__ = "dependencies"
    dependency_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    upstream_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    downstream_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    type: Mapped[str] = mapped_column(String(30), default="FINISH_TO_START")
    lag_days: Mapped[int] = mapped_column(Integer, default=0)            # in the successor's working days (D01)
    schedule_bearing: Mapped[bool] = mapped_column(Boolean, default=True)  # informational links never move dates
    required_predecessor_state: Mapped[Optional[str]] = mapped_column(String(20))
    state: Mapped[str] = mapped_column(String(20))                       # DECLARED, ACKNOWLEDGED, CONFIRMED, SATISFIED, REJECTED
    name: Mapped[Optional[str]] = mapped_column(Text)
    __table_args__ = (CheckConstraint("upstream_id <> downstream_id", name="ck_dependency_not_self"),)


class Handoff(Base):
    """A versioned contract on a dependency (D08). Agreement is per version: a new
    terms version waits for the receiver's agreement; the old version is kept."""
    __tablename__ = "handoffs"
    handoff_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    dependency_id: Mapped[str] = mapped_column(ForeignKey("dependencies.dependency_id"), index=True)
    kind: Mapped[str] = mapped_column(String(30))
    version_no: Mapped[int] = mapped_column(Integer)
    previous_version_id: Mapped[Optional[str]] = mapped_column(ForeignKey("handoffs.handoff_id"))
    terms_summary: Mapped[Optional[str]] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(20))           # PROPOSED, AGREED, CHANGED, RETIRED
    changed_on: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    name: Mapped[Optional[str]] = mapped_column(Text)
    __table_args__ = (UniqueConstraint("dependency_id", "version_no", name="uq_handoff_version"),)


class Assignment(Base):
    """Who works on which deliverable, for when, at what fraction: the package's
    work breakdown, kept as supporting detail (D10). A person's total against a
    project is their ALLOCATION; assignments are never added on top of it."""
    __tablename__ = "assignments"
    assignment_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    person_id: Mapped[str] = mapped_column(ForeignKey("persons.person_id"), index=True)
    deliverable_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    from_date: Mapped[dt.date] = mapped_column(Date)
    to_date: Mapped[dt.date] = mapped_column(Date)
    effort_fraction: Mapped[float] = mapped_column(Float)


class ProgressUpdate(Base):
    """A check-in: N of M done, forecast, reason, note (append-only; corrections
    point at the row they correct). The latest update is the one with the latest
    as_of, then recorded_at, then ID (a deterministic order, never array order)."""
    __tablename__ = "progress_updates"
    update_id: Mapped[str] = mapped_column(String(30), primary_key=True)
    deliverable_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    reported_by_role_assignment_id: Mapped[Optional[str]] = mapped_column(ForeignKey("role_assignments.role_assignment_id"))
    reported_by_person_id: Mapped[Optional[str]] = mapped_column(ForeignKey("persons.person_id"))
    as_of: Mapped[dt.datetime] = mapped_column(DateTime)
    recorded_at: Mapped[dt.datetime] = mapped_column(DateTime)
    done: Mapped[Optional[float]] = mapped_column(Float)
    total: Mapped[Optional[float]] = mapped_column(Float)
    unit: Mapped[Optional[str]] = mapped_column(String(30))
    forecast_end: Mapped[Optional[dt.date]] = mapped_column(Date)
    reason: Mapped[Optional[str]] = mapped_column(String(30))
    note: Mapped[Optional[str]] = mapped_column(Text)
    corrects_update_id: Mapped[Optional[str]] = mapped_column(ForeignKey("progress_updates.update_id"))
    scenario_id: Mapped[Optional[str]] = mapped_column(String(30))       # set when the update applies a scenario (D07)
    resource_change: Mapped[Optional[dict]] = mapped_column(JSON)         # who is away / who covers, when logged (P12)
    __table_args__ = (CheckConstraint("done IS NULL OR done >= 0", name="ck_update_done"),
                      CheckConstraint("total IS NULL OR total >= 0", name="ck_update_total"))


class Impediment(Base):
    __tablename__ = "impediments"
    impediment_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    deliverable_id: Mapped[str] = mapped_column(ForeignKey("deliverables.deliverable_id"), index=True)
    kind: Mapped[str] = mapped_column(String(20))            # BLOCKER or RISK
    state: Mapped[str] = mapped_column(String(20))           # OPEN, ESCALATED, RESOLVED, ACCEPTED
    name: Mapped[str] = mapped_column(Text)
    description: Mapped[Optional[str]] = mapped_column(Text)
    caused_by_dependency_id: Mapped[Optional[str]] = mapped_column(ForeignKey("dependencies.dependency_id"))
    blocking_team_id: Mapped[Optional[str]] = mapped_column(ForeignKey("teams.team_id"))
    external_cause: Mapped[bool] = mapped_column(Boolean, default=False)
    raised_in_update_id: Mapped[Optional[str]] = mapped_column(ForeignKey("progress_updates.update_id"))
    raised_on: Mapped[dt.date] = mapped_column(Date)
    target_resolution: Mapped[Optional[dt.date]] = mapped_column(Date)
    likelihood: Mapped[Optional[str]] = mapped_column(String(10))
    impact: Mapped[Optional[str]] = mapped_column(String(10))


class Approval(Base):
    """A recorded decision by a scoped role (append-only; a correction points at the
    approval it corrects). Gate roll-up is computed from these (D08)."""
    __tablename__ = "approvals"
    approval_id: Mapped[str] = mapped_column(String(30), primary_key=True)
    target_type: Mapped[str] = mapped_column(String(30))     # DELIVERABLE, MILESTONE, LAUNCH_SCOPE, CONSTRAINT, IMPEDIMENT, PROJECT, SCENARIO, RESOURCE_PLAN
    target_id: Mapped[str] = mapped_column(String(40), index=True)
    kind: Mapped[str] = mapped_column(String(40))
    approver_role_assignment_id: Mapped[Optional[str]] = mapped_column(ForeignKey("role_assignments.role_assignment_id"))
    approver_person_id: Mapped[Optional[str]] = mapped_column(ForeignKey("persons.person_id"))
    outcome: Mapped[str] = mapped_column(String(20))         # PENDING, APPROVED, QUALIFIED, WAIVED, REJECTED
    rationale: Mapped[Optional[str]] = mapped_column(Text)
    amount_cents: Mapped[Optional[int]] = mapped_column(Integer)   # the figure a budget approval is about (privileged, D06)
    requested_by: Mapped[Optional[str]] = mapped_column(String(20))  # who asked for the decision (a pending approval)
    decided_at: Mapped[dt.datetime] = mapped_column(DateTime)
    corrects_approval_id: Mapped[Optional[str]] = mapped_column(ForeignKey("approvals.approval_id"))


class Constraint(Base):
    """A bound on a project: communicated target, privileged hard stop, buffer
    policy, budget cap, QA ratio. `visibility` PRIVILEGED values are returned only
    to the program manager, a portfolio manager and leadership (I-09, D06)."""
    __tablename__ = "constraints"
    constraint_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    phase_id: Mapped[Optional[str]] = mapped_column(ForeignKey("phases.phase_id"))
    kind: Mapped[str] = mapped_column(String(40))
    name: Mapped[Optional[str]] = mapped_column(Text)
    date_value: Mapped[Optional[dt.date]] = mapped_column(Date)
    numeric_value: Mapped[Optional[float]] = mapped_column(Float)
    unit: Mapped[Optional[str]] = mapped_column(String(20))
    visibility: Mapped[str] = mapped_column(String(20))
    rationale: Mapped[Optional[str]] = mapped_column(Text)
    set_by: Mapped[Optional[str]] = mapped_column(String(20))
    effective_from: Mapped[Optional[dt.date]] = mapped_column(Date)


class CostItem(Base):
    """A non-labour forecast cost line: tools, licences, consultants, overhead (D03,
    W5 25:19). A consultant is either a cost line or a person with allocations,
    never both."""
    __tablename__ = "cost_items"
    cost_item_id: Mapped[str] = mapped_column(String(20), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    kind: Mapped[str] = mapped_column(String(20))            # TOOL, LICENSE, CONSULTANT, OVERHEAD
    description: Mapped[str] = mapped_column(Text)
    amount_cents: Mapped[int] = mapped_column(Integer)
    planned_on: Mapped[Optional[dt.date]] = mapped_column(Date)
    created_by: Mapped[Optional[str]] = mapped_column(String(20))
    created_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    __table_args__ = (CheckConstraint("amount_cents >= 0", name="ck_cost_amount"),)


# ---------------------------------------------------------------------------
# Resource plans and allocations (ERD v2; rules D02, D03, D04)
# ---------------------------------------------------------------------------
class ResourcePlan(Base):
    """A team's plan for a project: the program manager requests it, the owning team
    manager enters people and hours, the program manager accepts it (18 Sep, 23:16
    and 32:25). One active revision per project and team; older revisions are kept."""
    __tablename__ = "resource_plans"
    plan_id: Mapped[str] = mapped_column(String(30), primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    team_id: Mapped[str] = mapped_column(ForeignKey("teams.team_id"), index=True)
    revision: Mapped[int] = mapped_column(Integer, default=1)
    state: Mapped[str] = mapped_column(String(20))           # REQUESTED, IN, ACCEPTED, SUPERSEDED
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    requested_by: Mapped[Optional[str]] = mapped_column(String(20))
    requested_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    entered_by: Mapped[Optional[str]] = mapped_column(String(20))
    entered_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    accepted_by: Mapped[Optional[str]] = mapped_column(String(20))
    accepted_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    note: Mapped[Optional[str]] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(30), default="ENTERED")      # ENTERED or DERIVED_FROM_ASSIGNMENTS


class Allocation(Base):
    """A person's hours per week against a project, for a dated interval (18 Sep,
    36:16-36:37). The authoritative demand figure (D02). `person_id` null marks an
    unnamed, provisional request, priced as an estimate until resolved (D03).
    `familiarity` is the manager's optional ramp-up context (D04)."""
    __tablename__ = "allocations"
    allocation_id: Mapped[str] = mapped_column(String(30), primary_key=True)
    plan_id: Mapped[str] = mapped_column(ForeignKey("resource_plans.plan_id"), index=True)
    person_id: Mapped[Optional[str]] = mapped_column(ForeignKey("persons.person_id"), index=True)
    hours_per_week: Mapped[float] = mapped_column(Float)
    from_date: Mapped[dt.date] = mapped_column(Date)
    to_date: Mapped[dt.date] = mapped_column(Date)
    source: Mapped[str] = mapped_column(String(30), default="ENTERED")      # ENTERED, DERIVED_FROM_ASSIGNMENTS, PROVISIONAL
    familiarity: Mapped[str] = mapped_column(String(20), default="UNSPECIFIED")   # FAMILIAR, NEW_TO_PROJECT, UNSPECIFIED
    join_date: Mapped[Optional[dt.date]] = mapped_column(Date)
    assignment_ids: Mapped[Optional[list]] = mapped_column(JSON)
    note: Mapped[Optional[str]] = mapped_column(Text)          # e.g. "one platform engineer, to be named"
    revision: Mapped[int] = mapped_column(Integer, default=1)  # +1 on every edit; notifications deduplicate on it (D12)
    __table_args__ = (CheckConstraint("hours_per_week >= 0", name="ck_allocation_hours"),
                      CheckConstraint("to_date >= from_date", name="ck_allocation_dates"))


# ---------------------------------------------------------------------------
# Scenarios (ERD v2; rule D07)
# ---------------------------------------------------------------------------
class Scenario(Base):
    """A what-if: a versioned proposal of changes, computed against a recorded
    project revision and assumption set, then accepted or rejected and applied by
    the right people. States: DRAFT -> PROPOSED -> ACCEPTED | REJECTED -> APPLIED."""
    __tablename__ = "scenarios"
    scenario_id: Mapped[str] = mapped_column(String(30), primary_key=True)
    revision: Mapped[int] = mapped_column(Integer, default=1)
    previous_revision_id: Mapped[Optional[str]] = mapped_column(ForeignKey("scenarios.scenario_id"))
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.project_id"), index=True)
    requested_by: Mapped[str] = mapped_column(String(20))
    source: Mapped[str] = mapped_column(String(20))          # MANAGER, ASSISTANT, UPSTREAM_SLIP
    question: Mapped[Optional[str]] = mapped_column(Text)
    state: Mapped[str] = mapped_column(String(20), default="PROPOSED")
    created_at: Mapped[dt.datetime] = mapped_column(DateTime)
    base_project_revision: Mapped[int] = mapped_column(Integer)
    assumption_ids: Mapped[Optional[list]] = mapped_column(JSON)      # the versions the numbers used
    rate_card_ids: Mapped[Optional[list]] = mapped_column(JSON)
    result: Mapped[Optional[dict]] = mapped_column(JSON)              # reproducible evidence, never live health
    decided_by: Mapped[Optional[str]] = mapped_column(String(20))
    decided_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    decision_note: Mapped[Optional[str]] = mapped_column(Text)
    applied_by: Mapped[Optional[str]] = mapped_column(String(20))
    applied_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    confirmation_reason: Mapped[Optional[str]] = mapped_column(Text)  # recorded when applying past the internal limit


class ScenarioChange(Base):
    """One proposed change inside a scenario: a typed target, an allowlisted field,
    a proposed value. Nothing else can be written by a scenario (D07)."""
    __tablename__ = "scenario_changes"
    change_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    scenario_id: Mapped[str] = mapped_column(ForeignKey("scenarios.scenario_id"), index=True)
    target_type: Mapped[str] = mapped_column(String(30))     # deliverable, allocation, availability
    target_id: Mapped[str] = mapped_column(String(40))
    field: Mapped[str] = mapped_column(String(40))
    proposed_value: Mapped[Optional[str]] = mapped_column(Text)


# ---------------------------------------------------------------------------
# Notifications and the change log (rules D10, D12)
# ---------------------------------------------------------------------------
class Notification(Base):
    """An in-app message to one person about one event revision (D12). Unique per
    event, recipient and revision, so the same event never arrives twice."""
    __tablename__ = "notifications"
    notification_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    recipient_person_id: Mapped[str] = mapped_column(ForeignKey("persons.person_id"), index=True)
    project_id: Mapped[Optional[str]] = mapped_column(ForeignKey("projects.project_id"), index=True)
    event_type: Mapped[str] = mapped_column(String(40))      # forecast_slip, handoff_changed, capacity, scenario_applied, ...
    source_type: Mapped[str] = mapped_column(String(40))
    source_id: Mapped[str] = mapped_column(String(40))
    revision: Mapped[int] = mapped_column(Integer, default=1)
    title: Mapped[str] = mapped_column(Text)
    detail: Mapped[Optional[str]] = mapped_column(Text)
    rule: Mapped[Optional[str]] = mapped_column(Text)        # the routing rule, in words, shown as "why you got this"
    audience: Mapped[str] = mapped_column(String(30), default="TEAM")   # why this recipient: TEAM, PM, LEADERSHIP (joined with +)
    team_ids: Mapped[Optional[list]] = mapped_column(JSON)   # the affected teams the event was routed to
    severity: Mapped[int] = mapped_column(Integer, default=2)  # 3 needs attention now, 2 worth a look, 1 routine
    deliverable_id: Mapped[Optional[str]] = mapped_column(String(20))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime, index=True)
    created_by: Mapped[Optional[str]] = mapped_column(String(20))
    ack_state: Mapped[str] = mapped_column(String(20), default="UNREAD")   # UNREAD, ACKNOWLEDGED, DISPUTED
    ack_by: Mapped[Optional[str]] = mapped_column(String(20))
    ack_at: Mapped[Optional[dt.datetime]] = mapped_column(DateTime)
    ack_note: Mapped[Optional[str]] = mapped_column(Text)
    __table_args__ = (UniqueConstraint("event_type", "source_type", "source_id", "revision", "recipient_person_id",
                                       name="uq_notification_event_recipient"),)


class ChangeLog(Base):
    """Append-only record of every change (ERD CHANGE_LOG). The package's status
    history is imported here under the backend's table and column names, its
    original IDs and sources kept, and request_id naming the package; every app
    write adds rows in the same transaction as the change itself (D10, D07)."""
    __tablename__ = "change_log"
    log_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    table_name: Mapped[str] = mapped_column(String(40), index=True)
    record_id: Mapped[str] = mapped_column(String(40), index=True)
    field: Mapped[Optional[str]] = mapped_column(String(60))
    old_value: Mapped[Optional[str]] = mapped_column(Text)
    new_value: Mapped[Optional[str]] = mapped_column(Text)
    changed_by: Mapped[Optional[str]] = mapped_column(String(20))
    acting_role_assignment_id: Mapped[Optional[str]] = mapped_column(String(20))
    changed_at: Mapped[dt.datetime] = mapped_column(DateTime, index=True)
    source: Mapped[str] = mapped_column(String(20))          # ENTERED, DERIVED, SYSTEM (as the package recorded it)
    note: Mapped[Optional[str]] = mapped_column(Text)
    request_id: Mapped[Optional[str]] = mapped_column(String(40))   # the import (package ID or seed file) or the API request


class ImportRun(Base):
    """One seed or import: which package, its hash, row counts, warnings (D10)."""
    __tablename__ = "import_runs"
    run_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    package_id: Mapped[str] = mapped_column(String(20))
    source_sha256: Mapped[str] = mapped_column(String(64))
    overlay_sha256: Mapped[Optional[str]] = mapped_column(String(64))
    started_at: Mapped[dt.datetime] = mapped_column(DateTime)
    report: Mapped[dict] = mapped_column(JSON)


class AppSetting(Base):
    """Small key/value settings the seed writes once: the business as-of date the
    demo computes against, and the epoch of the synthetic clock that stamps app
    writes just after the snapshot (see services/audit.py)."""
    __tablename__ = "app_settings"
    key: Mapped[str] = mapped_column(String(40), primary_key=True)
    value: Mapped[str] = mapped_column(Text)


class Counter(Base):
    """Next number for each ID series the application issues (deterministic IDs)."""
    __tablename__ = "id_counters"
    series: Mapped[str] = mapped_column(String(20), primary_key=True)
    next_value: Mapped[int] = mapped_column(Integer)
