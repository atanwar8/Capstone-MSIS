"""
Dependency forecast and what-if simulation (golden rules D01, D07, D09).

The frontend's engine (public/impact.js) counted calendar days. This one keeps its
logic and applies D01, approved 28 Sep 2026:
- A finish-to-start successor starts on its own next working day after the
  upstream finish, plus the lag in its working days; with several upstream
  deliverables the most constraining one decides (their slips are never added).
- A deliverable keeps its duration in its owner's working days.
- Informational (non-schedule-bearing) links never move dates.
- Delivered, closed and cancelled work is not moved (no historical work reopens).
- A calculated finish on a non-working day rolls to the next working day.
- A recorded absence moves the forecast (19 Nov 2026, Aryan; D07 amended): the
  absent person's planned hours on the days away, less approved cover, wait for
  their return (services/absence.py), and the finish this forces is carried
  downstream like any other.
Every movement is reported in calendar days and in working days, labelled.

The graph is processed in topological order; a cycle is an error to fix, not a
date to guess.
"""
from __future__ import annotations

import datetime as dt
from collections import defaultdict

from . import absence
from .data import Data

FIXED = {"CLOSED", "DELIVERED", "CANCELLED"}


class CycleError(ValueError):
    pass


def forecast(data: Data, project_id: str, overrides: dict[str, dt.date] | None = None,
             starts: dict[str, dt.date] | None = None, extra_edges: list | None = None,
             away: tuple | None = None, with_absences: bool = True) -> dict[str, dict]:
    """Forecast start and end of every deliverable in a project. The what-if inputs:
    `overrides` sets finish dates, `starts` moves starts (keeping the duration in
    working days), `extra_edges` adds proposed dependencies (objects with
    upstream_id, downstream_id, lag_days, schedule_bearing, type, dependency_id),
    `away` adds a hypothetical absence and cover (absence.effects's extra_away and
    extra_cover). `with_absences=False` leaves every absence out, to show what they cost."""
    overrides, starts = overrides or {}, starts or {}
    absent = absence.effects(data, project_id, *(away or (None, None))) if with_absences else {}
    ds = {k: d for k, d in data.deliverables.items() if d.project_id == project_id}
    preds = defaultdict(list)
    for e in list(data.dependencies) + list(extra_edges or []):
        if getattr(e, "project_id", project_id) == project_id and e.schedule_bearing and e.type == "FINISH_TO_START" \
                and e.upstream_id in ds and e.downstream_id in ds:
            preds[e.downstream_id].append(e)
    result: dict[str, dict] = {}
    pending = set(ds)
    while pending:
        advanced = False
        for d_id in sorted(pending):
            if any(e.upstream_id not in result for e in preds[d_id]):
                continue
            d = ds[d_id]
            cal = data.calendar_of_team(d.owner_team_id)
            planned_start = cal.roll_forward(d.planned_start)
            duration = max(1, cal.working_days(d.planned_start, d.planned_end))
            current_end = data.forecast_end(d_id)
            if d.lifecycle in FIXED:
                start, end = d.planned_start, current_end
                driver = None
            else:
                start, driver = planned_start, None
                if d_id in starts and cal.roll_forward(starts[d_id]) > start:
                    start, driver = cal.roll_forward(starts[d_id]), "start moved"
                for e in preds[d_id]:
                    earliest = cal.successor_start(result[e.upstream_id]["end"], e.lag_days or 0)
                    if earliest > start:
                        start, driver = earliest, e.dependency_id
                end = max(cal.roll_forward(current_end), cal.end_for_duration(start, duration))
                held = absent.get(d_id, {}).get("end")
                if held and held > end:
                    end = held                     # the absent person's hours wait for their return
            if d_id in overrides:
                end = max(start, cal.roll_forward(overrides[d_id]))
            result[d_id] = {"start": start, "end": end, "driver": driver,
                            "away": [x for x in absent.get(d_id, {}).get("people", []) if x["end"]] if d_id not in overrides else []}
            pending.discard(d_id)
            advanced = True
        if not advanced:
            raise CycleError("The dependency graph contains a cycle. Review the connections before simulating.")
    return result


