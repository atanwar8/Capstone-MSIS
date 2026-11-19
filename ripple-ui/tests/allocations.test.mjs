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
  stateRows,
  standingTeamHours,
  standingLoad,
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
    for (let d = "2026-09-18"; d <= "2027-03-17"; d = addDays(d, 1)) {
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
  // Line endings are a checkout setting (a Windows clone with autocrlf holds
  // the file as CRLF), not part of the derivation, so both sides are compared
  // with newlines normalised.
  const lf = (s) => s.replace(/\r\n/g, "\n");
  const again = JSON.stringify(derive(), null, 2) + "\n";
  const committed = lf(readFileSync(join(here, "../src/data/allocations.json"), "utf8"));
  ok(again === committed, "tools/derive-allocations.mjs reproduces src/data/allocations.json (newlines normalised)");
  ok(rows.every((r) => r.project_id === "launch-f" && r.source === "DERIVED_FROM_ASSIGNMENTS"), "baseline rows belong to the launch and say where they came from");
  ok(rows.every((r) => r.assignment_ids.length > 0), "every baseline row traces to at least one assignment");
}

// 5. Helpers on hand-made rows (18 Sep, 36:37: 20 h to project A and 20 h to
//    project B is 100 %; 34:39 to 35:09: assigned, unassigned, away).
{
  const person = { id: "P1", availability: [{ from: "2026-11-25", to: "2026-11-25", fraction: 0, reason: "PTO" }] };
  const week = Array.from({ length: 7 }, (_, i) => addDays("2026-11-23", i)); // Mon 23 Nov to Sun 29 Nov
  const two = [
    { person_id: "P1", project_id: "A", hours_per_week: 40, from: "2026-11-16", to: "2026-12-16" },
    { person_id: "P1", project_id: "B", hours_per_week: 20, from: "2026-11-16", to: "2026-12-16" },
  ];
  const monFri = (d) => ![0, 6].includes(new Date(d + "T12:00:00Z").getUTCDay());
  const availabilityOn = (p, d) => p.availability.find((a) => a.from <= d && a.to >= d) || null;
  assert.equal(hoursOnDay(two, "P1", "2026-11-24"), 12, "40 h + 20 h a week is 12 h a day");
  ok(true, "hoursOnDay sums the person's projects");
  assert.deepEqual(projectsOf(two, "P1", week), ["A", "B"]);
  ok(true, "projectsOf lists both projects in the week");
  // Five working days, one of them fully away: 4 x 8 on A, 4 x 4 on B.
  assert.equal(projectHours(two, person, "A", week, monFri, availabilityOn), 32);
  assert.equal(projectHours(two, person, "B", week, monFri, availabilityOn), 16);
  ok(true, "a day away carries no hours, weekends carry none");
  // A row that ends mid-week counts only the days inside it (Mon to Wed).
  const partial = [{ person_id: "P1", project_id: "A", hours_per_week: 40, from: "2026-11-16", to: "2026-11-25" }];
  assert.equal(allocationHours(partial[0], { id: "P1", availability: [] }, week, monFri, () => null), 24);
  ok(true, "a week that straddles a row's end counts only the days inside it");
  assert.equal(rowsInWeek(partial, "P1", week.map((d) => addDays(d, 7))).length, 0);
  ok(true, "a row outside the week is not in the week");
  assert.equal(mergeRows(two, undefined, partial).length, 3);
  ok(true, "mergeRows skips what is not a list");
  // deriveAllocations on a tiny input: two assignments that overlap for two days.
  const rs = [{ id: "R1", team_id: "TM-01" }];
  const as = [
    { assignment_id: "A1", resource_id: "R1", effective_from: "2026-09-21", effective_to: "2026-09-25", effort_fraction: 0.5, archived_at: "" },
    { assignment_id: "A2", resource_id: "R1", effective_from: "2026-09-24", effective_to: "2026-09-29", effort_fraction: 0.5, archived_at: "" },
  ];
  const d = deriveAllocations(rs, as);
  assert.deepEqual(
    d.map((r) => [r.from, r.to, r.hours_per_week, r.assignment_ids.join("+")]),
    [
      ["2026-09-21", "2026-09-23", 20, "A1"],
      ["2026-09-24", "2026-09-25", 40, "A1+A2"],
      ["2026-09-26", "2026-09-29", 20, "A2"],
    ],
  );
  ok(true, "overlapping assignments become three traceable runs");
}

