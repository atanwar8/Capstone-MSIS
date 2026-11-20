"""
Structured entry (golden rule D11; charter F1, F14, N4; W5 16:38-18:59: adding
people and teams with consistent attributes is MVP work, and a structured form
guarantees the attributes the calculations need).

Who enters what (D06, D11):
- The program manager creates a team: name, delivery or sign-off type, working
  calendar, and the manager who runs it (an existing person who can log in).
- A team's manager adds a person to their own team: name, title, level, weekly
  hours. Level selects the rate without showing it (D03). Roles and logins are
  never granted by this form.
- A team's manager records availability (PTO, leave, training, part-time) for
  their own people. Overlapping periods are refused (D02); the program manager
  and the team are told when it touches planned hours (D12).
- The program manager creates a project: dates, teams, and its structure
  (phases, deliverables, dependencies, gates), and asks each team for its plan.
Required inputs are kept to what the model uses; optional ones have defaults
(W5 4:59-5:40).
"""
from __future__ import annotations

import datetime as dt
import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m
from . import audit, notifications
from .capacity import person_window
from .data import Data
from .errors import Conflict
from .plans import request_plan
from .rights import Actor, require
from .schedule import CycleError, forecast, launch_milestone, milestone_forecast

LEVELS = ("JUNIOR", "MID", "SENIOR", "LEAD")
REASONS = ("PTO", "LEAVE", "TRAINING", "ONBOARDING", "PARTIAL_ALLOCATION", "OTHER")
# The words the screens use for each reason (ripple-ui/src/model.js AVAILABILITY_WORDS).
_AWAY_WORDS = {"PTO": "PTO", "LEAVE": "Leave", "TRAINING": "Training", "ONBOARDING": "Onboarding",
               "PARTIAL_ALLOCATION": "Part-time", "OTHER": "Away"}


def _day(d: dt.date) -> str:
    """A date as the screens show it: "Mar 8"."""
    return f"{d:%b} {d.day}"


def _slug(name: str, taken: set[str]) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:30] or "team"
    slug, n = base, 2
    while slug in taken:
        slug, n = f"{base}-{n}", n + 1
    return slug


def create_team(session: Session, data: Data, actor: Actor, *, name: str, team_type: str = "DELIVERY",
                calendar_id: str = "MON_FRI", manager_person_id: str, capability: str | None = None,
                icon: str | None = None) -> m.Team:
    role = require(actor, "create_team")
    name = (name or "").strip()
    if not name:
        raise ValueError("Name the team")
    if any(t.name.lower() == name.lower() for t in data.teams.values()):
        raise Conflict(f"A team called {name} already exists")
    if team_type not in ("DELIVERY", "SIGN_OFF"):
        raise ValueError("A team is a DELIVERY or a SIGN_OFF team")
    if calendar_id not in data.calendars:
        raise ValueError(f"No working calendar {calendar_id}")
    mgr = data.persons.get(manager_person_id)
    if mgr is None or not mgr.has_login:
        raise ValueError("The manager must be an existing person who can log in")
    at = audit.now(session)
    team = m.Team(team_id=audit.next_id(session, "TM", 2), slug=_slug(name, {t.slug for t in data.teams.values()}),
                  name=name, source_name=name, planning_label=None, capability=capability, team_type=team_type,
                  calendar_id=calendar_id, standard_day_hours=8.0, icon=icon or "Users",
                  sort_order=max((t.sort_order for t in data.teams.values()), default=0) + 1,
                  legacy_team_id=None, created_by=actor.user_id, created_at=at)
    session.add(team)
    session.flush()
    ra = m.RoleAssignment(role_assignment_id=audit.next_id(session, "RA"), person_id=mgr.person_id, role="TEAM_MANAGER",
                          project_id=None, team_id=team.team_id, milestone_id=None, from_date=data.as_of, to_date=None)
    session.add(ra)
    audit.log_change(session, table="teams", record_id=team.team_id, field=None, old=None, new=name,
                     actor_user_id=actor.user_id, acting_role_id=role, at=at, note=f"Team created; managed by {mgr.name}")
    audit.log_change(session, table="role_assignments", record_id=ra.role_assignment_id, field="role", old=None,
                     new="TEAM_MANAGER", actor_user_id=actor.user_id, acting_role_id=role, at=at, note=f"{mgr.name} manages {name}")
    return team


