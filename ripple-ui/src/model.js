import source from "./data/ripple.bundle.json";
import assignments from "./data/assignments.json";
export const clone = (x) => JSON.parse(JSON.stringify(x));
export const SOURCE = source;
export const ASSIGNMENTS = assignments;
export const SNAPSHOT = "2027-03-05";
export const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
export const fmt = (d) =>
  d
    ? new Date(d.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : "Not set";
export const days = (a, b) =>
  Math.round((new Date(b) - new Date(a)) / 86400000);
export const addDays = (d, n) =>
  new Date(new Date(d.slice(0, 10) + "T12:00:00Z").getTime() + n * 86400000)
    .toISOString()
    .slice(0, 10);
export const initials = (n) =>
  n
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("");
const definitions = [
  ["category", "Product Category", "TM-01", "Package", null],
  ["search", "Search", "TM-06", "Search", 0],
  ["merch", "Merchandising", "TM-06", "LayoutGrid", 1],
  ["experience", "Experience", "TM-07", "PanelsTopLeft", 0],
  ["platform", "Platform", "TM-07", "Code2", 1],
  ["reliability", "Reliability", "TM-09", "Activity", null],
  ["security", "Security", "TM-10", "ShieldCheck", 0],
  ["compliance", "Compliance", "TM-10", "FileCheck2", 1],
  ["qa", "Q&A", "TM-08", "CheckCheck", 0],
  ["release", "Release", "TM-08", "Rocket", 1],
  ["inventory", "Inventory Availability", "TM-05", "Boxes", null],
  ["pricing", "Pricing", "TM-04", "Tags", null],
  ["content", "Content Asset", "TM-03", "Image", null],
  ["data", "Product Data", "TM-02", "Database", null],
];
export const teams = definitions.map(([id, name, sourceId, icon, split]) => {
  const t = source.teams.find((t) => t.id === sourceId);
  return {
    id,
    name,
    sourceId,
    icon,
    manager: t.manager,
    title: t.manager_title,
    purpose: t.capability,
    members: t.org.members.filter((m, i) => split === null || i % 2 === split),
  };
});
export const team = (id) => teams.find((t) => t.id === id);
function mapTeam(c) {
  const direct = {
    "TM-01": "category",
    "TM-02": "data",
    "TM-03": "content",
    "TM-04": "pricing",
    "TM-05": "inventory",
    "TM-09": "reliability",
  };
  if (direct[c.owner_team_id]) return direct[c.owner_team_id];
  const n = Number(c.id.split("-")[1]);
  if (c.owner_team_id === "TM-06")
    return [15, 18].includes(n) ? "merch" : "search";
  if (c.owner_team_id === "TM-07")
    return [19, 23, 39, 40].includes(n) ? "experience" : "platform";
  if (c.owner_team_id === "TM-08") return n === 27 ? "release" : "qa";
  return n === 32 ? "security" : "compliance";
}
export const personas = [
  { id: "maya", name: "Maya Thompson", title: "Program Manager", role: "P1" },
  { id: "alex", name: "Alex Morgan", title: "Portfolio Director", role: "P1" },
  {
    id: "daniel",
    name: "Daniel Brooks",
    title: "VP, Digital Commerce",
    role: "P3",
  },
  {
    id: "sarah",
    name: "Sarah Chen",
    title: "Engineering Director",
    role: "P3",
  },
  ...source.teams.map((t) => ({
    id: teams.find((x) => x.sourceId === t.id).id,
    name: t.manager,
    title: t.manager_title,
    role: "P2",
  })),
];
export function baseline() {
  const data = clone(source);
  data.commitments.forEach((c) => {
    c.source_team_id = c.owner_team_id;
    c.owner_team_id = mapTeam(c);
    c.owner_team_name = team(c.owner_team_id).name;
  });
  return {
    id: "launch-f",
    name: "Product launch",
    subtitle: "Family F → Channel W",
    description:
      "A new product family. Fourteen teams. One coordinated launch.",
    owner: "Maya Thompson",
    start: "2027-01-11",
    target: "2027-04-23",
    teamIds: teams.map((t) => t.id),
    isBaseline: true,
    data,
  };
}
export function initial() {
  try {
    const s = JSON.parse(
      localStorage.getItem("ripple.react.v4") ||
        localStorage.getItem("ripple.frontend.v3") ||
        "null",
    );
    if (s?.projects?.length)
      return {
        projects: s.projects,
        current: s.current || s.projects[0].id,
        personaId: s.personaId || "maya",
        allocations: s.allocations || {},
        activity: s.activity || [],
        decisions: s.decisions || [],
        timeline: s.timeline || {},
      };
  } catch {}
  return {
    projects: [baseline()],
    current: "launch-f",
    personaId: "maya",
    allocations: {},
    activity: [],
    decisions: [],
    timeline: {},
  };
}
export const status = (c, data) =>
  window.RippleLogic.commitmentStatus(c, { data });
export const attention = (data) =>
  window.RippleLogic.attentionItems(data, {}).items;
export const pct = (c) =>
  c.latest_update?.total
    ? Math.min(
        100,
        Math.round((c.latest_update.done / c.latest_update.total) * 100),
      )
    : 0;
export const done = (c) => ["DELIVERED", "CLOSED"].includes(c.state);
export const editable = (c, me) =>
  me.role === "P2" && team(c.owner_team_id)?.manager === me.name;
export function teamHealth(id, data) {
  const cs = data.commitments.filter(
      (c) => c.owner_team_id === id && c.state !== "CANCELLED",
    ),
    levels = cs.map((c) => status(c, data).level);
  return levels.includes("blocked")
    ? "blocked"
    : levels.includes("at_risk")
      ? "at_risk"
      : cs.length && cs.every(done)
        ? "done"
        : "on_plan";
}
export function resourceDay(r, date) {
  const avail = r.availability?.find((a) => a.from <= date && a.to >= date);
  const capacity = (avail ? avail.fraction : r.capacity) * 8;
  const hours = assignments
    .filter(
      (a) =>
        a.resource_id === r.id &&
        a.effective_from <= date &&
        a.effective_to >= date,
    )
    .reduce((s, a) => s + a.effort_fraction * 8, 0);
  return { capacity, hours };
}
export function capacity(id, state) {
  const t = team(id);
  const available = t.members.reduce(
    (s, r) => s + resourceDay(r, SNAPSHOT).capacity * 5,
    0,
  );
  const base = t.members.reduce(
    (s, r) => s + resourceDay(r, SNAPSHOT).hours * 5,
    0,
  );
  const extra = Object.entries(state.allocations)
    .filter(([k]) => k.endsWith(":" + id))
    .reduce((s, [, v]) => s + Number(v), 0);
  const assigned = base + extra;
  return {
    available,
    assigned,
    free: Math.max(0, available - assigned),
    load: available ? Math.round((assigned / available) * 100) : 0,
  };
}
const rates = { LEAD: 150, SENIOR: 120, MID: 90, JUNIOR: 60 };
export function budget(p, state) {
  if (!p.isBaseline)
    return p.teamIds.reduce(
      (sum, id) =>
        sum +
        (state.allocations[p.id + ":" + id] || 0) *
          90 *
          ((days(p.start, p.target) + 1) / 7),
      0,
    );
  const resources = Object.fromEntries(source.resources.map((r) => [r.id, r]));
  return assignments.reduce((sum, a) => {
    const r = resources[a.resource_id];
    return (
      sum +
      a.effort_fraction *
        40 *
        ((days(a.effective_from, a.effective_to) + 1) / 7) *
        (r?.is_unit ? 100 : rates[r?.seniority] || 90)
    );
  }, 0);
}
export function effortTrend(p) {
  const total = days(p.start, p.target);
  return Array.from({ length: 12 }, (_, i) => {
    const date = addDays(p.start, Math.round((total * i) / 11));
    return {
      date: fmt(date),
      planned: p.data.commitments.filter(
        (c) => c.state !== "CANCELLED" && c.planned_end <= date,
      ).length,
      forecast: p.data.commitments.filter(
        (c) =>
          c.state !== "CANCELLED" &&
          (c.latest_update?.forecast || c.planned_end) <= date,
      ).length,
    };
  });
}
export const templates = {
  category: [
    "Confirm product scope and launch selection",
    "Approve launch readiness requirements",
  ],
  search: ["Configure search facets and synonyms", "Validate product indexing"],
  merch: ["Approve navigation placement", "Validate launch merchandising"],
  experience: [
    "Complete storefront experience",
    "Validate the customer journey",
  ],
  platform: [
    "Agree service interface contracts",
    "Complete integration readiness",
  ],
  reliability: [
    "Validate performance and resilience",
    "Confirm operational readiness",
  ],
  security: ["Review launch security changes", "Record security sign-off"],
  compliance: ["Review compliance requirements", "Approve regulated content"],
  qa: ["Issue integrated test plan", "Record integrated test exit"],
  release: ["Approve release and cutover sequence", "Confirm go-live decision"],
  inventory: [
    "Confirm inventory and fulfillment eligibility",
    "Validate launch stock position",
  ],
  pricing: [
    "Set product prices and commercial rules",
    "Validate price service readiness",
  ],
  content: [
    "Prepare product copy and assets",
    "Approve content to channel standard",
  ],
  data: [
    "Complete product item setup",
    "Validate required attributes and taxonomy",
  ],
};
export function createsCycle(edges, a, b) {
  const q = [b],
    seen = new Set();
  while (q.length) {
    const n = q.shift();
    if (n === a) return true;
    if (seen.has(n)) continue;
    seen.add(n);
    edges.filter((e) => e[0] === n).forEach((e) => q.push(e[1]));
  }
  return false;
}
export function createProject(draft, me) {
  if (!draft.name.trim()) throw Error("Give the project a name.");
  if (draft.nodes.length < 2) throw Error("Add at least two teams.");
  if (!draft.edges.length)
    throw Error("Connect the teams before creating the project.");
  const connected = new Set([draft.nodes[0].id]);
  for (let i = 0; i < draft.nodes.length; i++)
    for (const [a, b] of draft.edges)
      if (connected.has(a) || connected.has(b)) {
        connected.add(a);
        connected.add(b);
      }
  if (connected.size !== draft.nodes.length)
    throw Error("Connect every team to the initiative.");
  const start = "2027-03-08";
  if (draft.target < addDays(start, 28))
    throw Error("Allow at least four weeks for preparation and review.");
  const ids = [
      ...new Set([
        ...draft.nodes.map((n) => n.id),
        "qa",
        "security",
        "release",
      ]),
    ],
    uid = Date.now(),
    target = draft.target,
    mid = addDays(start, Math.floor(days(start, target) * 0.55)),
    review = addDays(target, -7);
  const phases = [
    {
      id: "prepare",
      label: "L0",
      name: "Launch preparation",
      planned_start: start,
      planned_end: mid,
    },
    {
      id: "validate",
      label: "L1",
      name: "Readiness & validation",
      planned_start: mid,
      planned_end: review,
    },
    {
      id: "launch",
      label: "L2",
      name: "Launch & cutover",
      planned_start: review,
      planned_end: target,
    },
  ];
  const commitments = ids.flatMap((id, i) =>
    templates[id].map((name, j) => {
      const gate = ["qa", "security", "release"].includes(id),
        phase = phases.find(
          (p) =>
            p.id ===
            (id === "release" ? "launch" : gate || j ? "validate" : "prepare"),
        );
      return {
        id: `NEW-${uid}-${i}-${j}`,
        label: `L-${String(i * 2 + j + 1).padStart(2, "0")}`,
        name,
        owner_team_id: id,
        owner_team_name: team(id).name,
        outcome: `${name} for ${draft.name}. Confirm the acceptance criteria with ${team(id).manager}.`,
        planned_start: phase.planned_start,
        planned_end: phase.planned_end,
        phase_id: phase.id,
        phase_label: phase.label,
        state: "PROPOSED",
        latest_update: {
          done: 0,
          total: 1,
          unit: "DELIVERABLE",
          forecast: phase.planned_end,
          reason: "ON_PLAN",
          as_of: source.meta.snapshot_at,
          narrative:
            "Draft estimate. Confirm staffing and scope with the team manager.",
        },
        acceptance_criteria: [
          {
            id: `AC-${i}-${j}`,
            text: `${name} reviewed and accepted by the accountable manager.`,
            state: "NOT_MET",
          },
        ],
        consumers: [],
        feeds_milestones: [gate ? "NEW-LIVE" : "NEW-READY"],
        impediment_ids: [],
      };
    }),
  );
  const first = (id) => commitments.find((c) => c.owner_team_id === id).id,
    last = (id) => commitments.filter((c) => c.owner_team_id === id).at(-1).id;
  const edges = [...draft.edges];
  for (const t of ids.filter((t) => !["qa", "security", "release"].includes(t)))
    for (const g of ["qa", "security"])
      if (
        !edges.some((e) => e[0] === t && e[1] === g) &&
        !createsCycle(edges, t, g)
      )
        edges.push([t, g]);
  for (const t of ["qa", "security"])
    if (
      !edges.some((e) => e[0] === t && e[1] === "release") &&
      !createsCycle(edges, t, "release")
    )
      edges.push([t, "release"]);
  const dependencies = edges.map(([a, b], i) => ({
    id: `DEP-${uid}-${i}`,
    predecessor: last(a),
    successor: first(b),
    schedule_bearing: true,
    type: "FINISH_TO_START",
    lag_days: 0,
    state: "PROPOSED",
  }));
  for (const id of ids)
    dependencies.push({
      id: `DEP-${uid}-${id}`,
      predecessor: first(id),
      successor: last(id),
      schedule_bearing: true,
      type: "FINISH_TO_START",
      lag_days: 0,
      state: "PROPOSED",
    });
  return {
    id: "project-" + uid,
    name: draft.name.trim(),
    subtitle: "Product launch · Cross-functional initiative",
    description:
      "Confirm the scope, resource plan, and handoffs with your participating teams.",
    owner: me.name,
    start,
    target,
    teamIds: ids,
    isBaseline: false,
    data: {
      meta: clone(source.meta),
      reference: clone(source.reference),
      teams: clone(teams),
      commitments,
      dependencies,
      phases,
      milestones: [
        {
          id: "NEW-READY",
          label: "G1",
          name: "Team readiness",
          kind: "GATE",
          planned_date: review,
          state: "PENDING",
          criteria: [],
        },
        {
          id: "NEW-LIVE",
          label: "G2",
          name: "Go-live authorization",
          kind: "GATE",
          planned_date: target,
          state: "PENDING",
          criteria: [
            { text: "Q&A and Security sign-off complete", state: "NOT_MET" },
          ],
        },
      ],
      constraints: [
        { kind: "TARGET_DATE", date_value: target, visibility: "ALL" },
      ],
      handoffs: [],
      approvals: [],
      impediments: [],
    },
  };
}

export function latestHandoff(data, dependencyId) {
  return data.handoffs
    .filter((h) => h.dependency_id === dependencyId)
    .sort((a, b) => (b.version_no || 0) - (a.version_no || 0))[0];
}

/*
 * Computed launch forecast — hypothesis h01 (A/B round 1).
 *
 * WHY: the Overview never said when the launch is expected to land. Persona P3
 * (Leadership Consumer) opens Ripple to answer "on track or not?" and persona P1
 * (Program Manager) to know whether the plan still lands on the communicated
 * date. Before this change the forecast appeared only inside the What-if sheet,
 * as "Previously …", after a hypothetical scenario had been run.
 *
 * HOW: RippleImpact.schedule() (public/impact.js) walks every commitment through
 * its schedule-bearing finish-to-start dependencies on calendar days and returns
 * the scheduled finish per commitment. The launch date is the go-live
 * milestone's planned date, pushed later by any feeder commitment whose
 * scheduled finish lands after it — the same rule the What-if sheet applies for
 * its "Launch forecast" (impact.js, simulate → gateDates). Nothing is stored:
 * the value is recomputed on every render from the bundle's dates, forecasts
 * and dependencies, in keeping with invariant I-13 (no stored derived status).
 *
 * It compares against the communicated TARGET_DATE only. The internal hard stop
 * is privileged (invariant I-09) and is deliberately not read here, so the same
 * line is safe for every persona, including P2 team managers.
 *
 * Returns null when no launch milestone exists or the dependency graph has a
 * cycle (schedule() throws); the caller then falls back to its previous text.
 */
export function launchForecast(p) {
  let scheduled;
  try {
    scheduled = window.RippleImpact.schedule(p.data);
  } catch {
    return null;
  }
  const milestones = p.data.milestones || [];
  const launch =
    milestones.find((m) => /live|launch/i.test(m.name)) || milestones.at(-1);
  if (!launch || !launch.planned_date) return null;
  const feeders = p.data.commitments.filter((c) =>
    (c.feeds_milestones || []).includes(launch.id),
  );
  const date = [
    launch.planned_date,
    ...feeders.map((c) => scheduled[c.id]?.end).filter(Boolean),
  ].reduce((latest, d) => (d > latest ? d : latest));
  // days > 0 means the forecast lands after the communicated target.
  return { date, days: days(p.target, date), computed: true };
}
