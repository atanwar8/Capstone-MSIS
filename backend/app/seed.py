"""
Seed the Ripple database: a lossless, deterministic import (golden rule D10).

Run from backend/ (see README):
    python -m app.cli reset     # delete the local database, migrate, seed (the only destructive command)
    python -m app.cli seed      # migrate, then seed an empty database; a seeded one is left alone

Inputs, all under version control, all synthetic:
  1. ripple-data-foundation-v0.3/data/baseline_project.json: PKG-0003, the
     fourteen-team data package (D05 as amended). Read, never changed.
  2. seeds/display_overlay.json: the names, titles, team labels, icons and team
     types the application shows (the package uses role labels only).
  3. seeds/backend_reference.json: sources of the golden rules, the assumptions
     the calculations use, calendars, holidays, rates, code lists, gate policies.
  4. seeds/project_b.json: the second synthetic project (D02).

The steps below run in this order, in one transaction:
   1  reference data and provenance (sources, assumptions and their links)
   2  calendars and company holidays (D01)
   3  rate cards (D03)
   4  teams (D05)
   5  persons: engineers, managers and the capacity pool in one table (D05)
   6  the launch's program, project, scope, phases and milestones
   7  role assignments, skills, availability
   8  deliverables and what hangs off them (criteria, consumers, dependencies,
      handoffs, assignments, readiness links)
   9  history: progress updates, impediments, approvals, constraints, change log
  10  resource plans and allocations derived from the package's assignments
  11  Project B
  12  notifications for the two weeks before the snapshot (D12)
  13  settings (the business as-of date, the demo clock) and ID counters
  14  the import report: hashes, row counts, transformations, warnings

Re-running on a seeded database does nothing and says so, so a seed never
duplicates facts or erases what was entered in the application. Starting again
is the separate `reset` command.
"""
from __future__ import annotations

import csv
import datetime as dt
import hashlib
import json
from collections import defaultdict
from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import config
from . import models as m
from .services import audit, notifications
from .services.calendar import company_holidays
from .services.data import Data
from .services.events import history_events

# The package's status history names entities and fields its own way; the change
# log uses the backend's table and column names so every event reads the same.
ENTITY_TABLE = {
    "COMMITMENT": "deliverables", "DEPENDENCY": "dependencies", "COMMITMENT_CONSUMER": "deliverable_consumers",
    "MILESTONE": "milestones", "ACCEPTANCE_CRITERION": "acceptance_criteria", "HANDOFF": "handoffs",
    "IMPEDIMENT": "impediments", "PRODUCT_READINESS_REQUIREMENT": "readiness_requirements",
    "LAUNCH_SCOPE": "launch_scopes", "LAUNCH_INITIATIVE": "projects",
}
FIELD_NAME = {"deliverables": "lifecycle", "milestones": "recorded_state", "deliverable_consumers": "ack_state"}
HOURS_PER_EFFORT_UNIT = {"PERSON_WEEK": 40.0, "PERSON_DAY": 8.0}
FULL_WEEK_HOURS = 40.0          # an effort fraction of 1.0 is 40 hours a week (ASM-A02)

TRANSFORMATIONS = [
    "Collections renamed: launch_initiatives -> projects, commitments -> deliverables, commitment_consumers -> "
    "deliverable_consumers, commitment_milestones -> deliverable_milestones, requirement_commitments -> "
    "requirement_deliverables, status_history -> change_log (backend table and column names; original IDs kept).",
    "resources and users -> persons (D05): a resource linked to a user is one person with both IDs and the "
    "manager's display name (decision record, 28 Sep 2026); other users are persons without a resource; the fixture "
    "author USR-000 is provenance only, not a person.",
    "Team managers are scoped to their team for every project; the package also recorded LI-0001 on those rows "
    "because it held one launch. Project managers, gate approvers, the scope owner and the cutover lead keep "
    "their project scope.",
    "Commitment effort in PERSON_WEEK is stored as effort_hours (x 40).",
    "Milestone state_code is kept as recorded_state; a gate's outcome is computed from its sign-offs (D08).",
    "The bundle's derived contract_changed_unagreed flag is not stored; it is computed per handoff version (D08).",
    "Allocations are derived from the deliverable assignments: one row per person per run of consecutive days "
    "with the same total effort fraction, hours per week = fraction x 40 (the frontend's allocations.json rule). "
    "They sit in one accepted resource plan per team, accepted at gate G1 (APR-0046). Assignments stay as the "
    "work breakdown; they are never added on top (D10).",
    "Per-record audit columns (created_by, updated_at, revision_no, synthetic_flag) stay in the package, which is "
    "kept unchanged and identified by its SHA-256 below; the change log carries the history.",
]


