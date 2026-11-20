// The PHP security patch demo, every combination (19 Nov 2026).
// Run with `node tests/demo.test.mjs` (part of `npm test`).
//
// What it proves, with the app's own code (model.js createProject and
// projectPayload, ripple.js, the RippleLogic and RippleImpact engines):
//   1. the round-13 rules: the What-if ripple trace, the map's reach, the
//      sign-in Filter, the plain-words status reasons;
//   2. the project builder for every combination the demo can take: the PHP
//      patch as scripted, the patch with any fifth team added, every pair of
//      delivery teams, chains, stars, all fourteen teams, short and long
//      targets; each one plans its work in handoff order, inside its dates, and
//      opens on target (the "53d late" class of fault);
//   3. the builder's refusals (no name, one team, no handoffs, a team left
//      unconnected, under four weeks), so the demo cannot reach a broken state;
//   4. the payloads the builder sends to the service, written to
//      backend/tests/fixtures/builder_payloads.json, which the backend's
//      tests/test_demo.py posts to the real API. Without --write this file only
//      checks that the committed payloads still match what the builder makes.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { runInThisContext } from "node:vm";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

// model.js imports its JSON the Vite way (no import attribute); in Node each
// .json file is served as a module that exports the parsed data.
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".json") && url.startsWith("file:"))
      return { format: "module", source: "export default " + readFileSync(fileURLToPath(url), "utf8"), shortCircuit: true };
    return nextLoad(url, context);
  },
});
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
// The two engines are browser scripts that attach themselves to window.
globalThis.window = {};
for (const f of ["ripple.logic.js", "impact.js"]) runInThisContext(readFileSync(join(here, "../public", f), "utf8"), { filename: f });
// The builder names a new project after the clock; fixed here so payloads repeat.
Date.now = () => 1795000000000;

let passed = 0;
const M = await import("../src/model.js");
const R = await import("../src/ripple.js");
// Connected mode, as the browser boots it (api/live.ts loadWorkspace): the
// service's workspace for Maya Thompson, through the same adapter. The file is
// the API's own output on a fresh seed (backend/tests/test_demo.py checks it).
const { adapt } = await import("../src/api/adapter.js");
M.hydrate(adapt(JSON.parse(readFileSync(join(here, "../../backend/tests/fixtures/workspace_baseline.json"), "utf8"))));
ok0(M.LIVE === true && M.teams.length === 14, "booted in connected mode with the fourteen teams");

// The forecast of a project the canvas built, before it reaches the service:
// model.js launchForecast's own rule (RippleImpact.schedule through the
// handoffs, then gateDates: go-live pushed by any later feeder and never
// before a checkpoint planned earlier, 19 Nov 2026).
function forecastOf(p) {
  const scheduled = window.RippleImpact.schedule(p.data),
    live = p.data.milestones.find((m) => /live|launch/i.test(m.name)) || p.data.milestones.at(-1),
    date = window.RippleImpact.gateDates(p.data, scheduled)[live.id];
  return { date, days: M.days(p.target, date) };
}

function ok0(cond, msg) {
  assert.ok(cond, msg);
  passed += 1;
}
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};
const throwsWith = (fn, re, msg) => {
  assert.throws(fn, re, msg);
  passed += 1;
};

/* ---------------------------------------------------------------- 1. round-13 rules */

// The C-21 → 18 Dec case, as the service previews it on the AM-35 calendar (the test
// exit crosses New Year's Day, so the cutover ends 18 Jan).
const c21 = [
  { id: "C-26", after: "2027-01-18" },
  { id: "C-28", after: "2027-02-01" },
  { id: "C-31", after: "2027-01-31" },
  { id: "C-32", after: "2027-01-11" },
  { id: "C-25.5", after: "2027-01-11" },
];
const c21Driver = { "C-32": "C-21", "C-25.5": "C-21", "C-26": "C-25.5", "C-28": "C-26", "C-31": "C-26" };
{
  const w = R.rippleWaves(c21, c21Driver);
  ok(w.length === 3, "C-21: three waves");
  ok(w[0].map((c) => c.id).sort().join() === "C-25.5,C-32", "C-21: ripple 1 is the security review and the test exit");
  ok(w[1].map((c) => c.id).join() === "C-26", "C-21: ripple 2 is the cutover");
  ok(w[2].map((c) => c.id).join() === "C-31,C-28", "C-21: ripple 3 is post-launch, sorted by date");
  ok(R.goLiveIndex(w, "2027-01-18") === 2, "C-21: go-live sits after the cutover, before post-launch work");
}
// The C-05 → 2 Dec case: a four-deep chain.
{
  const affected = [
    { id: "C-26", after: "2027-01-13" },
    { id: "C-28", after: "2027-01-27" },
    { id: "C-31", after: "2027-01-26" },
    { id: "C-25.4", after: "2027-01-06" },
    { id: "C-16", after: "2026-12-16" },
    { id: "C-17", after: "2026-12-16" },
  ];
  const drv = { "C-16": "C-05", "C-17": "C-05", "C-25.4": "C-16", "C-26": "C-25.4", "C-28": "C-26", "C-31": "C-26" };
  const w = R.rippleWaves(affected, drv);
  ok(w.length === 4 && w[0].length === 2 && w[3].length === 2, "C-05: four waves, two items first and last");
  ok(R.goLiveIndex(w, "2027-01-13") === 3, "C-05: go-live after the third wave");
}
ok(R.rippleWaves([], {}).length === 0 && R.goLiveIndex([], "2027-01-08") === 0, "nothing moves: no waves, go-live straight after the change");
ok(R.rippleWaves([{ id: "a", after: "x" }], { a: "not-moved" }).length === 1, "a driver outside the moved set starts a chain");
{
  const loop = R.rippleWaves([{ id: "a", after: "1" }, { id: "b", after: "2" }], { a: "b", b: "a" });
  ok(loop.flat().length === 2, "a loop in the drivers cannot hang the trace and loses nothing");
}
ok(R.goLiveIndex([[{ id: "x", after: "2027-02-16" }]], "2027-01-08") === 0, "only post-launch work: go-live first");

