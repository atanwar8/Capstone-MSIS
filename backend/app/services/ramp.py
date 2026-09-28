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
  assumption is shown. The curve can be changed before a simulation.
- Contribution factors estimate productive effort only; paid hours and cost do
  not change.
"""
from __future__ import annotations

import datetime as dt
import json

from .calendar import WorkCalendar

DEFAULT_CURVE = [0.5, 0.75, 0.9, 1.0]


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
