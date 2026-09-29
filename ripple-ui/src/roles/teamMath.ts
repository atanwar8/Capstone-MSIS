/*
 * teamMath.ts — a person's hours, day by day and week by week, for the team
 * manager's view.
 *
 * The rules are the ones the rest of the app already applies (model.js), so
 * the team view and the program manager's Workload grid never disagree:
 *  - a working day follows the working-week pattern (Reliability works
 *    Sunday to Thursday; everyone else Monday to Friday; a person added on
 *    the form carries their own pattern);
 *  - capacity on a day is the availability fraction, or the base capacity,
 *    times the standard day hours (8 in the data);
 *  - assigned hours come from the deliverable-level assignments of the
 *    baseline launch (effort_fraction × day hours) plus the named-person
 *    plans of projects built in Ripple (hours_per_week / 5);
 *  - a day the person is fully away carries no hours.
 * Everything is computed at render and stored nowhere (invariant I-13).
 */
import * as M from "../model";
import type { Member } from "./api";
import { managerOf } from "./session";

export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const utc = (d: string) => new Date(d + "T12:00:00Z");
export const dow = (d: string) => utc(d).getUTCDay();

export function mondayOf(d: string) {
  const w = dow(d);
  return M.addDays(d, w === 0 ? -6 : 1 - w);
}
export const weekOf = (monday: string) =>
  Array.from({ length: 7 }, (_, i) => M.addDays(monday, i));
export const SNAPSHOT_WEEK = mondayOf(M.SNAPSHOT);

export function workday(m: Pick<Member, "pattern">, date: string) {
  const w = dow(date);
  if (m.pattern === "SUN_THU") return w <= 4;
  if (m.pattern === "MON_SAT") return w >= 1;
  return w >= 1 && w <= 5;
}
export const awayOn = (m: Member, date: string) =>
  m.availability.find((a) => a.from <= date && a.to >= date) || null;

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
  capacity: number;
  assigned: number;
  away: Member["availability"][number] | null;
  rows: DayRow[];
}

function baseline(state: any) {
  return state?.projects?.find((p: any) => p.isBaseline) || state?.projects?.[0];
}

export function dayFacts(m: Member, date: string, state: any): DayFacts {
  // Someone added on the form counts from their start date, not before.
  const work = workday(m, date) && !(m.startDate && date < m.startDate),
    away = awayOn(m, date),
    capacity = work ? (away ? away.fraction : m.capacity) * m.dayHours : 0,
    rows: DayRow[] = [];
  if (work && !(away && away.fraction === 0)) {
    const base = baseline(state);
    for (const a of M.ASSIGNMENTS as any[]) {
      if (a.resource_id !== m.id || a.effective_from > date || a.effective_to < date) continue;
      const c = base?.data.commitments.find((x: any) => x.id === a.commitment_id);
      rows.push({
        key: a.assignment_id,
        hours: a.effort_fraction * m.dayHours,
        projectId: base?.id || "launch-f",
        commitmentId: a.commitment_id,
        label: c?.label || a.commitment_id,
        name: c?.name || a.commitment_id,
        level: c ? M.status(c, base.data).level : null,
      });
    }
    // Projects built in Ripple: the hours the team manager planned for this
    // person (PLAN rows), a standing weekly figure spread over five days.
    for (const r of M.allocationRows(state) as any[]) {
      if (r.source !== "PLAN" || r.person_id !== m.id || r.from > date || r.to < date) continue;
      const pr = state.projects.find((x: any) => x.id === r.project_id);
      rows.push({
        key: `${r.project_id}:${m.id}`,
        hours: r.hours_per_week / 5,
        projectId: r.project_id,
        label: "Plan",
        name: pr?.name || r.project_id,
        level: null,
      });
    }
  }
  return {
    date,
    work,
    capacity,
    assigned: rows.reduce((s, r) => s + r.hours, 0),
    away,
    rows,
  };
}

export type Kind = "free" | "limited" | "full" | "blocked" | "away";
export const KIND_WORD: Record<Kind, string> = {
  free: "Available",
  limited: "Limited",
  full: "Fully booked",
  blocked: "On blocked work",
  away: "Away",
};
export const KIND_TONE: Record<Kind, "green" | "amber" | "red"> = {
  free: "green",
  limited: "amber",
  full: "red",
  blocked: "red",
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
  kind: Kind;
  word: string;
  why: string;
}

