"""D02/D03 plans, D04 re-forecast, D07 scenarios, D08 contracts, D11 intake, D12 notifications."""
import datetime as dt

from sqlalchemy import func, select

from app import models as m
from conftest import CATEGORY_MGR, EXP_MGR, LEADER, PM, QA_MGR, SEARCH_MGR, SEC_MGR, as_


# -- resource plans ------------------------------------------------------------------------
def test_overlapping_interval_on_the_same_project_is_refused(client):
    body = {"person_id": "RS-0021", "hours_per_week": 10, "from_date": "2027-01-11", "to_date": "2027-01-22"}
    r = client.post("/api/plans/RP-B03/allocations", json=body, headers=as_(SEARCH_MGR))
    assert r.status_code == 409 and "already has" in r.json()["detail"]


def test_another_teams_person_is_refused(client):
    body = {"person_id": "RS-0024", "hours_per_week": 10, "from_date": "2027-01-18", "to_date": "2027-01-22"}
    assert client.post("/api/plans/RP-B03/allocations", json=body, headers=as_(SEARCH_MGR)).status_code == 403


def test_over_capacity_is_saved_with_a_flag(client):
    body = {"person_id": "RS-0023", "hours_per_week": 25, "from_date": "2027-01-04", "to_date": "2027-01-08"}
    r = client.post("/api/plans/RP-B04/allocations", json=body, headers=as_(EXP_MGR))
    assert r.status_code == 200 and r.json()["blocks_save"] is False and r.json()["flag"]
    assert r.json()["plan_id"] != "RP-B04"             # an accepted plan opens a new revision


def test_editing_an_accepted_plan_keeps_history_and_needs_acceptance(client, session):
    body = {"person_id": "RS-0027", "hours_per_week": 5, "from_date": "2027-01-11", "to_date": "2027-01-15"}
    r = client.post("/api/plans/RP-B04/allocations", json=body, headers=as_(EXP_MGR)).json()
    new = r["plan_id"]
    old = client.get("/api/plans/RP-B04", headers=as_(PM)).json()
    assert old["active"] is False and old["state"] == "ACCEPTED"
    assert client.get(f"/api/plans/{new}", headers=as_(PM)).json()["state"] == "IN"
    assert client.post(f"/api/plans/{new}/accept", json={}, headers=as_(PM)).json()["state"] == "ACCEPTED"
    assert client.get("/api/plans/RP-B04", headers=as_(PM)).json()["state"] == "SUPERSEDED"


def test_several_edits_to_an_accepted_plan_open_one_revision(client):
    """The plan table saves one row at a time; changing two people on an accepted
    plan must land both changes on the same new revision."""
    first = client.put("/api/allocations/ALC-B04", json={"person_id": "RS-0021", "hours_per_week": 25,
                                                         "from_date": "2026-12-21", "to_date": "2027-01-15"},
                       headers=as_(SEARCH_MGR))
    assert first.status_code == 200 and first.json()["plan_id"] != "RP-B03"
    second = client.put("/api/allocations/ALC-B05", json={"person_id": "RS-0019", "hours_per_week": 15,
                                                          "from_date": "2026-12-28", "to_date": "2027-01-15"},
                        headers=as_(SEARCH_MGR))
    assert second.status_code == 200 and second.json()["plan_id"] == first.json()["plan_id"]
    rows = client.get(f"/api/plans/{first.json()['plan_id']}", headers=as_(PM)).json()["allocations"]
    assert sorted(a["hours_per_week"] for a in rows) == [15, 25]
    assert client.get("/api/plans/RP-B03", headers=as_(PM)).json()["state"] == "ACCEPTED"


def test_unnamed_request_blocks_acceptance(client):
    r = client.post("/api/plans/RP-B05/accept", json={}, headers=as_(PM))
    assert r.status_code == 409 and "Name the people" in r.json()["detail"]


def test_plan_request_submit_accept_flow(client):
    # AM-35: the refresh's own hours fell by the holidays in its windows ($94,500 to $89,240
    # labour), so the security request is larger to still cross its $116,000 budget.
    body = {"person_id": "RS-0040", "hours_per_week": 30, "from_date": "2027-02-01", "to_date": "2027-02-19"}
    assert client.post("/api/plans/RP-B08/allocations", json=body, headers=as_(SEC_MGR)).status_code == 200
    assert client.post("/api/plans/RP-B08/submit", json={"note": "Security review staffed"}, headers=as_(SEC_MGR)).json()["state"] == "IN"
    assert client.post("/api/plans/RP-B08/accept", json={}, headers=as_(PM)).json()["state"] == "ACCEPTED"
    cost = client.get("/api/projects/PRJ-0002/cost", headers=as_(PM)).json()
    assert cost["budget_outcome"] == "OVER"            # the security hours push the refresh over its approved budget


