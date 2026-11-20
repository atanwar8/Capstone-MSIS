import sourceStatic from "./data/ripple.bundle.json";
import assignmentsStatic from "./data/assignments.json";
import historyStatic from "./data/ripple.history.json";
import allocationsStatic from "./data/allocations.json";
// 7 Oct 2026: the second sample project for the offline build, exported from
// the backend's own seed (tools/export-project-b.py), so the offline demo has
// a large project (the launch) and a small one, as the connected app does.
import projectBStatic from "./data/project_b.json";
// 7 Oct 2026: phases are labelled by workstream stage (A, B, C1, C2 …) from
// their dates; see phases.js.
import { relabelPhases } from "./phases.js";
// 13 Nov 2026: a new project's planned windows follow its handoffs; see layout.js.
import { layOutByDependency } from "./layout.js";
/*
 * Stage 3 (golden rule D11): the data below is the static bundle by default
 * (VITE_RIPPLE_API=off, the offline design build) and is replaced by the
 * server's workspace for the acting persona when the app runs against the
 * backend (src/api/live.ts calls hydrate()). Every reader keeps its code; the
 * values change underneath. `LIVE` tells a function that the server has
 * already computed a value (health, forecast, capacity, cost) so the screen
 * shows the server's answer instead of computing its own.
 */
let source = sourceStatic,
  assignments = assignmentsStatic,
  history = historyStatic,
  allocations = allocationsStatic;
export let LIVE = false;
export let LIVE_DATA = null;
export function hydrate(a) {
  LIVE = true;
  LIVE_DATA = a;
  SNAPSHOT = a.asOf;
  const baselineProject = a.projects.find((p) => p.isBaseline) || a.projects[0];
  source = {
    meta: { snapshot_at: a.snapshotAt, synthetic: true },
    reference: { readiness_domains: [] },
    teams: a.sourceTeams,
    resources: a.teams.flatMap((t) => t.members),
    commitments: baselineProject ? baselineProject.data.commitments : [],
  };
  SOURCE = source;
  assignments = a.assignments;
  ASSIGNMENTS = assignments;
  history = a.history;
  HISTORY = history;
  allocations = { rows: a.allocations };
  ALLOCATIONS = a.allocations;
  teams = a.teams;
  people = a.personas;
  personas = people;
  // The package's fixture author records the rule-made changes; it is not a person.
  NAME_BY_USER = { "USR-000": "Ripple (rule)", ...Object.fromEntries(a.history.users.map((u) => [u.id, u.name])) };
  CHECKINS = checkinDates();
  // D03: the rate card comes from the server, and only privileged roles get it
  // (D06); a team manager's workspace carries none, and their screens show no cost.
  const current = {};
  for (const r of a.rates || [])
    if (r.effective_from <= SNAPSHOT && (!r.effective_to || r.effective_to >= SNAPSHOT)) current[r.level] = r.hourly_rate;
  UNIT_RATE = current.POOL || 0;
  delete current.POOL;
  RATES = current;
}
/*
 * One person's week as the server computed it (D02): capacity and planned hours
 * over the given dates, and the hours per project. The person sheet and the
 * Workload grid read the same arrays, so they cannot disagree.
 */
export function personWeek(personId, dates) {
  const row = liveRow(personId);
  const out = { capacity: 0, hours: 0, byProject: {} };
  if (!row) return out;
  for (const d of dates) {
    const i = liveDay(d);
    if (i < 0) continue;
    out.capacity += row.cap[i];
    out.hours += row.dem[i];
    for (const [pid, arr] of Object.entries(row.proj)) out.byProject[pid] = (out.byProject[pid] || 0) + (arr[i] || 0);
  }
  return out;
}
// The server's day index for a date inside the capacity window (-1 outside).
const liveDay = (date) => {
  const c = LIVE_DATA?.capacity;
  if (!c) return -1;
  const at = (d) => Date.parse(d.slice(0, 10) + "T12:00:00Z"),
    i = Math.round((at(date) - at(c.from)) / 86400000),
    n = Math.round((at(c.to) - at(c.from)) / 86400000) + 1;
  return i >= 0 && i < n ? i : -1;
};
const liveRow = (personId) => LIVE_DATA?.capacity?.people?.[personId] || null;
/*
 * h35 (A/B round 6): a person's room over a window, week by week, from the
 * server's capacity arrays (D02: capacity minus planned demand across every
 * project, day by day), so the manager staffing a plan sees who has room
 * before typing (18 Sep 33:24 "if I've got someone committed for the next four
 * weeks at 40 hours, I shouldn't staff them"; 37:09 "the only driver is for the
 * manager to know who's available"). Returns the least and most free hours in
 * any whole week of the window (partial edge weeks are left out when there are
 * whole weeks), because the tightest week decides whether a person can take
 * more; an average would hide it. null outside the window or offline.
 */
export function freeRange(personId, from, to) {
  const row = liveRow(personId);
  if (!row || !from || !to || to < from) return null;
  const weeks = {};
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const i = liveDay(d);
    if (i < 0) return null;
    const k = weekStart(d);
    weeks[k] = weeks[k] || { free: 0, days: 0 };
    weeks[k].free += row.cap[i] - row.dem[i];
    weeks[k].days += 1;
  }
  let list = Object.values(weeks);
  const whole = list.filter((w) => w.days === 7);
  if (whole.length) list = whole;
  const vals = list.map((w) => Math.round(w.free));
  return { min: Math.min(...vals), max: Math.max(...vals) };
}
// Words for it, shared by the plan table and the team hours form.
export const freeWords = (r) =>
  !r
    ? ""
    : r.max <= 0
      ? "fully booked"
      : r.min <= 0
        ? `booked in some weeks · up to ${r.max}h/wk free`
        : r.min === r.max
          ? `${r.max}h/wk free`
          : `${r.min}–${r.max}h/wk free`;
// Q11: the program-wide ramp-up curve (assumption ASM-A05, maintained by the
// program manager) as weekly shares, from the server's assumption register.
export const rampDefault = () =>
  (LIVE_DATA?.assumptions || []).find((a) => a.key === "ramp.new_to_project")?.value || [0.5, 0.75, 0.9, 1];
/*
 * h42 (intuitiveness pass, 29 Sep 2026): which week of an edited ramp-up breaks
 * the server's rule (ramp.py validate_curve: every week above 0 % and at most
 * 100 %, never below the week before, ending at 100 %), so the team manager is
 * told the week to fix instead of the rule in general. The server still checks.
 * h50: shared by the resource change (Panels.tsx) and the assumptions editor.
 */
export const curveProblem = (weeks) => {
  for (let i = 0; i < weeks.length; i++) {
    const v = Number(weeks[i]);
    if (weeks[i] === "" || !Number.isFinite(v) || v <= 0 || v > 100)
      return { week: i, text: `Week ${i + 1} needs a share above 0 % and at most 100 %` };
    if (i > 0 && v < Number(weeks[i - 1]))
      return {
        week: i,
        text: `Week ${i + 1} (${v} %) is below week ${i} (${Number(weeks[i - 1])} %); each week is at least the week before`,
      };
  }
  return null;
};
import { viewOf, teamsOf, can as canPure, roleLine } from "./rights.js";
export { roleLine };
import {
  hoursOnDay,
  allocationHours as allocationHoursPure,
  projectsOf,
  mergeRows,
  stateRows,
  standingTeamHours,
  standingLoad,
} from "./allocations.js";
export const clone = (x) => JSON.parse(JSON.stringify(x));
export let SOURCE = source;
export let ASSIGNMENTS = assignments;
export let SNAPSHOT = "2026-11-20";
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
// The Monday of the week that holds a date (the Workload grid's weeks).
export const weekStart = (d) => {
  const dow = new Date(d.slice(0, 10) + "T12:00:00Z").getUTCDay();
  return addDays(d, -((dow + 6) % 7));
};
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
export let teams = definitions.map(([id, name, sourceId, icon, split]) => {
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
/*
 * 7 Oct 2026: who from each team works on a project, and on what now. Feeds
 * the Overview's Team readiness table, where each team is one row with its
 * people under it (a team with two people on the project shows once, not
 * twice).
 *
 * A person is on the project when they hold a deliverable-level assignment
 * (ASSIGNMENTS: the bundle's assignments offline, the service's connected)
 * on one of the project's deliverables, or, for a project planned as weekly
 * hours (ALLOCATIONS rows with a person), an allocation on it. They are listed under the functional
 * team they belong to (teams[].members), the same grouping the Workload tab
 * uses. Shared capacity units (is_unit) are capacity, not people, and are
 * left out.
 *
 * "What they work on now" is the assignment that covers the snapshot date;
 * if none does, the next one to start; if none is left, the last one, which
 * is finished. Its deliverable gives the phase (p.data.phases, labelled
 * L0…L9 in the synthetic launch). Computed at render, never stored (I-13).
 *
 * Returns { [teamId]: [{ person, when: "now" | "next" | "done", from, to,
 * commitment, phase }] }, people in the order of the team's roster;
 * `commitment` is null when an allocated person's team owns no deliverable
 * in that period.
 */
export function projectStaff(p) {
  const commitments = Object.fromEntries(p.data.commitments.map((c) => [c.id, c])),
    phases = p.data.phases || [],
    phaseById = Object.fromEntries(phases.map((ph) => [ph.id, ph])),
    phaseOn = (date) =>
      phases.find((ph) => ph.planned_start <= date && ph.planned_end >= date) ||
      (date < (phases[0]?.planned_start || "") ? phases[0] : phases.at(-1)) ||
      null,
    byPerson = {};
  // Deliverable-level assignments (the launch).
  for (const a of ASSIGNMENTS)
    if (commitments[a.commitment_id])
      (byPerson[a.resource_id] ||= []).push({ from: a.effective_from, to: a.effective_to, commitmentId: a.commitment_id });
  // Person-level allocation rows (a project planned in Ripple, such as the
  // sample "Search refresh"), for people with no assignment on this project.
  const assigned = new Set(Object.keys(byPerson));
  for (const r of [...ALLOCATIONS, ...STAFFED])
    if (r.project_id === p.id && r.person_id && !assigned.has(r.person_id))
      (byPerson[r.person_id] ||= []).push({ from: r.from, to: r.to, commitmentId: null });
  const out = {};
  for (const t of teams)
    for (const m of t.members) {
      if (m.is_unit || !byPerson[m.id]) continue;
      const mine = [...byPerson[m.id]].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to)),
        now = mine.find((a) => a.from <= SNAPSHOT && a.to >= SNAPSHOT),
        next = mine.find((a) => a.from > SNAPSHOT),
        pick = now || next || mine.at(-1),
        when = now ? "now" : next ? "next" : "done",
        // The phase: the assigned deliverable's, else the phase the period
        // falls in (today's for current work, else where it starts or ended).
        phase = pick.commitmentId
          ? phaseById[commitments[pick.commitmentId].phase_id] || null
          : phaseOn(when === "now" ? SNAPSHOT : when === "next" ? pick.from : pick.to),
        // The deliverable: the assigned one, else the team's deliverable in
        // that phase whose window overlaps the period (none if the team owns
        // nothing there).
        commitment = pick.commitmentId
          ? commitments[pick.commitmentId]
          : p.data.commitments.find(
              (c) =>
                c.owner_team_id === t.id &&
                (!phase || c.phase_id === phase.id) &&
                c.planned_start <= pick.to &&
                c.planned_end >= pick.from,
            ) || null;
      (out[t.id] ||= []).push({ person: { ...m, functionalTeam: t }, when, from: pick.from, to: pick.to, commitment, phase });
    }
  return out;
}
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
/*
 * ERD v2 personas (25 Sep 2026): the people who can use Ripple come from the
 * data, not from a list in code. PKG-0002's users are role labels ("Team
 * manager, Product Data"), so the synthetic names the app shows are kept
 * here for the non-team users and come from the bundle's team managers for
 * the rest. A person's roles are their role assignments active at the
 * snapshot (from, to); their view (P1 program manager, P2 team manager, P3
 * leadership) and their rights follow from the roles (rights.js): the
 * team's own model of 11 Sep, a persona is what someone sees, a role is
 * what they may do, and one person can hold several (the product and
 * category manager also owns the launch scope; the platform manager is also
 * the cutover lead). Engineers are the bundle's resources and have no login
 * (engineering-manager sponsor, 18 Sep, 31:09), so they are not listed.
 */