def sha256(path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def D(x) -> dt.date | None:
    return dt.date.fromisoformat(x[:10]) if x else None


def T(x) -> dt.datetime | None:
    return dt.datetime.fromisoformat(x.replace("Z", "")) if x else None


@dataclass
class Sources:
    package: dict
    overlay: dict
    reference: dict
    project_b: dict
    time_off: dict
    legacy_map: list
    hashes: dict


def load_sources() -> Sources:
    pkg_path = config.DATA_PACKAGE
    seeds = config.SEEDS_DIR
    legacy = pkg_path.parent / "mappings" / "legacy_team_map.csv"
    paths = {"package": pkg_path, "overlay": seeds / "display_overlay.json",
             "reference": seeds / "backend_reference.json", "project_b": seeds / "project_b.json",
             "time_off": seeds / "time_off_requests.json"}
    return Sources(
        package=json.loads(pkg_path.read_text()), overlay=json.loads(paths["overlay"].read_text()),
        reference=json.loads(paths["reference"].read_text()), project_b=json.loads(paths["project_b"].read_text()),
        time_off=json.loads(paths["time_off"].read_text()),
        legacy_map=list(csv.DictReader(legacy.open())) if legacy.exists() else [],
        hashes={k: sha256(v) for k, v in paths.items()})


def is_seeded(session: Session) -> bool:
    return session.scalar(select(func.count()).select_from(m.ImportRun)) > 0


# ---------------------------------------------------------------------------
# The steps
# ---------------------------------------------------------------------------
class Seeder:
    def __init__(self, session: Session, src: Sources):
        self.s = session
        self.src = src
        self.rec = src.package["records"]
        self.warnings: list[str] = []
        self.person_of_user: dict[str, str] = {}
        self.person_of_role: dict[str, str] = {}

    def add(self, rows):
        """Add one table's rows and flush at once. Without ORM relationships SQLAlchemy
        does not order inserts by foreign key, so the steps flush in dependency order."""
        self.s.add_all(list(rows))
        self.s.flush()

    # 1 -----------------------------------------------------------------------
    def reference(self):
        ref = self.src.package["reference_data"]
        seen = set()
        for e in ref["enumeration_values"] + [{**e, "sort_order": 100 + i} for i, e in enumerate(self.src.reference["enumerations"])]:
            key = (e["enumeration"], e["code"])
            if key not in seen:
                seen.add(key)
                self.s.add(m.Enumeration(enumeration=e["enumeration"], code=e["code"], label=e["label"], sort_order=e.get("sort_order") or 0))
        for p in ref["application_personas"]:
            self.s.add(m.Enumeration(enumeration="APPLICATION_PERSONA", code=p["code"], label=p["label"], sort_order=p["sort_order"]))
        self.s.flush()
        self.add(m.ProjectRole(code=r["code"], label=r["label"], persona_code=r["persona_code"],
                               scope_type=r["scope_type_code"], description=r["description"]) for r in ref["project_roles"])
        self.add(m.Skill(skill_id=k["skill_id"], code=k["code"], label=k["label"]) for k in ref["skills"])
        self.add(m.ReadinessDomain(code=d["code"], label=d["label"]) for d in ref["readiness_domains"])
        srcs = self.rec["source_references"] + [
            {**x, "source_type_code": x["source_type"]} for x in self.src.reference["source_references"]]
        self.add(m.SourceReference(source_ref_id=x["source_ref_id"], source_type=x["source_type_code"], title=x["title"],
                                   locator=x["locator"], source_date=D(x["source_date"]), authority_note=x["authority_note"],
                                   note=x["note"]) for x in srcs)
        for a in self.rec["assumptions"]:
            self.s.add(m.Assumption(assumption_id=a["assumption_id"], statement=a["statement"], rationale=a["rationale"],
                                    category=a["category_code"], state=a["state_code"], supersedes_id=a["supersedes_assumption_id"],
                                    stated_by=a["created_by_user_id"], stated_on=D(a["created_at"]),
                                    impact_if_wrong=a["impact_if_wrong"], scope_type="GLOBAL"))
        self.s.flush()
        n, links = 0, []
        for a in self.src.reference["assumptions"]:
            self.s.add(m.Assumption(assumption_id=a["assumption_id"], key=a["key"], statement=a["statement"],
                                    rationale=a["rationale"], category=a["category"], value=a["value"], unit=a["unit"],
                                    state="STATED", scope_type="GLOBAL", stated_by="USR-001", stated_on=dt.date(2026, 9, 28),
                                    impact_if_wrong=a["impact_if_wrong"]))
            for sid in a["sources"]:
                n += 1
                links.append(m.RecordSource(record_source_id=f"RSR-A{n:03d}", target_type="ASSUMPTION",
                                            target_id=a["assumption_id"], field_name=None, source_ref_id=sid,
                                            note=f"Golden rule {a['rule']}"))
        self.s.flush()
        self.add(links)
        self.add(m.RecordSource(record_source_id=x["record_source_id"], target_type=x["target_entity_type"],
                                target_id=x["target_record_id"], field_name=x["field_name"], source_ref_id=x["source_ref_id"],
                                note=x["note"]) for x in self.rec["record_sources"])
        self.add(m.RecordAssumption(record_assumption_id=x["record_assumption_id"], target_type=x["target_entity_type"],
                                    target_id=x["target_record_id"], field_name=x["field_name"],
                                    assumption_id=x["assumption_id"]) for x in self.rec["record_assumptions"])

    # 2 -----------------------------------------------------------------------
    def calendars(self):
        self.add(m.Calendar(**c) for c in self.src.reference["calendars"])
        rows = []
        for year in self.src.reference["holiday_years"]:
            for name, day, observed in company_holidays(year):
                slug = name.lower().replace("'", "").replace(" ", "-")
                rows.append(m.Holiday(holiday_id=f"HOL-{year}-{slug}", calendar_id=None, name=name, holiday_date=day,
                                      observed_date=observed, assumption_id="ASM-A01"))
        self.add(rows)

    # 3 -----------------------------------------------------------------------
    def rates(self):
        self.add(m.RateCard(**{**r, "effective_from": D(r["effective_from"]), "effective_to": D(r["effective_to"])})
                 for r in self.src.reference["rate_cards"])

    # 4 -----------------------------------------------------------------------
    def teams(self):
        legacy = {row["team_id"]: row["legacy_team_id"] for row in self.src.legacy_map}
        ov = self.src.overlay["teams"]
        for t in self.rec["teams"]:
            o = ov[t["team_id"]]
            self.s.add(m.Team(team_id=t["team_id"], slug=o["app_id"], name=o["name"], source_name=t["display_name"],
                              planning_label=t["planning_label"], capability=t["capability_summary"],
                              team_type=o["team_type"], calendar_id=t["working_week_pattern_code"],
                              standard_day_hours=t["standard_day_hours"], icon=o["icon"], sort_order=o["sort_order"],
                              legacy_team_id=legacy.get(t["team_id"], t["team_id"]), description=t["description"],
                              created_by=t["created_by_user_id"], created_at=T(t["created_at"])))

    # 5 -----------------------------------------------------------------------
    def persons(self):
        ov = self.src.overlay["persons"]
        users = {u["user_id"]: u for u in self.rec["users"]}
        managed = defaultdict(list)          # user -> teams managed, in role order (home team = first)
        for ra in sorted(self.rec["role_assignments"], key=lambda r: r["role_assignment_id"]):
            if ra["role_code"] == "TEAM_MANAGER":
                managed[ra["user_id"]].append(ra["team_id"])
        linked = set()
        for r in self.rec["resources"]:
            o = ov.get(r["resource_id"], {})
            uid = r["user_id"]
            if uid:
                linked.add(uid)
                self.person_of_user[uid] = r["resource_id"]
            self.s.add(m.Person(person_id=r["resource_id"], name=o.get("name", r["display_name"]),
                                title=o.get("title"), kind="CAPACITY_POOL" if r["is_capacity_unit_flag"] else "PERSON",
                                team_id=r["team_id"], level=r["seniority_code"],
                                base_capacity_fraction=r["base_capacity_fraction"],
                                has_login=bool(uid), resource_id=r["resource_id"], user_id=uid,
                                source_display_name=r["display_name"], active=True,
                                created_by=r["created_by_user_id"], created_at=T(r["created_at"])))
        for uid, u in users.items():
            if uid in linked or u["is_author_account_flag"]:
                continue
            o = ov.get(uid, {})
            self.person_of_user[uid] = uid
            self.s.add(m.Person(person_id=uid, name=o.get("name", u["display_name"]), title=o.get("title"),
                                kind="PERSON", team_id=(managed[uid][0] if managed[uid] else None), level=None,
                                base_capacity_fraction=1.0, has_login=bool(u["active_flag"]), resource_id=None,
                                user_id=uid, source_display_name=u["display_name"], active=True,
                                created_by=u["created_by_user_id"], created_at=T(u["created_at"])))

    # 6 -----------------------------------------------------------------------
    def launch(self):
        ov = self.src.overlay["projects"]
        self.add(m.Program(program_id=p["program_id"], name=p["display_name"], state=p["state_code"])
                 for p in self.rec["programs"])
        snapshot = T(self.src.package["package"]["snapshot_at"]).date()
        phases = [ph for ph in self.rec["phases"]]
        for li in self.rec["launch_initiatives"]:
            own = [ph for ph in phases if ph["launch_id"] == li["launch_id"]]
            target = next((c["date_value"] for c in self.rec["constraints"] if c["kind_code"] == "TARGET_DATE"
                           and c["target_record_id"] == li["launch_id"]), None)
            o = ov.get(li["launch_id"], {})
            self.s.add(m.Project(project_id=li["launch_id"], program_id=li["program_id"], name=li["display_name"],
                                 short_name=o.get("short_name"), subtitle=o.get("subtitle"), kind="PRODUCT_LAUNCH",
                                 description=li["description"], planning_label=li["planning_label"], state=li["state_code"],
                                 start_date=D(min(ph["planned_start"] for ph in own)), target_date=D(target),
                                 approved_budget_cents=None, created_by=li["created_by_user_id"], created_at=T(li["created_at"]),
                                 revision=1, snapshot_date=snapshot))
            self.s.flush()
            self.add(m.ProjectTeam(project_id=li["launch_id"], team_id=t["team_id"]) for t in self.rec["teams"])
        for s in self.rec["launch_scopes"]:
            self.s.add(m.LaunchScope(launch_scope_id=s["launch_scope_id"], project_id=s["launch_id"], name=s["display_name"],
                                     family_ref=s["family_ref"], family_display_name=s["family_display_name"],
                                     channel_ref=s["channel_ref"], state=s["state_code"]))
        self.s.flush()
        self.add(m.Phase(phase_id=ph["phase_id"], project_id=ph["launch_id"], name=ph["display_name"],
                         planning_label=ph["planning_label"], sequence=ph["sequence_no"],
                         start_date=D(ph["planned_start"]), end_date=D(ph["planned_end"])) for ph in phases)
        project_of_phase = {ph["phase_id"]: ph["launch_id"] for ph in phases}
        self.add(m.Milestone(milestone_id=x["milestone_id"], project_id=project_of_phase[x["phase_id"]], phase_id=x["phase_id"],
                             name=x["display_name"], planning_label=x["planning_label"], kind=x["kind_code"],
                             planned_date=D(x["planned_date"]), recorded_state=x["state_code"],
                             closes_phase=x["closes_phase_flag"]) for x in self.rec["milestones"])
        self.s.flush()
        policies = {g["milestone_id"]: g for g in self.src.reference["gate_policies"]}
        for x in self.rec["milestones"]:
            if x["kind_code"] == "GATE":
                g = policies.get(x["milestone_id"], {})
                self.s.add(m.GatePolicy(milestone_id=x["milestone_id"], allow_qualified=g.get("allow_qualified", False),
                                        allow_waived=g.get("allow_waived", False),
                                        rationale=g.get("rationale", "Conservative default (D08): every required signer approves.")))
        self.s.flush()

    # 7 -----------------------------------------------------------------------
    def roles_and_people_facts(self):
        for ra in self.rec["role_assignments"]:
            person = self.person_of_user[ra["user_id"]]
            self.person_of_role[ra["role_assignment_id"]] = person
            team_wide = ra["role_code"] in ("TEAM_MANAGER", "PORTFOLIO_MANAGER", "PROGRAM_MANAGER", "LEADERSHIP", "REVIEWER")
            self.s.add(m.RoleAssignment(role_assignment_id=ra["role_assignment_id"], person_id=person, role=ra["role_code"],
                                        project_id=None if team_wide else ra["launch_id"], team_id=ra["team_id"],
                                        milestone_id=ra["milestone_id"], from_date=D(ra["effective_from"]),
                                        to_date=D(ra["effective_to"])))
        self.s.flush()
        self.add(m.PersonSkill(person_skill_id=k["resource_skill_id"], person_id=k["resource_id"], skill_id=k["skill_id"],
                               level=k["level_code"]) for k in self.rec["resource_skills"])
        by_person = defaultdict(list)
        for a in self.rec["availability_periods"]:
            by_person[a["resource_id"]].append(a)
            self.s.add(m.Availability(availability_id=a["availability_period_id"], person_id=a["resource_id"],
                                      from_date=D(a["effective_from"]), to_date=D(a["effective_to"]),
                                      fraction=a["availability_fraction"], reason=a["reason_code"], description=a["description"]))
        self.s.flush()
        for pid, rows in by_person.items():           # D02: no ambiguous overlapping periods
            rows.sort(key=lambda a: a["effective_from"])
            for a, b in zip(rows, rows[1:]):
                if b["effective_from"] <= a["effective_to"]:
                    raise ValueError(f"Overlapping availability for {pid}: {a['availability_period_id']} and {b['availability_period_id']}")

    # 8 -----------------------------------------------------------------------
    def work(self):
        project_of_phase = {ph["phase_id"]: ph["launch_id"] for ph in self.rec["phases"]}
        cs = sorted(self.rec["commitments"], key=lambda c: (c["parent_commitment_id"] is not None, c["commitment_id"]))
        for c in cs:
            unit = c["planned_effort_unit_code"]
            hours = c["planned_effort_value"] * HOURS_PER_EFFORT_UNIT[unit] if c["planned_effort_value"] is not None and unit else None
            self.s.add(m.Deliverable(deliverable_id=c["commitment_id"], project_id=project_of_phase[c["phase_id"]],
                                     phase_id=c["phase_id"], owner_team_id=c["owner_team_id"], parent_id=c["parent_commitment_id"],
                                     name=c["display_name"], planning_label=c["planning_label"],
                                     outcome_description=c["outcome_description"], planned_start=D(c["planned_start"]),
                                     planned_end=D(c["planned_end"]), effort_hours=hours, lifecycle=c["state_code"]))
            self.s.flush()
        for rq in self.rec["product_readiness_requirements"]:
            self.s.add(m.ReadinessRequirement(requirement_id=rq["requirement_id"], launch_scope_id=rq["launch_scope_id"],
                                              domain_code=rq["domain_code"], responsible_team_id=rq["responsible_team_id"],
                                              name=rq["display_name"], acceptance_condition=rq["acceptance_condition"],
                                              state=rq["state_code"]))
        self.s.flush()
        self.add(m.RequirementDeliverable(requirement_deliverable_id=x["requirement_commitment_id"], requirement_id=x["requirement_id"],
                                          deliverable_id=x["commitment_id"]) for x in self.rec["requirement_commitments"])
        self.add(m.DeliverableMilestone(deliverable_milestone_id=x["commitment_milestone_id"], deliverable_id=x["commitment_id"],
                                        milestone_id=x["milestone_id"]) for x in self.rec["commitment_milestones"])
        self.add(m.AcceptanceCriterion(criterion_id=x["criterion_id"], deliverable_id=x["commitment_id"], milestone_id=x["milestone_id"],
                                       condition_text=x["condition_text"], evidence_expected=x["evidence_expected"],
                                       evidence_deliverable_id=x["evidence_commitment_id"], state=x["state_code"])
                 for x in self.rec["acceptance_criteria"])
        self.add(m.DeliverableConsumer(consumer_id=x["commitment_consumer_id"], deliverable_id=x["commitment_id"],
                                       team_id=x["consumer_team_id"], purpose=x["purpose"], ack_state=x["ack_state_code"])
                 for x in self.rec["commitment_consumers"])
        commitment_project = {c["commitment_id"]: project_of_phase[c["phase_id"]] for c in self.rec["commitments"]}
        self.add(m.Dependency(dependency_id=x["dependency_id"], project_id=commitment_project[x["predecessor_commitment_id"]],
                              upstream_id=x["predecessor_commitment_id"], downstream_id=x["successor_commitment_id"],
                              type=x["type_code"], lag_days=x["lag_days"] or 0, schedule_bearing=x["schedule_bearing_flag"],
                              required_predecessor_state=x["required_predecessor_state_code"], state=x["state_code"],
                              name=x["display_name"]) for x in self.rec["dependencies"])
        self.s.flush()
        for x in sorted(self.rec["handoffs"], key=lambda h: (h["dependency_id"], h["version_no"])):
            self.s.add(m.Handoff(handoff_id=x["handoff_id"], dependency_id=x["dependency_id"], kind=x["kind_code"],
                                 version_no=x["version_no"], previous_version_id=x["previous_version_id"],
                                 terms_summary=x["terms_summary"], state=x["state_code"], changed_on=T(x["updated_at"]),
                                 name=x["display_name"]))
            self.s.flush()
        self.add(m.Assignment(assignment_id=x["assignment_id"], person_id=x["resource_id"], deliverable_id=x["commitment_id"],
                              from_date=D(x["effective_from"]), to_date=D(x["effective_to"]), effort_fraction=x["effort_fraction"])
                 for x in self.rec["assignments"])

    # 9 -----------------------------------------------------------------------
    def history(self):
        for u in sorted(self.rec["progress_updates"], key=lambda u: (u["as_of"], u["progress_update_id"])):
            self.s.add(m.ProgressUpdate(update_id=u["progress_update_id"], deliverable_id=u["commitment_id"],
                                        reported_by_role_assignment_id=u["reported_by_role_assignment_id"],
                                        reported_by_person_id=self.person_of_role.get(u["reported_by_role_assignment_id"]),
                                        as_of=T(u["as_of"]), recorded_at=T(u["created_at"]), done=u["measure_done"],
                                        total=u["measure_total"], unit=u["measure_unit_code"],
                                        forecast_end=D(u["forecast_completion_date"]), reason=u["reason_code"],
                                        note=u["narrative"], corrects_update_id=u["corrects_record_id"]))
            self.s.flush()
        self.add(m.Impediment(impediment_id=x["impediment_id"], deliverable_id=x["commitment_id"], kind=x["kind_code"],
                              state=x["state_code"], name=x["display_name"], description=x["description"],
                              caused_by_dependency_id=x["caused_by_dependency_id"], blocking_team_id=x["blocking_team_id"],
                              external_cause=x["external_cause_flag"], raised_in_update_id=x["raised_in_update_id"],
                              raised_on=D(x["raised_on"]), target_resolution=D(x["target_resolution_date"]),
                              likelihood=x["likelihood_code"], impact=x["impact_code"]) for x in self.rec["impediments"])
        for a in sorted(self.rec["approvals"], key=lambda a: (a["as_of"], a["approval_id"])):
            self.s.add(m.Approval(approval_id=a["approval_id"], target_type=a["target_entity_type"], target_id=a["target_record_id"],
                                  kind=a["kind_code"], approver_role_assignment_id=a["approver_role_assignment_id"],
                                  approver_person_id=self.person_of_role.get(a["approver_role_assignment_id"]),
                                  outcome=a["outcome_code"], rationale=a["rationale"], decided_at=T(a["as_of"]),
                                  corrects_approval_id=a["corrects_record_id"]))
            self.s.flush()
        project_of_phase = {ph["phase_id"]: ph["launch_id"] for ph in self.rec["phases"]}
        for c in self.rec["constraints"]:
            if c["target_entity_type"] == "LAUNCH_INITIATIVE":
                project, phase = c["target_record_id"], None
            elif c["target_entity_type"] == "PHASE":
                project, phase = project_of_phase[c["target_record_id"]], c["target_record_id"]
            else:
                self.warnings.append(f"Constraint {c['constraint_id']} targets {c['target_entity_type']}; kept on the launch")
                project, phase = self.rec["launch_initiatives"][0]["launch_id"], None
            self.s.add(m.Constraint(constraint_id=c["constraint_id"], project_id=project, phase_id=phase, kind=c["kind_code"],
                                    name=c["display_name"], date_value=D(c["date_value"]), numeric_value=c["numeric_value"],
                                    unit=c["numeric_unit_code"], visibility=c["visibility_code"], rationale=c["rationale"],
                                    set_by=c["updated_by_user_id"] or c["created_by_user_id"], effective_from=D(c["effective_from"])))
        self.s.flush()
        pkg = self.src.package["package"]["package_id"]
        for h in self.rec["status_history"]:
            table = ENTITY_TABLE.get(h["target_entity_type"], h["target_entity_type"].lower())
            field = h["field_name"]
            if field in ("state_code", "ack_state_code"):
                field = FIELD_NAME.get(table, "state")
            self.s.add(m.ChangeLog(log_id=h["status_history_id"], table_name=table, record_id=h["target_record_id"], field=field,
                                   old_value=h["old_value"], new_value=h["new_value"], changed_by=h["changed_by_user_id"],
                                   acting_role_assignment_id=h["acting_role_assignment_id"], changed_at=T(h["changed_at"]),
                                   source=h["source_type_code"], note=h["reason_note"], request_id=pkg))
        self.s.flush()

    # 10 ----------------------------------------------------------------------
    def launch_budget(self):
        """The launch's approved budget (decision A, 29 Sep 2026). The package carries
        none, so the budget outcome (D03: under, met or over) could not be shown for
        the launch. The overlay records a synthetic figure with the leadership approval
        behind it, shaped like Search refresh's (APR-B01 and its change-log row)."""
        o = self.src.overlay["projects"].get("LI-0001", {}).get("approved_budget")
        if not o:
            return
        at = T(o["decided_at"])
        self.s.get(m.Project, "LI-0001").approved_budget_cents = o["amount_cents"]
        self.s.add(m.Approval(approval_id=o["approval_id"], target_type="PROJECT", target_id="LI-0001",
                              kind="BUDGET_APPROVAL", approver_role_assignment_id=o["approver_role_assignment_id"],
                              approver_person_id=self.person_of_role.get(o["approver_role_assignment_id"]),
                              outcome="APPROVED", rationale=o["rationale"], amount_cents=o["amount_cents"],
                              decided_at=at, corrects_approval_id=None))
        self.s.flush()
        user = next(r["user_id"] for r in self.rec["role_assignments"] if r["role_assignment_id"] == o["approver_role_assignment_id"])
        self.s.add(m.ChangeLog(log_id=o["log_id"], table_name="projects", record_id="LI-0001", field="approved_budget_cents",
                               old_value=None, new_value=str(o["amount_cents"]), changed_by=user,
                               acting_role_assignment_id=o["approver_role_assignment_id"], changed_at=at, source="ENTERED",
                               note=f"Budget approved by leadership ({o['approval_id']})", request_id="seeds/display_overlay.json"))

    def derived_allocations(self) -> list[dict]:
        """Resource plans and allocations for the launch, from the assignments (see TRANSFORMATIONS)."""
        by_person = defaultdict(list)
        for a in self.rec["assignments"]:
            by_person[a["resource_id"]].append(a)
        team_of = {r["resource_id"]: r["team_id"] for r in self.rec["resources"]}
        rows = []
        for pid in sorted(by_person):
            asg = by_person[pid]
            days = sorted({D(a["effective_from"]) + dt.timedelta(days=n) for a in asg
                           for n in range((D(a["effective_to"]) - D(a["effective_from"])).days + 1)})
            cur = None
            for day in days:
                active = [a for a in asg if D(a["effective_from"]) <= day <= D(a["effective_to"])]
                total = round(sum(a["effort_fraction"] for a in active), 4)
                if cur and cur["total"] == total and (day - cur["to"]).days == 1:
                    cur["to"] = day
                    cur["ids"].update(a["assignment_id"] for a in active)
                else:
                    cur = {"person": pid, "team": team_of[pid], "from": day, "to": day, "total": total,
                           "ids": {a["assignment_id"] for a in active}}
                    rows.append(cur)
        launch = self.rec["launch_initiatives"][0]["launch_id"]
        order = {t: o["sort_order"] for t, o in self.src.overlay["teams"].items()}
        teams = sorted({r["team"] for r in rows}, key=lambda t: order.get(t, 99))
        g1 = next(a for a in self.rec["approvals"] if a["approval_id"] == "APR-0046")
        managers = {}
        for ra in sorted(self.rec["role_assignments"], key=lambda r: r["role_assignment_id"]):
            if ra["role_code"] == "TEAM_MANAGER" and ra["team_id"] not in managers:
                managers[ra["team_id"]] = ra["user_id"]
        plan_of = {}
        for i, team in enumerate(teams, 1):
            plan_id = f"RP-{i:04d}"
            plan_of[team] = plan_id
            self.s.add(m.ResourcePlan(plan_id=plan_id, project_id=launch, team_id=team, revision=1, state="ACCEPTED",
                                      active=True, requested_by="USR-001", requested_at=T("2026-09-28T08:00:00Z"),
                                      entered_by=managers.get(team), entered_at=T("2026-09-28T08:00:00Z"),
                                      accepted_by="USR-001", accepted_at=T(g1["as_of"]), source="DERIVED_FROM_ASSIGNMENTS",
                                      note="Derived from the package's deliverable assignments; accepted at gate G1 (APR-0046)"))
        self.s.flush()
        for i, r in enumerate(rows, 1):
            self.s.add(m.Allocation(allocation_id=f"ALC-{i:04d}", plan_id=plan_of[r["team"]], person_id=r["person"],
                                    hours_per_week=r["total"] * FULL_WEEK_HOURS, from_date=r["from"], to_date=r["to"],
                                    source="DERIVED_FROM_ASSIGNMENTS", familiarity="UNSPECIFIED", join_date=None,
                                    assignment_ids=sorted(r["ids"]), note=None, revision=1))
        self.s.flush()
        return rows

    # 11 ----------------------------------------------------------------------
    def project_b(self):
        b = self.src.project_b
        dates = {"start_date", "target_date", "snapshot_date", "planned_start", "planned_end", "planned_date", "from_date",
                 "to_date", "join_date", "planned_on", "effective_from", "date_value", "end_date"}
        times = {"created_at", "requested_at", "entered_at", "accepted_at", "changed_on", "decided_at", "changed_at"}

        def conv(row: dict) -> dict:
            out = {}
            for k, v in row.items():
                out[k] = D(v) if k in dates and isinstance(v, str) else T(v) if k in times and isinstance(v, str) else v
            return out

        # 20 Nov 2026: Project B carries its work breakdown too (who does how much of which
        # deliverable), so time away, a move to the other project or a double booking
        # moves its forecast by the same rule as the launch's (services/absence.py).
        order = [("projects", m.Project), ("project_teams", m.ProjectTeam), ("phases", m.Phase), ("milestones", m.Milestone),
                 ("gate_policies", m.GatePolicy), ("deliverables", m.Deliverable), ("assignments", m.Assignment),
                 ("deliverable_milestones", m.DeliverableMilestone),
                 ("acceptance_criteria", m.AcceptanceCriterion), ("deliverable_consumers", m.DeliverableConsumer),
                 ("dependencies", m.Dependency), ("handoffs", m.Handoff)]
        for key, model in order:
            for row in b[key]:
                self.s.add(model(**conv(row)))
            self.s.flush()
        for row in b["role_assignments"]:
            r = conv(row)
            r["person_id"] = self.person_of_user[r.pop("user_id")]
            self.s.add(m.RoleAssignment(**r))
        self.s.flush()
        for key, model in [("resource_plans", m.ResourcePlan), ("allocations", m.Allocation), ("cost_items", m.CostItem),
                           ("constraints", m.Constraint)]:
            for row in b[key]:
                self.s.add(model(**conv(row)))
            self.s.flush()
        for row in b["approvals"]:
            r = conv(row)
            r["approver_person_id"] = self.person_of_role.get(r["approver_role_assignment_id"])
            self.s.add(m.Approval(**r))
        self.s.flush()
        for row in b["change_log"]:
            self.s.add(m.ChangeLog(**conv(row), request_id="seeds/project_b.json"))
        self.s.add(m.RecordAssumption(record_assumption_id="RAS-B001", target_type="CONSTRAINT", target_id="CN-B03",
                                      field_name="numeric_value", assumption_id="ASM-0026"))

    # 12 ----------------------------------------------------------------------
    def notifications(self, snapshot_at: dt.datetime):
        """The Inbox as it stood at the snapshot: the events of the two weeks before
        it that are worth a look, routed by the D12 rule, plus the capacity flags
        raised when Project B's plans were entered."""
        from .services.plans import capacity_flag         # one code path with live plan entry
        data = Data(self.s)
        since = snapshot_at - dt.timedelta(days=14)
        for ev in sorted(history_events(data, None, since, snapshot_at), key=lambda e: (e["at"], e["id"])):
            if not (ev["severity"] >= 2 or ev["kind"] == "forecast"):
                continue
            kind = ev["kind"]
            pm = kind in ("gate", "handoff") or (kind == "ack" and ev.get("to") == "DISPUTED") or \
                (kind == "impediment" and ev["severity"] == 3) or (kind == "forecast" and (ev.get("delta") or 0) > 0)
            reason = "dispute" if kind == "ack" else kind
            teams = [ev["team_id"]] if ev.get("team_id") else []
            if kind == "handoff":                         # D08: both owner managers are told
                ho = next(h for h in data.handoffs if h.handoff_id == ev["handoff_id"])
                teams.append(data.deliverables[data.dependency(ho.dependency_id).upstream_id].owner_team_id)
            by = data.person_by_user.get(ev.get("by")) if ev.get("by") else None
            source_type = "progress_updates" if kind in ("forecast", "progress") else "change_log"
            notifications.notify(self.s, data, kind=kind, pm_reason=reason, source_type=source_type,
                                 source_id=ev.get("update_id") or ev["id"], project_id=ev["project_id"], title=ev["title"],
                                 detail=ev.get("detail"), deliverable_id=ev.get("deliverable_id"), team_ids=teams,
                                 pm=pm, severity=ev["severity"], created_at=dt.datetime.fromisoformat(ev["at"]),
                                 created_by=ev.get("by"), exclude_person=by.person_id if by else None)
        for plan in sorted(data.plans.values(), key=lambda p: p.plan_id):
            if plan.source != "ENTERED" or plan.entered_at is None:
                continue
            for a in sorted((x for x in data.allocations if x.plan_id == plan.plan_id), key=lambda x: x.allocation_id):
                flag = capacity_flag(data, a)
                if flag:
                    by = data.person_by_user.get(plan.entered_by)
                    notifications.notify(self.s, data, kind="capacity", source_type="allocations", source_id=a.allocation_id,
                                         revision=a.revision, project_id=plan.project_id, title=flag["title"],
                                         detail=flag["detail"], team_ids=[plan.team_id], pm=True, severity=2,
                                         created_at=plan.entered_at, created_by=plan.entered_by,
                                         exclude_person=by.person_id if by else None)

    # 13 ----------------------------------------------------------------------
    def settings_and_counters(self, snapshot_at: dt.datetime):
        audit.set_setting(self.s, audit.AS_OF_KEY, snapshot_at.date().isoformat())
        audit.set_setting(self.s, audit.EPOCH_KEY, snapshot_at.isoformat())
        self.s.flush()
        series = {
            "PRJ": (m.Project, m.Project.project_id), "PH": (m.Phase, m.Phase.phase_id),
            "MS": (m.Milestone, m.Milestone.milestone_id), "DLV": (m.Deliverable, m.Deliverable.deliverable_id),
            "DEP": (m.Dependency, m.Dependency.dependency_id), "HO": (m.Handoff, m.Handoff.handoff_id),
            "PU": (m.ProgressUpdate, m.ProgressUpdate.update_id), "APR": (m.Approval, m.Approval.approval_id),
            "IMP": (m.Impediment, m.Impediment.impediment_id), "RA": (m.RoleAssignment, m.RoleAssignment.role_assignment_id),
            "RS": (m.Person, m.Person.resource_id), "USR": (m.Person, m.Person.user_id), "TM": (m.Team, m.Team.team_id),
            "AV": (m.Availability, m.Availability.availability_id), "RP": (m.ResourcePlan, m.ResourcePlan.plan_id),
            "ALC": (m.Allocation, m.Allocation.allocation_id), "CC": (m.DeliverableConsumer, m.DeliverableConsumer.consumer_id),
            "DM": (m.DeliverableMilestone, m.DeliverableMilestone.deliverable_milestone_id),
            "AC": (m.AcceptanceCriterion, m.AcceptanceCriterion.criterion_id), "CN": (m.Constraint, m.Constraint.constraint_id),
            "CI": (m.CostItem, m.CostItem.cost_item_id), "ASM": (m.Assumption, m.Assumption.assumption_id),
            "RC": (m.RateCard, m.RateCard.rate_card_id), "SCN": (m.Scenario, m.Scenario.scenario_id),
            "LOG": (m.ChangeLog, m.ChangeLog.log_id), "PSK": (m.PersonSkill, m.PersonSkill.person_skill_id),
            "ASG": (m.Assignment, m.Assignment.assignment_id),     # 20 Nov 2026: plans.derive_work writes them
            "TOR": (m.TimeOffRequest, m.TimeOffRequest.request_id),   # 1 Dec 2026: services/timeoff.py
            "STF": (m.StaffingRequest, m.StaffingRequest.request_id),  # 1 Dec 2026: services/staffing_requests.py
        }
        for name, (model, col) in series.items():
            ids = [x for x in self.s.scalars(select(col)) if x and x.startswith(name + "-")]
            audit.seed_counter(self.s, name, ids)

    # 13b ---------------------------------------------------------------------
    def time_off_requests(self):
        """seeds/time_off_requests.json: the requests waiting when the demo starts
        (1 Dec 2026, W13 sponsor review). Each person must exist; the team is theirs."""
        for r in self.src.time_off.get("rows", []):
            p = self.s.get(m.Person, r["person_id"])
            if p is None:
                raise ValueError(f"seeds/time_off_requests.json: no person {r['person_id']}")
            self.s.add(m.TimeOffRequest(request_id=r["request_id"], person_id=p.person_id, team_id=p.team_id,
                                        from_date=D(r["from_date"]), to_date=D(r["to_date"]), reason=r["reason"],
                                        fraction=float(r.get("fraction", 0)), note=r.get("note"),
                                        state=r.get("state", "PENDING"), requested_at=T(r["requested_at"])))

    # 14 ----------------------------------------------------------------------
    def report(self, derived_rows) -> dict:
        counts = {}
        for model in m.Base.__subclasses__():
            if model.__tablename__ in ("import_runs",):
                continue
            counts[model.__tablename__] = self.s.scalar(select(func.count()).select_from(model))
        parity = self.parity_with_frontend(derived_rows)
        return {"package_id": self.src.package["package"]["package_id"], "snapshot_at": self.src.package["package"]["snapshot_at"],
                "hashes": self.src.hashes, "row_counts": dict(sorted(counts.items())),
                "package_row_counts": {k: len(v) for k, v in sorted(self.rec.items())},
                "transformations": TRANSFORMATIONS, "allocation_parity": parity, "warnings": self.warnings,
                "rejected_rows": [], "synthetic": True}

    def recorded_window_corrections(self) -> dict:
        """Windows the data package corrected after the frontend's allocations.json
        was derived: AM-31 (finding F1, 28 Sep 2026) ends the three Reliability
        windows on Thursdays, Reliability's last working day. The offline build keeps
        the older package's Friday ends by design, so for these assignments the
        frontend's row ends one day later. Read from the package's own upgrade report
        (data/mappings/pkg0003_upgrade_report.json): (person, old end) -> (new end, amendment)."""
        path = config.DATA_PACKAGE.parent / "mappings" / "pkg0003_upgrade_report.json"
        if not path.exists():
            return {}
        fixes = json.loads(path.read_text()).get("windows_corrected") or {}
        person_of = {a["assignment_id"]: a["resource_id"] for a in self.rec["assignments"]}
        return {(person_of[x["assignment_id"]], x["from"]): (x["to"], fixes.get("amendment"))
                for x in fixes.get("assignments", [])}

    def parity_with_frontend(self, rows) -> dict:
        """The derived launch allocations must equal the frontend's allocations.json
        (same person, dates and hours for every ID), so the screens' numbers carry over.
        The only accepted differences are the package's recorded window corrections,
        each listed in the report; any other difference is a warning."""
        path = config.REPO_DIR / "ripple-ui" / "src" / "data" / "allocations.json"
        if not path.exists():
            return {"checked": False, "reason": "ripple-ui/src/data/allocations.json not found"}
        fe = json.loads(path.read_text())["rows"]
        mine = [(f"ALC-{i:04d}", r["person"], r["from"].isoformat(), r["to"].isoformat(), r["total"] * FULL_WEEK_HOURS)
                for i, r in enumerate(rows, 1)]
        corrections, theirs, corrected = self.recorded_window_corrections(), [], []
        for x in fe:
            end = x["to"]
            fix = corrections.get((x["person_id"], end))
            if fix:
                corrected.append({"allocation_id": x["allocation_id"], "person_id": x["person_id"], "frontend_to": end,
                                  "package_to": fix[0], "amendment": fix[1]})
                end = fix[0]
            theirs.append((x["allocation_id"], x["person_id"], x["from"], end, float(x["hours_per_week"])))
        diff = sorted(set(mine) ^ set(theirs))
        if diff:
            self.warnings.append(f"{len(diff)} allocation rows differ from the frontend's allocations.json")
        return {"checked": True, "rows": len(mine), "frontend_rows": len(theirs), "differences": [list(d) for d in diff[:20]],
                "corrected_by_amendment": corrected}


def seed(session: Session, src: Sources | None = None) -> dict:
    """Run every step in one transaction. Returns the import report."""
    if is_seeded(session):
        run = session.scalars(select(m.ImportRun).order_by(m.ImportRun.started_at)).first()
        return {"skipped": True, "reason": f"Already seeded from {run.package_id} on {run.started_at.isoformat()}; "
                                           "use `python -m app.cli reset` to start again"}
    src = src or load_sources()
    snapshot_at = T(src.package["package"]["snapshot_at"])
    sd = Seeder(session, src)
    sd.reference()
    sd.calendars()
    sd.rates()
    sd.teams()
    session.flush()
    sd.persons()
    session.flush()
    sd.launch()
    session.flush()
    sd.roles_and_people_facts()
    session.flush()
    sd.work()
    session.flush()
    sd.history()
    session.flush()
    sd.launch_budget()
    session.flush()
    rows = sd.derived_allocations()
    session.flush()
    sd.project_b()
    session.flush()
    sd.time_off_requests()
    session.flush()
    sd.settings_and_counters(snapshot_at)
    session.flush()
    sd.notifications(snapshot_at)
    session.flush()
    report = sd.report(rows)
    session.add(m.ImportRun(run_id=f"IMPORT-{src.package['package']['package_id']}-{src.hashes['package'][:12]}",
                            package_id=src.package["package"]["package_id"], source_sha256=src.hashes["package"],
                            overlay_sha256=src.hashes["overlay"], started_at=dt.datetime.now(dt.timezone.utc).replace(microsecond=0, tzinfo=None),
                            report=report))
    return report