# -- check-ins ------------------------------------------------------------------------------
def test_slip_notifies_the_pm_with_the_differential(client, session):
    body = {"done": 5, "total": 9, "forecast_end": "2026-12-02", "reason": "EXTERNAL_INPUT_LATE",
            "note": "Supplier data late", "based_on_update_id": None}
    latest = client.get("/api/workspace", headers=as_(PM)).json()["project_data"]["LI-0001"]
    c5 = next(c for c in latest["commitments"] if c["id"] == "CMT-0005")
    body["based_on_update_id"] = c5["latest_update"]["update_id"]
    r = client.post("/api/deliverables/CMT-0005/checkins", json=body, headers=as_("USR-012"))
    assert r.status_code == 200, r.text
    out = r.json()
    # 25 Nov -> 2 Dec: seven calendar days, four working days (Thanksgiving, 26 Nov, is a holiday).
    assert out["movement"]["calendar_days"] == 7 and out["movement"]["working_days"] == 4 and out["notified"] > 0
    feed = client.get("/api/notifications", headers=as_(PM)).json()
    top = feed[0]
    assert top["kind"] == "forecast" and "program manager because a forecast slipped" in top["rule"]
    assert "+4 working days" in top["detail"] and "downstream" in top["detail"]


def test_stale_check_in_is_refused(client):
    body = {"done": 5, "total": 9, "forecast_end": "2026-12-02", "reason": "ON_PLAN", "based_on_update_id": "PU-0001"}
    assert client.post("/api/deliverables/CMT-0005/checkins", json=body, headers=as_("USR-012")).status_code == 409


def test_weekend_forecast_rolls_to_monday(client):
    body = {"done": 1, "total": 3, "forecast_end": "2026-12-12", "reason": "ON_PLAN"}
    r = client.post("/api/deliverables/CMT-0016/checkins", json=body, headers=as_(SEARCH_MGR)).json()
    assert r["forecast_end"] == "2026-12-14" and r["notes"]


def test_delivery_needs_criteria_met_and_moves_forward_only(client):
    body = {"done": 1, "total": 3, "forecast_end": "2026-12-11", "reason": "ON_PLAN", "lifecycle": "DELIVERED"}
    assert client.post("/api/deliverables/CMT-0016/checkins", json=body, headers=as_(SEARCH_MGR)).status_code == 409
    back = {"done": 1, "total": 3, "forecast_end": "2026-12-11", "reason": "ON_PLAN", "lifecycle": "PROPOSED"}
    assert client.post("/api/deliverables/CMT-0016/checkins", json=back, headers=as_(SEARCH_MGR)).status_code == 409


def test_resource_change_preview_uses_ramp_up_not_seniority(client):
    body = {"away_person_id": "RS-0021", "cover_person_id": "RS-0019", "cover_familiarity": "NEW_TO_PROJECT",
            "from": "2026-11-23", "to": "2026-12-04"}
    new = client.post("/api/deliverables/CMT-0016/resource-change/preview", json=body, headers=as_(SEARCH_MGR)).json()
    body["cover_familiarity"] = "FAMILIAR"
    fam = client.post("/api/deliverables/CMT-0016/resource-change/preview", json=body, headers=as_(SEARCH_MGR)).json()
    assert new["proposal"] and fam["proposal"]
    assert new["extra_working_days"] == 3 and new["suggested"] == "2026-12-02"   # 50 %, then 75 % in week two
    assert fam["extra_working_days"] == 0              # a familiar cover at the same hours costs no time (D04)
    assert fam["suggested"] == fam["current_forecast"]