const DISPLAY = {
  "USR-001": ["Maya Thompson", "Program Manager"],
  "USR-002": ["Daniel Brooks", "VP, Digital Commerce"],
  "USR-030": ["Alex Morgan", "Portfolio Director"],
  "USR-031": ["Sarah Chen", "Engineering Director"],
  "USR-032": ["Omar Haddad", "Project Manager, Search & Merchandising"],
};
const activeAt = (a) => a.from <= SNAPSHOT && (!a.to || a.to >= SNAPSHOT);
function buildPeople() {
  const order = ["PROGRAM_MANAGER", "LEADERSHIP", "PORTFOLIO_MANAGER", "TEAM_MANAGER", "PROJECT_MANAGER"];
  const list = history.users
    .filter((u) => u.active && !u.is_author && u.id !== "USR-003")
    .map((u) => {
      const roles = history.role_assignments
        .filter((a) => a.user_id === u.id && activeAt(a))
        .map((a) => ({
          id: a.id,
          role: a.role,
          team_id: a.team_id,
          teams: a.team_id ? teams.filter((t) => t.sourceId === a.team_id).map((t) => t.id) : [],
          milestone_id: a.milestone_id,
          launch_id: a.launch_id,
        }));
      const managed = roles.find((r) => r.role === "TEAM_MANAGER"),
        t = managed && source.teams.find((x) => x.id === managed.team_id),
        [name, title] = DISPLAY[u.id] || (t ? [t.manager, t.manager_title] : [u.name, ""]),
        view = viewOf(roles);
      return { id: u.id, name, title, roles, view, role: view, teams: teamsOf(roles), has_login: true };
    })
    .filter((x) => x.roles.length);
  const rank = (x) => {
      const i = order.findIndex((r) => x.roles.some((y) => y.role === r));
      return i < 0 ? order.length : i;
    },
    teamOrder = (x) => {
      const r = x.roles.find((y) => y.role === "TEAM_MANAGER" || y.role === "PROJECT_MANAGER");
      return r ? source.teams.findIndex((t) => t.id === r.team_id) : 99;
    };
  return list.sort((a, b) => rank(a) - rank(b) || teamOrder(a) - teamOrder(b) || a.id.localeCompare(b.id));
}
export let people = buildPeople();
export let personas = people;
export const person = (id) => people.find((x) => x.id === id) || null;
// Rights, from the person's roles (rights.js): can(me, "edit_plan", teamId).
export const can = (me, right, target) => canPure(me, right, target);
// Saved states from before ERD v2 name the persona by an old id ("maya",
// "daniel", or a team id for its manager); map them so nothing breaks.
const OLD_PERSONA_IDS = { maya: "USR-001", alex: "USR-030", daniel: "USR-002", sarah: "USR-031" };
export function personaFor(id) {
  if (person(id)) return person(id);
  if (OLD_PERSONA_IDS[id]) return person(OLD_PERSONA_IDS[id]) || people[0];
  return (
    people.find((x) => x.roles.some((r) => r.role === "TEAM_MANAGER" && r.teams.includes(id))) ||
    people[0]
  );
}
export function baseline() {
  const data = clone(source);
  data.commitments.forEach((c) => {
    c.source_team_id = c.owner_team_id;
    c.owner_team_id = mapTeam(c);
    c.owner_team_name = team(c.owner_team_id).name;
  });
  relabelPhases(data);
  return {
    id: "launch-f",
    name: "Product launch",
    subtitle: "Family F → Channel W",
    // 7 Oct 2026: no tagline; the scope and the team count are on the
    // Overview's metric cards.
    description: "",
    owner: "Maya Thompson",
    start: "2026-09-28",
    target: "2027-01-08",
    teamIds: teams.map((t) => t.id),
    isBaseline: true,
    data,
  };
}
/*
 * 7 Oct 2026: the offline build's second project, "Search refresh" (8 teams,
 * 10 people), from src/data/project_b.json. A browser that saved its state
 * before this project existed gets it added on load; a saved copy of it is
 * replaced by the file's, so the sample always matches the export.
 */
export const sampleProject = () => {
  const p = clone(projectBStatic.project);
  relabelPhases(p.data);
  return p;
};
const withSample = (projects) => [
  ...projects.filter((p) => p.id !== projectBStatic.project.id),
  sampleProject(),
];
export function initial() {
  if (LIVE) {
    // Stage 3: the server's workspace, plus the viewer's own layout choices.
    let prefs = {};
    try {
      prefs = JSON.parse(localStorage.getItem("ripple.api.v1") || "{}") || {};
    } catch {}
    const projects = LIVE_DATA.projects,
      fallback = projects.find((p) => p.isBaseline) || projects[0];
    return {
      projects,
      current: projects.some((p) => p.id === prefs.current) ? prefs.current : fallback?.id,
      personaId: LIVE_DATA.actor ? LIVE_DATA.actor.id : "USR-001",
      allocations: {},
      approvals: [],
      activity: [],
      timeline: prefs.timeline || {},
      notifications: [],
      acks: Object.fromEntries(LIVE_DATA.notifications.filter((n) => n.ack).map((n) => [n.id, n.ack])),
      plans: {},
      planNote: prefs.planNote || "",
      draft: prefs.draft || null,
    };
  }
  try {
    const s = JSON.parse(
      localStorage.getItem("ripple.react.v4") ||
        localStorage.getItem("ripple.frontend.v3") ||
        "null",
    );
    if (s?.projects?.length)
      return {
        // 7 Oct 2026: the launch project's description always comes from
        // baseline() above, never from the copy saved in this browser, so a
        // removed tagline cannot come back from an older save.
        projects: withSample(
          s.projects.map((p) => (p.isBaseline ? { ...p, description: baseline().description } : p)),
        ).map((p) => (relabelPhases(p.data), p)),
        current: s.current || s.projects[0].id,
        personaId: s.personaId || "USR-001",
        allocations: s.allocations || {},
        // ERD v2 personas: gate sign-offs recorded in the app (APPROVAL
        // rows with target MILESTONE, kind GATE_OUTCOME), beside the
        // package's own approvals.
        approvals: s.approvals || [],
        activity: s.activity || [],
        timeline: s.timeline || {},
        // P10/P20 (wireframe build): impact notifications raised in the app,
        // and each persona's acknowledgements or disputes of a notification.
        notifications: s.notifications || [],
        acks: s.acks || {},
        // P18/P19 (wireframe build): resource plans per team on the project
        // being built, and the program manager's roll-up note.
        plans: s.plans || {},
        planNote: s.planNote || "",
        // P18/P19: the project on the builder canvas, so the plan flow
        // survives the persona switch it depends on.
        draft: s.draft || null,
        // Role views (29 Sep 2026), ERD v2 records entered in Ripple:
        // PERSON rows a team manager adds, AVAILABILITY rows (time off)
        // and CHANGE_LOG rows (a deliverable's lifecycle moves). They sit
        // in the one state every view reads, so an entry in one role's view
        // reaches the others (applyEntered below; roles/store.ts).
        people: s.people || [],
        availability: s.availability || [],
        changeLog: s.changeLog || [],
        // 9 Oct 2026: cover approved through a staffing request (staffing.ts).
        staffed: s.staffed || [],
      };
  } catch {}
  return {
    projects: [baseline(), sampleProject()],
    current: "launch-f",
    personaId: "USR-001",
    allocations: {},
    approvals: [],
    activity: [],
    timeline: {},
    notifications: [],
    acks: {},
    plans: {},
    planNote: "",
    draft: null,
    people: [],
    availability: [],
    changeLog: [],
    staffed: [],
  };
}
/*
 * Records entered in Ripple, laid over the bundle (role views, 29 Sep 2026).
 *
 * The bundle's resources are the seeded roster; ERD v2 PERSON and
 * AVAILABILITY rows a team manager enters live in state.people and
 * state.availability. Every reader in the app (capacity cards, the Workload
 * grid, the person sheet, the org chart, the team manager's page) reads a
 * team's people from teams[].members and a person's time off from
 * member.availability, so this lays the entered rows over those two lists:
 * a person added on the team page is on the program manager's Workload
 * grid, and time off logged by a team manager is on the program manager's
 * person sheet, with no second code path. Idempotent (the rows are applied
 * over a copy of the seeded lists taken once); called at the top of each
 * view's render with the state it is about to draw. Frontend-only: the
 * backend replaces this with a query over the same two tables.
 */
const SEEDED_MEMBERS = new Map(teams.map((t) => [t.id, t.members.slice()]));
const SEEDED_AVAILABILITY = new Map(
  teams.flatMap((t) => t.members.map((m) => [m.id, (m.availability || []).slice()])),
);
const LEVEL_CODE = { junior: "JUNIOR", mid: "MID", senior: "SENIOR", lead: "LEAD" };
let enteredKey = null;
export function applyEntered(state) {
  // Connected to the Ripple service (Stage 3), people and time off are server
  // records: the workspace already carries them in teams[].members, and the
  // seeded lists above are the offline bundle's, so nothing is laid over.
  if (LIVE) return;
  STAFFED = state?.staffed || [];
  const people = state?.people || [],
    avail = state?.availability || [],
    key = JSON.stringify([people, avail]);
  if (key === enteredKey) return;
  enteredKey = key;
  for (const t of teams) {
    const added = people
      .filter((p) => p.team_id === t.id)
      .map((p) => ({
        id: p.person_id,
        name: p.name,
        title: p.title,
        seniority: LEVEL_CODE[p.level] || "MID",
        team_id: t.sourceId,
        capacity: Math.min(1, (Number(p.weekly_hours) || 40) / 40),
        weekly_hours: Number(p.weekly_hours) || 40,
        is_unit: false,
        skills: [],
        availability: [],
        on_leave: false,
        entered: true,
      }));
    t.members = [...SEEDED_MEMBERS.get(t.id), ...added];
  }
  for (const t of teams)
    for (const m of t.members)
      m.availability = [
        ...(SEEDED_AVAILABILITY.get(m.id) || []),
        ...avail
          .filter((a) => a.person_id === m.id)
          .map((a) => ({
            from: a.from_date,
            to: a.to_date,
            fraction: a.fraction,
            reason: a.reason,
            id: a.availability_id,
            entered: true,
          })),
      ];
}
export const status = (c, data) =>
  LIVE && c.health ? c.health : window.RippleLogic.commitmentStatus(c, { data });
