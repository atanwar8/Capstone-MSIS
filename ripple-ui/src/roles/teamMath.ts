/*
 * teamMath.ts — a person's hours, day by day and week by week, for the team
 * manager's page.
 *
 * The rules are the ones the rest of the app applies (model.js), so this
 * page and the program manager's Workload grid never disagree:
 *  - a working day follows the team's working week (Reliability works
 *    Sunday to Thursday, everyone else Monday to Friday; TEAM.working_week);
 *  - capacity on a day is the availability fraction, or the person's base
 *    capacity (PERSON.weekly_hours / 40), times 8 hours;
 *  - assigned hours come from the baseline launch's deliverable
 *    assignments plus the named-person plans of projects built in Ripple
 *    (ALLOCATION rows through model.js allocationRows);
 *  - a day the person is fully away carries no hours.
 * A person's state is one of the sponsors' three words (18 Sep, 34:39):
 * assigned (to one or more projects), unassigned, or away; above 40 hours a
 * week is flagged as over capacity, never refused (25 Sep, 11:33).
 * Everything is computed at render and stored nowhere (invariant I-13).
 */
import * as M from "../model";
import { managerOf } from "./session";

export interface Member {
  id: string;
  name: string;
  title: string;
  level: string; // JUNIOR · MID · SENIOR · LEAD (bundle seniority codes)
  capacity: number; // fraction of 40 h
  weeklyHours: number;
  availability: { from: string; to: string; fraction: number; reason: string; id?: string; entered?: boolean }[];
  teamId: string;
  pattern: "MON_FRI" | "SUN_THU";
  isUnit: boolean;
  entered: boolean;
}

/** The people a team manager manages, including the ones added in Ripple. */
export function teamMembers(teamId: string): Member[] {
  const t: any = M.team(teamId);
  if (!t) return [];
  const pattern = teamId === "reliability" ? "SUN_THU" : "MON_FRI";
  return t.members.map((m: any) => ({
    id: m.id,
    name: m.name,
    title: m.title,
    level: m.seniority,
    capacity: m.capacity,
    weeklyHours: m.weekly_hours || Math.round(m.capacity * 40),
    availability: m.availability || [],
    teamId,
    pattern,
    isUnit: !!m.is_unit,
    entered: !!m.entered,
  }));
}

export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const utc = (d: string) => new Date(d + "T12:00:00Z");
export const dow = (d: string) => utc(d).getUTCDay();
export function mondayOf(d: string) {
  const w = dow(d);
  return M.addDays(d, w === 0 ? -6 : 1 - w);
}
export const weekOf = (monday: string) => Array.from({ length: 7 }, (_, i) => M.addDays(monday, i));
export const SNAPSHOT_WEEK = mondayOf(M.SNAPSHOT);

/*
 * The six company holidays the sponsors named on 25 Sep (09:10): New Year's
 * Day, Memorial Day, Independence Day, Labor Day, Thanksgiving and
 * Christmas, for the years the synthetic launch touches (observed dates
 * when the day falls on a weekend). A holiday is not a working day.
 */
export const HOLIDAYS: Record<string, string> = {
  "2026-11-26": "Thanksgiving",
  "2026-12-25": "Christmas",
  "2027-01-01": "New Year's Day",
  "2027-05-31": "Memorial Day",
  "2027-07-05": "Independence Day",
  "2027-09-06": "Labor Day",
  "2027-11-25": "Thanksgiving",
  "2027-12-24": "Christmas",
};

export function workday(m: Pick<Member, "pattern">, date: string) {
  if (HOLIDAYS[date]) return false;
  const w = dow(date);
  return m.pattern === "SUN_THU" ? w <= 4 : w >= 1 && w <= 5;
}
export const awayOn = (m: Member, date: string) => m.availability.find((a) => a.from <= date && a.to >= date) || null;

export interface DayRow {
  key: string;
  hours: number;
  projectId: string;
  commitmentId?: string;
  label: string;
  name: string;
  level: string | null;
}
export interface DayFacts {
  date: string;
  work: boolean;
  holiday: string | null;
  capacity: number;
  assigned: number;
  away: Member["availability"][number] | null;
  rows: DayRow[];
}

const baselineOf = (state: any) => state?.projects?.find((p: any) => p.isBaseline) || state?.projects?.[0];

export function dayFacts(m: Member, date: string, state: any): DayFacts {
  const work = workday(m, date),
    away = awayOn(m, date),
    capacity = work ? (away ? away.fraction : m.capacity) * 8 : 0,
    rows: DayRow[] = [];
  if (work && !(away && away.fraction === 0)) {
    const base = baselineOf(state);
    for (const a of M.ASSIGNMENTS as any[]) {
      if (a.resource_id !== m.id || a.effective_from > date || a.effective_to < date) continue;
      const c = base?.data.commitments.find((x: any) => x.id === a.commitment_id);
      rows.push({
        key: a.assignment_id,
        hours: a.effort_fraction * 8,
        projectId: base?.id || "launch-f",
        commitmentId: a.commitment_id,
        label: c?.label || a.commitment_id,
        name: c?.name || a.commitment_id,
        level: c ? M.status(c, base.data).level : null,
      });
    }
    for (const r of M.allocationRows(state) as any[]) {
      if (r.source !== "PLAN" || r.person_id !== m.id || r.from > date || r.to < date) continue;
      const pr = state.projects.find((x: any) => x.id === r.project_id);
      rows.push({ key: `${r.project_id}:${m.id}`, hours: r.hours_per_week / 5, projectId: r.project_id, label: "Plan", name: pr?.name || r.project_id, level: null });
    }
  }
  return { date, work, holiday: HOLIDAYS[date] || null, capacity, assigned: rows.reduce((s, r) => s + r.hours, 0), away, rows };
}