def test_a_curve_set_for_one_change_is_used_shown_and_stored(client, session):
    """Q11 (Aneesh, 28 Sep 2026; D04, D12): a manager may set the ramp-up curve for
    one resource change. The suggestion uses it and says so, the default is kept
    beside it, the check-in stores it, and the program-wide default is unchanged."""
    url = "/api/deliverables/CMT-0016/resource-change/preview"
    body = {"away_person_id": "RS-0021", "cover_person_id": "RS-0019", "cover_familiarity": "NEW_TO_PROJECT",
            "from": "2026-11-23", "to": "2026-12-04"}
    default = client.post(url, json=body, headers=as_(SEARCH_MGR)).json()
    slower = client.post(url, json={**body, "ramp_curve": [0.25, 0.5, 0.75, 1.0]}, headers=as_(SEARCH_MGR)).json()
    assert default["inputs"]["curve_source"] == "ASSUMPTION" and default["inputs"]["curve"] == [0.5, 0.75, 0.9, 1.0]
    assert slower["inputs"]["curve_source"] == "CHANGE" and slower["inputs"]["curve"] == [0.25, 0.5, 0.75, 1.0]
    assert slower["inputs"]["default_curve"] == [0.5, 0.75, 0.9, 1.0]
    assert slower["extra_working_days"] > default["extra_working_days"]
    assert "25, 50, 75, 100 % by week, set for this change" in slower["explanation"]
    # The same rule as the program-wide default: shares between 0 and 1, rising, ending at 1.
    for bad in ([0.5, 0.4, 1.0], [0.5, 0.9], [], [0, 1.0], [1.5], "fast"):
        assert client.post(url, json={**body, "ramp_curve": bad}, headers=as_(SEARCH_MGR)).status_code == 422
    checkin = {"done": 1, "total": 3, "forecast_end": slower["suggested"], "reason": "CAPACITY_LOST",
               "resource_change": {**body, "ramp_curve": [0.25, 0.5, 0.75, 1.0]}}
    r = client.post("/api/deliverables/CMT-0016/checkins", json=checkin, headers=as_(SEARCH_MGR))
    assert r.status_code == 200, r.text
    assert session.get(m.ProgressUpdate, r.json()["update_id"]).resource_change["ramp_curve"] == [0.25, 0.5, 0.75, 1.0]
    again = client.post(url, json=body, headers=as_(SEARCH_MGR)).json()
    assert again["inputs"]["curve_source"] == "ASSUMPTION" and again["inputs"]["curve"] == [0.5, 0.75, 0.9, 1.0]


def test_blank_familiarity_is_familiar_and_a_swap_can_carry_its_own_curve(client):
    """D04: with no familiarity given, the default-familiarity assumption (ASM-A06,
    familiar) applies, in scenarios as in check-ins. Q11: a swap may carry a curve
    for that scenario only, stored with its change."""
    base = {"target_type": "staffing", "target_id": "ALC-0035", "field": "swap"}
    url = "/api/projects/LI-0001/scenarios/preview"
    blank = client.post(url, json={"changes": [{**base, "value": {"person_id": "RS-0019", "from": "2026-11-23"}}]},
                        headers=as_(PM)).json()
    exp = blank["schedule"]["explanations"][0]
    assert exp["inputs"]["cover_familiarity_used"] == "FAMILIAR" and "familiar with the project" in exp["explanation"]
    new = {"person_id": "RS-0019", "from": "2026-11-23", "familiarity": "NEW_TO_PROJECT", "ramp_curve": [0.25, 0.5, 1.0]}
    s = client.post("/api/projects/LI-0001/scenarios", json={"changes": [{**base, "value": new}]}, headers=as_(PM)).json()
    exp = s["result"]["schedule"]["explanations"][0]
    assert exp["inputs"]["curve_source"] == "CHANGE" and exp["inputs"]["curve"] == [0.25, 0.5, 1.0]
    assert s["changes"][0]["value"]["ramp_curve"] == [0.25, 0.5, 1.0]
    bad = {**new, "ramp_curve": [0.9, 0.5, 1.0]}
    assert client.post(url, json={"changes": [{**base, "value": bad}]}, headers=as_(PM)).status_code == 422


# -- scenarios ------------------------------------------------------------------------------
def _slip(client, user, day="2027-02-05"):
    return client.post("/api/projects/PRJ-0002/scenarios",
                       json={"question": "What if facets slip?", "changes": [{"target_type": "deliverable",
                             "target_id": "DLV-0004", "field": "forecast_end", "value": day}]}, headers=as_(user))


