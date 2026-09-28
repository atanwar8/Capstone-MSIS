"""
Working calendars and company holidays (golden rule D01).

What the sponsors said (W5, 25 Sep 2026): normal delivery is Monday to Friday; a
date that lands on a weekend is delivered the next business day (6:57-8:00); the
company has six holidays: New Year's Day, Memorial Day, Independence Day, Labor
Day, Thanksgiving Day and Christmas Day (8:40-9:14).

What D01 adds, approved 28 Sep 2026:
- Dates are plain business dates, never browser-local timestamps.
- A Saturday holiday is observed on the Friday before, a Sunday holiday on the
  Monday after; stored per year so it can be edited.
- Finish-to-start with zero lag: the successor starts on its own next working
  day after the upstream finish. A positive lag skips that many more of the
  successor's working days.
- A deliverable's duration is counted in its owner's working days, including
  its start and end when both are working days.
- A calculated finish on a non-working day rolls forward to the next working
  day; an explicitly valid Friday stays Friday. No time-of-day cutoff.

Everything here is pure: it takes dates and returns dates, so it is tested
without a database.
"""
from __future__ import annotations

import datetime as dt
from dataclasses import dataclass, field

MON_FRI = frozenset({1, 2, 3, 4, 5})
SUN_THU = frozenset({7, 1, 2, 3, 4})


def _nth_weekday(year: int, month: int, iso_weekday: int, n: int) -> dt.date:
    """The n-th given weekday of a month (n=1 first); n=-1 is the last one."""
    if n > 0:
        d = dt.date(year, month, 1)
        while d.isoweekday() != iso_weekday:
            d += dt.timedelta(days=1)
        return d + dt.timedelta(weeks=n - 1)
    d = dt.date(year + (month == 12), month % 12 + 1, 1) - dt.timedelta(days=1)
    while d.isoweekday() != iso_weekday:
        d -= dt.timedelta(days=1)
    return d


def observed(day: dt.date) -> dt.date:
    """D01 observance: Saturday -> the Friday before; Sunday -> the Monday after."""
    if day.isoweekday() == 6:
        return day - dt.timedelta(days=1)
    if day.isoweekday() == 7:
        return day + dt.timedelta(days=1)
    return day


def company_holidays(year: int) -> list[tuple[str, dt.date, dt.date]]:
    """The six company holidays of a year as (name, date, observed date)."""
    days = [
        ("New Year's Day", dt.date(year, 1, 1)),
        ("Memorial Day", _nth_weekday(year, 5, 1, -1)),       # last Monday of May
        ("Independence Day", dt.date(year, 7, 4)),
        ("Labor Day", _nth_weekday(year, 9, 1, 1)),           # first Monday of September
        ("Thanksgiving Day", _nth_weekday(year, 11, 4, 4)),   # fourth Thursday of November
        ("Christmas Day", dt.date(year, 12, 25)),
    ]
    return [(name, day, observed(day)) for name, day in days]


@dataclass(frozen=True)
class WorkCalendar:
    """One working week plus the holiday dates observed on it."""
    calendar_id: str
    weekdays: frozenset = MON_FRI
    holidays: frozenset = field(default_factory=frozenset)   # observed dates that are not worked

    def is_working(self, day: dt.date) -> bool:
        return day.isoweekday() in self.weekdays and day not in self.holidays

    def is_holiday(self, day: dt.date) -> bool:
        return day in self.holidays and day.isoweekday() in self.weekdays

    def roll_forward(self, day: dt.date) -> dt.date:
        """The day itself when it is a working day, else the next working day."""
        while not self.is_working(day):
            day += dt.timedelta(days=1)
        return day

    def next_working_day(self, day: dt.date) -> dt.date:
        """The first working day strictly after `day`."""
        return self.roll_forward(day + dt.timedelta(days=1))

    def add_working_days(self, day: dt.date, n: int) -> dt.date:
        """Move n working days forward (n >= 0) from a working day."""
        day = self.roll_forward(day)
        for _ in range(n):
            day = self.next_working_day(day)
        return day

    def working_days(self, start: dt.date, end: dt.date) -> int:
        """Working days in [start, end], counting both ends when they are worked."""
        if end < start:
            return 0
        count, day = 0, start
        while day <= end:
            count += self.is_working(day)
            day += dt.timedelta(days=1)
        return count

    def end_for_duration(self, start: dt.date, duration: int) -> dt.date:
        """The finish of work that takes `duration` working days from `start`."""
        return self.add_working_days(start, max(1, duration) - 1)

    def successor_start(self, upstream_finish: dt.date, lag_days: int = 0) -> dt.date:
        """Earliest start of a finish-to-start successor on this (the successor's)
        calendar: its next working day after the upstream finish, plus `lag_days`
        more working days (D01)."""
        return self.add_working_days(self.next_working_day(upstream_finish), max(0, lag_days))

    def days_between(self, before: dt.date, after: dt.date) -> dict:
        """A date movement labelled both ways, as D01 requires on every view."""
        if after >= before:
            wd = self.working_days(before + dt.timedelta(days=1), after)
        else:
            wd = -self.working_days(after + dt.timedelta(days=1), before)
        return {"calendar_days": (after - before).days, "working_days": wd}


def build_calendar(calendar_id: str, weekday_csv: str, holiday_dates) -> WorkCalendar:
    weekdays = frozenset(int(x) for x in weekday_csv.split(",") if x.strip())
    return WorkCalendar(calendar_id, weekdays, frozenset(holiday_dates))