// A gate's computed health (D08, D09): the server's when connected.
export const gateStatus = (ms, data) =>
  LIVE && ms.health ? ms.health : window.RippleLogic.gateStatus(ms, { data });
export const attention = (data) =>
  LIVE && data.attention ? data.attention : window.RippleLogic.attentionItems(data, {}).items;
// 20 Nov 2026: a delivered or closed deliverable is 100 % even with no check-in (the
// Search refresh's brief, B-01, delivered on its first week), so a tile never reads
// "0 %" beside "1 of 10 complete".
export const pct = (c) =>
  done(c)
    ? 100
    : c.latest_update?.total
    ? Math.min(
        100,
        Math.round((c.latest_update.done / c.latest_update.total) * 100),
      )
    : 0;
export const done = (c) => ["DELIVERED", "CLOSED"].includes(c.state);
// ERD v2 personas: the owning team's manager or its project manager may
// enter a check-in on a deliverable (rights.js edit_forecast).
export const editable = (c, me) => canPure(me, "edit_forecast", c.owner_team_id);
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
/*
 * h79 (A/B round 13, 19 Nov 2026): a status says why, in plain words.
 *
 * WHY: Team progress showed "Blocked" or "At risk" with no reason, so the
 * program manager (P1, 02_… §3.4 "which team is slipping, and why?") had to
 * open the team, then a deliverable, to learn what the pill meant. The
 * reason was already computed: RippleLogic.commitmentStatus (offline) and the
 * server's health (connected, services/health.py) both return a `reason`
 * string such as "Forecast 2026-11-25 past planned end 2026-11-13; Feeds
 * overdue gate G2A". Nothing new is decided here; the string is only reworded.
 *
 * HOW: the reasons are joined with "; ", but a risk's own name may contain
 * "; " too, so the string is split only where a known reason starts. The most
 * telling reason is kept: an open blocker, then a late forecast (with the
 * number of days), then an open risk, then an overdue checkpoint it feeds.
 * Computed on every render, stored nowhere (invariant I-13).
 */
const REASON_START = /; (?=Forecast \d|Open risk: |Open blocker: |Feeds overdue gate |Past planned end)/;
export function plainReason(reason) {
  if (!reason) return "";
  const parts = String(reason).split(REASON_START),
    pick = (re) => parts.find((s) => re.test(s));
  const blocker = pick(/^Open blocker: /);
  if (blocker) return blocker.replace(/^Open blocker: /, "");
  const late = pick(/^Forecast \d/),
    m = late && late.match(/^Forecast (\S+) past planned end (\S+)/);
  if (m) {
    const n = days(m[2], m[1]);
    return `Forecast ${fmt(m[1])}, ${n} day${n === 1 ? "" : "s"} after plan`;
  }
  const risk = pick(/^Open risk: /);
  if (risk) return risk.replace(/^Open risk: /, "");
  const gate = pick(/^Feeds overdue gate /);
  if (gate) return gate.replace(/^Feeds overdue gate (.+)$/, "Feeds overdue checkpoint $1");
  return parts[0];
}
/**
 * The deliverable that gives a team its blocked or at-risk health, with the
 * reason in plain words, and how many others share that health. Null when the
 * team is on track or complete.
 */
export function teamReason(id, data) {
  const level = teamHealth(id, data);
  if (level !== "blocked" && level !== "at_risk") return null;
  const flagged = data.commitments
    .filter((c) => c.owner_team_id === id && c.state !== "CANCELLED")
    .map((c) => ({ c, s: status(c, data) }))
    .filter((x) => x.s.level === level);
  if (!flagged.length) return null;
  // The strongest reason among them names the team's cause: a blocker, then a
  // late forecast, then a risk, then an overdue checkpoint (as plainReason).
  const rank = (r = "") =>
    /Open blocker: /.test(r) ? 0 : /Forecast \d/.test(r) ? 1 : /Open risk: /.test(r) ? 2 : /Feeds overdue gate /.test(r) ? 3 : 4;
  const { c, s } = flagged.slice().sort((a, b) => rank(a.s.reason) - rank(b.s.reason))[0];
  return { label: c.label, name: c.name, text: plainReason(s.reason), more: flagged.length - 1 };
}
/*
 * ERD v2, step 2 (25 Sep 2026): one record for a person's hours against a
 * project. The engineering-manager sponsor, 18 Sep, 36:37: "40 hours is
 * 100 % ... If 20 is going to project A and 20 is going to project B, there
 * you go, that's 100 %. It's an individual's hours allocation against the
 * project is all that we're modeling here, nothing more." Until this change
 * the hours lived in three places that did not join: the bundle's
 * deliverable-level assignments (read by resourceDay), the team-level
 * "additional hours" in state.allocations (read by capacity and budget) and
 * the named people on a plan for a project built in Ripple (read by
 * plannedHours on the person sheet only). allocationRows() is now the single
 * list every reader uses. It is computed on every call and stored nowhere
 * (I-13).
 *
 * The rows, in order:
 *  (a) the baseline launch: src/data/allocations.json, derived from
 *      assignments.json by tools/derive-allocations.mjs so the numbers are
 *      the ones the app showed before (tests/allocations.test.mjs proves the
 *      equality on every resource and every day);
 *  (b) PLAN rows: for each project built in Ripple and each team on its plan,
 *      one row per named person, a standing weekly figure from the project's
 *      start to its target (the team manager plans "per resource per
 *      project", 18 Sep, 32:25);
 *  (c) TEAM_LEVEL rows: the team hours in state.allocations ("Additional
 *      hours / week" on a team sheet, or the hours of a plan that names
 *      nobody) for a project whose plan names nobody on that team.
 *      createProject writes both the team hours and the named people for
 *      the same team, so a team with named people is represented by (b)
 *      alone; counting both would double the hours. A team-level row has
 *      person_id null and is never counted for a person; capacity() adds it
 *      for the team, as before.
 */
// Offline, the sample project's person-level rows sit beside the launch's.
export let ALLOCATIONS = [...allocations.rows, ...projectBStatic.allocations];
export function allocationRows(state) {
  if (!state) return [...ALLOCATIONS, ...STAFFED];
  // 9 Oct 2026: cover a team manager approved (staffing.ts) is a person-level
  // row too, so it counts in Workload, capacity and the person sheet.
  return mergeRows(ALLOCATIONS, stateRows(state.projects, state.allocations), state.staffed || []);
}
/*
 * 9 Oct 2026: the approved cover rows of the state the screens are drawing
 * (state.staffed, staffing.ts), set by applyEntered so readers that take no
 * state (projectStaff) see them too. Offline only; connected, the service's
 * workspace is the record.
 */
let STAFFED = [];
/*
 * A person's capacity and allocated hours on one day. `state` is optional:
 * with it, the hours include the projects built in Ripple (PLAN rows);
 * without it, the baseline launch only, which is what every caller had
 * before ERD v2. hours_per_week / 5 on a day equals the old
 * effort_fraction * 8, so the baseline figures do not move.
 */
export function resourceDay(r, date, state) {
  if (LIVE) {
    const row = liveRow(r.id), i = liveDay(date);
    return row && i >= 0 ? { capacity: row.cap[i], hours: row.dem[i] } : { capacity: 0, hours: 0 };
  }
  const avail = r.availability?.find((a) => a.from <= date && a.to >= date);
  const capacity = (avail ? avail.fraction : r.capacity) * 8;
  const hours = hoursOnDay(allocationRows(state), r.id, date);
  return { capacity, hours };
}
// The hours one allocation row gives a person in a week, day by day, on the
// person's working days and not on a day they are fully away: the same rule
// assignmentHours applies to the deliverable-level rows.
export function allocationHours(row, person, dates) {
  const teamId = personTeam(person)?.id;
  return allocationHoursPure(
    row,
    person,
    dates,
    (d) => isWorkday(teamId, d),
    availabilityOn,
  );
}
// The projects a person is allocated to in a week, for the three-state word
// ("assigned to one or more projects at some allocation", 18 Sep, 34:39).
export function personProjects(state, person, dates) {
  if (LIVE) {
    const row = liveRow(person.id);
    if (!row) return [];
    return Object.entries(row.proj)
      .filter(([, hours]) => dates.some((d) => (hours[liveDay(d)] || 0) > 0))
      .map(([id]) => id);
  }
  return projectsOf(allocationRows(state), person.id, dates);
}
/*
 * ERD v2 follow-up (25 Sep 2026): a person's standing load across projects,
 * for the flag at the moment hours are typed for them (Builder plan panel)
 * and for the over-capacity notification when a project is created. The
 * window is the project being planned (its start to its target; a draft
 * starts on NEW_PROJECT_START): the person's peak baseline week inside it
 * plus every other plan that overlaps it. `excludeProjectId` leaves out the
 * project being planned so its own hours are not counted twice. Computed on
 * every call, nothing stored (I-13).
 */