def test_scenario_ids_are_unique_for_the_same_date(client):
    a = _slip(client, PM).json()["scenario_id"]
    b = client.post("/api/projects/PRJ-0002/scenarios", json={"changes": [
        {"target_type": "deliverable", "target_id": "DLV-0004", "field": "forecast_end", "value": "2027-02-05"},
        {"target_type": "staffing", "target_id": "TM-06", "field": "add",
         "value": {"person_id": "RS-0021", "hours_per_week": 5, "from": "2027-02-08", "to": "2027-02-12"}}]},
        headers=as_(PM)).json()["scenario_id"]
    assert a != b


def test_team_manager_preview_is_redacted(client):
    r = client.post("/api/projects/PRJ-0002/scenarios/preview", json={"changes": [
        {"target_type": "deliverable", "target_id": "DLV-0004", "field": "forecast_end", "value": "2027-03-05"}]},
        headers=as_(SEARCH_MGR)).json()
    assert "cost" not in r and "hard_stop" not in r and r["target"]["late"] is True


def test_apply_writes_forecasts_notifies_and_is_not_repeated(client, session):
    s = _slip(client, PM).json()
    r = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(PM))
    assert r.status_code == 200, r.text
    moved = r.json()["moved"]
    assert "DLV-0004" in moved and "DLV-0008" in moved and "DLV-0006" not in moved
    n_before = session.scalar(select(func.count()).select_from(m.Notification))
    again = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(PM))
    assert again.status_code == 409
    assert session.scalar(select(func.count()).select_from(m.Notification)) == n_before


def test_stale_scenario_is_refused(client):
    s = _slip(client, PM).json()
    body = {"done": 0, "total": 1, "forecast_end": "2027-01-22", "reason": "ESTIMATE_REVISED"}
    assert client.post("/api/deliverables/DLV-0004/checkins", json=body, headers=as_(SEARCH_MGR)).status_code == 200
    r = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(PM))
    assert r.status_code == 409 and "recompute" in r.json()["detail"]


def test_only_the_pm_applies_and_past_the_hard_stop_needs_a_reason(client):
    s = _slip(client, PM, "2027-03-26").json()
    assert client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(SEARCH_MGR)).status_code == 403
    r = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(PM))
    assert r.status_code == 409 and "internal limit" in r.json()["detail"]
    ok = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={"confirmation_reason": "Leadership accepts a July release"},
                     headers=as_(PM))
    assert ok.status_code == 200


def test_extra_cost_needs_leadership_first(client):
    s = client.post("/api/projects/PRJ-0002/scenarios", json={"question": "Add a senior to facets", "changes": [
        {"target_type": "staffing", "target_id": "TM-06", "field": "add",
         "value": {"person_id": "RS-0021", "hours_per_week": 10, "from": "2027-01-18", "to": "2027-01-22"}}]},
        headers=as_(SEARCH_MGR)).json()
    assert s["budget_approval"]["outcome"] == "PENDING" and "amount" not in s["budget_approval"]
    r = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(PM))
    assert r.status_code == 409 and "leadership" in r.json()["detail"]
    lead_feed = client.get("/api/notifications", headers=as_(LEADER)).json()
    assert lead_feed and lead_feed[0]["kind"] == "decision"
    client.post(f"/api/decisions/{s['budget_approval']['approval_id']}", json={"outcome": "APPROVED"}, headers=as_(LEADER))
    r = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(PM))
    assert r.status_code == 409 and "revised plan" in r.json()["detail"]    # the staffing still needs Search's plan


def test_new_dependency_cycle_is_rejected(client):
    r = client.post("/api/projects/PRJ-0002/scenarios/preview", json={"changes": [
        {"target_type": "dependency", "field": "add", "value": {"upstream_id": "DLV-0010", "downstream_id": "DLV-0001"}}]},
        headers=as_(PM))
    assert r.status_code == 422


def test_budget_change_is_privileged(client):
    body = {"changes": [{"target_type": "project", "target_id": "PRJ-0002", "field": "approved_budget", "value": 13000000}]}
    assert client.post("/api/projects/PRJ-0002/scenarios", json=body, headers=as_(SEARCH_MGR)).status_code == 403
    r = client.post("/api/projects/PRJ-0002/scenarios/preview", json=body, headers=as_(PM)).json()
    assert r["cost"]["after"]["approved_budget"] == 130000 and r["needs"]["leadership_approval"]


