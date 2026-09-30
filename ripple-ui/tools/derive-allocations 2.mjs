#!/usr/bin/env node
/*
 * derive-allocations.mjs (ERD v2, step 1; 25 Sep 2026)
 *
 * Derives the person x project allocation record from the baseline package's
 * assignments, so that a person's hours against a project are one record
 * instead of a sum over deliverable-level assignments. The engineering-manager
 * sponsor, 18 Sep, 36:37: "It's an individual's hours allocation against the
 * project is all that we're modeling here, nothing more."
 *
 * Rule: for each resource and each calendar day, daily(d) is the sum of
 * effort_fraction over the assignments active on that day. Consecutive days
 * with the same daily(d) > 0 become one row with hours_per_week = daily * 40.
 * Availability and working days are not applied here: the app applies both
 * at read time (model.js resourceDay / allocationHours), exactly as it does
 * for assignments today, so hours_per_week / 5 on a day equals the old
 * effort_fraction * 8 on that day. tests/allocations.test.mjs checks that
 * equality on every resource and every day.
 *
 * Usage: node tools/derive-allocations.mjs   (writes src/data/allocations.json)
 * The output is deterministic: the same inputs give a byte-identical file.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..");
export const BASELINE_PROJECT_ID = "launch-f";
export const HOURS_PER_FTE_WEEK = 40;

const addDays = (d, n) => {
  const t = new Date(d + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

// Pure: rows from a list of resources and a list of assignments.
export function deriveAllocations(resources, assignments) {
  const rows = [];
  let n = 0;
  const byId = [...resources].sort((a, b) => a.id.localeCompare(b.id));
  for (const r of byId) {
    const mine = assignments
      .filter((a) => a.resource_id === r.id && !a.archived_at)
      .sort((a, b) => a.effective_from.localeCompare(b.effective_from) || a.assignment_id.localeCompare(b.assignment_id));
    if (!mine.length) continue;
    const first = mine.map((a) => a.effective_from).sort()[0];
    const last = mine.map((a) => a.effective_to).sort().at(-1);
    let run = null;
    const flush = () => {
      if (!run) return;
      n += 1;
      rows.push({
        allocation_id: "ALC-" + String(n).padStart(4, "0"),
        person_id: r.id,
        project_id: BASELINE_PROJECT_ID,
        team_id: r.team_id,
        hours_per_week: Number((run.fraction * HOURS_PER_FTE_WEEK).toFixed(4)),
        from: run.from,
        to: run.to,
        source: "DERIVED_FROM_ASSIGNMENTS",
        assignment_ids: run.ids,
      });
      run = null;
    };
    for (let d = first; d <= last; d = addDays(d, 1)) {
      const active = mine.filter((a) => a.effective_from <= d && a.effective_to >= d);
      const fraction = Number(active.reduce((s, a) => s + Number(a.effort_fraction), 0).toFixed(6));
      const ids = active.map((a) => a.assignment_id);
      const key = fraction > 0 ? fraction + "|" + ids.join(",") : "";
      if (run && run.key === key) {
        run.to = d;
        continue;
      }
      flush();
      if (key) run = { key, fraction, ids, from: d, to: d };
    }
    flush();
  }
  return rows;
}

export function derive() {
  const bundle = JSON.parse(readFileSync(join(ROOT, "src/data/ripple.bundle.json"), "utf8"));
  const assignments = JSON.parse(readFileSync(join(ROOT, "src/data/assignments.json"), "utf8"));
  const rows = deriveAllocations(bundle.resources, assignments);
  return {
    meta: {
      package_id: "PKG-0001",
      derived_from: "assignments.json",
      rule:
        "One row per person per project per run of days with the same total effort fraction; hours_per_week = fraction * 40; availability and working days applied at read time.",
      derived_on: "2026-09-25",
      synthetic: true,
      description:
        "Synthetic. Person x project x hours-per-week allocations for the baseline launch, derived from the deliverable-level assignments. Contains no real company data, team, person, system, process or metric.",
    },
    rows,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = derive();
  writeFileSync(join(ROOT, "src/data/allocations.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(`allocations.json: ${out.rows.length} rows for ${new Set(out.rows.map((r) => r.person_id)).size} people`);
}
