"""
Ramp-up when someone joins a project (golden rule D04). Replaces the earlier
cover-delay factor; the two are never applied together.

What the sponsors said (W5, 25 Sep 2026): a learning curve on joining a project
is real, but depends on seniority, experience, context and how far along the
project is; the first week is mostly onboarding, contribution grows in the
second, the person stands alone in the third and is close to fully autonomous by
the fourth (1:14-2:22). Joining a project is milder than joining a team, because
the person usually has context from the team already (2:40). Make a documented
assumption and let the model use it (2:22). Keep optional manager inputs few,
with a default when they are left blank (4:59-5:40).

What D04 adds, approved 28 Sep 2026:
- No universal senior/junior speed multiplier.
- A manager may mark a person "already familiar" or "new to this project".
  Familiar contributes 100 %; new-to-project 50 %, 75 %, 90 %, 100 % in
  successive working weeks from the join date. Blank means familiar, and the
  assumption is shown. The curve can be changed before a simulation: for one
  resource change or scenario, without changing the program-wide default (Q11).
- Contribution factors estimate productive effort only; paid hours and cost do
  not change.
"""
from __future__ import annotations

import datetime as dt
import json

from .calendar import WorkCalendar

DEFAULT_CURVE = [0.5, 0.75, 0.9, 1.0]
FAMILIARITY = ("UNSPECIFIED", "FAMILIAR", "NEW_TO_PROJECT")


def validate_curve(value) -> list[float]:
    """The rule for any ramp-up curve: the program-wide default the program manager
    maintains (ASM-A05, admin.update_assumption) and a curve set for one resource
    change or one scenario (Q11, Aneesh, 28 Sep 2026; D04 "the manager can change
    the curve before simulation", D12). Both follow the same rule, so a curve set
    for one change can never be something the default could not be: 1 to 12 weekly
    shares between 0 and 1, rising week by week, ending at 1 (fully productive)."""
    if not (isinstance(value, list) and 1 <= len(value) <= 12
            and all(isinstance(x, (int, float)) and not isinstance(x, bool) and 0 < x <= 1 for x in value)):
        raise ValueError("Each week of the ramp-up is more than 0 % and at most 100 %, for 1 to 12 weeks "
                         "(as shares: [0.5, 0.75, 0.9, 1.0] is 50, 75, 90, 100 %)")
    if any(b < a for a, b in zip(value, value[1:])) or value[-1] != 1:
        raise ValueError("The ramp-up rises week by week and ends at 100 % (fully productive)")
    return [float(x) for x in value]


def curve_words(curve: list[float]) -> str:
    """'50, 75, 90, 100 % by week' for the explanations the screens show."""
    return ", ".join(f"{x * 100:g}" for x in curve) + " % by week"


def curve_from_assumption(value: str | None) -> list[float]:
    try:
        curve = [float(x) for x in json.loads(value)] if value else DEFAULT_CURVE
    except (ValueError, TypeError):
        curve = DEFAULT_CURVE
    return [min(1.0, max(0.0, x)) for x in curve] or DEFAULT_CURVE


def contribution(familiarity: str, join_date: dt.date | None, day: dt.date, cal: WorkCalendar,
                 curve: list[float] | None = None) -> float:
    """The share of a person's allocated hours that turns into progress on a day."""
    if familiarity != "NEW_TO_PROJECT" or join_date is None:
        return 1.0                       # familiar, or not stated (default: familiar, D04)
    if day < join_date:
        return 0.0
    curve = curve or DEFAULT_CURVE
    worked = cal.working_days(join_date, day)          # working days since joining, inclusive
    week = max(0, (worked - 1) // len(cal.weekdays))    # 0 for the first working week
    return curve[min(week, len(curve) - 1)]
