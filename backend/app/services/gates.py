"""
Gate sign-offs and handoff agreement (golden rule D08).

What D08 says, approved 28 Sep 2026:
- The signers of a gate are the explicit GATE_APPROVER assignments scoped to it
  (including QA and Security on G3A, G3B, G4 and G5). Nothing is inferred from a
  role name, and no gate without configured signers passes by default.
- Conservative roll-up: every required signer approved. A QUALIFIED or WAIVED
  outcome counts only where the gate's policy allows it and a rationale is given;
  otherwise the gate "needs decision". A REJECTED approval prevents passing.
  A gate still waiting on signatures is PENDING (nothing is wrong yet).

Outcomes: NOT_CONFIGURED (no signers), PENDING (waiting on signers), NEEDS_DECISION
(a qualified or waived sign-off the policy does not allow), REJECTED, PASSED.
- Decisions are appended; a correction supersedes, never erases.
- Handoff agreement is per version: a new terms version waits for the receiver's
  agreement; the old version's agreement stays in history.
"""
from __future__ import annotations

from .data import Data

APPROVING = {"APPROVED"}


def signer_outcomes(data: Data, milestone_id: str) -> list[dict]:
    on = data.as_of
    required = [r for r in data.roles if r.role == "GATE_APPROVER" and r.milestone_id == milestone_id
                and r.from_date <= on and (r.to_date is None or r.to_date >= on)]
    corrected = {a.corrects_approval_id for a in data.approvals if a.corrects_approval_id}
    rows = []
    for r in sorted(required, key=lambda r: r.role_assignment_id):
        decisions = sorted([a for a in data.approvals if a.kind == "GATE_OUTCOME" and a.target_type == "MILESTONE"
                            and a.target_id == milestone_id and a.approver_role_assignment_id == r.role_assignment_id
                            and a.approval_id not in corrected], key=lambda a: (a.decided_at, a.approval_id))
        last = decisions[-1] if decisions else None
        p = data.persons.get(r.person_id)
        rows.append({"role_assignment_id": r.role_assignment_id, "person_id": r.person_id,
                     "name": p.name if p else r.person_id, "title": p.title if p else None,
                     "team_id": p.team_id if p else None,
                     "outcome": last.outcome if last else "PENDING",
                     "decided_at": last.decided_at.isoformat() if last else None,
                     "rationale": last.rationale if last else None,
                     "approval_id": last.approval_id if last else None})
    return rows


def gate_outcome(data: Data, milestone_id: str) -> dict:
    ms = data.milestones[milestone_id]
    if ms.kind != "GATE":
        return {"milestone_id": milestone_id, "outcome": "EVENT", "signers": [], "computed": True}
    rows = signer_outcomes(data, milestone_id)
    policy = data.gate_policies.get(milestone_id)
    allowed = set(APPROVING)
    if policy and policy.allow_qualified:
        allowed.add("QUALIFIED")
    if policy and policy.allow_waived:
        allowed.add("WAIVED")
    if not rows:
        outcome, reason = "NOT_CONFIGURED", "No required sign-offs are configured for this gate"
    elif any(r["outcome"] == "REJECTED" for r in rows):
        outcome, reason = "REJECTED", "A required signer rejected the gate"
    elif all(r["outcome"] in allowed and (r["outcome"] in APPROVING or r["rationale"]) for r in rows):
        outcome, reason = "PASSED", "Every required signer approved" + (" (a qualified outcome allowed by this gate's policy)" if any(r["outcome"] != "APPROVED" for r in rows) else "")
    else:
        waiting = [r["name"] for r in rows if r["outcome"] == "PENDING"]
        unallowed = [r["name"] for r in rows if r["outcome"] in ("QUALIFIED", "WAIVED")
                     and (r["outcome"] not in allowed or not r["rationale"])]
        outcome = "NEEDS_DECISION" if unallowed else "PENDING"
        reason = "; ".join(filter(None, [f"Waiting on {', '.join(waiting)}" if waiting else "",
                                          f"Qualified or waived without a policy allowing it: {', '.join(unallowed)}" if unallowed else ""]))
    return {"milestone_id": milestone_id, "outcome": outcome, "reason": reason, "signers": rows,
            "total": len(rows), "signed": sum(r["outcome"] == "APPROVED" for r in rows),
            "qualified": sum(r["outcome"] == "QUALIFIED" for r in rows),
            "pending": sum(r["outcome"] == "PENDING" for r in rows), "computed": True}


def handoff_flags(data: Data) -> dict[str, bool]:
    """contract_changed_unagreed, computed per handoff: a later version exists that the
    receiver has not agreed, while an earlier version had been agreed and then changed."""
    by_dep: dict[str, list] = {}
    for h in data.handoffs:
        by_dep.setdefault(h.dependency_id, []).append(h)
    flags = {}
    for dep, versions in by_dep.items():
        versions.sort(key=lambda h: h.version_no)
        latest = versions[-1]
        changed_before = any(v.state == "CHANGED" for v in versions[:-1])
        unagreed = latest.state == "PROPOSED" and changed_before
        for v in versions:
            flags[v.handoff_id] = unagreed and v.handoff_id in (latest.handoff_id, *(x.handoff_id for x in versions if x.state == "CHANGED"))
    return flags
