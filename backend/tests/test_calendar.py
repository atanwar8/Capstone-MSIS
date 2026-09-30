"""D01: working calendars, company holidays and dependency timing (pure functions)."""
import datetime as dt

from app.services.calendar import MON_FRI, SUN_THU, WorkCalendar, company_holidays, observed

D = dt.date


def cal(*holidays):
    return WorkCalendar("MON_FRI", MON_FRI, frozenset(holidays))


def test_six_company_holidays_2027():
    names = [n for n, _, _ in company_holidays(2027)]
    assert names == ["New Year's Day", "Memorial Day", "Independence Day", "Labor Day", "Thanksgiving Day", "Christmas Day"]
    days = {n: (d, o) for n, d, o in company_holidays(2027)}
    assert days["Memorial Day"][1] == D(2027, 5, 31)          # last Monday of May
    assert days["Thanksgiving Day"][1] == D(2027, 11, 25)     # fourth Thursday
    assert days["Labor Day"][1] == D(2027, 9, 6)              # first Monday of September


def test_weekend_holidays_are_observed_friday_or_monday():
    assert observed(D(2027, 7, 4)) == D(2027, 7, 5)            # Sunday -> Monday
    assert observed(D(2026, 7, 4)) == D(2026, 7, 3)            # Saturday -> Friday
    assert observed(D(2027, 12, 25)) == D(2027, 12, 24)        # Saturday -> Friday


def test_friday_finish_zero_lag_monday_holiday_gives_tuesday_start():
    c = cal(D(2027, 5, 31))
    assert c.successor_start(D(2027, 5, 28)) == D(2027, 6, 1)


def test_friday_finish_zero_lag_ordinary_week_gives_monday():
    assert cal().successor_start(D(2027, 3, 12)) == D(2027, 3, 15)


def test_positive_lag_skips_successor_working_days():
    assert cal().successor_start(D(2027, 3, 12), 2) == D(2027, 3, 17)


def test_duration_counts_start_and_end_working_days():
    c = cal(D(2027, 5, 31))
    assert c.working_days(D(2027, 5, 24), D(2027, 6, 4)) == 9      # ten weekdays less Memorial Day
    assert c.end_for_duration(D(2027, 5, 24), 9) == D(2027, 6, 4)


def test_nonworking_finish_rolls_forward_and_friday_stays():
    c = cal()
    assert c.roll_forward(D(2027, 3, 13)) == D(2027, 3, 15)      # Saturday -> Monday
    assert c.roll_forward(D(2027, 3, 12)) == D(2027, 3, 12)      # a valid Friday stays


def test_movement_is_labelled_in_calendar_and_working_days():
    assert cal().days_between(D(2027, 3, 12), D(2027, 3, 15)) == {"calendar_days": 3, "working_days": 1}
    assert cal().days_between(D(2027, 3, 15), D(2027, 3, 12)) == {"calendar_days": -3, "working_days": -1}


def test_reliability_works_sunday_to_thursday():
    c = WorkCalendar("SUN_THU", SUN_THU, frozenset())
    assert c.is_working(D(2027, 3, 7)) and not c.is_working(D(2027, 3, 12))   # Sunday yes, Friday no
    assert c.successor_start(D(2027, 3, 11)) == D(2027, 3, 14)             # Thursday -> Sunday
