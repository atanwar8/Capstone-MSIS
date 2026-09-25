// ERD v2 (25 Sep 2026): the person x project allocation record and its helpers.
// Run with `node tests/allocations.test.mjs` (part of `npm test`).
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { deriveAllocations, derive } from "../tools/derive-allocations.mjs";
import {
  hoursOnDay,
  allocationHours,
  projectHours,
  projectsOf,
  rowsInWeek,
  mergeRows,
} from "../src/allocations.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = (f) => JSON.parse(readFileSync(join(here, "../src/data", f), "utf8"));
const bundle = data("ripple.bundle.json"),
  assignments = data("assignments.json"),
  allocations = data("allocations.json");
const rows = allocations.rows;
let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};

const addDays = (d, n) => {
  const t = new Date(d + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

// 1. Equality guard: on every day, for every resource, the derived rows give
//    the same hours as the deliverable-level assignments did (fraction * 8).
{
  let days = 0,
    maxDiff = 0;
  for (const r of bundle.resources) {
    for (let d = "2027-01-01"; d <= "2027-06-30"; d = addDays(d, 1)) {
      const old = assignments
        .filter((a) => a.resource_id === r.id && a.effective_from <= d && a.effective_to >= d)
        .reduce((s, a) => s + a.effort_fraction * 8, 0);
      const now = hoursOnDay(rows, r.id, d);
      maxDiff = Math.max(maxDiff, Math.abs(old - now));
      days += 1;
    }
  }
  ok(maxDiff < 1e-6, `derived allocations reproduce the assignments on every day (max diff ${maxDiff})`);
  ok(days === bundle.resources.length * 181, "every resource checked on every day of the range");
}

// 2. Rows of one person never overlap: each day is covered by at most one row
//    per project, so the sum in hoursOnDay is never double counted.
{
  let overlaps = 0;
  const byPerson = new Map();
  for (const r of rows) byPerson.set(r.person_id, [...(byPerson.get(r.person_id) || []), r]);
  for (const list of byPerson.values())
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i],
          b = list[j];
        if (a.project_id === b.project_id && a.from <= b.to && b.from <= a.to) overlaps += 1;
      }
  ok(overlaps === 0, "no two rows of one person on one project overlap");
}

// 3. I-13 guard: no file in src/data carries a stored status of any kind.
{
  const forbidden = new Set(["status", "health", "rag", "on_track"]);
  const found = [];
  const scan = (o, path) => {
    if (Array.isArray(o)) o.forEach((x, i) => scan(x, `${path}[${i}]`));
    else if (o && typeof o === "object")
      for (const k of Object.keys(o)) {
        if (forbidden.has(k)) found.push(`${path}.${k}`);
        scan(o[k], `${path}.${k}`);
      }
  };
  for (const f of readdirSync(join(here, "../src/data")).filter((f) => f.endsWith(".json")))
    scan(data(f), f);
  ok(found.length === 0, `no stored status field in src/data (${found.slice(0, 3).join(", ")})`);
}

// 4. Determinism: deriving again gives exactly the committed file.
{
  const again = JSON.stringify(derive(), null, 2) + "\n";
  const committed = readFileSync(join(here, "../src/data/allocations.json"), "utf8");
  ok(again === committed, "tools/derive-allocations.mjs reproduces src/data/allocations.json byte for byte");
  ok(rows.every((r) => r.project_id === "launch-f" && r.source === "DERIVED_FROM_ASSIGNMENTS"), "baseline rows belong to the launch and say where they came from");
  ok(rows.every((r) => r.assignment_ids.length > 0), "every baseline row traces to at least one assignment");
}

// 5. Helpers on hand-made rows (18 Sep, 36:37: 20 h to project A and 20 h to
//    project B is 100 %; 34:39 to 35:09: assigned, unassigned, away).
{
  const person = { id: "P1", availability: [{ from: "2027-03-10", to: "2027-03-10", fraction: 0, reason: "PTO" }] };
  const week = Array.from({ length: 7 }, (_, i) => addDays("2027-03-08", i)); // Mon 8 Mar to Sun 14 Mar
  const two = [
    { person_id: "P1", project_id: "A", hours_per_week: 40, from: "2027-03-01", to: "2027-03-31" },
    { person_id: "P1", project_id: "B", hours_per_week: 20, from: "2027-03-01", to: "2027-03-31" },
  ];
  const monFri = (d) => ![0, 6].includes(new Date(d + "T12:00:00Z").getUTCDay());
  const availabilityOn = (p, d) => p.availability.find((a) => a.from <= d && a.to >= d) || null;
  assert.equal(hoursOnDay(two, "P1", "2027-03-09"), 12, "40 h + 20 h a week is 12 h a day");
  ok(true, "hoursOnDay sums the person's projects");
  assert.deepEqual(projectsOf(two, "P1", week), ["A", "B"]);
  ok(true, "projectsOf lists both projects in the week");
  // Five working days, one of them fully away: 4 x 8 on A, 4 x 4 on B.
  assert.equal(projectHours(two, person, "A", week, monFri, availabilityOn), 32);
  assert.equal(projectHours(two, person, "B", week, monFri, availabilityOn), 16);
  ok(true, "a day away carries no hours, weekends carry none");
  // A row that ends mid-week counts only the days inside it (Mon to Wed).
  const partial = [{ person_id: "P1", project_id: "A", hours_per_week: 40, from: "2027-03-01", to: "2027-03-10" }];
  assert.equal(allocationHours(partial[0], { id: "P1", availability: [] }, week, monFri, () => null), 24);
  ok(true, "a week that straddles a row's end counts only the days inside it");
  assert.equal(rowsInWeek(partial, "P1", week.map((d) => addDays(d, 7))).length, 0);
  ok(true, "a row outside the week is not in the week");
  assert.equal(mergeRows(two, undefined, partial).length, 3);
  ok(true, "mergeRows skips what is not a list");
  // deriveAllocations on a tiny input: two assignments that overlap for two days.
  const rs = [{ id: "R1", team_id: "TM-01" }];
  const as = [
    { assignment_id: "A1", resource_id: "R1", effective_from: "2027-01-04", effective_to: "2027-01-08", effort_fraction: 0.5, archived_at: "" },
    { assignment_id: "A2", resource_id: "R1", effective_from: "2027-01-07", effective_to: "2027-01-12", effort_fraction: 0.5, archived_at: "" },
  ];
  const d = deriveAllocations(rs, as);
  assert.deepEqual(
    d.map((r) => [r.from, r.to, r.hours_per_week, r.assignment_ids.join("+")]),
    [
      ["2027-01-04", "2027-01-06", 20, "A1"],
      ["2027-01-07", "2027-01-08", 40, "A1+A2"],
      ["2027-01-09", "2027-01-12", 20, "A2"],
    ],
  );
  ok(true, "overlapping assignments become three traceable runs");
}

console.log(JSON.stringify({ passed, allocationRows: rows.length, people: new Set(rows.map((r) => r.person_id)).size }, null, 2));
