#!/usr/bin/env python3
"""
export-project-b.py (7 Oct 2026)

Exports the backend's second synthetic project, "Search refresh" (PRJ-0002,
backend/seeds/project_b.json), into src/data/project_b.json so the offline
design build (VITE_RIPPLE_API=off) shows the same two projects as the
connected app. The demo then has a large project (the launch, 14 teams,
41 people) and a small one (8 teams, 11 allocations).

The file is the service's own workspace output for that project, taken
through the same mapping the connected app applies (src/api/adapter.js):
team ids become the app's short team ids ("search", "qa"), and a gate's
state follows its sign-offs. Nothing is written by hand, so the offline and
connected views of the project cannot drift apart. All data is synthetic.

Usage (from ripple-ui/, with the backend's Python environment):
    ../backend/.venv/bin/python tools/export-project-b.py
It reads the local database (`python -m app.cli reset` in backend/ first)
and writes src/data/project_b.json. The output is deterministic.
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
UI = HERE.parent
sys.path.insert(0, str(UI.parent / "backend"))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

PROJECT = "PRJ-0002"
ACTOR = "USR-001"  # the program manager, who sees cost (D06)


# Invariant I-13: status is computed live from the data and never stored.
# The service adds its computed health to its output; the offline file must
# not carry it (tests/allocations.test.mjs scans src/data for these keys), so
# the app computes it again with RippleLogic, as it does for the launch.
COMPUTED = {"status", "health", "rag", "on_track"}


def strip_computed(o):
    if isinstance(o, list):
        return [strip_computed(x) for x in o]
    if isinstance(o, dict):
        return {k: strip_computed(v) for k, v in o.items() if k not in COMPUTED}
    return o


def main() -> None:
    ws = TestClient(app).get("/api/workspace", headers={"X-Ripple-Actor": ACTOR}).json()
    slug_of = {t["id"]: t["slug"] for t in ws["teams"]}
    slug = lambda tid: slug_of.get(tid, tid)  # noqa: E731
    pr = next(p for p in ws["projects"] if p["id"] == PROJECT)
    d = ws["project_data"][PROJECT]
    users = {u["id"]: u for u in ws["history"].get("users", [])}

    project = {
        "id": pr["id"],
        "name": pr.get("short_name") or pr["name"],
        "fullName": pr["name"],
        "subtitle": pr.get("subtitle") or "",
        "kind": pr.get("kind"),
        # The first sentence only: the seed's second sentence is commentary
        # about the demo ("Eight synthetic teams; shares people with …"),
        # not a description of the project.
        "description": (pr.get("description") or "").split(". ")[0].rstrip(".") + "." if pr.get("description") else "",
        "owner": users.get(pr.get("created_by"), {}).get("name", ""),
        "start": pr["start"],
        "target": pr["target"],
        "teamIds": [slug(t) for t in pr["team_ids"]],
        "isBaseline": False,
        "isSample": True,
        "state": pr.get("state"),
        "approvedBudget": pr.get("approved_budget"),
        "data": {
            "meta": {"snapshot_at": ws["meta"]["as_of"] + "T18:00:00Z", "synthetic": True, "project_id": PROJECT},
            "reference": {"readiness_domains": []},
            "phases": d["phases"],
            # As adapter.js: a gate counts as passed when its sign-offs roll up
            # to PASSED (D08); the recorded state is kept beside it.
            "milestones": [
                {
                    **ms,
                    "recorded_state": ms["state"],
                    "state": ("PASSED" if ms.get("outcome") == "PASSED" else "OPEN" if ms["state"] == "PASSED" else ms["state"])
                    if ms["kind"] == "GATE"
                    else ms["state"],
                }
                for ms in d["milestones"]
            ],
            "commitments": [
                {**c, "source_team_id": c["owner_team_id"], "owner_team_id": slug(c["owner_team_id"])}
                for c in d["commitments"]
            ],
            "dependencies": d["dependencies"],
            "handoffs": d["handoffs"],
            "approvals": d["approvals"],
            "impediments": d["impediments"],
            "constraints": d["constraints"],
            "readiness_requirements": d["readiness_requirements"],
            "cost": d.get("cost"),
        },
    }
    allocations = [
        {
            "allocation_id": a["allocation_id"],
            "person_id": a["person_id"],
            "project_id": a["project_id"],
            "team_id": slug(a["team_id"]),
            "hours_per_week": a["hours_per_week"],
            "from": a["from"],
            "to": a["to"],
            "source": a["source"],
        }
        for a in ws["allocations"]
        if a.get("project_id") == PROJECT and a.get("person_id")
    ]
    out = {
        "meta": {
            "source": "backend/seeds/project_b.json through GET /api/workspace",
            "generated_by": "ripple-ui/tools/export-project-b.py",
            "synthetic": True,
        },
        "project": strip_computed(project),
        "allocations": sorted(allocations, key=lambda a: a["allocation_id"]),
    }
    path = UI / "src" / "data" / "project_b.json"
    path.write_text(json.dumps(out, indent=1, ensure_ascii=False, sort_keys=True) + "\n")
    print(f"wrote {path.relative_to(UI)}: {len(project['data']['commitments'])} deliverables, "
          f"{len(allocations)} allocations, {len({a['person_id'] for a in allocations})} people")


if __name__ == "__main__":
    main()