def add_person(session: Session, data: Data, actor: Actor, *, team_id: str, name: str, title: str | None, level: str,
               weekly_hours: float = 40.0, skills: list[dict] | None = None) -> m.Person:
    role = require(actor, "add_person", team_id)
    name = (name or "").strip()
    if not name:
        raise ValueError("Enter the person's name")
    if level not in LEVELS:
        raise ValueError(f"Level is one of {', '.join(LEVELS)}")
    team = data.teams[team_id]
    week = team.standard_day_hours * len(data.calendars[team.calendar_id].weekdays)
    if not (0 < weekly_hours <= week):
        raise ValueError(f"Weekly hours are more than 0 and at most {week:g}")
    at = audit.now(session)
    pid = audit.next_id(session, "RS")
    p = m.Person(person_id=pid, name=name, title=(title or "").strip() or None, kind="PERSON", team_id=team_id, level=level,
                 base_capacity_fraction=round(weekly_hours / week, 4), has_login=False, resource_id=pid, user_id=None,
                 source_display_name=None, active=True, created_by=actor.user_id, created_at=at)
    session.add(p)
    session.flush()
    for s in skills or []:
        if s.get("skill_id") not in {k for k in session.scalars(select(m.Skill.skill_id))}:
            raise ValueError(f"No skill {s.get('skill_id')}")
        session.add(m.PersonSkill(person_skill_id=audit.next_id(session, "PSK"), person_id=pid, skill_id=s["skill_id"],
                                  level=s.get("level") or "WORKING"))
    audit.log_change(session, table="persons", record_id=pid, field=None, old=None, new=f"{name} ({level.lower()}, {weekly_hours:g} h)",
                     actor_user_id=actor.user_id, acting_role_id=role, at=at, note=f"Added to {team.name}")
    return p


def add_availability(session: Session, data: Data, actor: Actor, *, person_id: str, from_date: dt.date, to_date: dt.date,
                     fraction: float, reason: str, description: str | None = None) -> dict:
    p = data.persons.get(person_id)
    if p is None:
        raise LookupError(f"No person {person_id}")
    role = require(actor, "add_person", p.team_id)            # the person's own manager
    if to_date < from_date:
        raise ValueError("The end date is before the start date")
    if not (0 <= fraction <= 1):
        raise ValueError("The available share is between 0 (away) and 1 (full)")
    if reason not in REASONS:
        raise ValueError(f"Reason is one of {', '.join(REASONS)}")
    for a in data.availability.get(person_id, []):
        if a.from_date <= to_date and from_date <= a.to_date:
            raise Conflict(f"{p.name} already has {a.reason.lower().replace('_', ' ')} from {a.from_date} to {a.to_date}; "
                           "change that period instead of adding an overlapping one")
    at = audit.now(session)
    row = m.Availability(availability_id=audit.next_id(session, "AV"), person_id=person_id, from_date=from_date,
                         to_date=to_date, fraction=fraction, reason=reason, description=description)
    session.add(row)
    audit.log_change(session, table="availability", record_id=row.availability_id, field=None, old=None,
                     new=f"{reason} {fraction:g} {from_date}..{to_date}", actor_user_id=actor.user_id, acting_role_id=role,
                     at=at, note=description)
    session.flush()
    fresh = Data(session)
    w = person_window(fresh, person_id, from_date, to_date)
    # 19 Nov 2026 (Aryan; services/absence.py): the absence moves the forecast of every
    # project where the person has assigned work on those days. Say by how much.
    effect = {pr: _absence_effect(data, fresh, pr, person_id) for pr in sorted(data.projects)}
    effect = {pr: e for pr, e in effect.items() if e}
    affected = sorted(set(w["by_project"]) | set(effect))
    notified = 0
    if w["conflict_days"] or effect:
        # 19 Nov 2026 (D12, notifications in plain words; A/B round 13): the
        # detail read "other 2026-11-23 to 2026-12-04: 10 working days with
        # planned hours", a reason code and ISO dates. It now reads as the
        # screens do: "Away Mar 8 – Mar 19: 10 working days still have hours
        # planned on this project; …". Same facts, same recipients.
        days = len(w["conflict_days"])
        when = (f"{_AWAY_WORDS.get(reason, reason.replace('_', ' ').capitalize())} {_day(from_date)}"
                f"{'' if from_date == to_date else ' – ' + _day(to_date)}")
        plain = (f"{when}: {days} working day{'' if days == 1 else 's'} still {'has' if days == 1 else 'have'} "
                 "hours planned on this project")
        for project_id in affected:
            e = effect.get(project_id)
            title, detail = f"{p.name} is away with hours planned", plain
            if e:
                first = p.name.split()[0]
                title = (f"{p.name} is away: go-live moves to {_day(e['after'])}" if e["after"] > e["before"]
                         else f"{p.name} is away with hours planned")
                detail = (f"{when}: {e['waiting']:g} h planned on {e['labels']} wait for {first}"
                          + (f" ({e['covered']:g} h covered)" if e["covered"] else ", with no cover")
                          + f"; {e['moved']} deliverable{'' if e['moved'] == 1 else 's'} move"
                          + (f", go-live {_day(e['before'])} → {_day(e['after'])}" if e["after"] > e["before"]
                             else f", go-live holds at {_day(e['after'])}"))
            rows = notifications.notify(session, fresh, kind="capacity", pm_reason="capacity", source_type="availability",
                                        source_id=row.availability_id, project_id=project_id,
                                        title=title,
                                        detail=detail,
                                        team_ids=[p.team_id], pm=True, severity=2, created_at=at, created_by=actor.user_id,
                                        exclude_person=actor.person_id)
            notified += len(rows)
    for pr in affected:
        audit.bump_project(session, pr)
    return {"availability_id": row.availability_id, "conflict_days": len(w["conflict_days"]), "notified": notified}