# -- contracts and notifications -----------------------------------------------------------
def test_contract_change_waits_for_the_receiver_and_keeps_history(client):
    r = client.post("/api/handoffs/HO-B01/agree", headers=as_(EXP_MGR))
    assert r.status_code == 409                          # v1 was replaced by v2
    r = client.post("/api/handoffs/HO-B02/agree", headers=as_(SEARCH_MGR))
    assert r.status_code == 403                          # only the receiving team's manager agrees
    assert client.post("/api/handoffs/HO-B02/agree", headers=as_(EXP_MGR)).json()["state"] == "AGREED"
    ws = client.get("/api/workspace", headers=as_(PM)).json()["project_data"]["PRJ-0002"]
    states = {h["id"]: h["state"] for h in ws["handoffs"]}
    assert states == {"HO-B01": "CHANGED", "HO-B02": "AGREED"}


def test_new_terms_notify_both_owner_managers_and_the_pm(client):
    r = client.post("/api/dependencies/DEP-B07/contract", json={"terms": "Service returns counts per facet value"},
                    headers=as_(EXP_MGR))
    assert r.status_code == 200
    for user in (PM, QA_MGR):
        assert client.get("/api/notifications", headers=as_(user)).json()[0]["kind"] == "handoff"


def test_dispute_reaches_the_pm_and_changes_nothing_else(client):
    feed = client.get("/api/notifications", headers=as_(EXP_MGR)).json()
    nid = feed[0]["id"]
    r = client.post(f"/api/notifications/{nid}/respond", json={"state": "DISPUTED", "note": "Not agreed with us"},
                    headers=as_(EXP_MGR))
    assert r.status_code == 200 and r.json()["ack_state"] == "DISPUTED"
    assert client.get("/api/notifications", headers=as_(PM)).json()[0]["kind"] == "dispute"


def test_leadership_cannot_acknowledge(client):
    feed = client.get("/api/notifications", headers=as_("USR-030")).json()
    r = client.post(f"/api/notifications/{feed[0]['id']}/respond", json={"state": "ACKNOWLEDGED"}, headers=as_("USR-030"))
    assert r.status_code == 403


# -- structured entry -------------------------------------------------------------------------
def test_intake_team_person_availability_and_project(client):
    t = client.post("/api/teams", json={"name": "Analytics Engineering", "manager_person_id": "USR-011"}, headers=as_(PM))
    assert t.status_code == 200
    tid = t.json()["team_id"]
    assert client.post(f"/api/teams/{tid}/people", json={"name": "Test Person", "level": "MID"}, headers=as_(SEARCH_MGR)).status_code == 403
    p = client.post(f"/api/teams/{tid}/people", json={"name": "Test Person", "title": "Engineer", "level": "MID",
                                                      "weekly_hours": 30}, headers=as_(CATEGORY_MGR))
    assert p.status_code == 200
    pid = p.json()["person_id"]
    av = {"from_date": "2026-11-23", "to_date": "2026-11-27", "fraction": 0, "reason": "PTO"}
    assert client.post(f"/api/people/{pid}/availability", json=av, headers=as_(CATEGORY_MGR)).status_code == 200
    assert client.post(f"/api/people/{pid}/availability", json=av, headers=as_(CATEGORY_MGR)).status_code == 409
    proj = {"name": "Pilot", "start": "2026-12-21", "target": "2027-02-12", "team_ids": [tid, "TM-08"],
            "phases": [{"key": "p1", "name": "Build", "start": "2026-12-21", "end": "2027-02-12"}],
            "milestones": [{"key": "g", "name": "Ready", "phase": "p1", "date": "2027-02-12", "signer_team_ids": ["TM-08"]}],
            "deliverables": [{"key": "a", "name": "Build it", "owner_team_id": tid, "phase": "p1", "start": "2026-12-21",
                              "end": "2027-01-22", "feeds": ["g"]},
                             {"key": "b", "name": "Test it", "owner_team_id": "TM-08", "phase": "p1", "start": "2027-01-25",
                              "end": "2027-02-12", "feeds": ["g"]}],
            "dependencies": [{"upstream": "a", "downstream": "b"}]}
    r = client.post("/api/projects", json=proj, headers=as_(PM))
    assert r.status_code == 200, r.text
    assert len(r.json()["plans"]) == 2
    assert client.post("/api/projects", json=proj, headers=as_(SEARCH_MGR)).status_code == 403