// The map's reach, on the shape of the launch around Platform.
{
  const forward = [
    ["security", "platform"],
    ["platform", "experience"],
    ["platform", "reliability"],
    ["experience", "qa"],
    ["reliability", "qa"],
    ["qa", "release"],
  ];
  const r = R.downstreamReach(forward, "platform");
  ok(r.count === 4 && r.deepest === 3, "Platform reaches four teams, three handoffs deep");
  ok(r.byStep[1].sort().join() === "experience,reliability" && r.byStep[3].join() === "release", "reach by distance");
  ok(R.downstreamReach(forward, "release").count === 0, "the last team reaches no one");
  ok(R.downstreamReach(forward, "security").reach.release === 4, "the first team reaches the end of the chain");
  ok(R.downstreamReach([["a", "b"], ["b", "a"]], "a").count === 1, "a loop in the links cannot hang the map");
}

// The sign-in Filter, on the real accounts (session.ts accountsFor's rule).
const managerRows = M.teams.flatMap((t) => {
  const mgr = M.people.find((p) => p.roles.some((r) => r.role === "TEAM_MANAGER" && r.teams.includes(t.id)));
  return mgr ? [{ id: `${mgr.id}@${t.id}`, name: mgr.name, title: mgr.title, teamName: t.name }] : [];
});
const employeeRows = M.teams.flatMap((t) =>
  t.members.filter((m) => !m.is_unit).map((m) => ({ id: m.id, name: m.name, title: m.title, teamName: t.name })),
);
{
  const bruno = employeeRows.find((p) => p.name === "Bruno Almeida");
  ok(R.pickAccount(employeeRows, "Bruno", employeeRows[0].id) === bruno.id, '"Bruno" selects Bruno Almeida');
  ok(R.pickAccount(employeeRows, "bru", employeeRows[0].id) === bruno.id, "partial and lower-case text works");
  const platform = managerRows.find((p) => p.teamName === "Platform");
  ok(R.pickAccount(managerRows, "Platform", managerRows[0].id) === platform.id, '"Platform" selects Grace Kim · Platform, not her Experience row');
  ok(R.pickAccount(managerRows, "Grace", managerRows[0].id).startsWith(platform.id.split("@")[0]), '"Grace" selects one of Grace Kim\'s rows');
  ok(R.pickAccount(managerRows, "", managerRows[3].id) === managerRows[3].id, "clearing the Filter keeps the chosen account");
  ok(R.pickAccount(employeeRows, "zzzz", employeeRows[0].id) === null, "no match selects nobody");
  // Every employee and every manager row can be reached by typing their name or team.
  ok(employeeRows.every((p) => R.pickAccount(employeeRows, p.name, null) === p.id), "every employee is selected by their full name");
  ok(managerRows.every((p) => R.pickAccount(managerRows, p.teamName, null) === p.id), "every team manager row is selected by its team");
}

