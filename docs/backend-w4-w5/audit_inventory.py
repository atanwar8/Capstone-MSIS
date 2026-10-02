"""Read-only inventory of the current fixtures; does not migrate or repair data.

Run from any directory: python3 docs/backend-w4-w5/audit_inventory.py
The JSON printed to stdout is deterministic for the same source files.
This is a targeted migration inventory, not full database validation.
"""

import collections
import csv
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "ripple-ui/src/data"
GOLDEN = ROOT / "ripple-data-foundation-v0.2/data/golden"


def read(name):
    return json.loads((DATA / name).read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def counts(value):
    return dict(sorted(collections.Counter(value).items()))


b = read("ripple.bundle.json")
h = read("ripple.history.json")
a = read("assignments.json")
allocations = read("allocations.json")["rows"]
csv_rows = {}
for path in sorted(GOLDEN.glob("*.csv")):
    with path.open(newline="") as stream:
        csv_rows[path.stem] = list(csv.DictReader(stream))

collections_to_check = {
    **{f"bundle.{k}": (v, "id") for k, v in b.items() if isinstance(v, list) and v and "id" in v[0]},
    **{f"history.{k}": (v, "id") for k, v in h.items() if isinstance(v, list) and v and "id" in v[0]},
    "assignments": (a, "assignment_id"),
    "allocations": (allocations, "allocation_id"),
}
duplicates = {}
for name, (rows, key) in collections_to_check.items():
    repeated = [key_value for key_value, n in collections.Counter(r[key] for r in rows).items() if n > 1]
    if repeated:
        duplicates[name] = sorted(repeated)

ids = {k: {r["id"] for r in b[k]} for k in ("resources", "teams", "phases", "commitments", "milestones", "dependencies", "handoffs")}
ids["users"] = {r["id"] for r in h["users"]}
ids["roles"] = {r["id"] for r in h["role_assignments"]}
reference_findings = []


def check(rows, row_key, field, target):
    for row in rows:
        value = row.get(field)
        if value is not None and value not in ids[target]:
            reference_findings.append({"record": row[row_key], "field": field, "value": value, "target": target})


for rows, key, fields in [
    (b["resources"], "id", {"team_id": "teams"}),
    (b["commitments"], "id", {"owner_team_id": "teams", "phase_id": "phases"}),
    (b["dependencies"], "id", {"predecessor": "commitments", "successor": "commitments"}),
    (b["handoffs"], "id", {"dependency_id": "dependencies", "previous_version_id": "handoffs"}),
    (a, "assignment_id", {"resource_id": "resources", "commitment_id": "commitments"}),
    (allocations, "allocation_id", {"person_id": "resources", "team_id": "teams"}),
    (h["role_assignments"], "id", {"user_id": "users", "team_id": "teams", "milestone_id": "milestones"}),
    (h["progress_updates"], "id", {"commitment_id": "commitments", "by_role": "roles"}),
    (h["approvals"], "id", {"approver": "roles"}),
]:
    for field, target in fields.items():
        check(rows, key, field, target)

report = {
    "scope": "Tracked fixtures only; excludes browser localStorage, runtime projects and untracked user files. Targeted references only; not full schema validation.",
    "fixture_sha256": {p.name: digest(p) for p in sorted(DATA.glob("*.json"))},
    "bundle_counts": {k: len(v) for k, v in b.items() if isinstance(v, list)},
    "history_counts": {k: len(v) for k, v in h.items() if isinstance(v, list)},
    "golden_csv_counts": {k: len(v) for k, v in csv_rows.items()},
    "assignment_count": len(a),
    "allocation_count": len(allocations),
    "allocated_resource_count": len({r["person_id"] for r in allocations}),
    "capacity_unit_ids": [r["id"] for r in b["resources"] if r.get("is_unit")],
    "milestone_cardinality_exceptions": [{"deliverable_id": r["id"], "milestone_ids": r.get("feeds_milestones", [])} for r in b["commitments"] if len(r.get("feeds_milestones", [])) != 1],
    "commitment_states": counts(r["state"] for r in b["commitments"]),
    "approval_target_types": counts(r["target_type"] for r in h["approvals"]),
    "frontend_only_role_ids": sorted(ids["roles"] - {r["role_assignment_id"] for r in csv_rows["role_assignments"]}),
    "frontend_only_user_ids": sorted(ids["users"] - {r["user_id"] for r in csv_rows["users"]}),
    "buffer_visibility": {"frontend": [{"id": r["id"], "visibility": r["visibility"]} for r in b["constraints"] if r["kind"] == "BUFFER_POLICY"], "golden": [{"id": r["constraint_id"], "visibility": r["visibility_code"]} for r in csv_rows["constraints"] if r["kind_code"] == "BUFFER_POLICY" ]},
    "duplicate_ids_within_collection": duplicates,
    "unresolved_checked_references": reference_findings,
    "checked_reference_scope": "resource/team, deliverable/owner/phase, dependency endpoints, handoff dependency/version, assignment resource/deliverable, allocation resource/team, role user/team/gate, progress deliverable/role, approval role. Polymorphic targets, calendar semantics, cycles and overlaps are not checked here.",
}
print(json.dumps(report, indent=2, sort_keys=True))
