/*
 * deps.ts — the rows of the Dependencies report (20 Nov 2026, Aryan: "dependencies
 * should look like this": a planning tool's dependency report, one row per link,
 * "<deliverable> needed by <dependent deliverable>", each end with its scheduled
 * date and status, and filters for team, status and text).
 *
 * WHY. The grouped table (h12) showed two names and an arrow: no codes, no dates,
 * no reason. A program manager walking a slip (Lena Fischer away, Will Hastings
 * moved to the other project) could not see on the row that C-25.1 now ends later
 * and why, nor which work waits for it. Each row now says:
 *   - the deliverable that is needed: code, name, owning team, the people on it
 *     (the workspace's assignments), its scheduled end (the service's forecast,
 *     services/schedule.py, absences included) against its planned end, and why
 *     it is late (who it waits for, from schedule.absences, services/absence.py;
 *     else the dependency that drives it; else the team's reported reason);
 *   - "needed by" (a schedule-bearing link) or "informs" (informational, D08);
 *   - the deliverable that needs it, with its scheduled start against its planned
 *     start ("waits for C-15" when this link is what pushes it), and its status.
 * Everything is read from the workspace; nothing is computed here that the
 * service decides (I-13). Offline (bundled data) the planned and reported dates
 * stand in for the service's forecast.
 */
import * as M from "./model";

export interface DepEnd {
  id: string;
  code: string;
  name: string;
  teamId: string;
  teamName: string;
  people: string[];
  level: string;
  reason: string;
  /** The deliverable's lifecycle state as recorded (ACCEPTED, IN_PROGRESS, DELIVERED …). */
  state: string;
  plannedStart: string;
  plannedEnd: string;
  start: string;
  end: string;
  /** Calendar days the scheduled end is past the planned end (0 when on time). */
  late: number;
  /** Calendar days the scheduled start is past the planned start. */
  startLate: number;
  /** Why the end moved, in words ("Lena Fischer away · 56 h waiting"), or null. */
  why: string | null;
}
export interface DepRow {
  id: string;
  dep: any;
  up: DepEnd;
  down: DepEnd;
  /** A schedule-bearing link ("needed by"); informational links only inform (D08). */
  needed: boolean;
  /** This link is what holds the dependent deliverable's start back. */
  drives: boolean;
}

const names = (): Record<string, string> =>
  Object.fromEntries((M.teams as any[]).flatMap((t) => (t.members || []).map((m: any) => [m.id, m.name])));

/** The people with assigned work on a deliverable (workspace assignments), by name. */
export function peopleOn(cid: string, who = names()): string[] {
  return [...new Set(((M.ASSIGNMENTS as any[]) || []).filter((a) => a.commitment_id === cid).map((a) => who[a.resource_id]).filter(Boolean))];
}

export function endOf(c: any, p: any, who = names()): DepEnd {
  const d = p.data,
    st = M.status(c, d),
    end = c.forecast?.end || c.latest_update?.forecast || c.planned_end,
    start = c.forecast?.start || c.planned_start,
    late = Math.max(0, M.days(c.planned_end, end)),
    startLate = Math.max(0, M.days(c.planned_start, start)),
    waits = ((d.schedule?.absences || []) as any[]).filter((a) => a.deliverable_id === c.id && a.waiting_hours > 0.5),
    driverDep = (d.dependencies || []).find((x: any) => x.id === c.forecast?.driver),
    driver = driverDep ? d.commitments.find((x: any) => x.id === driverDep.predecessor) : null;
  let why: string | null = null;
  if (waits.length)
    why = waits.map((a) => `${a.name} ${a.reason || "away"} · ${Math.round(a.waiting_hours)} h waiting`).join("; ");
  else if (late && driver) why = `Waits for ${driver.label}`;
  else if (late && c.latest_update?.narrative) why = c.latest_update.narrative;
  return {
    id: c.id,
    code: c.label,
    name: c.name,
    teamId: c.owner_team_id,
    teamName: String(M.team(c.owner_team_id)?.name || c.owner_team_name || ""),
    people: peopleOn(c.id, who),
    level: st.level,
    reason: st.reason || "",
    state: c.state,
    plannedStart: c.planned_start,
    plannedEnd: c.planned_end,
    start,
    end,
    late,
    startLate,
    why,
  };
}

/** One row per dependency of the project whose two ends are deliverables of it, by upstream code. */
export function depRows(p: any): DepRow[] {
  const cs = p.data.commitments as any[],
    who = names(),
    out: DepRow[] = [];
  for (const dep of p.data.dependencies || []) {
    const a = cs.find((c) => c.id === dep.predecessor),
      b = cs.find((c) => c.id === dep.successor);
    if (!a || !b) continue;
    out.push({
      id: dep.id,
      dep,
      up: endOf(a, p, who),
      down: endOf(b, p, who),
      needed: dep.schedule_bearing !== false,
      drives: b.forecast?.driver === dep.id,
    });
  }
  const code = (x: string) => String(x || "");
  return out.sort(
    (x, y) =>
      code(x.up.code).localeCompare(code(y.up.code), undefined, { numeric: true }) ||
      code(x.down.code).localeCompare(code(y.down.code), undefined, { numeric: true }),
  );
}

