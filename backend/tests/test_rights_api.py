"""D06: rights enforced on the server; restricted values omitted, not hidden."""
import json

from conftest import (CATEGORY_MGR, EXP_MGR, LEADER, PM, PORTFOLIO, PROJECT_MGR, QA_MGR, SEARCH_MGR, SEC_MGR, as_)


def test_actor_header_is_required(client):
    assert client.get("/api/workspace").status_code == 401
    assert client.get("/api/workspace", headers=as_("RS-0001")).status_code == 403     # an engineer has no login


def test_team_manager_payload_omits_every_restricted_value(client):
    w = client.get("/api/workspace", headers=as_(SEARCH_MGR)).json()
    text = json.dumps(w)
    for word in ("HARD_STOP", "BUFFER_POLICY", "hourly_rate", '"amount"', '"cost"', "approved_budget", "2027-01-29"):
        assert word not in text, word


def test_privileged_roles_see_cost_and_constraints(client):
    for user in (PM, LEADER, PORTFOLIO):
        w = client.get("/api/workspace", headers=as_(user)).json()
        pd = w["project_data"]["LI-0001"]
        assert "cost" in pd and any(c["kind"] == "HARD_STOP" for c in pd["constraints"]), user


def test_cost_and_rates_endpoints_refuse_team_managers(client):
    assert client.get("/api/projects/PRJ-0002/cost", headers=as_(SEARCH_MGR)).status_code == 403
    assert client.get("/api/rates", headers=as_(SEARCH_MGR)).status_code == 403
    r = client.get("/api/projects/PRJ-0002/cost", headers=as_(PM))
    assert r.status_code == 200 and r.json()["approved_budget"] == 116000


def test_error_messages_do_not_leak_restricted_values(client):
    r = client.get("/api/projects/PRJ-0002/cost", headers=as_(SEARCH_MGR))
    assert "116" not in r.text and "2027-03-12" not in r.text


def test_unrelated_manager_cannot_edit_another_teams_check_in(client):
    body = {"done": 1, "total": 3, "forecast_end": "2026-12-11", "reason": "ON_PLAN"}
    r = client.post("/api/deliverables/CMT-0017/checkins", json=body, headers=as_(CATEGORY_MGR))
    assert r.status_code == 403


def test_manager_of_two_teams_edits_both(client):
    body = {"person_id": "RS-0021", "hours_per_week": 5, "from_date": "2027-01-18", "to_date": "2027-01-22"}
    assert client.post("/api/plans/RP-B03/allocations", json=body, headers=as_(SEARCH_MGR)).status_code == 200
    body = {"person_id": "RS-0022", "hours_per_week": 5, "from_date": "2026-12-28", "to_date": "2027-01-01"}
    assert client.post("/api/plans/RP-B02/allocations", json=body, headers=as_(SEARCH_MGR)).status_code == 200


def test_project_manager_enters_forecasts_on_their_project_only(client):
    body = {"done": 1, "total": 3, "forecast_end": "2026-12-11", "reason": "ON_PLAN"}
    assert client.post("/api/deliverables/CMT-0016/checkins", json=body, headers=as_(PROJECT_MGR)).status_code == 200
    body2 = {"done": 0, "total": 1, "forecast_end": "2027-01-15", "reason": "ON_PLAN"}
    assert client.post("/api/deliverables/DLV-0004/checkins", json=body2, headers=as_(PROJECT_MGR)).status_code == 403
    alloc = {"person_id": "RS-0021", "hours_per_week": 5, "from_date": "2027-01-18", "to_date": "2027-01-22"}
    assert client.post("/api/plans/RP-B03/allocations", json=alloc, headers=as_(PROJECT_MGR)).status_code == 403


def test_leadership_and_portfolio_are_read_only(client):
    body = {"done": 1, "total": 3, "forecast_end": "2026-12-11", "reason": "ON_PLAN"}
    for user in (LEADER, PORTFOLIO):
        assert client.post("/api/deliverables/CMT-0017/checkins", json=body, headers=as_(user)).status_code == 403
        assert client.post("/api/projects/PRJ-0002/plans", json={"team_id": "TM-05"}, headers=as_(user)).status_code == 403