// 6. The rows the app adds from its own state (ERD v2, step 2). A project
//    built in Ripple carries both the team hours (project.allocations, merged
//    into state.allocations) and the named people (project.plan); the named
//    people win, and a team with nobody named keeps its team-level hours.
{
  const projects = [
    { id: "launch-f", isBaseline: true, start: "2026-09-28", target: "2027-01-08" },
    {
      id: "project-1",
      start: "2026-11-23",
      target: "2027-01-15",
      plan: { search: { people: { "RS-0020": 20, "RS-0021": 10 }, hours: 30 } },
    },
  ];
  const map = { "project-1:search": 30, "project-1:qa": 16, "launch-f:pricing": 8 };
  const rows = stateRows(projects, map);
  const plan = rows.filter((r) => r.source === "PLAN"),
    teamLevel = rows.filter((r) => r.source === "TEAM_LEVEL");
  assert.deepEqual(plan.map((r) => [r.person_id, r.hours_per_week, r.from, r.to]), [
    ["RS-0020", 20, "2026-11-23", "2027-01-15"],
    ["RS-0021", 10, "2026-11-23", "2027-01-15"],
  ]);
  ok(true, "named people become PLAN rows dated over the project");
  assert.deepEqual(teamLevel.map((r) => [r.project_id, r.functional_team_id, r.hours_per_week]), [
    ["project-1", "qa", 16],
    ["launch-f", "pricing", 8],
  ]);
  ok(true, "team hours survive only where nobody is named, on any project including the baseline");
  ok(teamLevel.every((r) => r.person_id === null), "a team-level row belongs to no person");
  // Capacity parity: what capacity() adds for a team equals the old
  // state.allocations figure for that team (createProject keeps the team
  // hours equal to the sum of its named people's hours).
  assert.equal(standingTeamHours(rows, "search"), 30);
  assert.equal(standingTeamHours(rows, "qa"), 16);
  assert.equal(standingTeamHours(rows, "pricing"), 8);
  ok(true, "standingTeamHours reproduces the old team-level figure");
  assert.equal(hoursOnDay(rows, "RS-0020", "2026-11-25"), 4, "20 h a week is 4 h a day on the plan's dates");
  assert.equal(hoursOnDay(rows, "RS-0020", "2026-11-20"), 0, "nothing before the project starts");
  ok(true, "PLAN rows count for the person only inside the project's dates");
}

// 7. Guard for the capacity card's reasoning: a project built in Ripple starts
//    after the snapshot day, so its named people never overlap the baseline
//    week that capacity() sums (model.js createProject and SNAPSHOT).
{
  const model = readFileSync(join(here, "../src/model.js"), "utf8");
  // Stage 3: SNAPSHOT is `let` (the connected app sets it from the server's
  // as-of date); the default the offline build uses is still this literal.
  const snapshot = model.match(/export (?:const|let) SNAPSHOT = "(\d{4}-\d{2}-\d{2})"/)?.[1];
  const start = model.match(/export const NEW_PROJECT_START = "(\d{4}-\d{2}-\d{2})";/)?.[1];
  ok(snapshot && start && start > snapshot, `projects built in Ripple start (${start}) after the snapshot (${snapshot})`);
}

// 8. The flag at entry (ERD v2 follow-up): a person's load over a project's
//    window is their peak baseline week inside it plus other plans that
//    overlap it. 20 h a week free is not enough for another 20 h when the
//    launch takes 40 h from the second week of the window.
{
  const rows = [
    { person_id: "P1", project_id: "launch-f", hours_per_week: 20, from: "2026-11-16", to: "2026-11-22", source: "DERIVED_FROM_ASSIGNMENTS" },
    { person_id: "P1", project_id: "launch-f", hours_per_week: 40, from: "2026-11-23", to: "2027-01-08", source: "DERIVED_FROM_ASSIGNMENTS" },
    { person_id: "P1", project_id: "project-9", hours_per_week: 10, from: "2027-01-16", to: "2027-02-15", source: "PLAN" },
    { person_id: "P1", project_id: "project-7", hours_per_week: 5, from: "2026-11-23", to: "2027-01-15", source: "PLAN" },
  ];
  const w = { from: "2026-11-23", to: "2027-01-15" };
  const load = standingLoad(rows, "P1", w, 40, "project-new");
  assert.equal(load.assigned, 45, "peak launch week (40) plus the overlapping plan (5)");
  assert.equal(load.free, 0);
  assert.deepEqual(load.projects.sort(), ["launch-f", "project-7"], "the May plan is outside the window");
  ok(true, "standingLoad reads the peak week inside the window and the overlapping plans");
  const early = standingLoad(rows, "P1", { from: "2026-11-16", to: "2026-11-20" }, 40, null);
  assert.equal(early.assigned, 20, "a window before the launch ramps up sees 20 h");
  ok(true, "a window before the ramp-up sees the lower figure");
  const excl = standingLoad(rows, "P1", w, 40, "project-7");
  assert.equal(excl.assigned, 40, "the project being planned is left out");
  ok(true, "excludeProjectId leaves the planned project's own hours out");
}

console.log(JSON.stringify({ passed, allocationRows: rows.length, people: new Set(rows.map((r) => r.person_id)).size }, null, 2));
