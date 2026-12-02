"""Request bodies. Types and required fields are checked here; business rules in the services."""
from __future__ import annotations

import datetime as dt
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class AssistantTurn(BaseModel):
    role: Literal["user", "assistant"]
    text: str


class AssistantIn(BaseModel):
    """A question to the project assistant with the facts the app computed (services/assistant.py)."""
    project_id: str
    question: str = Field(min_length=1, max_length=4000)
    facts: str = Field(default="", max_length=20000)
    history: list[AssistantTurn] = []


class ResourceChange(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    away_person_id: str
    cover_person_id: Optional[str] = None
    cover_familiarity: Literal["UNSPECIFIED", "FAMILIAR", "NEW_TO_PROJECT"] = "UNSPECIFIED"
    from_: dt.date = Field(alias="from")
    to: dt.date
    # Q11 (D04, D12): a ramp-up curve for this change only, as weekly shares
    # (e.g. [0.25, 0.5, 0.75, 1.0]); validated by the service like the default.
    ramp_curve: Optional[list[float]] = None

    def as_dict(self) -> dict:
        out = {"away_person_id": self.away_person_id, "cover_person_id": self.cover_person_id,
               "cover_familiarity": self.cover_familiarity, "from": self.from_, "to": self.to}
        if self.ramp_curve is not None:
            out["ramp_curve"] = self.ramp_curve
        return out


class CheckIn(BaseModel):
    done: Optional[float] = None
    total: Optional[float] = None
    forecast_end: dt.date
    reason: str = "ON_PLAN"
    note: Optional[str] = None
    lifecycle: Optional[str] = None
    criteria: dict[str, str] = {}
    resource_change: Optional[ResourceChange] = None
    based_on_update_id: Optional[str] = None
    corrects_update_id: Optional[str] = None


class MoveIn(BaseModel):
    """20 Nov 2026: a team manager moves someone's hours from one project to another
    for a window (services/plans.move_person). Blank hours: all of their hours there."""
    from_project_id: str
    to_project_id: str
    from_date: dt.date
    to_date: dt.date
    hours_per_week: Optional[float] = None
    note: Optional[str] = None


class AllocationIn(BaseModel):
    person_id: Optional[str] = None
    hours_per_week: float
    from_date: dt.date
    to_date: dt.date
    familiarity: Literal["UNSPECIFIED", "FAMILIAR", "NEW_TO_PROJECT"] = "UNSPECIFIED"
    join_date: Optional[dt.date] = None
    note: Optional[str] = None
    expected_revision: Optional[int] = None
    # 19 Nov 2026: cover for someone away (a staffing request); their assigned work in
    # this window is linked, so the cover's hours bring the forecast back (absence.py).
    covers_person_id: Optional[str] = None


class AllocationCheck(BaseModel):
    person_id: str
    hours_per_week: float
    from_date: dt.date
    to_date: dt.date
    replacing_allocation_id: Optional[str] = None


class PlanRequest(BaseModel):
    team_id: str
    note: Optional[str] = None


class Note(BaseModel):
    note: Optional[str] = None


class Accept(BaseModel):
    expected_revision: Optional[int] = None


class ScenarioChange(BaseModel):
    target_type: str
    target_id: Optional[str] = None
    field: str
    value: Any = None


class ScenarioIn(BaseModel):
    changes: list[ScenarioChange]
    question: Optional[str] = None
    previous_id: Optional[str] = None


class Decision(BaseModel):
    outcome: str
    note: Optional[str] = None


class ApplyIn(BaseModel):
    confirmation_reason: Optional[str] = None


class SignIn(BaseModel):
    outcome: str
    rationale: Optional[str] = None


class ContractIn(BaseModel):
    terms: str
    kind: Optional[str] = None


class AckIn(BaseModel):
    state: str
    note: Optional[str] = None


class ImpedimentIn(BaseModel):
    kind: Literal["BLOCKER", "RISK"]
    name: str
    description: Optional[str] = None
    caused_by_dependency_id: Optional[str] = None
    target_resolution: Optional[dt.date] = None


class ImpedimentState(BaseModel):
    state: str
    note: Optional[str] = None


class NotificationResponse(BaseModel):
    state: Literal["ACKNOWLEDGED", "DISPUTED"]
    note: Optional[str] = None


class TeamIn(BaseModel):
    name: str
    team_type: Literal["DELIVERY", "SIGN_OFF"] = "DELIVERY"
    calendar_id: str = "MON_FRI"
    manager_person_id: str
    capability: Optional[str] = None
    icon: Optional[str] = None


class PersonIn(BaseModel):
    name: str
    title: Optional[str] = None
    level: Literal["JUNIOR", "MID", "SENIOR", "LEAD"]
    weekly_hours: float = 40.0
    skills: list[dict] = []


class ImportIn(BaseModel):
    """h53: the rows of a file, one dict per row keyed by column; `apply` false checks only."""
    rows: list[dict]
    apply: bool = False


class AvailabilityIn(BaseModel):
    from_date: dt.date
    to_date: dt.date
    fraction: float
    reason: Literal["PTO", "LEAVE", "TRAINING", "ONBOARDING", "PARTIAL_ALLOCATION", "OTHER"]
    description: Optional[str] = None


class TimeOffIn(BaseModel):
    """A request for time away (services/timeoff.py). `fraction` is the share of the
    week still available while away: 0 is fully away."""
    person_id: str
    from_date: dt.date
    to_date: dt.date
    reason: Literal["PTO", "LEAVE", "TRAINING", "OTHER"]
    fraction: float = 0.0
    note: Optional[str] = None


class TimeOffDecisionIn(BaseModel):
    decision: Literal["APPROVED", "DENIED"]


class CoverWeekIn(BaseModel):
    """One week of cover: the window, the hours worked in it, and the weekly rate to
    book (more than `hours` when a holiday leaves fewer working days)."""
    from_date: dt.date
    to_date: dt.date
    hours: float
    per_week: Optional[float] = None


class StaffingRequestIn(BaseModel):
    """The program manager's request for a person to cover work (services/staffing_requests.py)."""
    project_id: str
    person_id: str
    weeks: list[CoverWeekIn]
    covers_person_id: Optional[str] = None
    reason: Optional[str] = None
    moved_to: Optional[str] = None
    note: Optional[str] = None


class ProjectIn(BaseModel):
    name: str
    short_name: Optional[str] = None
    subtitle: Optional[str] = None
    description: Optional[str] = None
    kind: str = "PRODUCT_LAUNCH"
    start: dt.date
    target: dt.date
    team_ids: list[str]
    phases: list[dict] = []
    milestones: list[dict] = []
    deliverables: list[dict] = []
    dependencies: list[dict] = []
    request_plans: bool = True
    plan_note: Optional[str] = None


class AssumptionIn(BaseModel):
    value: Any
    statement: Optional[str] = None
    rationale: Optional[str] = None


class RateIn(BaseModel):
    level: Literal["JUNIOR", "MID", "SENIOR", "LEAD", "POOL"]
    hourly_rate: float
    effective_from: Optional[dt.date] = None


class CostItemIn(BaseModel):
    kind: Literal["TOOL", "LICENSE", "CONSULTANT", "OVERHEAD"]
    description: str
    amount: float
    planned_on: Optional[dt.date] = None


class OfferIn(BaseModel):
    kind: Literal["hours", "cover"]
    from_date: dt.date
    to_date: dt.date
    note: Optional[str] = None