def _absence_effect(before: Data, after: Data, project_id: str, person_id: str) -> dict | None:
    """What a newly recorded absence does to one project's forecast: the person's
    waiting hours, the deliverables that move and go-live before and after."""
    try:
        b, a = forecast(before, project_id), forecast(after, project_id)
    except CycleError:
        return None
    mine = [(d_id, x) for d_id, v in a.items() for x in v.get("away", []) if x["person_id"] == person_id
            and x not in b.get(d_id, {}).get("away", [])]
    if not mine:
        return None
    launch = launch_milestone(after, project_id)
    if launch is None:
        return None
    labels = sorted({after.deliverables[d_id].planning_label for d_id, _ in mine})
    return {"waiting": round(sum(x["waiting_hours"] for _, x in mine), 1), "covered": round(sum(x["cover_hours"] for _, x in mine), 1),
            "labels": " and ".join(labels) if len(labels) < 3 else ", ".join(labels[:-1]) + " and " + labels[-1],
            "moved": sum(1 for d_id in a if d_id in b and a[d_id]["end"] > b[d_id]["end"]),
            "before": milestone_forecast(before, project_id, b)[launch], "after": milestone_forecast(after, project_id, a)[launch]}


def create_project(session: Session, data: Data, actor: Actor, payload: dict) -> dict:
    """Create a project with its structure. `payload` keys: name, short_name,
    subtitle, description, kind, start, target, team_ids, phases, milestones,
    deliverables, dependencies, request_plans. Structure items refer to each other
    by a local `key`; the server issues the IDs."""
    role = require(actor, "create_project")
    name = (payload.get("name") or "").strip()
    if not name:
        raise ValueError("Give the project a name")
    start, target = dt.date.fromisoformat(payload["start"]), dt.date.fromisoformat(payload["target"])
    if target <= start:
        raise ValueError("The target date is after the start date")
    team_ids = list(dict.fromkeys(payload.get("team_ids") or []))
    if len(team_ids) < 1 or any(t not in data.teams for t in team_ids):
        raise ValueError("Choose the project's teams from the existing teams")
    at = audit.now(session)
    pid = audit.next_id(session, "PRJ")
    project = m.Project(project_id=pid, program_id=next(iter({p.program_id for p in data.projects.values() if p.program_id}), None),
                        name=name, short_name=(payload.get("short_name") or name)[:80], subtitle=payload.get("subtitle"),
                        kind=payload.get("kind") or "PRODUCT_LAUNCH", description=payload.get("description"),
                        planning_label=None, state="PLANNED", start_date=start, target_date=target,
                        approved_budget_cents=None, created_by=actor.user_id, created_at=at, revision=1, snapshot_date=None)
    session.add(project)
    session.flush()
    for t in team_ids:
        session.add(m.ProjectTeam(project_id=pid, team_id=t))
    session.add(m.Constraint(constraint_id=audit.next_id(session, "CN"), project_id=pid, phase_id=None, kind="TARGET_DATE",
                             name="Communicated target date", date_value=target, visibility="ALL",
                             rationale="Set when the project was created", set_by=actor.user_id, effective_from=data.as_of))
    session.flush()
    keys: dict[str, str] = {}

    def ref(kind: str, key) -> str:
        if f"{kind}:{key}" not in keys:
            raise ValueError(f"Unknown {'phase' if kind == 'phase' else 'gate' if kind == 'ms' else 'deliverable'} '{key}' in the project structure")
        return keys[f"{kind}:{key}"]
    for i, ph in enumerate(payload.get("phases") or [], 1):
        phid = audit.next_id(session, "PH")
        keys["phase:" + ph["key"]] = phid
        session.add(m.Phase(phase_id=phid, project_id=pid, name=ph["name"], planning_label=ph.get("label"), sequence=i,
                            start_date=dt.date.fromisoformat(ph["start"]), end_date=dt.date.fromisoformat(ph["end"])))
    session.flush()
    for ms in payload.get("milestones") or []:
        msid = audit.next_id(session, "MS")
        keys["ms:" + ms["key"]] = msid
        session.add(m.Milestone(milestone_id=msid, project_id=pid, phase_id=ref("phase", ms.get("phase")), name=ms["name"],
                                planning_label=ms.get("label"), kind=ms.get("kind") or "GATE",
                                planned_date=dt.date.fromisoformat(ms["date"]), recorded_state="PLANNED",
                                closes_phase=bool(ms.get("closes_phase"))))
        session.flush()
        if (ms.get("kind") or "GATE") == "GATE":
            session.add(m.GatePolicy(milestone_id=msid, allow_qualified=False, allow_waived=False,
                                     rationale="Conservative default (D08): every required signer approves."))
            signers = [mgr for t in ms.get("signer_team_ids") or [] for mgr in data.team_managers(t)]
            for person in ms.get("signer_person_ids") or []:
                if person not in data.persons or not data.persons[person].has_login:
                    raise ValueError(f"Gate signer {person} must be a person who can log in")
                signers.append(person)
            for mgr in dict.fromkeys(signers):
                session.add(m.RoleAssignment(role_assignment_id=audit.next_id(session, "RA"), person_id=mgr,
                                             role="GATE_APPROVER", project_id=pid, team_id=None, milestone_id=msid,
                                             from_date=data.as_of, to_date=None))
        for text in ms.get("criteria") or []:
            session.add(m.AcceptanceCriterion(criterion_id=audit.next_id(session, "AC"), deliverable_id=None, milestone_id=msid,
                                              condition_text=text, state="OPEN"))
    session.flush()
    for dl in payload.get("deliverables") or []:
        if dl["owner_team_id"] not in team_ids:
            raise ValueError(f"{dl['name']}: its owning team is not on the project")
        did = audit.next_id(session, "DLV")
        keys["d:" + dl["key"]] = did
        ps, pe = dt.date.fromisoformat(dl["start"]), dt.date.fromisoformat(dl["end"])
        if pe < ps:
            raise ValueError(f"{dl['name']}: the end is before the start")
        session.add(m.Deliverable(deliverable_id=did, project_id=pid, phase_id=ref("phase", dl.get("phase")),
                                  owner_team_id=dl["owner_team_id"], name=dl["name"], planning_label=dl.get("label"),
                                  outcome_description=dl.get("outcome"), planned_start=ps, planned_end=pe,
                                  effort_hours=dl.get("effort_hours"), lifecycle="PROPOSED"))
        session.flush()
        for text in dl.get("criteria") or []:
            session.add(m.AcceptanceCriterion(criterion_id=audit.next_id(session, "AC"), deliverable_id=did, milestone_id=None,
                                              condition_text=text, state="OPEN"))
        for msk in dl.get("feeds") or []:
            session.add(m.DeliverableMilestone(deliverable_milestone_id=audit.next_id(session, "DM"), deliverable_id=did,
                                               milestone_id=ref("ms", msk)))
    session.flush()
    for dep in payload.get("dependencies") or []:
        up, down = ref("d", dep.get("upstream")), ref("d", dep.get("downstream"))
        if up == down:
            raise ValueError("A deliverable cannot depend on itself")
        session.add(m.Dependency(dependency_id=audit.next_id(session, "DEP"), project_id=pid, upstream_id=up, downstream_id=down,
                                 type="FINISH_TO_START", lag_days=int(dep.get("lag_days") or 0),
                                 schedule_bearing=dep.get("schedule_bearing", True), required_predecessor_state="DELIVERED",
                                 state="DECLARED", name=dep.get("name")))
    session.flush()
    fresh = Data(session)
    try:
        forecast(fresh, pid)
    except CycleError as e:
        raise ValueError(str(e))
    audit.log_change(session, table="projects", record_id=pid, field="state", old=None, new="PLANNED",
                     actor_user_id=actor.user_id, acting_role_id=role, at=at,
                     note=f"Project created with {len(team_ids)} teams")
    plans = []
    if payload.get("request_plans", True):
        for t in team_ids:
            plans.append(request_plan(session, Data(session), actor, pid, t, note=payload.get("plan_note")).plan_id)
    return {"project_id": pid, "keys": keys, "plans": plans}


