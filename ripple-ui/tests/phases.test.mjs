// Phase labels by workstream stage (src/phases.js, 7 Oct 2026).
// Run with `node tests/phases.test.mjs` (part of `npm test`).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { phaseLabels, relabelPhases } from "../src/phases.js";

const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(join(here, "../src/data", f), "utf8"));
let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};
const ph = (id, s, e) => ({ id, planned_start: s, planned_end: e });

// 1. A phase alone is its letter; overlapping phases share a letter, numbered by start.
{
  const l = phaseLabels([ph("a", "2026-09-18", "2026-09-22"), ph("b", "2026-09-25", "2026-10-07"), ph("c", "2026-09-27", "2026-10-17"), ph("d", "2026-10-20", "2026-10-23")]);
  ok(l.a === "A" && l.b === "B1" && l.c === "B2" && l.d === "C", "A, then B1 and B2 in parallel, then C");
}
// 2. A chain of overlaps is one stage, even if its first and last phases do not overlap.
{
  const l = phaseLabels([ph("x", "2026-09-18", "2026-09-27"), ph("y", "2026-09-25", "2026-10-07"), ph("z", "2026-10-05", "2026-10-12")]);
  ok(l.x === "A1" && l.y === "A2" && l.z === "A3", "x, y and z chain into A1, A2, A3");
}
// 3. Order in the input does not matter; equal starts are ordered by end.
{
  const l = phaseLabels([ph("late", "2026-09-18", "2026-10-17"), ph("early", "2026-09-18", "2026-09-27")]);
  ok(l.early === "A1" && l.late === "A2", "same start: the one that ends first is A1");
}
// 4. The launch: L0 and L1 alone, L2-L6 in parallel, then L7, L8, L9 alone.
{
  const data = read("ripple.bundle.json");
  const l = phaseLabels(data.phases);
  ok(
    [l["PH-00"], l["PH-01"], l["PH-07"], l["PH-08"], l["PH-09"]].join() === "A,B,D,E,F" &&
      ["PH-02", "PH-03", "PH-04", "PH-05", "PH-06"].every((id) => /^C[1-5]$/.test(l[id])),
    "launch: A, B, C1-C5, D, E, F",
  );
}
// 5. The sample project: Design and Build overlap, then Test and Release.
{
  const l = phaseLabels(read("project_b.json").project.data.phases);
  ok([l["PH-B1"], l["PH-B2"], l["PH-B3"], l["PH-B4"]].join() === "A1,A2,B,C", "Search refresh: A1, A2, B, C");
}
// 6. relabelPhases keeps the source label, relabels deliverables, and is idempotent.
{
  const data = read("ripple.bundle.json");
  relabelPhases(data);
  const once = JSON.stringify(data);
  relabelPhases(data);
  const c = data.commitments.find((x) => x.phase_id === "PH-06");
  ok(
    data.phases[0].source_label === "L0" && data.phases[0].label === "A" && c.phase_label === data.phases.find((p) => p.id === "PH-06").label && JSON.stringify(data) === once,
    "source label kept, deliverables follow their phase, a second pass changes nothing",
  );
}

console.log(JSON.stringify({ passed }, null, 2));