def test_swap_asks_only_the_staffed_team_for_a_revised_plan_and_explains_the_ramp_up(client):
    """Xenia Popov's refresh hours (ALC-B07) staff the service change B-05 (ASG-B06, 20 Nov
    2026); swapping in Bruno Almeida, new to the project, slows B-05 by the ramp-up only
    (D04) and the refresh's slack absorbs it."""
    body = {"changes": [{"target_type": "staffing", "target_id": "ALC-B07", "field": "swap",
                         "value": {"person_id": "RS-0028", "familiarity": "NEW_TO_PROJECT", "from": "2026-12-07"}}]}
    r = client.post("/api/projects/PRJ-0002/scenarios/preview", json=body, headers=as_(PM)).json()
    assert r["needs"]["revised_plans"] == ["TM-12"]
    expl = {e["deliverable_id"]: e["explanation"] for e in r["schedule"]["explanations"]}
    assert "new to this project" in expl["DLV-0005"]
    assert r["schedule"]["launch_after"] == r["schedule"]["launch_before"] == "2027-02-26"
    assert r["cost"]["added"] < 0                        # a mid replaces a senior: cheaper, and no speed multiplier (D04)


def test_a_swap_of_hours_named_on_no_deliverable_explains_no_date_effect(client):
    """Hours that staff no assigned work (here a week added for Yusuf Kaya) cannot move a
    date when someone else takes them; the preview says so instead of guessing."""
    add = client.post("/api/plans/RP-B04/allocations", headers=as_(EXP_MGR), json={
        "person_id": "RS-0025", "hours_per_week": 20, "from_date": "2026-12-07", "to_date": "2026-12-11"})
    assert add.status_code == 200, add.text
    body = {"changes": [{"target_type": "staffing", "target_id": add.json()["allocation_id"], "field": "swap",
                         "value": {"person_id": "RS-0027", "familiarity": "FAMILIAR", "from": "2026-12-07"}}]}
    r = client.post("/api/projects/PRJ-0002/scenarios/preview", json=body, headers=as_(PM)).json()
    assert r["schedule"]["notes"] and "not named on any deliverable" in r["schedule"]["notes"][0]


def test_scenario_decision_reaches_the_requester_only(client):
    s = _slip(client, SEARCH_MGR).json()
    client.post(f"/api/scenarios/{s['scenario_id']}/decide", json={"outcome": "REJECTED", "note": "Keep the date"},
                headers=as_(PM))
    mine = client.get("/api/notifications", headers=as_(SEARCH_MGR)).json()
    assert mine[0]["kind"] == "scenario_decided" and mine[0]["audience"] == "REQUESTER"
    pm_feed = client.get("/api/notifications", headers=as_("USR-032")).json()
    assert not any(n["kind"] == "scenario_decided" for n in pm_feed)


def test_new_project_gates_are_signed_as_on_the_launch(client):
    """Q9 (Aneesh, 28 Sep 2026): the canvas sends the readiness gate with the
    creating program manager as signer, and the go-live gate with that program
    manager plus the QA and Security managers, mirroring the launch's G1 and G5."""
    pm_person = next(p["person_id"] for p in client.get("/api/personas").json() if p["user_id"] == PM)
    proj = {"name": "Signer check", "start": "2027-02-22", "target": "2027-04-16", "team_ids": ["TM-06", "TM-08", "TM-10"],
            "phases": [{"key": "p1", "name": "Build", "start": "2027-02-22", "end": "2027-04-16"}],
            "milestones": [{"key": "NEW-READY", "name": "Team readiness", "phase": "p1", "date": "2027-03-05",
                            "signer_person_ids": [pm_person]},
                           {"key": "NEW-LIVE", "name": "Go-live authorization", "phase": "p1", "date": "2027-04-16",
                            "signer_team_ids": ["TM-08", "TM-10"], "signer_person_ids": [pm_person]}],
            "deliverables": [{"key": "a", "name": "Build it", "owner_team_id": "TM-06", "phase": "p1", "start": "2027-02-22",
                              "end": "2027-04-02", "feeds": ["NEW-LIVE"]}],
            "dependencies": []}
    r = client.post("/api/projects", json=proj, headers=as_(PM))
    assert r.status_code == 200, r.text
    pid = r.json()["project_id"]
    w = client.get("/api/workspace", headers=as_(PM)).json()
    users = {u["person_id"]: u["id"] for u in w["history"]["users"] if u.get("person_id")}
    signers = {ms["name"]: sorted(users[s["person_id"]] for s in ms["signers"]) for ms in w["project_data"][pid]["milestones"]}
    assert signers["Team readiness"] == [PM]
    assert signers["Go-live authorization"] == sorted([PM, QA_MGR, SEC_MGR])


