// derive-history.mjs — join the PKG-0002 history collections onto the frontend bundle.
//
// WHY: the frontend reads a flattened PKG-0001 bundle (src/data/ripple.bundle.json)
// that carries one snapshot and no history. The data foundation's PKG-0002
// package (rippledatafoundationrepo_v2, 11 Sep 2026) adds the collections the
// wireframe proposals P8, P11 and P20 need and that PKG-0001 never had:
//
//   status_history     every state change with who, when and why (458 rows)
//   progress_updates   the check-in trail per commitment (36 rows)
//   role_assignments   which user holds which role, including the GATE_APPROVER
//                      required to sign each gate (30 rows)
//   users              the fifteen role-holder accounts (display names only)
//   approvals          as in PKG-0001, plus the approver's role assignment,
//                      which PKG-0001 dropped
//
// Verified on 17 Sep 2026 (docs/ui-review/23_…): every commitment, milestone,
// dependency, approval, impediment, resource, availability period and consumer
// acknowledgement in PKG-0002 carries the same id, dates and states as the
// frontend bundle. Only two things differ: PKG-0002 removed eight intra-team
// handoffs (AM-24) and renamed the launch from "Family F on Channel W" to the
// Ferrogrip line on the web storefront. So the history can be joined onto the
// existing bundle by id without touching anything the app already renders.
//
// HOW: run from ripple-ui with the path of the PKG-0002 repository:
//
//   node tools/derive-history.mjs /path/to/rippledatafoundationrepo_v2_PKG-0002_1
//
// Writes src/data/ripple.history.json. Field names are shortened to the
// bundle's style (state, kind, outcome …); the mapping is in each block below.
// All data is synthetic (package.data_origin = SYNTHETIC). Nothing here is a
// stored status: the app still computes status live (invariant I-13).
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
if (!root) {
  console.error("usage: node tools/derive-history.mjs <path to PKG-0002 repo>");
  process.exit(1);
}
const src = JSON.parse(
  fs.readFileSync(path.join(root, "data", "baseline_project.json"), "utf8"),
);
const r = src.records;
const pkg = src.package;

const out = {
  package: {
    package_id: pkg.package_id,
    parent_package_id: pkg.parent_package_id || null,
    schema_version: pkg.schema_version,
    data_origin: pkg.data_origin,
    synthetic: !!pkg.synthetic_flag,
    generated_at: pkg.generated_at,
    snapshot_at: pkg.snapshot_at,
    derived_at: new Date().toISOString().slice(0, 10),
    note:
      "History collections of PKG-0002 joined onto the PKG-0001 view by record id. Synthetic data; no sponsor approval implied.",
  },
  // users: user_id → id, display_name → name. The frontend keeps its own
  // synthetic person names per team (model.js, userName) and uses these
  // labels only as a fallback.
  users: r.users.map((u) => ({
    id: u.user_id,
    name: u.display_name,
    active: !!u.active_flag,
    is_author: !!u.is_author_account_flag,
  })),
  // role_assignments: role_code → role; effective_from/to → from/to.
  // GATE_APPROVER rows carry the milestone they must sign (milestone_id);
  // TEAM_MANAGER rows carry team_id.
  role_assignments: r.role_assignments.map((a) => ({
    id: a.role_assignment_id,
    user_id: a.user_id,
    role: a.role_code,
    team_id: a.team_id,
    milestone_id: a.milestone_id,
    launch_id: a.launch_id,
    from: a.effective_from,
    to: a.effective_to,
  })),
  // approvals: kind_code → kind, outcome_code → outcome, target_record_id →
  // target_id, approver_role_assignment_id → approver (a role_assignments id).
  approvals: r.approvals.map((a) => ({
    id: a.approval_id,
    target_type: a.target_entity_type,
    target_id: a.target_record_id,
    kind: a.kind_code,
    outcome: a.outcome_code,
    approver: a.approver_role_assignment_id,
    as_of: a.as_of,
    rationale: a.rationale,
    corrects: a.corrects_record_id,
  })),
  // status_history: target_entity_type → entity, target_record_id → record_id,
  // field_name → field, old_value/new_value → from/to, changed_by_user_id →
  // by, acting_role_assignment_id → by_role, changed_at → at,
  // source_type_code → source (ENTERED by a person, SYSTEM by a rule),
  // reason_note → note. Sorted oldest first.
  status_history: r.status_history
    .map((h) => ({
      id: h.status_history_id,
      entity: h.target_entity_type,
      record_id: h.target_record_id,
      field: h.field_name,
      from: h.old_value,
      to: h.new_value,
      by: h.changed_by_user_id,
      by_role: h.acting_role_assignment_id,
      at: h.changed_at,
      source: h.source_type_code,
      note: h.reason_note,
    }))
    .sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)),
  // consumers: commitment_consumers with their ids, so a status_history row on
  // COMMITMENT_CONSUMER.ack_state_code can be resolved to a team. consumer_team_id
  // → team_id, ack_state_code → ack.
  consumers: r.commitment_consumers.map((c) => ({
    id: c.commitment_consumer_id,
    commitment_id: c.commitment_id,
    team_id: c.consumer_team_id,
    ack: c.ack_state_code,
    updated_at: c.updated_at,
  })),
  // progress_updates: measure_done/total → done/total, measure_unit_code →
  // unit, forecast_completion_date → forecast, reason_code → reason,
  // reported_by_role_assignment_id → by_role. Sorted oldest first so the
  // last entry per commitment is the bundle's latest_update.
  progress_updates: r.progress_updates
    .map((u) => ({
      id: u.progress_update_id,
      commitment_id: u.commitment_id,
      as_of: u.as_of,
      done: u.measure_done,
      total: u.measure_total,
      unit: u.measure_unit_code,
      forecast: u.forecast_completion_date,
      reason: u.reason_code,
      narrative: u.narrative,
      by_role: u.reported_by_role_assignment_id,
      corrects: u.corrects_record_id,
    }))
    .sort((a, b) => a.as_of.localeCompare(b.as_of) || a.id.localeCompare(b.id)),
};

const dest = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
  "src",
  "data",
  "ripple.history.json",
);
fs.writeFileSync(dest, JSON.stringify(out, null, 1) + "\n");
console.log(
  `wrote ${path.relative(process.cwd(), dest)}: ` +
    Object.entries(out)
      .filter(([, v]) => Array.isArray(v))
      .map(([k, v]) => `${k} ${v.length}`)
      .join(", "),
);