# -- import from a file (h53, 30 Sep 2026) -----------------------------------------------
# W5 14:51-17:01: the sponsor asked how data ingest starts, "a file load" or
# "something on the UI side", and called adding people with their attributes
# MVP work. Each import is the file version of an existing form, with the same
# right and the same checks: people through add_person (the team's own manager,
# D11), teams through create_team (the program manager). Every row is checked
# first and nothing is added unless every row passes; the route runs the whole
# import in one transaction, so a failure part-way adds nothing (D10, D12).
MAX_IMPORT_ROWS = 200
_LEVEL_WORDS = {"junior": "JUNIOR", "mid": "MID", "senior": "SENIOR", "lead": "LEAD"}
_TYPE_WORDS = {"delivery": "DELIVERY", "delivery team": "DELIVERY", "sign-off": "SIGN_OFF", "sign off": "SIGN_OFF",
               "signoff": "SIGN_OFF", "sign-off team": "SIGN_OFF", "sign_off": "SIGN_OFF"}
_WEEK_WORDS = {"monday to friday": "MON_FRI", "mon-fri": "MON_FRI", "mon_fri": "MON_FRI", "mon to fri": "MON_FRI",
               "sunday to thursday": "SUN_THU", "sun-thu": "SUN_THU", "sun_thu": "SUN_THU", "sun to thu": "SUN_THU"}