export type Kind = "free" | "partly" | "full" | "over" | "away";
export const KIND_WORD: Record<Kind, string> = {
  free: "Available",
  partly: "Partly booked",
  full: "Fully booked",
  over: "Over capacity",
  away: "Away",
};
export const KIND_TONE: Record<Kind, "green" | "amber" | "red"> = {
  free: "green",
  partly: "amber",
  full: "red",
  over: "red",
  away: "red",
};

export interface WeekFacts {
  dates: string[];
  days: DayFacts[];
  capacity: number;
  assigned: number;
  free: number;
  load: number;
  workDays: number;
  awayDays: number;
  awayReason: string | null;
  work: { commitmentId?: string; label: string; name: string; hours: number; level: string | null; projectId: string }[];
  projects: string[];
  risky: { label: string; level: string } | null;
  kind: Kind;
  word: string;
  /** The ERD person state: assigned · unassigned · away (never stored). */
  state: "assigned" | "unassigned" | "away";
}

export function weekFacts(m: Member, monday: string, state: any): WeekFacts {
  const dates = weekOf(monday),
    days = dates.map((d) => dayFacts(m, d, state)),
    capacity = days.reduce((s, d) => s + d.capacity, 0),
    assigned = days.reduce((s, d) => s + d.assigned, 0),
    workDays = days.filter((d) => d.work).length,
    awayList = days.filter((d) => d.work && d.away && d.away.fraction === 0),
    awayDays = awayList.length,
    byKey = new Map<string, WeekFacts["work"][number]>();
  for (const d of days)
    for (const r of d.rows) {
      const k = r.commitmentId || r.projectId,
        cur = byKey.get(k);
      if (cur) cur.hours += r.hours;
      else byKey.set(k, { commitmentId: r.commitmentId, label: r.label, name: r.name, hours: r.hours, level: r.level, projectId: r.projectId });
    }
  const work = [...byKey.values()].sort((a, b) => b.hours - a.hours),
    load = capacity ? assigned / capacity : assigned > 0 ? 2 : 0,
    awayReason = awayList[0]?.away?.reason || null,
    risky = work.find((w) => w.level === "blocked") || work.find((w) => w.level === "at_risk") || null,
    kind: Kind =
      workDays && awayDays >= Math.ceil(workDays / 2)
        ? "away"
        : assigned > capacity + 0.01
          ? "over"
          : load >= 0.999
            ? "full"
            : assigned > 0
              ? "partly"
              : "free";
  return {
    dates,
    days,
    capacity,
    assigned,
    free: Math.max(0, capacity - assigned),
    load,
    workDays,
    awayDays,
    awayReason,
    work,
    projects: [...new Set(work.map((w) => w.projectId))],
    risky: risky ? { label: risky.label, level: risky.level! } : null,
    kind,
    word: kind === "away" ? M.AVAILABILITY_WORDS[awayReason] || "Away" : KIND_WORD[kind],
    state: kind === "away" ? "away" : assigned > 0 ? "assigned" : "unassigned",
  };
}

/** What the person has worked on across the launch, for the stat strip. */
export function lifetime(m: Member, state: any) {
  const asg = (M.ASSIGNMENTS as any[]).filter((a) => a.resource_id === m.id),
    projects = new Set((M.allocationRows(state) as any[]).filter((r) => r.person_id === m.id).map((r) => r.project_id));
  return { deliverables: new Set(asg.map((a) => a.commitment_id)).size, projects: projects.size };
}

/*
 * The reporting line, derived from the package's role assignments (there is
 * no reports-to column): the person → their team manager → the portfolio
 * manager scoped to the team, if any → the leadership role above. The
 * program manager and a project manager scoped to the team are dotted
 * lines: they direct the launch work, not the person.
 */
export function reportingLine(teamId: string) {
  const find = (id: string) => M.people.find((p: any) => p.id === id) || null,
    manager = managerOf(teamId),
    portfolio = M.people.find((p: any) => p.roles.some((r: any) => r.role === "PORTFOLIO_MANAGER" && r.teams.includes(teamId))) || null,
    leader = portfolio ? find("USR-031") : find("USR-002"),
    program = M.people.find((p: any) => p.view === "P1") || null,
    project = M.people.find((p: any) => p.roles.some((r: any) => r.role === "PROJECT_MANAGER" && r.teams.includes(teamId))) || null,
    sharedWith = M.teams.filter((t: any) => t.id !== teamId && managerOf(t.id)?.id === manager?.id).map((t: any) => t.name);
  return { leader, portfolio, manager, program, project, sharedWith };
}
