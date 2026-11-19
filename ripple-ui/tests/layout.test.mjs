// Planned windows of a project built on the canvas (src/layout.js, 13 Nov 2026).
// Run with `node tests/layout.test.mjs` (part of `npm test`).
//
// The case under test is the one that showed the fault: a patch project of five
// teams (Security hands to Platform and Experience, both hand to Q&A, Q&A to
// Release; two deliverables a team), created on 8 Mar 2027 with a target of
// 5 Apr 2027. Before layout.js it opened as "53d late"; its windows must now
// run in dependency order and end on the target.
import assert from "node:assert/strict";
import { dependencyLevels, layOutByDependency, weekdaysBetween } from "../src/layout.js";

let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};

const START = "2027-03-08";
const TARGET = "2027-04-05";
const teams = ["security", "platform", "experience", "qa", "release"];
const ids = teams.flatMap((t) => [`${t}.1`, `${t}.2`]);
const dep = (a, b) => ({ predecessor: a, successor: b });
const deps = [
  // A team's own two deliverables, first then last (createProject adds these).
  ...teams.map((t) => dep(`${t}.1`, `${t}.2`)),
  // The handoffs drawn on the canvas: a team's last deliverable feeds the next team's first.
  dep("security.2", "platform.1"),
  dep("security.2", "experience.1"),
  dep("platform.2", "qa.1"),
  dep("experience.2", "qa.1"),
  dep("qa.2", "release.1"),
];

// 1. The window's weekdays: four full weeks and the Monday of the target.
{
  const d = weekdaysBetween(START, TARGET);
  ok(d.length === 21 && d[0] === START && d.at(-1) === TARGET && !d.includes("2027-03-13") && !d.includes("2027-03-14"), "21 weekdays from Mon 8 Mar to Mon 5 Apr, no weekend");
}
// 2. Levels: the longest chain is eight deliverables; Platform and Experience are level with each other.
{
  const l = dependencyLevels(ids, deps);
  ok(l["security.1"] === 0 && l["release.2"] === 7 && l["platform.1"] === l["experience.1"] && l["qa.1"] === 4, "security.1 at 0, qa.1 at 4, release.2 at 7, the two engineering teams in parallel");
}
const w = layOutByDependency(ids, deps, START, TARGET);
// 3. Work that waits on other work is planned after it ends, for every dependency.
ok(deps.every((e) => w[e.successor].start > w[e.predecessor].end), "every successor starts after its predecessor's planned end");
// 4. The plan uses the whole window: the first work starts on the start, the last ends on the target.
ok(w["security.1"].start === START && w["release.2"].end === TARGET, "first window opens on the start date, last closes on the target");
// 5. Every window holds at least one weekday and no window ends before it starts.
ok(ids.every((id) => w[id].end >= w[id].start && weekdaysBetween(w[id].start, w[id].end).length >= 1), "each deliverable has at least one working weekday");
// 6. More levels than weekdays cannot fit; the layout still answers (the forecast will say it is late) and does not throw.
{
  const chain = Array.from({ length: 30 }, (_, i) => `d${i}`);
  const serial = chain.slice(1).map((id, i) => dep(chain[i], id));
  const tight = layOutByDependency(chain, serial, START, TARGET);
  ok(tight.d0.start === START && tight.d29.end === TARGET && chain.every((id) => tight[id].start <= tight[id].end), "a 30-step chain in 21 weekdays still returns ordered windows inside the project's dates");
}

// 7. A company holiday is never a planned day (19 Nov 2026: a target on Memorial Day opened "1d late").
{
  const off = (d) => d === "2027-05-31";
  const w2 = layOutByDependency(ids, deps, START, "2027-05-31", off);
  ok(Object.values(w2).every((x) => x.start !== "2027-05-31" && x.end !== "2027-05-31") && w2["release.2"].end === "2027-05-28", "work on a holiday target ends the working day before");
}
console.log(`layout: ${passed} checks passed`);