export const NEW_PROJECT_START = "2026-11-23";
export function personLoad(state, person, excludeProjectId, window) {
  const w = window || { from: NEW_PROJECT_START, to: addDays(NEW_PROJECT_START, 13 * 7) };
  return standingLoad(
    allocationRows(state),
    person.id,
    w,
    resourceDay(person, w.from).capacity * 5,
    excludeProjectId,
  );
}
// The people a project's plans put over their weekly capacity, with the
// figures behind the flag. Flagged, never refused (18 Sep, 21:04).
export function overCapacity(state, project) {
  const out = [];
  for (const [teamId, r] of Object.entries(project?.plan || {}))
    for (const [personId, h] of Object.entries(r?.people || {})) {
      const person = team(teamId)?.members.find((m) => m.id === personId);
      if (!person || !(Number(h) > 0)) continue;
      const load = personLoad(state, person, project.id, { from: project.start, to: project.target }),
        over = load.assigned + Number(h) - load.capacity;
      if (over > 0) out.push({ person, teamId, hours: Number(h), load, over });
    }
  return out;
}
export function capacity(id, state) {
  if (LIVE) {
    const t = team(id),
      week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(SNAPSHOT), i)),
      sum = (key) =>
        (t?.members || []).reduce((s, r) => {
          const row = liveRow(r.id);
          return s + (row ? week.reduce((x, d) => x + (liveDay(d) >= 0 ? row[key][liveDay(d)] : 0), 0) : 0);
        }, 0),
      available = Math.round(sum("cap") * 10) / 10,
      assigned = Math.round(sum("dem") * 10) / 10;
    return {
      available,
      assigned,
      free: Math.max(0, Math.round((available - assigned) * 10) / 10),
      load: available ? Math.round((assigned / available) * 100) : 0,
    };
  }
  const t = team(id);
  const available = t.members.reduce(
    (s, r) => s + resourceDay(r, SNAPSHOT).capacity * 5,
    0,
  );
  /*
   * The team's assigned hours: each member's baseline-launch hours in the
   * snapshot week, plus every standing allocation of this team on a project
   * built in Ripple or entered on a team sheet (PLAN and TEAM_LEVEL rows),
   * regardless of their dates. The card is the manager's standing view, not
   * a calendar week: the engineering-manager sponsor, 18 Sep, 33:24: "If I
   * can tell I've got someone committed for the next four weeks at 40 hours,
   * I shouldn't staff them." Before ERD v2 the same figure came from
   * state.allocations, which createProject kept equal to the sum of the
   * named people's hours, so the numbers on this card are unchanged; the
   * Workload grid and the person sheet, which are calendar weeks, read the
   * dated rows through resourceDay and allocationHours instead.
   */
  const base = t.members.reduce(
    (s, r) => s + resourceDay(r, SNAPSHOT).hours * 5,
    0,
  );
  const extra = standingTeamHours(allocationRows(state), id);
  const assigned = base + extra;
  return {
    available,
    assigned,
    free: Math.max(0, available - assigned),
    load: available ? Math.round((assigned / available) * 100) : 0,
  };
}
/*
 * c6-04 (slice 6, 19 Sep 2026): the demo hourly rates by seniority, in one
 * exported table so every cost on every surface (the labour estimate below,
 * the person sheet, the What-if resource option and the new-project roll-up)
 * prices the same way, and so the data package's assumption register has one
 * line to cite. Synthetic figures in US dollars: not the sponsor's and not the
 * sponsors'. The formula the sponsors confirmed on 18 Sep is rate per level
 * times hours (cybersecurity sponsor 17:11, engineering-manager sponsor
 * 17:15), derived from inputs rather than a fixed average (17:37).
 */
export let RATES = { LEAD: 150, SENIOR: 120, MID: 90, JUNIOR: 60 };
export let UNIT_RATE = 100;
/*
 * A team's blended demo rate: the mean of its members' seniority rates. Used
 * wherever a plan is stated per team and the people are not yet named (the
 * new-project roll-up, a builder project's labour figure, a team manager's
 * support request in the What-if sheet), so the cost still derives from who
 * is on the team instead of a flat figure. Computed on every call (I-13).
 */