def test_project_structure_with_an_unknown_key_is_a_clear_422(client):
    proj = {"name": "Broken", "start": "2026-12-21", "target": "2027-02-12", "team_ids": ["TM-08"],
            "phases": [{"key": "p1", "name": "Build", "start": "2026-12-21", "end": "2027-02-12"}],
            "deliverables": [{"key": "a", "name": "Test it", "owner_team_id": "TM-08", "phase": "nope",
                              "start": "2027-01-25", "end": "2027-02-12"}]}
    r = client.post("/api/projects", json=proj, headers=as_(PM))
    assert r.status_code == 422 and "Unknown phase" in r.json()["detail"]


def test_offer_reaches_the_program_manager_only_from_the_persons_manager(client):
    body = {"kind": "hours", "from_date": "2026-12-07", "to_date": "2026-12-11"}
    assert client.post("/api/people/RS-0023/offer", json=body, headers=as_(SEARCH_MGR)).status_code == 403
    r = client.post("/api/people/RS-0023/offer", json=body, headers=as_(EXP_MGR))
    assert r.status_code == 200 and r.json()["notified"] >= 1
    top = client.get("/api/notifications", headers=as_(PM)).json()[0]
    assert "offered 20h" in top["title"]


def test_contract_reminder_goes_to_the_receiver_and_the_pm(client):
    assert client.post("/api/handoffs/HO-B02/remind", headers=as_(EXP_MGR)).status_code == 403
    r = client.post("/api/handoffs/HO-B02/remind", headers=as_(SEARCH_MGR))
    assert r.status_code == 200
    assert client.get("/api/notifications", headers=as_(EXP_MGR)).json()[0]["kind"] == "handoff"


def test_workspace_capacity_block_matches_the_service(client):
    w = client.get("/api/workspace", headers=as_(PM)).json()
    cap = w["capacity"]
    i = (dt.date(2026, 11, 30) - dt.date.fromisoformat(cap["from"])).days     # a week without a holiday (AM-35)
    will = cap["people"]["RS-0023"]
    assert sum(will["dem"][i:i + 5]) == 40 and sum(will["cap"][i:i + 5]) == 40
    assert sum(will["proj"]["PRJ-0002"][i:i + 5]) == 20


def test_apply_moves_only_what_the_scenario_moves(client):
    """On the launch, several deliverables already differ from their stored forecast
    (the C-05 slip, the Reliability Friday ends); applying a slip on C-05 must write
    the source and its reviewed downstream deliverables only."""
    body = {"changes": [{"target_type": "deliverable", "target_id": "CMT-0005", "field": "forecast_end", "value": "2026-12-02"}]}
    preview = client.post("/api/projects/LI-0001/scenarios/preview", json=body, headers=as_(PM)).json()
    expected = {"CMT-0005"} | {a["id"] for a in preview["schedule"]["affected"]}
    s = client.post("/api/projects/LI-0001/scenarios", json=body, headers=as_(PM)).json()
    out = client.post(f"/api/scenarios/{s['scenario_id']}/apply", json={}, headers=as_(PM)).json()
    assert set(out["moved"]) == expected
    assert "CMT-0029" not in out["moved"]


def test_overload_options_count_the_hours_being_typed(client):
    """h34 (R6): before saving, the options use the same overrun as the form's check,
    and name people of the team with room over the same dates (W5 12:11)."""
    q = {"person_id": "RS-0003", "hours_per_week": 20, "from_date": "2027-01-04", "to_date": "2027-01-29"}
    chk = client.post("/api/allocations/check", json=q, headers=as_(CATEGORY_MGR)).json()
    s = client.get("/api/suggestions/overload?person_id=RS-0003&from=2027-01-04&to=2027-01-29&add_hours_per_week=20",
                   headers=as_(CATEGORY_MGR)).json()
    assert chk["after"]["over_capacity"] and s["over_by_hours"] == chk["after"]["over_by_hours"]
    movers = [o for o in s["options"] if o["kind"] == "move_to_person"]
    assert movers and all(o["inputs"]["free_hours"] >= s["over_by_hours"] for o in movers)
    assert client.get("/api/suggestions/overload?person_id=RS-0003&from=2027-01-04&to=2027-01-29",
                      headers=as_(CATEGORY_MGR)).json()["over_by_hours"] < s["over_by_hours"]