export type DepStatusFilter = "all" | "late" | "blocked" | "at_risk" | "waiting";
export const DEP_STATUS: [DepStatusFilter, string][] = [
  ["all", "All"],
  ["late", "Late"],
  ["blocked", "Blocked"],
  ["at_risk", "At risk"],
  ["waiting", "Waiting on someone"],
];

/** The rows a team, status and text filter keep. A team keeps every link it is at either end of. */
export function filterRows(rows: DepRow[], team: string | null, status: DepStatusFilter, text: string): DepRow[] {
  const q = text.trim().toLowerCase(),
    hit = (e: DepEnd) =>
      [e.code, e.name, e.teamName, ...e.people].some((s) => String(s || "").toLowerCase().includes(q));
  return rows.filter((r) => {
    if (team && r.up.teamId !== team && r.down.teamId !== team) return false;
    const ends = [r.up, r.down];
    if (status === "late" && !ends.some((e) => e.late > 0 || e.startLate > 0)) return false;
    if (status === "blocked" && !ends.some((e) => e.level === "blocked")) return false;
    if (status === "at_risk" && !ends.some((e) => e.level === "at_risk")) return false;
    if (status === "waiting" && !ends.some((e) => e.why && / (away|moved off|double-booked) · /.test(e.why))) return false;
    return !q || hit(r.up) || hit(r.down);
  });
}

/** What a team is responsible for on this project: its open deliverables, in code order, with the people on each. */
export function teamOwns(p: any, teamId: string) {
  const who = names();
  return (p.data.commitments as any[])
    .filter((c) => c.owner_team_id === teamId && c.state !== "CANCELLED")
    .sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true }))
    .map((c) => ({ id: c.id, code: c.label, name: c.name, level: M.status(c, p.data).level, people: peopleOn(c.id, who), done: M.done(c) }));
}

/*
 * h86 (A/B round 14, 1 Dec 2026; Aryan: "make it look exactly like the screenshot:
 * to-do status, schedule, alert status, dependencies, schedule and issues, all in
 * different colours"). Two answers the report gives per row, kept apart as a
 * planning tool keeps them:
 *   - the STAGE of each end, from its recorded lifecycle state: To do (accepted,
 *     proposed or draft), In progress, Done (delivered or closed), Cancelled;
 *   - the ALERT of the link, from Ripple's computed status (I-13): Blocked, then
 *     Late (the needed deliverable ends after its plan, or the dependent one
 *     starts late because of this link), then At risk; with the reason in words.
 */
export type Stage = "todo" | "progress" | "done" | "cancelled";
export const STAGE_WORD: Record<Stage, string> = { todo: "To do", progress: "In progress", done: "Done", cancelled: "Cancelled" };
export function stageOf(state: string): Stage {
  if (state === "IN_PROGRESS") return "progress";
  if (state === "DELIVERED" || state === "CLOSED") return "done";
  if (state === "CANCELLED") return "cancelled";
  return "todo";
}
export interface DepAlert {
  kind: "blocked" | "late" | "at_risk";
  label: string;
  reason: string;
}
/*
 * The most severe alert on a link, or null when both ends are on plan. The pill
 * names the cause in a few words ("Lena Fischer away", "Waits for C-05",
 * "Blocked"); how many days it moved is the red chip beside the date, and the
 * full sentence is the pill's tooltip.
 */
export function rowAlert(r: DepRow): DepAlert | null {
  const ends = [
    { e: r.up, days: r.up.late, own: true },
    { e: r.down, days: r.drives ? r.down.startLate : 0, own: false },
  ];
  const why = (x: (typeof ends)[number]) => {
    const text = x.e.why || x.e.reason || (r.drives && !x.own ? `Waits for ${r.up.code}` : "");
    return x.own ? text : text ? `${x.e.code}: ${text}` : x.e.code;
  };
  // "Lena Fischer away · 56 h waiting; …" → "Lena Fischer away"; "Waits for C-05" stays.
  // Only a person or a deliverable is named on the pill; a team's own reported
  // reason (a sentence) stays in the tooltip.
  const short = (x: (typeof ends)[number]) => {
    const text = x.e.why || (r.drives && !x.own ? `Waits for ${r.up.code}` : "");
    if (/ (away|moved off|double-booked) · /.test(text)) return text.split(";")[0].split(" · ")[0];
    return /^Waits for /.test(text) ? text : "";
  };
  for (const x of ends)
    if (x.e.level === "blocked") return { kind: "blocked", label: "Blocked", reason: why(x) };
  // Work that waits for a person (away, moved off, double-booked) is named first, on
  // either end, so the "Waiting on someone" filter shows who every row waits for.
  for (const x of ends)
    if (x.e.why && / (away|moved off|double-booked) · /.test(x.e.why)) return { kind: "late", label: short(x), reason: why(x) };
  for (const x of ends)
    if (x.days > 0) return { kind: "late", label: short(x) || `Late +${x.days}d`, reason: why(x) };
  for (const x of ends)
    if (x.e.level === "at_risk") return { kind: "at_risk", label: "At risk", reason: why(x) };
  return null;
}