// After a manual reset on the database, each browser starts clean by itself
// (reseed.js, used by api/live.ts loadWorkspace on every load).
{
  const { reseeded, SEED_KEY } = await import("../src/reseed.js");
  const store = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
  };
  const b = store();
  ok(reseeded(b, "2026-11-20T09:00:00") === true, "a browser's first look at the data starts it clean");
  ok(reseeded(b, "2026-11-20T09:00:00") === false, "the same data: the browser keeps its requests");
  ok(reseeded(b, "2026-11-20T09:00:00") === false, "every later reload keeps them too");
  ok(reseeded(b, "2026-11-20T09:00:31") === true && b.m.get(SEED_KEY) === "2026-11-20T09:00:31", "after a reset: forget, and remember the new seed");
  ok(reseeded(b, undefined) === false && reseeded(b, "") === false, "the offline build (no value) never clears anything");
  ok(reseeded(null, "x") === false, "no storage: nothing to clear");
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => {} };
  ok(reseeded(broken, "x") === false, "blocked storage does not stop the app loading");
}

// The What-if in the browser's engine (offline build, builder): any date on any
// open deliverable keeps the checkpoints in order (19 Nov 2026: C-25 "Test exit
// achieved" moved to 3 Feb left go-live on 8 Jan, before release readiness).
{
  const launch = M.LIVE_DATA.projects.find((p) => p.id === "LI-0001") || M.LIVE_DATA.projects[0];
  const data = launch.data, RI = window.RippleImpact;
  const c25 = data.commitments.find((c) => c.label === "C-25");
  const r = RI.simulate(data, c25.id, "2027-02-03");
  const g = Object.fromEntries(r.gates.map((x) => [x.name, x.after]));
  ok(g["Release readiness"] >= "2027-02-03" && g["Go / No-go"] >= "2027-02-03", "C-25 to Feb 3: Release readiness and Go / No-go follow");
  ok(r.launchAfter >= "2027-02-03", "C-25 to Feb 3: go-live no longer comes before release readiness");
  const planned = Object.fromEntries(data.milestones.map((m) => [m.id, m.planned_date]));
  const open = data.commitments.filter((c) => !["DELIVERED", "CLOSED", "CANCELLED"].includes(c.state));
  let answers = 0, inOrder = true, neverEarlier = true;
  for (const c of open) {
    const end = c.latest_update?.forecast || c.planned_end;
    const dates = [M.addDays(end, -10), M.addDays(end, 1), M.addDays(end, 7), M.addDays(end, 30), M.addDays(end, 90),
      "2026-11-28", "2026-12-25", "2026-09-01", "2028-01-03"].sort();
    let previous = null;
    for (const d of dates) {
      const s = RI.simulate(data, c.id, d);
      answers += 1;
      for (const a of s.gates) for (const b of s.gates) if (planned[b.id] < planned[a.id] && a.after < b.after) inOrder = false;
      if (previous && s.launchAfter < previous) neverEarlier = false;
      previous = s.launchAfter;
    }
  }
  ok(answers >= 200 && inOrder, `${answers} browser What-ifs keep every checkpoint in its planned order`);
  ok(neverEarlier, "in the browser too, a later date never brings go-live earlier");
}

// Plain-words reasons.
ok(M.plainReason("Open blocker: Indexing cannot start; Forecast 2026-11-25 past planned end 2026-11-13") === "Indexing cannot start", "a blocker wins");
ok(M.plainReason("Forecast 2026-11-25 past planned end 2026-11-13; Feeds overdue gate G2A") === "Forecast Nov 25, 12 days after plan", "a late forecast in days");
ok(M.plainReason("Open risk: Senior engineer on leave; junior substituted") === "Senior engineer on leave; junior substituted", "a risk keeps its own semicolon");
ok(M.plainReason("Feeds overdue gate G2A") === "Feeds overdue checkpoint G2A", "gates are checkpoints");
ok(M.plainReason("") === "" && M.plainReason(undefined) === "", "no reason, no text");
{
  const launch = M.LIVE_DATA.projects.find((p) => p.isBaseline) || M.LIVE_DATA.projects[0];
  const search = M.teamReason("search", launch.data);
  ok(search && /cannot start/.test(search.text), "Search's reason on the baseline is its blocker");
  ok(M.teamReason("category", launch.data) === null, "an on-track team has no reason");
}

/* ---------------------------------------------------------------- 2. the builder, every combination */

const maya = M.people.find((p) => p.view === "P1");
const HOLIDAYS = new Set(M.LIVE_DATA.calendars.MON_FRI.holidays);
ok(HOLIDAYS.has("2026-12-25") && HOLIDAYS.has("2026-11-26") && HOLIDAYS.has("2027-01-01"), "Thanksgiving, Christmas and New Year's Day are company holidays in the service's calendar");
const delivery = M.teams.map((t) => t.id).filter((id) => !["qa", "security", "release"].includes(id));
const draft = (name, nodes, edges, target = "2026-12-21") => ({
  name,
  target,
  nodes: nodes.map((id, i) => ({ id, x: 60 + (i % 3) * 255, y: 70 + Math.floor(i / 3) * 160 })),
  edges,
});
const php = () =>
  draft("PHP security patch", ["security", "platform", "experience", "qa"], [
    ["security", "platform"],
    ["security", "experience"],
    ["platform", "qa"],
    ["experience", "qa"],
  ]);