def milestone_forecast(data: Data, project_id: str, fc: dict[str, dict]) -> dict[str, dt.date]:
    """Forecast date of every checkpoint (gate or event) of a project: its planned
    date, pushed later by the latest forecast finish among the deliverables that
    feed it, and never before a checkpoint planned earlier than it.

    The last part (19 Nov 2026, Aryan, after a What-if moved "Test exit achieved"
    (C-25) to 19 May: G4 Release readiness moved to 19 May while go-live stayed on
    23 Apr) chains the checkpoints in their planned order: a launch cannot go live
    before it is release-ready, and Go / No-go cannot pass before release readiness.
    Each checkpoint is at least the latest forecast of every checkpoint with an
    earlier planned date; checkpoints planned on the same day (parallel gates such as
    G2A and G2C) do not wait for each other. Only the order is carried, not the
    planned days between checkpoints: those days include slack, and carrying them
    would move today's go-live (23 Apr to 5 May) with nothing late. The browser's
    copy of this rule is public/impact.js gateDates; the two must stay the same."""
    mss = sorted((x for x in data.milestones.values() if x.project_id == project_id),
                 key=lambda x: (x.planned_date, x.milestone_id))
    out: dict[str, dt.date] = {}
    for ms in mss:
        ends = [fc[d]["end"] for d in data.feeders.get(ms.milestone_id, []) if d in fc]
        earlier = [out[x.milestone_id] for x in mss if x.planned_date < ms.planned_date]
        out[ms.milestone_id] = max([ms.planned_date, *ends, *earlier])
    return out


def launch_milestone(data: Data, project_id: str) -> str | None:
    """The go-live event, else the last-dated milestone."""
    mss = [x for x in data.milestones.values() if x.project_id == project_id]
    live = [x for x in mss if x.kind == "EVENT"]
    pick = live or mss
    return max(pick, key=lambda x: x.planned_date).milestone_id if pick else None


def simulate(data: Data, project_id: str, overrides: dict[str, dt.date] | None = None,
             starts: dict[str, dt.date] | None = None, extra_edges: list | None = None, away: tuple | None = None) -> dict:
    """Before/after for a set of what-if inputs (see forecast): every deliverable whose
    forecast finish moves, every milestone that moves, and the launch, with each
    movement in calendar and working days (D01)."""
    overrides = overrides or {}
    before = forecast(data, project_id)
    after = forecast(data, project_id, overrides, starts, extra_edges, away)
    ms_before = milestone_forecast(data, project_id, before)
    ms_after = milestone_forecast(data, project_id, after)
    affected = []
    for d_id in sorted(after):
        if d_id in overrides or before[d_id]["end"] == after[d_id]["end"]:
            continue
        d = data.deliverables[d_id]
        cal = data.calendar_of_team(d.owner_team_id)
        affected.append({"id": d_id, "name": d.name, "label": d.planning_label, "team_id": d.owner_team_id,
                         "before": before[d_id]["end"].isoformat(), "after": after[d_id]["end"].isoformat(),
                         **cal.days_between(before[d_id]["end"], after[d_id]["end"]),
                         "via": after[d_id]["driver"],
                         # who is away, when a What-if absence (not a dependency) moved it
                         "away": [x for x in after[d_id]["away"] if x not in before[d_id]["away"]]})
    gates = []
    for ms_id, b in ms_before.items():
        a = ms_after[ms_id]
        ms = data.milestones[ms_id]
        gates.append({"id": ms_id, "name": ms.name, "label": ms.planning_label, "planned": ms.planned_date.isoformat(),
                      "before": b.isoformat(), "after": a.isoformat(),
                      **data.calendars["MON_FRI"].days_between(b, a)})
    launch = launch_milestone(data, project_id)
    src = {}
    for d_id, day in overrides.items():
        d = data.deliverables[d_id]
        cal = data.calendar_of_team(d.owner_team_id)
        src[d_id] = {"id": d_id, "before": before[d_id]["end"].isoformat(), "after": after[d_id]["end"].isoformat(),
                     "requested": day.isoformat(), **cal.days_between(before[d_id]["end"], after[d_id]["end"])}
    return {
        "sources": src,
        "affected": affected,
        "gates": gates,
        "launch_milestone": launch,
        "launch_before": ms_before[launch].isoformat() if launch else None,
        "launch_after": ms_after[launch].isoformat() if launch else None,
        "launch_delta": (data.calendars["MON_FRI"].days_between(ms_before[launch], ms_after[launch]) if launch else None),
        "after_ends": {k: v["end"].isoformat() for k, v in after.items()},
        "computed": True,
    }