def _cell(row: dict, key: str) -> str:
    return str(row.get(key) if row.get(key) is not None else "").strip()


def _check_size(rows: list[dict]) -> None:
    if not rows:
        raise ValueError("The file has no rows under its header")
    if len(rows) > MAX_IMPORT_ROWS:
        raise ValueError(f"A file holds at most {MAX_IMPORT_ROWS} rows; split it")


def import_people(session: Session, data: Data, actor: Actor, *, team_id: str, rows: list[dict],
                  apply: bool = False) -> dict:
    """Check, and with `apply` add, the people in a file for one team. Columns:
    name (required), title, level (Junior, Mid, Senior or Lead; required),
    weekly_hours (defaults to the team's full week)."""
    if team_id not in data.teams:
        raise LookupError(f"No team {team_id}")
    require(actor, "add_person", team_id)
    _check_size(rows)
    team = data.teams[team_id]
    week = team.standard_day_hours * len(data.calendars[team.calendar_id].weekdays)
    existing = {p.name.strip().lower() for p in data.persons.values() if p.team_id == team_id and p.active}
    seen, out = set(), []
    for line, r in enumerate(rows, start=2):                    # line 1 of the file is its header
        name, title, level_word, hours_word = _cell(r, "name"), _cell(r, "title"), _cell(r, "level"), _cell(r, "weekly_hours")
        level = _LEVEL_WORDS.get(level_word.lower())
        problems = []
        if not name:
            problems.append("the name is missing")
        elif name.lower() in existing:
            problems.append(f"{name} is already in {team.name}")
        elif name.lower() in seen:
            problems.append(f"{name} appears twice in the file")
        seen.add(name.lower())
        if level is None:
            problems.append("the level is Junior, Mid, Senior or Lead")
        hours = None
        try:
            hours = float(hours_word) if hours_word else week
        except ValueError:
            problems.append("weekly hours is a number")
        if hours is not None and not (0 < hours <= week):
            problems.append(f"weekly hours are more than 0 and at most {week:g}")
        out.append({"line": line, "name": name, "title": title or None, "level": level, "weekly_hours": hours,
                    "problems": problems})
    ready = all(not x["problems"] for x in out)
    if apply:
        if not ready:
            raise ValueError(f"{sum(1 for x in out if x['problems'])} rows need fixing; nothing was added")
        for x in out:
            add_person(session, data, actor, team_id=team_id, name=x["name"], title=x["title"], level=x["level"],
                       weekly_hours=x["weekly_hours"])
    return {"team_id": team_id, "rows": out, "ready": ready, "added": len(out) if apply else 0}