def test_only_scoped_gate_approvers_sign(client):
    r = client.post("/api/milestones/MS-B-G3/signoffs", json={"outcome": "APPROVED"}, headers=as_(SEARCH_MGR))
    assert r.status_code == 403
    r = client.post("/api/milestones/MS-B-G3/signoffs", json={"outcome": "APPROVED"}, headers=as_(QA_MGR))
    assert r.status_code == 200 and r.json()["gate"]["outcome"] == "PENDING"
    r = client.post("/api/milestones/MS-B-G3/signoffs", json={"outcome": "APPROVED"}, headers=as_(SEC_MGR))
    assert r.json()["gate"]["outcome"] == "PASSED"


def test_portfolio_manager_cannot_approve_budgets(client):
    pm = client.post("/api/projects/LI-0001/budget-requests", json={"note": "Launch roll-up"}, headers=as_(PM)).json()
    r = client.post(f"/api/decisions/{pm['approval_id']}", json={"outcome": "APPROVED"}, headers=as_(PORTFOLIO))
    assert r.status_code == 403
    r = client.post(f"/api/decisions/{pm['approval_id']}", json={"outcome": "APPROVED"}, headers=as_(LEADER))
    assert r.status_code == 200
    cost = client.get("/api/projects/LI-0001/cost", headers=as_(PM)).json()
    assert cost["approved_budget"] == cost["forecast_total"] and cost["budget_outcome"] == "MET"


def test_reviewer_identity_is_not_a_persona(client):
    names = [p["user_id"] for p in client.get("/api/personas").json()]
    assert "USR-003" not in names and PM in names


def test_restricted_assumptions_and_budget_history_are_withheld(client):
    w = client.get("/api/workspace", headers=as_(SEARCH_MGR)).json()
    ids = {a["assumption_id"] for a in w["assumptions"]}
    assert not ids & {"ASM-0025", "ASM-0026", "ASM-A03"}
    assert "ASM-0024" in ids and "ASM-0037" in ids               # the target and the policy's existence are fine
    text = json.dumps(w)
    assert "11600000" not in text and "15 wd target" not in text
    ev = client.get("/api/projects/PRJ-0002/events", headers=as_(SEARCH_MGR)).json()
    assert not any(e.get("table") == "projects" and "11600000" in (e.get("to") or "") for e in ev)
    pm = client.get("/api/workspace", headers=as_(PM)).json()
    assert {"ASM-0025", "ASM-0026", "ASM-A03"} <= {a["assumption_id"] for a in pm["assumptions"]}


def test_program_manager_moves_a_stage_forward_from_the_board(client):
    """D06 exception (Aneesh, 2 Oct 2026): the program manager may move a deliverable's stage
    forward from the board as a stage-only check-in; any other check-in of theirs is refused,
    and the owning team is told of the move."""
    ws = client.get("/api/workspace", headers=as_(PM)).json()
    launch = next(p for p in ws["projects"] if p.get("is_baseline"))
    c = next(c for c in ws["project_data"][launch["id"]]["commitments"] if c["state"] == "ACCEPTED")
    u = c.get("latest_update") or {}
    stage_only = {"done": u.get("done"), "total": u.get("total"), "forecast_end": u.get("forecast") or c["planned_end"],
                  "reason": u.get("reason") or "ON_PLAN", "lifecycle": "IN_PROGRESS",
                  "based_on_update_id": u.get("update_id")}
    # Progress typed by the program manager is still the team's to enter.
    with_progress = dict(stage_only, done=1, total=3)
    assert client.post(f"/api/deliverables/{c['id']}/checkins", json=with_progress, headers=as_(PM)).status_code == 403
    r = client.post(f"/api/deliverables/{c['id']}/checkins", json=stage_only, headers=as_(PM))
    assert r.status_code == 200, r.text
    assert r.json()["lifecycle"] == "IN_PROGRESS" and r.json()["notified"] >= 1
    # Backwards is still refused, for the program manager as for the team.
    back = dict(stage_only, lifecycle="ACCEPTED", based_on_update_id=r.json()["update_id"])
    assert client.post(f"/api/deliverables/{c['id']}/checkins", json=back, headers=as_(PM)).status_code == 409
    # The owning team's manager was told.
    mgr = next(p for p in ws["personas"]
               if any(x["role"] == "TEAM_MANAGER" and x["team_id"] == c["owner_team_id"] and not x["to"] for x in p["roles"]))
    feed = client.get("/api/notifications", headers=as_(mgr["user_id"])).json()
    feed = feed if isinstance(feed, list) else feed.get("notifications", [])
    assert any(n.get("source_id") == r.json()["update_id"] for n in feed)