export function teamRate(teamId) {
  const members = team(teamId)?.members || [];
  if (!members.length) return RATES.MID;
  const sum = members.reduce(
    (s, m) => s + (m.is_unit ? UNIT_RATE : RATES[m.seniority] || RATES.MID),
    0,
  );
  return Math.round(sum / members.length);
}
export function budget(p, state) {
  if (LIVE) return p.data.cost ? p.data.cost.forecast_total : 0;
  // The offline sample project carries the service's computed cost.
  if (p.data.cost) return p.data.cost.forecast_total;
  if (!p.isBaseline)
    return p.teamIds.reduce(
      (sum, id) =>
        sum +
        (state.allocations[p.id + ":" + id] || 0) *
          teamRate(id) *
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
        (r?.is_unit ? UNIT_RATE : RATES[r?.seniority] || RATES.MID)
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
export function createProject(draft, me, plans) {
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
  const start = NEW_PROJECT_START;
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
  /*
   * 13 Nov 2026: the planned windows follow the handoffs (layout.js). Until
   * now every deliverable took the whole of its phase as its window while the
   * dependencies above ran them one after another, so the service (D01:
   * each deliverable keeps its working days and starts after the work it
   * waits for) forecast a new project weeks past the target it was created
   * with: "53d late" on the hub tile, the Overview and the employee's My
   * projects before anyone had done anything. Each deliverable now gets the
   * weekdays of its own level in the chain, so a plan nobody has touched yet
   * is forecast on its target. The phase a deliverable belongs to is the one
   * it finishes in (so no phase is forecast past its own window by work that
   * merely began in it), and its first forecast is its own planned end.
   */
  // 19 Nov 2026: no work is planned on a company holiday (layout.js); the
  // service's calendars carry them when connected (D01), none offline.
  const holidays = new Set((LIVE && LIVE_DATA?.calendars?.MON_FRI?.holidays) || []);
  const windows = layOutByDependency(commitments.map((c) => c.id), dependencies, start, target, (d) => holidays.has(d));
  for (const c of commitments) {
    const w = windows[c.id],
      phase = phases.find((p) => p.planned_start <= w.end && p.planned_end >= w.end) || phases.at(-1);
    c.planned_start = w.start;
    c.planned_end = w.end;
    c.phase_id = phase.id;
    c.phase_label = phase.label;
    c.latest_update.forecast = w.end;
  }
  // The readiness gate waits for the delivery teams' work (its feeders); if
  // the chain puts that work after the usual review date, the gate moves with
  // it rather than being planned before the work it checks.
  const ready = commitments
    .filter((c) => c.feeds_milestones.includes("NEW-READY"))
    .reduce((latest, c) => (c.planned_end > latest ? c.planned_end : latest), review);
  // P18: the hours the team managers stated on the canvas become the new
  // project's allocations, so budget() and the capacity cards read them.
  const allocations = {},
    // c6-04 fix: the people each team manager named, kept on the project so
    // the person sheet can attribute the hours (M.plannedHours).
    plan = {};
  for (const id of ids) {
    const r = (plans || {})[DRAFT + ":" + id];
    if (r?.hours > 0) allocations["project-" + uid + ":" + id] = Number(r.hours);
    if (r?.people && Object.keys(r.people).length)
      plan[id] = {
        people: { ...r.people },
        by: r.by || null,
        at: r.at || null,
        // ERD v2, step 3: the plan the team manager entered is accepted
        // with the project (11 Sep, 24:44: the program manager cannot
        // change the headcount or the plan, only accept it as the aggregate).
        state: "ACCEPTED",
        requested_by: r.requested_by || null,
        requested_at: r.requested_at || null,
        entered_by: r.entered_by || null,
        entered_at: r.entered_at || null,
        accepted_by: me?.id || null,
        accepted_at: new Date().toISOString(),
      };
  }
  const project = {
    id: "project-" + uid,
    allocations,
    plan,
    name: draft.name.trim(),
    subtitle: "Product launch",
    description: "",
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
          planned_date: ready,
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
  relabelPhases(project.data);
  return project;
}

/*
 * Stage 3 (D11): the project the canvas built (createProject above), as the
 * structure the server creates. The server issues every ID, checks for cycles,
 * sets the target date, and asks each team for its resource plan. Gate
 * signers mirror the launch in the data package (Q9, answered by Aneesh on
 * 28 Sep 2026): the readiness gate is signed by the program manager who
 * creates the project, as the launch's G1 "Plan committed" is; the go-live
 * gate by that program manager together with the QA and Security managers,
 * as the launch's G5 "Go / No-go" is (D08: signers are explicit role
 * assignments, created here as GATE_APPROVER rows by the server).
 */
export function projectPayload(project, me) {
  const d = project.data,
    tm = (slug) => team(slug)?.sourceId || slug,
    phaseAt = (date) =>
      (d.phases.find((ph) => ph.planned_start <= date && ph.planned_end >= date) || d.phases.at(-1)).id;
  return {
    name: project.name,
    short_name: project.name,
    subtitle: project.subtitle,
    description: project.description,
    kind: "PRODUCT_LAUNCH",
    start: project.start,
    target: project.target,
    team_ids: project.teamIds.map(tm),
    // The service keeps the plan's own label; the screen label (phases.js) is display only.
    phases: d.phases.map((ph) => ({ key: ph.id, label: ph.source_label ?? ph.label, name: ph.name, start: ph.planned_start, end: ph.planned_end })),
    milestones: d.milestones.map((ms) => ({
      key: ms.id,
      label: ms.label,
      name: ms.name,
      kind: ms.kind,
      date: ms.planned_date,
      phase: phaseAt(ms.planned_date),
      criteria: (ms.criteria || []).map((c) => c.text),
      signer_team_ids: ms.id === "NEW-LIVE" ? [tm("qa"), tm("security")] : [],
      signer_person_ids: (ms.id === "NEW-READY" || ms.id === "NEW-LIVE") && me?.person_id ? [me.person_id] : [],
    })),
    deliverables: d.commitments.map((c) => ({
      key: c.id,
      label: c.label,
      name: c.name,
      outcome: c.outcome,
      owner_team_id: tm(c.owner_team_id),
      phase: c.phase_id,
      start: c.planned_start,
      end: c.planned_end,
      criteria: (c.acceptance_criteria || []).map((a) => a.text),
      feeds: c.feeds_milestones || [],
    })),
    dependencies: d.dependencies.map((e) => ({ upstream: e.predecessor, downstream: e.successor, lag_days: e.lag_days || 0 })),
    request_plans: true,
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
 * scheduled finish lands after it, and never before a checkpoint planned
 * earlier (19 Nov 2026) — the same rule the What-if sheet applies for its
 * "Launch forecast" (impact.js gateDates). Nothing is stored:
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
  if (LIVE) {
    const s = p.data.schedule;
    if (!s || !s.launch_forecast) return null;
    // 19 Nov 2026 (backend services/absence.py): a recorded absence moves the
    // forecast by itself; the service says who is away and the date without them.
    // "Lena Fischer away", "Kevin Wu moved off", "Will Hastings double-booked" (absence.py reasons).
    // 20 Nov 2026: only the people whose waiting work moves a deliverable (moves_deliverable);
    // a conflict the slack absorbs is the Assistant's to list, not the reason go-live moved.
    const away = [...new Set((s.absences || []).filter((a) => a.moves_deliverable !== false).map((a) => `${a.name} ${a.reason || "away"}`))];
    return {
      date: s.launch_forecast,
      days: days(p.target, s.launch_forecast),
      workingDays: s.launch_vs_target ? s.launch_vs_target.working_days : null,
      computed: true,
      away,
      withoutAbsences: s.launch_without_absences || s.launch_forecast,
    };
  }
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
  // 19 Nov 2026: the checkpoints are chained (impact.js gateDates, the same rule
  // as the service's schedule.milestone_forecast): go-live is never forecast
  // before a checkpoint planned earlier, such as release readiness.
  const date = window.RippleImpact.gateDates(p.data, scheduled)[launch.id];
  // days > 0 means the forecast lands after the communicated target.
  return { date, days: days(p.target, date), computed: true };
}

/*
 * ---------------------------------------------------------------------------
 * PKG-0002 history (added 17 Sep 2026 for the wireframe build; see
 * tools/derive-history.mjs and docs/ui-review/23_…).
 *
 * The frontend bundle is one snapshot. src/data/ripple.history.json carries the
 * PKG-0002 collections that the bundle never had: every state change
 * (status_history), the check-in trail per commitment (progress_updates), who
 * holds which role (role_assignments, including the GATE_APPROVER required on
 * each gate), and the approvals with their approver. Everything below is a
 * pure read over that file joined to the bundle by record id; nothing is
 * stored, and status is still computed live (invariant I-13).
 * ---------------------------------------------------------------------------
 */
export let HISTORY = history;
// Distinct check-in dates in the progress trail (weekly Fridays, Jan 15 → Mar 5).
const checkinDates = () =>
  [...new Set(history.progress_updates.map((u) => u.as_of.slice(0, 10)))].filter((d) => d <= SNAPSHOT).sort();
export let CHECKINS = checkinDates();
const STATE_WORDS = {
  DRAFT: "Draft",
  PROPOSED: "Proposed",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In progress",
  DELIVERED: "Delivered",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
  DECLARED: "Declared",
  ACKNOWLEDGED: "Acknowledged",
  CONFIRMED: "Confirmed",
  SATISFIED: "Satisfied",
  REJECTED: "Rejected",
  PLANNED: "Planned",
  OPEN: "Open",
  PASSED: "Passed",
  FAILED: "Failed",
  WAIVED: "Waived",
  REACHED: "Reached",
  MET: "Met",
  NOT_MET: "Not met",
  AGREED: "Agreed",
  CHANGED: "Changed",
  RETIRED: "Retired",
  ESCALATED: "Escalated",
  RESOLVED: "Resolved",
  PENDING: "Pending",
  RECEIVED: "Received",
  DISPUTED: "Disputed",
  APPROVED: "Approved",
  QUALIFIED: "Qualified",
  DEFINED: "Defined",
  COMMITTED: "Committed",
  ACTIVE: "Active",
};
// Display word for a stored state code; the code itself is never changed.
export const stateWord = (s) =>
  s ? STATE_WORDS[s] || s.replaceAll("_", " ").toLowerCase() : "—";
export const REASON_WORDS = {
  ON_PLAN: "On plan",
  SCOPE_GREW: "Scope grew",
  CAPACITY_LOST: "Capacity lost",
  DEPENDENCY_LATE: "Dependency late",
  QUALITY_REWORK: "Quality rework",
  EXTERNAL_INPUT_LATE: "External input late",
  ESTIMATE_REVISED: "Estimate revised",
  OTHER: "Other",
};
export const AVAILABILITY_WORDS = {
  PTO: "PTO",
  LEAVE: "Leave",
  TRAINING: "Training",
  ONBOARDING: "Onboarding",
  PARTIAL_ALLOCATION: "Part-time",
  OTHER: "Away",
  // ERD v2 AVAILABILITY.reason for time off entered in Ripple.
  PARTIAL: "Partial",
  OTHER_WORK: "Other work",
};
const ROLE_WORDS = {
  PROGRAM_MANAGER: "Program manager",
  TEAM_MANAGER: "Team manager",
  LEADERSHIP: "Leadership",
  LAUNCH_SCOPE_OWNER: "Launch scope owner",
  GATE_APPROVER: "Gate approver",
  CUTOVER_LEAD: "Cutover lead",
  REVIEWER: "Reviewer",
  PORTFOLIO_MANAGER: "Portfolio manager",
  PROJECT_MANAGER: "Project manager",
};
/*
 * PKG-0002 users are role labels ("Team manager, Product Data"), not people.
 * The frontend already carries a synthetic person per team manager
 * (source.teams[].manager) and per persona, so a history row is shown with
 * that name: the program manager is the P1 persona, leadership the P3
 * persona, each TEAM_MANAGER assignment its team's manager. The one manager
 * whose assignment ended (Content, 21 Feb) is labelled as the previous
 * manager so the handover stays visible.
 */
function buildNames() {
  const m = {
    "USR-000": "Ripple (rule)",
    "USR-003": "Sponsor reviewer",
  };
  for (const [id, [name]] of Object.entries(DISPLAY)) m[id] = name;
  for (const a of history.role_assignments)
    if (a.role === "TEAM_MANAGER") {
      const t = source.teams.find((t) => t.id === a.team_id);
      if (t) m[a.user_id] = a.to ? `Previous manager, ${t.name}` : t.manager;
    }
  return m;
}
let NAME_BY_USER = buildNames();
export const userName = (id) =>
  NAME_BY_USER[id] || history.users.find((u) => u.id === id)?.name || id;
export const roleAssignment = (id) =>
  history.role_assignments.find((a) => a.id === id);
// The source team a user manages (current assignment preferred), or null.
export function userSourceTeam(userId) {
  const as = history.role_assignments.filter(
      (a) => a.user_id === userId && a.role === "TEAM_MANAGER",
    ),
    a = as.find((x) => !x.to) || as[0];
  return a ? source.teams.find((t) => t.id === a.team_id) || null : null;
}
export function userTitle(userId) {
  const t = userSourceTeam(userId);
  if (t) return t.manager_title;
  const r = history.role_assignments.find(
    (a) => a.user_id === userId && a.role !== "GATE_APPROVER",
  );
  return r ? ROLE_WORDS[r.role] : "";
}
// Functional team ids (model.js teams) that a source team id maps to.
export const teamsOfSource = (sourceId) =>
  teams.filter((t) => t.sourceId === sourceId).map((t) => t.id);
/*
 * Gate sign-offs (wireframe proposal P8). The signers a gate requires are the
 * GATE_APPROVER role assignments on that milestone in PKG-0002 (one per
 * accountable team; G4 has three, G2C two, most gates one). A signer's state
 * is the outcome of their latest GATE_OUTCOME approval on the gate, or
 * PENDING when they have not recorded one. Computed on every call, never
 * stored (I-13); no sponsor approval is implied by any synthetic row.
 */
export function gateSignoffs(ms, state) {
  if (LIVE && ms.signers) {
    const rows = ms.signers.map((r) => {
      const t = teams.find((x) => x.sourceId === r.team_id);
      return {
        id: r.role_assignment_id,
        user_id: LIVE_DATA.userOfPerson[r.person_id] || null,
        name: r.name,
        title: r.title,
        teamName: t ? t.name : "Program",
        teamIds: t ? [t.id] : [],
        state: r.outcome,
        at: r.decided_at,
        rationale: r.rationale,
      };
    });
    return {
      required: rows,
      total: rows.length,
      signed: rows.filter((r) => r.state === "APPROVED").length,
      qualified: rows.filter((r) => r.state === "QUALIFIED").length,
      pending: rows.filter((r) => r.state === "PENDING").length,
      outcome: ms.outcome,
      outcomeReason: ms.outcome_reason,
      computed: true,
    };
  }
  const required = history.role_assignments.filter(
    (a) =>
      a.role === "GATE_APPROVER" &&
      a.milestone_id === ms.id &&
      (!a.to || a.to >= SNAPSHOT),
  );
  // ERD v2 personas: a signer's latest outcome is read across the package's
  // approvals and the ones recorded in the app ("Sign" on the gate card).
  const all = [...history.approvals, ...((state && state.approvals) || [])];
  const rows = required.map((a) => {
    const apr = all
        .filter(
          (x) =>
            x.kind === "GATE_OUTCOME" &&
            x.target_id === ms.id &&
            x.approver === a.id,
        )
        .sort((p, q) => q.as_of.localeCompare(p.as_of))[0],
      t = userSourceTeam(a.user_id),
      other = history.role_assignments.find(
        (x) => x.user_id === a.user_id && x.role !== "GATE_APPROVER",
      );
    return {
      id: a.id,
      user_id: a.user_id,
      name: userName(a.user_id),
      title: userTitle(a.user_id),
      teamName: t ? t.name : other ? ROLE_WORDS[other.role] : "Program",
      teamIds: t ? teamsOfSource(t.id) : [],
      state: apr ? apr.outcome : "PENDING",
      at: apr ? apr.as_of : null,
      rationale: apr ? apr.rationale : null,
    };
  });
  return {
    required: rows,
    total: rows.length,
    signed: rows.filter((r) => r.state === "APPROVED").length,
    qualified: rows.filter((r) => r.state === "QUALIFIED").length,
    pending: rows.filter((r) => r.state === "PENDING").length,
    computed: true,
  };
}
// The check-in trail of one commitment, oldest first (proposal P11).
export const forecastHistory = (commitmentId) =>
  history.progress_updates.filter((u) => u.commitment_id === commitmentId);
/*
 * Every recorded change as a readable event, newest first (proposals P11 and
 * P20). Sources: status_history rows resolved against the project's records,
 * plus forecast and progress moves derived from consecutive progress updates.
 * `since` / `until` are ISO timestamps or dates; a row is included when
 * since < at <= until. severity: 3 needs attention now, 2 worth a look,
 * 1 routine. Rows whose record is not in this project are skipped, so a new
 * project built in the app (no history) simply gets an empty list.
 */
export function historyEvents(data, since, until) {
  const cs = Object.fromEntries(data.commitments.map((c) => [c.id, c])),
    ms = Object.fromEntries((data.milestones || []).map((m) => [m.id, m])),
    deps = Object.fromEntries((data.dependencies || []).map((d) => [d.id, d])),
    hos = Object.fromEntries((data.handoffs || []).map((h) => [h.id, h])),
    imps = Object.fromEntries((data.impediments || []).map((i) => [i.id, i])),
    cons = Object.fromEntries(history.consumers.map((c) => [c.id, c])),
    crit = {};
  data.commitments.forEach((c) =>
    (c.acceptance_criteria || []).forEach(
      (a) => (crit[a.id] = { text: a.text, commitment_id: c.id }),
    ),
  );
  (data.milestones || []).forEach((m) =>
    (m.criteria || []).forEach(
      (a) => (crit[a.id] = { text: a.text, milestone_id: m.id }),
    ),
  );
  const sourceTeamName = (id) =>
      source.teams.find((t) => t.id === id)?.name || id,
    inWindow = (at) => (!since || at > since) && (!until || at <= until),
    out = [];
  for (const h of history.status_history) {
    if (!inWindow(h.at)) continue;
    // Stage 3: the server tags each change with its project; keep this project's.
    if (LIVE && h.project_id && data.meta?.project_id && h.project_id !== data.meta.project_id) continue;
    const ev = {
      id: h.id,
      at: h.at,
      source: h.source,
      by: h.by,
      byName: userName(h.by),
      note: h.note,
      from: h.from,
      to: h.to,
      entity: h.entity,
      record_id: h.record_id,
      severity: 1,
      kind: "other",
      title: `${h.entity.replaceAll("_", " ").toLowerCase()} ${h.record_id}`,
      detail: `${stateWord(h.from)} → ${stateWord(h.to)}`,
    };
    if (h.entity === "COMMITMENT") {
      const c = cs[h.record_id];
      if (!c) continue;
      // Delivered and cancelled are worth a look downstream (the thing a
      // team waits on arrived, or will not); proposed / accepted / started
      // are routine and stay in the history only.
      Object.assign(ev, {
        kind: "state",
        commitment_id: c.id,
        title: `${c.label} ${c.name}`,
        severity: h.to === "CANCELLED" ? 3 : h.to === "DELIVERED" ? 2 : 1,
      });
    } else if (h.entity === "DEPENDENCY") {
      const d = deps[h.record_id];
      if (!d) continue;
      const a = cs[d.predecessor],
        b = cs[d.successor];
      Object.assign(ev, {
        kind: "dependency",
        commitment_id: b?.id,
        title: `Dependency ${a?.label} → ${b?.label}`,
        severity: h.to === "REJECTED" ? 3 : 1,
      });
    } else if (h.entity === "COMMITMENT_CONSUMER") {
      const cc = cons[h.record_id],
        c = cc && cs[cc.commitment_id];
      if (!c) continue;
      const verb =
        {
          ACKNOWLEDGED: "acknowledged",
          RECEIVED: "confirmed receipt of",
          DISPUTED: "disputes",
          PENDING: "has not acknowledged",
        }[h.to] || h.to;
      Object.assign(ev, {
        kind: "ack",
        commitment_id: c.id,
        team_id: cc.team_id,
        title: `${sourceTeamName(cc.team_id)} ${verb} ${c.label} ${c.name}`,
        detail: h.note || `${stateWord(h.from)} → ${stateWord(h.to)}`,
        severity: h.to === "DISPUTED" ? 3 : 1,
      });
    } else if (h.entity === "MILESTONE") {
      const m = ms[h.record_id];
      if (!m) continue;
      Object.assign(ev, {
        kind: "gate",
        milestone_id: m.id,
        title: `Gate ${m.label} ${m.name}`,
        severity: h.to === "FAILED" ? 3 : h.to === "OPEN" ? 2 : 1,
      });
    } else if (h.entity === "ACCEPTANCE_CRITERION") {
      const a = crit[h.record_id];
      if (!a) continue;
      Object.assign(ev, {
        kind: "criterion",
        commitment_id: a.commitment_id,
        milestone_id: a.milestone_id,
        title: `Criterion ${stateWord(h.to).toLowerCase()}: ${a.text}`,
        detail: a.commitment_id
          ? `${cs[a.commitment_id].label} ${cs[a.commitment_id].name}`
          : ms[a.milestone_id]?.name,
        severity: 1,
      });
    } else if (h.entity === "HANDOFF") {
      const ho = hos[h.record_id];
      if (!ho) continue;
      const d = deps[ho.dependency_id],
        b = d && cs[d.successor];
      Object.assign(ev, {
        kind: "handoff",
        commitment_id: b?.id,
        handoff_id: ho.id,
        title: ho.name,
        detail: h.note || `${stateWord(h.from)} → ${stateWord(h.to)}`,
        severity: h.to === "CHANGED" ? 3 : 1,
      });
    } else if (h.entity === "IMPEDIMENT") {
      const im = imps[h.record_id];
      if (!im) continue;
      const word =
        h.to === "OPEN" && !h.from ? "raised" : stateWord(h.to).toLowerCase();
      Object.assign(ev, {
        kind: "impediment",
        commitment_id: im.commitment_id,
        impediment_id: im.id,
        title: `${im.kind === "BLOCKER" ? "Blocker" : "Risk"} ${word}: ${im.name}`,
        detail: im.description,
        severity:
          h.to === "RESOLVED"
            ? 1
            : im.kind === "BLOCKER" || h.to === "ESCALATED"
              ? 3
              : 2,
      });
    }
    out.push(ev);
  }
  const trail = {};
  // Corrected check-ins are superseded by their correction (append-only history).
  const corrected = new Set(history.progress_updates.map((u) => u.corrects).filter(Boolean));
  for (const u of history.progress_updates)
    if (!corrected.has(u.id)) (trail[u.commitment_id] = trail[u.commitment_id] || []).push(u);
  for (const [cid, list] of Object.entries(trail)) {
    const c = cs[cid];
    if (!c) continue;
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1],
        u = list[i];
      if (!inWindow(u.as_of)) continue;
      const ra = roleAssignment(u.by_role),
        byName = ra ? userName(ra.user_id) : team(c.owner_team_id)?.manager;
      if (u.forecast !== prev.forecast) {
        const delta = days(prev.forecast, u.forecast);
        out.push({
          id: u.id + ":forecast",
          at: u.as_of,
          source: "ENTERED",
          byName,
          kind: "forecast",
          commitment_id: c.id,
          title: `${c.label} ${c.name}`,
          detail: `Forecast ${fmt(prev.forecast)} → ${fmt(u.forecast)} (${delta > 0 ? "+" : ""}${delta} days)`,
          from: prev.forecast,
          to: u.forecast,
          delta,
          reason: u.reason,
          note: u.narrative,
          severity: delta > 0 ? 2 : 1,
        });
      } else if (u.done !== prev.done) {
        out.push({
          id: u.id + ":progress",
          at: u.as_of,
          source: "ENTERED",
          byName,
          kind: "progress",
          commitment_id: c.id,
          title: `${c.label} ${c.name}`,
          detail: `${prev.done} → ${u.done} of ${u.total} ${u.unit.toLowerCase().replaceAll("_", " ")}s`,
          from: prev.done,
          to: u.done,
          reason: u.reason,
          note: u.narrative,
          severity: 1,
        });
      }
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
}
/*
 * Check-in summary (proposal P11): what moved since a date, grouped the way
 * a program manager reads a check-in (03_… §5.2: the agenda is what changed).
 */
export function checkinSummary(data, since) {
  const evs = historyEvents(data, since);
  return {
    since,
    computed: true,
    forecasts: evs.filter((e) => e.kind === "forecast"),
    delivered: evs.filter(
      (e) => e.kind === "state" && ["DELIVERED", "CLOSED"].includes(e.to),
    ),
    started: evs.filter((e) => e.kind === "state" && e.to === "IN_PROGRESS"),
    signals: evs.filter(
      (e) =>
        e.kind === "impediment" ||
        e.kind === "handoff" ||
        (e.kind === "ack" && e.to === "DISPUTED"),
    ),
    gates: evs.filter((e) => e.kind === "gate"),
    acks: evs.filter((e) => e.kind === "ack" && e.to !== "DISPUTED"),
    progress: evs.filter((e) => e.kind === "progress"),
    total: evs.length,
  };
}
/*
 * Who an event is sent to (proposal P20). The rule from the 17 Sep evaluation:
 * the affected team managers always (the owner and every team that waits on
 * the deliverable or consumes it); the program manager when a gate, a
 * contract or the launch date moves, or a dispute or escalation is raised;
 * leadership only for decision requests. The rule text is returned so the
 * notification can show why it was sent (P1 trust need, 03_… §3.10).
 *
 * c6-10 (slice 6, 19 Sep 2026): the program manager is also told of every
 * forecast that slips, not only one that feeds a gate. The
 * engineering-manager sponsor, 18 Sep, 21:48: when a team manager changes a
 * date, the system does the differential analysis and notifies the PM.
 */
export function eventRecipients(ev, data) {
  const c = ev.commitment_id
      ? data.commitments.find((x) => x.id === ev.commitment_id)
      : null,
    teamIds = new Set(),
    why = [];
  if (c) {
    teamIds.add(c.owner_team_id);
    for (const d of data.dependencies)
      if (d.predecessor === c.id) {
        const s = data.commitments.find((x) => x.id === d.successor);
        if (s) teamIds.add(s.owner_team_id);
      }
    for (const cc of c.consumers || [])
      teamsOfSource(cc.team_id).forEach((t) => teamIds.add(t));
    why.push("the owner and every team downstream");
  }
  if (ev.team_id) teamsOfSource(ev.team_id).forEach((t) => teamIds.add(t));
  const pm =
      ev.kind === "gate" ||
      ev.kind === "handoff" ||
      (ev.kind === "ack" && ev.to === "DISPUTED") ||
      (ev.kind === "impediment" && ev.severity === 3) ||
      (ev.kind === "forecast" && ev.delta > 0),
    leadership = ev.kind === "decision";
  if (pm)
    why.push(
      ev.kind === "gate"
        ? "the program manager because a gate moved"
        : ev.kind === "handoff"
          ? "the program manager because a contract changed"
          : ev.kind === "ack"
            ? "the program manager because a dispute was raised"
            : ev.kind === "impediment"
              ? "the program manager because a blocker or escalation was raised"
              : "the program manager because a forecast slipped",
    );
  if (leadership) why.push("leadership because a decision is requested");
  return {
    teamIds: [...teamIds],
    pm,
    leadership,
    rule: why.join("; ") || "no one: routine change kept in the activity log",
    computed: true,
  };
}
/*
 * Availability record covering a date (wireframe proposal P14, 17 Sep 2026).
 * The bundle's resources carry availability periods with a reason (PTO,
 * LEAVE, TRAINING, ONBOARDING, PARTIAL_ALLOCATION, OTHER) and a fraction of
 * the normal day; resourceDay already applies the fraction to capacity, but
 * the Workload grid showed the result as a silent "0h · Available". This
 * returns the record itself so a cell can say why.
 */
export const availabilityOn = (r, date) =>
  r.availability?.find((a) => a.from <= date && a.to >= date) || null;
// Short label for an availability record: "PTO", "Part-time 50%", "Training".
export const availabilityWord = (a) =>
  a
    ? `${AVAILABILITY_WORDS[a.reason] || a.reason}${
        a.fraction > 0 && a.fraction < 1 ? ` ${Math.round(a.fraction * 100)}%` : ""
      }`
    : "";
/*
 * Contract change (wireframe proposal P10, review R-09; 17 Sep 2026). The
 * fixture carries one interface contract that moved to a new version without
 * the receiving team re-agreeing (HO-0014 AGREED → CHANGED, HO-0015 v2
 * PROPOSED, contract_changed_unagreed = true). This resolves a handoff to
 * everything a reader needs: the dependency, both deliverables, the previous
 * version's terms, who changed it and when (from the PKG-0002 status history
 * when present). Computed on every call, never stored (I-13).
 */
export function contractChange(data, handoffId) {
  const hos = data.handoffs || [],
    ho = hos.find((h) => h.id === handoffId);
  if (!ho) return null;
  const dep = (data.dependencies || []).find((d) => d.id === ho.dependency_id),
    cs = Object.fromEntries(data.commitments.map((c) => [c.id, c])),
    up = dep ? cs[dep.predecessor] || null : null,
    down = dep ? cs[dep.successor] || null : null,
    prev =
      (ho.previous_version_id && hos.find((h) => h.id === ho.previous_version_id)) ||
      hos.find(
        (h) =>
          h.dependency_id === ho.dependency_id &&
          h.id !== ho.id &&
          (h.version_no || 1) === (ho.version_no || 1) - 1,
      ) ||
      null,
    change = historyEvents(data).find(
      (e) =>
        e.kind === "handoff" &&
        (e.handoff_id === ho.id || (prev && e.handoff_id === prev.id)),
    );
  return {
    handoff: ho,
    previous: prev,
    dependency: dep || null,
    up,
    down,
    version: ho.version_no || 1,
    v1: prev ? prev.terms_summary : null,
    v2: ho.terms_summary,
    changerTeamId: up ? up.owner_team_id : null,
    receiverTeamId: down ? down.owner_team_id : null,
    changedAt: change ? change.at : null,
    changedBy: change ? change.byName : null,
    unagreed: !!ho.contract_changed_unagreed,
    computed: true,
  };
}
/*
 * Typed attention items for the Inbox (P10). RippleLogic.attentionItems
 * already ranks blockers, escalations, risks, overdue gates, the changed
 * contract, disputed and pending acknowledgements and qualified or waived
 * approvals (public/ripple.logic.js); this adds the display kind, the team,
 * the deliverable or gate to open, a date where the records carry one, and
 * the resolved contract change for the contract row.
 */
const ATTENTION_KIND = {
  blocker: "Blocker",
  escalated_risk: "Escalation",
  risk: "Risk",
  gate_overdue: "Gate",
  contract_unagreed: "Contract",
  handoff_disputed: "Dispute",
  ack_pending: "Acknowledgement",
  approval_qualified: "Approval",
  approval_waived: "Approval",
};
export const ATTENTION_KINDS = [
  "Blocker",
  "Escalation",
  "Dispute",
  "Contract",
  "Gate",
  "Risk",
  "Approval",
  "Acknowledgement",
];
export function attentionRows(data) {
  const items = attention(data),
    cs = Object.fromEntries(data.commitments.map((c) => [c.id, c])),
    ms = Object.fromEntries((data.milestones || []).map((x) => [x.id, x])),
    events = historyEvents(data);
  return items.map((it, i) => {
    const row = {
      id: `${it.type}:${it.ref}:${i}`,
      type: it.type,
      kind: ATTENTION_KIND[it.type] || it.type,
      title: it.title,
      detail: it.detail,
      severity: it.severity,
      commitId: null,
      milestoneId: null,
      teamId: null,
      teamName: "—",
      when: null,
      contract: null,
    };
    if (it.type === "contract_unagreed") {
      const c = contractChange(data, it.ref);
      if (c) {
        row.contract = c;
        row.commitId = c.down ? c.down.id : null;
        row.teamId = c.receiverTeamId;
        row.when = c.changedAt;
        row.title = `${c.up ? c.up.label : ""} → ${c.down ? c.down.label : ""}: contract v${c.version} proposed, ${team(c.receiverTeamId)?.name || "the receiver"} has not re-agreed`;
      }
    } else if (it.type === "gate_overdue") {
      const m = ms[it.ref];
      row.milestoneId = it.ref;
      row.when = m ? m.planned_date : null;
      row.teamName = m ? `Gate ${m.label}` : "Gate";
      if (m) {
        row.title = `Gate ${m.label} ${m.name} is overdue`;
        row.detail = `Due ${fmt(m.planned_date)} · ${stateWord(m.state).toLowerCase()}, not passed`;
      }
    } else if (it.type.startsWith("approval_")) {
      const m = ms[it.ref],
        apr = (data.approvals || []).find(
          (a) =>
            a.target_id === it.ref &&
            a.outcome === (it.type === "approval_waived" ? "WAIVED" : "QUALIFIED"),
        );
      row.milestoneId = m ? it.ref : null;
      row.when = apr ? apr.as_of : null;
      row.teamName = m ? `Gate ${m.label}` : it.ref;
      if (apr) {
        // "Qualified gate outcome at G2C Commercially ready", not the raw enum.
        const what =
          apr.kind === "GATE_OUTCOME"
            ? "gate outcome"
            : apr.kind === "WAIVER"
              ? "waiver"
              : String(apr.kind || "approval").toLowerCase().replaceAll("_", " ");
        row.title = `${stateWord(apr.outcome)} ${what}${m ? ` at ${m.label} ${m.name}` : ""}`;
      }
    } else {
      const c = cs[it.ref];
      row.commitId = c ? c.id : null;
      row.teamId = c ? c.owner_team_id : null;
      if (["blocker", "risk", "escalated_risk"].includes(it.type)) {
        const im = (data.impediments || []).find(
          (x) => x.commitment_id === it.ref && x.name === it.title,
        );
        row.when = im ? im.raised_on : null;
      } else {
        const ev = events.find(
          (e) =>
            e.kind === "ack" &&
            e.commitment_id === it.ref &&
            e.to === (it.type === "handoff_disputed" ? "DISPUTED" : "PENDING"),
        );
        row.when = ev ? ev.at : null;
      }
    }
    if (row.teamId) row.teamName = team(row.teamId)?.name || row.teamName;
    return row;
  });
}
/*
 * Notification feed (wireframe proposal P20; 17 Sep 2026). Two sources,
 * merged newest first: notifications raised in this session by an action
 * (Notify on a contract change, a scenario request …), stored in
 * state.notifications; and the events the package history already records
 * (PKG-0002 status_history and the check-in trail through historyEvents)
 * in the two weeks before the snapshot, kept when they are worth a look
 * (severity 2 or 3) or a forecast moved. Each item carries who it was routed
 * to and why (eventRecipients), so the Inbox can show the rule. Nothing is
 * stored for the history side; the acknowledgement a persona records in the
 * app lives in state.acks under the item id.
 */
export function notificationFeed(data, state, projectId, since) {
  if (LIVE)
    return (LIVE_DATA.notifications || []).filter((n) => !projectId || !n.projectId || n.projectId === projectId);
  const app = (state.notifications || [])
    .filter((n) => n.projectId === projectId)
    .map((n) => ({
      id: "n:" + n.id,
      source: "app",
      at: n.at,
      kind: n.kind || "decision",
      title: n.title,
      detail: n.detail || null,
      byName: n.by || null,
      teamIds: n.teamIds || [],
      pm: !!n.pm,
      leadership: !!n.leadership,
      rule: n.rule || "",
      commitId: n.commitId || null,
      severity: 3,
    }));
  const sys = historyEvents(data, since || addDays(SNAPSHOT, -14))
    .filter((e) => e.severity >= 2 || e.kind === "forecast")
    .map((e) => {
      const r = eventRecipients(e, data);
      return {
        id: "e:" + e.id,
        source: "history",
        at: e.at,
        kind: e.kind,
        title: e.title,
        detail: e.detail || null,
        byName: e.byName || null,
        teamIds: r.teamIds,
        pm: r.pm,
        leadership: r.leadership,
        rule: r.rule,
        commitId: e.commitId || null,
        severity: e.severity,
      };
    });
  /*
   * c6-10 follow-up (19 Sep 2026): notifications raised in this session sit
   * above the recorded history. The fixture's events are dated around the
   * 5 Mar 2027 snapshot, later than the wall clock of a demo run, so a plain
   * sort by timestamp buried a forecast slip saved a moment ago under
   * twenty-two March items. Each group keeps its own newest-first order.
   */
  const desc = (a, b) => b.at.localeCompare(a.at);
  return [...app.sort(desc), ...sys.sort(desc)];
}
// Whether the routing rule sends a notification to this persona.
/*
 * c6-11 fix (21 Sep 2026): a team-manager persona is one per source team and
 * carries the id of the first functional team of that source (review R-04
 * split), so a notification addressed to the second functional team of a
 * split source never matched the manager who runs it. The test is now the
 * manager of any addressed team, which is how the feed already groups the
 * recipient avatars (one per person).
 */
// ERD v2 personas: a notification reaches the program manager when it is
// flagged for the PM, leadership when flagged for leadership, and anyone
// responsible for one of its teams (the team's manager, its project manager,
// the portfolio manager over it: the first line each team has, engineer
// sponsor, 18 Sep, 23:42).
export const notifiedTo = (n, me) =>
  (LIVE && n.source === "server") ||
  (n.pm && me.roles?.some((r) => r.role === "PROGRAM_MANAGER")) ||
  (n.leadership && me.roles?.some((r) => r.role === "LEADERSHIP")) ||
  n.teamIds.some((id) => (me.teams || []).includes(id));
/*
 * Resource plans on the project being built (wireframe proposals P18 and
 * P19; 17 Sep 2026). The sponsors' flow of 11 Sep: the program manager asks
 * each participating team for a plan, each team manager states the weekly
 * hours their team will give, the cost rolls up automatically, and the
 * program manager sends the total to leadership with a note. Plans live in
 * state.plans under "draft:<team>" while the project is on the canvas and
 * move into the project's allocations when it is created, so the same hours
 * feed budget() afterwards. Three states, computed from the record: NONE (no
 * one has asked), REQUESTED (asked, not answered), IN (hours stated).
 */
export const DRAFT = "draft";
export const planKey = (teamId) => DRAFT + ":" + teamId;
export function planFor(state, teamId) {
  const r = (state.plans || {})[planKey(teamId)];
  if (!r) return { code: "NONE", hours: 0, people: [], weeklyCost: 0 };
  /*
   * c6-04 fix (21 Sep 2026, Aneesh's pick Q2 d): a plan names people. The
   * engineering-manager sponsor's formula on 18 Sep is per person: hourly
   * rate times hours is a person's cost, and the project budget is the sum
   * over the people on it; a team manager plans "per resource per project"
   * (32:25). A plan therefore carries people as { resourceId: hours per
   * week }; the team's hours are their sum and its weekly cost is the sum of
   * each person's rate times hours, so no blended-rate assumption is needed.
   * A plan saved before this change (hours only, no people) is priced at the
   * team's blended rate as a fallback. Computed on every call (I-13).
   */
  const members = team(teamId)?.members || [],
    people = Object.entries(r.people || {})
      .map(([id, h]) => {
        const m = members.find((x) => x.id === id);
        return m && Number(h) > 0
          ? {
              id,
              name: m.name,
              title: m.title,
              seniority: m.seniority,
              hours: Number(h),
              rate: m.is_unit ? UNIT_RATE : RATES[m.seniority] || RATES.MID,
            }
          : null;
      })
      .filter(Boolean),
    hours = people.length ? people.reduce((s, p) => s + p.hours, 0) : r.hours || 0,
    weeklyCost = people.length
      ? people.reduce((s, p) => s + p.hours * p.rate, 0)
      : hours * teamRate(teamId);
  return {
    code: hours > 0 ? "IN" : "REQUESTED",
    hours,
    people,
    weeklyCost,
    by: r.by || null,
    at: r.at || null,
    // ERD v2, step 3: the record's own fields (additive; `code` above is
    // still computed from the hours, so no caller changes).
    state: r.state || (hours > 0 ? "IN" : "REQUESTED"),
    requested_by: r.requested_by || null,
    requested_at: r.requested_at || null,
    entered_by: r.entered_by || null,
    entered_at: r.entered_at || null,
  };
}
/*
 * ERD v2, step 3: one row per resource plan the app holds, draft plans on
 * the project being built (state.plans) and accepted plans on the projects
 * built in Ripple (project.plan). Read-time roll-up, nothing stored.
 */
export function resourcePlans(state) {
  const rows = [];
  for (const [key, r] of Object.entries(state?.plans || {})) {
    if (!key.startsWith(DRAFT + ":")) continue;
    const teamId = key.slice(DRAFT.length + 1),
      plan = planFor(state, teamId);
    rows.push({
      project_id: DRAFT,
      team_id: teamId,
      state: plan.state,
      people: plan.people,
      hours: plan.hours,
      weeklyCost: plan.weeklyCost,
      requested_by: r.requested_by || null,
      entered_by: r.entered_by || null,
    });
  }
  for (const p of state?.projects || [])
    for (const [teamId, r] of Object.entries(p.plan || {})) {
      const people = Object.entries(r.people || {}).map(([id, h]) => ({ id, hours: Number(h) })),
        hours = people.reduce((s, x) => s + x.hours, 0);
      rows.push({
        project_id: p.id,
        team_id: teamId,
        state: r.state || "ACCEPTED",
        people,
        hours,
        weeklyCost: people.reduce((s, x) => {
          const m = team(teamId)?.members.find((y) => y.id === x.id);
          return s + x.hours * (m ? (m.is_unit ? UNIT_RATE : RATES[m.seniority] || RATES.MID) : teamRate(teamId));
        }, 0),
        requested_by: r.requested_by || null,
        entered_by: r.entered_by || null,
      });
    }
  return rows;
}
/*
 * c6-04 fix: the hours a team manager planned for one person on a project
 * built in Ripple (project.plan, written by createProject from the canvas
 * plans). A standing weekly figure between the project's start and target,
 * which is how the sponsors described allocation (18 Sep, 36:37).
 */
export function plannedHours(project, person) {
  // ERD v2, step 2: read through the allocation rows of this one project, so
  // the person sheet and every other reader agree on the figure. Same number
  // as before: the PLAN rows are built from project.plan.
  return allocationRows({ projects: [project], allocations: {} })
    .filter(
      (row) =>
        row.source === "PLAN" &&
        row.person_id === person.id &&
        row.project_id === project?.id,
    )
    .reduce((sum, row) => sum + row.hours_per_week, 0);
}
export const PLAN_WORDS = {
  NONE: "No plan yet",
  REQUESTED: "Plan requested",
  IN: "Plan in",
};
// The roll-up: one row per participating team, and the cost of the stated
// hours over the project's window at the demo mid rate ($90), the same rule
// budget() applies to a created project.
export function planRollup(state, teamIds, start, target) {
  // c6-04 fix: each team's cost is the sum of its named people's rate times
  // hours (planFor.weeklyCost) over the plan's weeks; `rate` per row is the
  // resulting average, for display, and the roll-up rate is the hours-
  // weighted mean across teams, for the subtitle.
  const weeks = (days(start, target) + 1) / 7,
    rows = teamIds
      .map((id) => {
        const plan = planFor(state, id);
        return {
          teamId: id,
          name: team(id)?.name || id,
          ...plan,
          rate: plan.hours ? Math.round(plan.weeklyCost / plan.hours) : teamRate(id),
        };
      })
      .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name)),
    hours = rows.reduce((sum, r) => sum + r.hours, 0),
    cost = rows.reduce((sum, r) => sum + r.weeklyCost * weeks, 0),
    rate = hours ? Math.round(cost / weeks / hours) : RATES.MID;
  return {
    rows,
    weeks,
    rate,
    hours,
    cost,
    inCount: rows.filter((r) => r.code === "IN").length,
    requestedCount: rows.filter((r) => r.code === "REQUESTED").length,
    missingCount: rows.filter((r) => r.code === "NONE").length,
    computed: true,
  };
}
/*
 * Resource-change re-forecast (wireframe proposal P12; 18 Sep 2026). The
 * sponsors' own worked example, 28 Aug: a senior goes on leave, a junior
 * covers, and the deliverable takes longer. The bundle carries the pieces —
 * availability periods with a reason, seniority on each resource, and the
 * CAPACITY_LOST reason code on an update — but the size of the delay is a
 * rule, not a record. So this returns a *suggestion* with its rule shown,
 * and the owning team manager confirms or edits it before anything is saved
 * (the forecast is theirs, 03_… §4.3). The rule is stated in words so a
 * reader can disagree with it: a junior covering a senior adds half the
 * covered days, rounded up to whole working days.
 */
export const COVER_FACTOR = { LEAD: 0.5, SENIOR: 0.5, MID: 0.25, JUNIOR: 0 };
export function coverSuggestion(c, person, cover, from, to, factorOverride) {
  if (!c || !person || !from || !to) return null;
  const awayDays = Math.max(0, days(from, to) + 1),
    working = Math.round((awayDays * 5) / 7),
    ruleFactor = cover
      ? Math.max(
          0,
          (COVER_FACTOR[person.seniority] ?? 0.25) - (COVER_FACTOR[cover.seniority] ?? 0.25),
        )
      : (COVER_FACTOR[person.seniority] ?? 0.25),
    /*
     * c6-05 (slice 6, 19 Sep 2026): the factor is a stated assumption the
     * owning team manager may change at the point of use. The
     * engineering-manager sponsor accepted stated assumptions on the
     * condition that "those can just be changed" (18 Sep, 19:39; 14:24 "if
     * it's a variable that can be configured, it doesn't matter"). The
     * default table above is the value the data package's assumption
     * register cites; an override is clamped to 0..1 and applies to this
     * suggestion only.
     */
    factor = Number.isFinite(factorOverride)
      ? Math.max(0, Math.min(1, factorOverride))
      : ruleFactor,
    addDaysCount = Math.ceil(working * factor),
    current = c.latest_update?.forecast || c.planned_end,
    pair = cover
      ? `${cover.seniority.toLowerCase()} covering a ${person.seniority.toLowerCase()}`
      : `no cover for a ${person.seniority.toLowerCase()}`;
  return {
    awayDays,
    workingDays: working,
    addDays: addDaysCount,
    from: current,
    to: addDays(current, addDaysCount),
    factor,
    ruleFactor,
    edited: factor !== ruleFactor,
    pair,
    rule: `${pair}: ${Math.round(factor * 100)}% of ${working} working days`,
    assumption: true,
    computed: true,
  };
}
/*
 * Over-capacity check (wireframe proposal P13; 18 Sep 2026). The sponsors'
 * "siren": a request that would push a team past the hours it has. capacity()
 * already computes available, assigned and free for a team from the bundle's
 * assignments and availability; this compares a proposed weekly figure
 * against it and says by how much. Cross-team suggestions are deliberately
 * not offered: the fourteen functional teams are a frontend split of ten
 * source teams (review R-04), so "the team next door has hours" would point
 * at an artefact until that split is a record in the data package.
 */
export function capacityCheck(teamId, state, proposedHours) {
  const cap = capacity(teamId, state),
    proposed = Number(proposedHours) || 0,
    over = proposed - cap.free;
  return {
    ...cap,
    proposed,
    over: Math.max(0, Math.round(over)),
    exceeds: over > 0,
    loadAfter: cap.available
      ? Math.round(((cap.assigned + proposed) / cap.available) * 100)
      : 0,
    computed: true,
  };
}
/*
 * Working days and per-day assigned hours (P15/P17, 18 Sep 2026). The
 * Workload grid already applies both rules; the person sheet needs the same
 * ones, so they live here rather than being written twice. Reliability works
 * Sunday to Thursday (the bundle's working_week_pattern on that team); every
 * other team works Monday to Friday. A day the person is fully away carries
 * no hours, however the assignment is dated.
 */
/*
 * c6-08 (slice 6, 19 Sep 2026): a person's state in one of the three words
 * the engineering-manager sponsor used on 18 Sep (34:39-35:09): assigned to
 * one or more projects at some allocation, unassigned, or away (PTO). The
 * availability record stays the record (P14); this is a reading of it for
 * the week in view, plus the split behind it, so the person sheet and the
 * Workload grid say the same word. Computed at render (I-13).
 */
export function personState({ assigned, capacity, away, projects }) {
  if (away && away.fraction === 0)
    return {
      kind: "away",
      word: availabilityWord(away),
      detail: `${fmt(away.from)}–${fmt(away.to)}`,
    };
  if (assigned > 0) {
    // ERD v2, step 2: both the Workload grid and the person sheet now pass
    // the real number of projects (M.personProjects). One project reads as
    // hours of capacity, which is what the grid always said; two or more
    // read as hours across projects, the split the engineering-manager
    // sponsor described (18 Sep, 36:37: 20 to project A, 20 to project B).
    const n = projects || 0;
    return {
      kind: "assigned",
      word: "Assigned",
      detail:
        n > 1 ? `${assigned}h across ${n} projects` : `${assigned}h of ${capacity}h`,
    };
  }
  return {
    kind: "free",
    word: "Unassigned",
    detail: `${Math.max(0, capacity - assigned)}h free`,
  };
}
export const personTeam = (person) =>
  teams.find((t) => t.members.some((m) => m.id === person.id)) || null;
export function isWorkday(functionalTeamId, date) {
  if (LIVE) {
    const t = team(functionalTeamId),
      cal = LIVE_DATA.calendars[t?.calendar_id || "MON_FRI"],
      iso = ((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7) + 1;
    return !!cal && cal.weekdays.includes(iso) && !cal.holidays.includes(date);
  }
  const dow = new Date(date + "T12:00:00Z").getUTCDay();
  return functionalTeamId === "reliability"
    ? ![5, 6].includes(dow)
    : ![0, 6].includes(dow);
}
// Hours one assignment contributes in a week, counted day by day, so an
// assignment that covers two days of the week contributes two days of hours.
export function assignmentHours(a, person, dates) {
  const teamId = personTeam(person)?.id;
  return dates.reduce((sum, d) => {
    if (!isWorkday(teamId, d)) return sum;
    if (a.effective_from > d || a.effective_to < d) return sum;
    const av = availabilityOn(person, d);
    if (av && av.fraction === 0) return sum;
    return sum + a.effort_fraction * 8;
  }, 0);
}
// The hours a person actually has in a week, after availability.
export function personCapacity(person, dates) {
  const teamId = personTeam(person)?.id;
  return dates.reduce(
    (sum, d) => (isWorkday(teamId, d) ? sum + resourceDay(person, d).capacity : sum),
    0,
  );
}