def import_teams(session: Session, data: Data, actor: Actor, *, rows: list[dict], apply: bool = False) -> dict:
    """Check, and with `apply` create, the teams in a file. Columns: name
    (required), type (Delivery or Sign-off; default Delivery), working_week
    (Monday to Friday or Sunday to Thursday; default Monday to Friday), manager
    (the name of an existing person who can log in; required)."""
    require(actor, "create_team")
    _check_size(rows)
    existing = {t.name.strip().lower() for t in data.teams.values()}
    managers = {}
    for p in data.persons.values():
        if p.has_login and p.active:
            managers.setdefault(p.name.strip().lower(), p)
    seen, out = set(), []
    for line, r in enumerate(rows, start=2):
        name, type_word, week_word, mgr_word = _cell(r, "name"), _cell(r, "type"), _cell(r, "working_week"), _cell(r, "manager")
        team_type = _TYPE_WORDS.get(type_word.lower(), None) if type_word else "DELIVERY"
        calendar = _WEEK_WORDS.get(week_word.lower(), None) if week_word else "MON_FRI"
        mgr = managers.get(mgr_word.lower()) if mgr_word else None
        problems = []
        if not name:
            problems.append("the name is missing")
        elif name.lower() in existing:
            problems.append(f"a team called {name} already exists")
        elif name.lower() in seen:
            problems.append(f"{name} appears twice in the file")
        seen.add(name.lower())
        if team_type is None:
            problems.append("the type is Delivery or Sign-off")
        if calendar is None or calendar not in data.calendars:
            problems.append("the working week is Monday to Friday or Sunday to Thursday")
        if not mgr_word:
            problems.append("the manager is missing")
        elif mgr is None:
            problems.append(f"no one called {mgr_word} can log in to manage a team")
        out.append({"line": line, "name": name, "type": team_type, "calendar_id": calendar,
                    "manager": mgr.name if mgr else (mgr_word or None), "manager_person_id": mgr.person_id if mgr else None,
                    "problems": problems})
    ready = all(not x["problems"] for x in out)
    if apply:
        if not ready:
            raise ValueError(f"{sum(1 for x in out if x['problems'])} rows need fixing; nothing was added")
        for x in out:
            create_team(session, Data(session), actor, name=x["name"], team_type=x["type"], calendar_id=x["calendar_id"],
                        manager_person_id=x["manager_person_id"])
    return {"rows": out, "ready": ready, "added": len(out) if apply else 0}