export function weekFacts(m: Member, monday: string, state: any): WeekFacts {
  const dates = weekOf(monday),
    days = dates.map((d) => dayFacts(m, d, state)),
    capacity = days.reduce((s, d) => s + d.capacity, 0),
    assigned = days.reduce((s, d) => s + d.assigned, 0),
    workDays = days.filter((d) => d.work).length,
    awayDaysList = days.filter((d) => d.work && d.away && d.away.fraction === 0),
    awayDays = awayDaysList.length,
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
    awayReason = awayDaysList[0]?.away?.reason || null;
  let kind: Kind, why: string;
  const notStarted = !!m.startDate && m.startDate > dates[6];
  if (notStarted) {
    kind = "limited";
    why = `Joins ${M.fmt(m.startDate!)}; nothing to staff this week`;
  } else if (workDays && awayDays >= Math.ceil(workDays / 2)) {
    kind = "away";
    why = `${M.AVAILABILITY_WORDS[awayReason] || "Away"} for ${awayDays} of ${workDays} working days`;
  } else if (work.some((w) => w.level === "blocked")) {
    kind = "blocked";
    why = `Assigned to ${work.find((w) => w.level === "blocked")!.label}, which is blocked`;
  } else if (load >= 1) {
    kind = "full";
    why = assigned > capacity ? `${Math.round(assigned - capacity)}h over capacity` : "Every available hour is assigned";
  } else if (load >= 0.5 || work.some((w) => w.level === "at_risk")) {
    kind = "limited";
    why = work.some((w) => w.level === "at_risk")
      ? `Assigned to ${work.find((w) => w.level === "at_risk")!.label}, which is at risk`
      : `${Math.round(capacity - assigned)}h left this week`;
  } else {
    kind = "free";
    why = `${Math.round(capacity - assigned)}h free this week`;
  }
  const word = notStarted
    ? `Starts ${M.fmt(m.startDate!)}`
    : kind === "away"
      ? M.AVAILABILITY_WORDS[awayReason] || "Away"
      : kind === "full" && assigned > capacity
        ? "Over capacity"
        : KIND_WORD[kind];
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
    kind,
    word,
    why,
  };
}

/** Everything the person has worked on across the launch, for the stat strip. */
export function lifetime(m: Member, state: any) {
  const asg = (M.ASSIGNMENTS as any[]).filter((a) => a.resource_id === m.id),
    deliverables = new Set(asg.map((a) => a.commitment_id)),
    projects = new Set(
      (M.allocationRows(state) as any[]).filter((r) => r.person_id === m.id).map((r) => r.project_id),
    ),
    hours = asg.reduce(
      (s, a) =>
        s +
        a.effort_fraction *
          m.dayHours *
          Array.from({ length: M.days(a.effective_from, a.effective_to) + 1 }, (_, i) =>
            M.addDays(a.effective_from, i),
          ).filter((d) => workday(m, d)).length,
      0,
    );
  return { deliverables: deliverables.size, projects: projects.size, hours: Math.round(hours) };
}

/** A person's standard week: pattern, day hours and weekly hours at base capacity. */
export function standardWeek(m: Member) {
  const days = m.pattern === "MON_SAT" ? 6 : 5,
    weekly = Math.round(days * m.dayHours * m.capacity),
    [h, min] = (m.dayStart || "09:00").split(":").map(Number),
    // The window is the day start plus the day's hours; the data has no
    // break rule, so none is invented. dayStart is the proposed
    // resource_profiles.day_start_time (09:00 until a team records one).
    endMin = h * 60 + min + Math.round(m.dayHours * m.capacity * 60),
    end = `${String(Math.floor(endMin / 60) % 24).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
  return {
    days,
    weekly,
    daily: Math.round(m.dayHours * m.capacity * 10) / 10,
    window: `${m.dayStart || "09:00"} – ${end}`,
  };
}

/*
 * The reporting line, derived from the package's role assignments (there is
 * no reports_to column): the person → their team manager → the portfolio
 * manager scoped to the team, if any → the leadership role above that
 * portfolio (engineering leadership above the engineering portfolio; digital
 * commerce leadership otherwise). The program manager and a project manager
 * scoped to the team are dotted lines: they coordinate the launch work, they
 * do not manage the person.
 */
export function reportingLine(teamId: string) {
  const find = (id: string) => M.people.find((p: any) => p.id === id) || null,
    manager = managerOf(teamId),
    portfolio =
      M.people.find((p: any) =>
        p.roles.some((r: any) => r.role === "PORTFOLIO_MANAGER" && r.teams.includes(teamId)),
      ) || null,
    leader = portfolio ? find("USR-031") : find("USR-002"),
    program = M.people.find((p: any) => p.view === "P1") || null,
    project =
      M.people.find((p: any) =>
        p.roles.some((r: any) => r.role === "PROJECT_MANAGER" && r.teams.includes(teamId)),
      ) || null,
    sharedWith = M.teams
      .filter((t: any) => t.id !== teamId && managerOf(t.id)?.id === manager?.id)
      .map((t: any) => t.name);
  return { leader, portfolio, manager, program, project, sharedWith };
}