const cases = [["PHP security patch, as scripted", php()]];
for (const t of delivery.filter((t) => !["platform", "experience"].includes(t))) {
  const d = php();
  d.name = `PHP security patch + ${t}`;
  d.nodes.push({ id: t, x: 600, y: 400 });
  d.edges.push(["platform", t]);
  cases.push([`PHP patch with a fifth team (${t})`, d]);
}
for (const target of ["2027-01-04", "2026-12-25", "2027-05-17"]) {
  const d = php();
  d.target = target;
  cases.push([`PHP patch with target ${target}`, d]);
}
for (let i = 0; i < delivery.length; i++)
  for (let j = i + 1; j < delivery.length; j++)
    cases.push([`pair ${delivery[i]} → ${delivery[j]}`, draft(`Pair ${delivery[i]} ${delivery[j]}`, [delivery[i], delivery[j]], [[delivery[i], delivery[j]]])]);
{
  const all = M.teams.map((t) => t.id).filter((id) => id !== "release"),
    chain = all.slice(1).map((id, i) => [all[i], id]);
  cases.push(["all thirteen teams in one chain (Release added)", draft("Everyone", all, chain, "2027-03-15")]);
  cases.push(["a star: Security hands to every delivery team", draft("Star", ["security", ...delivery], delivery.map((t) => ["security", t]), "2027-02-01")]);
  cases.push(["the gate teams first: Q&A before Platform", draft("QA first", ["qa", "platform", "experience"], [["qa", "platform"], ["platform", "experience"]])]);
}

const payloads = [];
for (const [label, d] of cases) {
  const p = M.createProject(d, maya, {});
  const cs = p.data.commitments,
    byId = new Map(cs.map((c) => [c.id, c]));
  ok(
    p.data.dependencies.every((e) => byId.get(e.successor).planned_start > byId.get(e.predecessor).planned_end),
    `${label}: every handoff starts after the work it waits for`,
  );
  ok(
    cs.every((c) => c.planned_start >= p.start && c.planned_end <= p.target && c.planned_start <= c.planned_end),
    `${label}: every window inside the project's dates`,
  );
  ok(
    cs.every((c) => !HOLIDAYS.has(c.planned_start) && !HOLIDAYS.has(c.planned_end)),
    `${label}: no work starts or ends on a company holiday`,
  );
  const f = forecastOf(p);
  ok(f && f.days === 0, `${label}: opens on target (forecast ${f?.date}, target ${p.target})`);
  const body = M.projectPayload(p, maya);
  const keys = new Set(body.deliverables.map((x) => x.key));
  ok(
    keys.size === body.deliverables.length &&
      body.dependencies.every((e) => keys.has(e.upstream) && keys.has(e.downstream)) &&
      body.team_ids.every((t) => /^TM-\d\d$/.test(t)) &&
      new Set(body.team_ids).size === body.team_ids.length &&
      ["qa", "security", "release"].every((t) => body.team_ids.includes(M.team(t).sourceId)),
    `${label}: the payload is well formed (keys, links, service team IDs)`,
  );
  payloads.push({ label, payload: body });
}

/* ---------------------------------------------------------------- 3. refusals */

throwsWith(() => M.createProject({ ...php(), name: "  " }, maya, {}), /name/, "no name is refused");
throwsWith(() => M.createProject(draft("One", ["platform"], []), maya, {}), /two teams/, "one team is refused");
throwsWith(() => M.createProject({ ...php(), edges: [] }, maya, {}), /Connect the teams/, "no handoffs is refused");
throwsWith(
  () => M.createProject(draft("Loose", ["security", "platform", "pricing"], [["security", "platform"]]), maya, {}),
  /Connect every team/,
  "a team left unconnected is refused",
);
throwsWith(() => M.createProject({ ...php(), target: "2026-12-14" }, maya, {}), /four weeks/, "a target under four weeks is refused");
ok(M.createsCycle([["security", "platform"], ["platform", "qa"]], "qa", "security"), "a handoff that would close a loop is detected (the canvas refuses it)");

/* ---------------------------------------------------------------- 4. the payloads for the service */

const fixture = join(here, "../../backend/tests/fixtures/builder_payloads.json");
const json = JSON.stringify(payloads, null, 1) + "\n";
if (process.argv.includes("--write")) {
  writeFileSync(fixture, json);
  console.log(`wrote ${payloads.length} payloads to ${fixture}`);
} else {
  ok(readFileSync(fixture, "utf8") === json, "backend/tests/fixtures/builder_payloads.json matches the builder (else run with --write)");
}

console.log(`demo: ${passed} checks passed (${cases.length} builder combinations)`);
