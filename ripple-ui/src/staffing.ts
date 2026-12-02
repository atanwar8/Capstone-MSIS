/*
 * staffing.ts — recommending cover for someone booked above 1 FTE, and the
 * staffing requests that put the cover on a project (9 Oct 2026).
 *
 * 1. Recommend (recommendCover): for a person over 1 FTE in a week
 *    (assistant.ts overAllocated), the people who could take the extra
 *    hours that week without going above 1 FTE themselves: their booked
 *    hours plus the hours asked of them stay within their available hours
 *    (M.resourceDay, time off applied). Same team first, then the sister
 *    team (the same source team, such as Experience for Platform), then
 *    everyone else; within each, most spare hours first. Plain rules, no
 *    model: when the assistant is connected it can call this as a tool.
 * 2. Request: the program manager's "Request person" sends a staffing
 *    request to that person's team manager. 1 Dec 2026 (Aryan): connected,
 *    requests are a table of the service (POST /staffing-requests, backend
 *    services/staffing_requests.py), which also opens the person's team's
 *    resource plan on the project, so a request reaches the team manager on
 *    any computer. Offline (the design build), they stay in this browser.
 * 3. Approve: the team manager approves on the team manager view. The rule
 *    is checked again (the person may have been booked since), then the
 *    cover is recorded for those weeks: offline as person-level allocation
 *    rows (state.staffed); connected by the service's decision (POST
 *    /staffing-requests/{id}/decide as the team manager), which books one
 *    cover allocation per week on the team's plan in one transaction, under
 *    its own rules (one allocation per person per project period; a new plan
 *    revision if the plan was accepted). Team progress,
 *    Workload and the person sheet read it. The original person's booking is
 *    unchanged; the program manager decides what moves.
 */
import { useEffect, useState } from "react";
import * as M from "./model";
import { currentState, notifyChange, saveAppState } from "./timeoff";
import { currentActor, get, post } from "./api/client";
import { loadWorkspace } from "./api/live";

export interface Candidate {
  person: any;
  teamId: string;
  teamName: string;
  booked: number;
  available: number;
  /** Hours to ask of them that week: the overload, or their spare if smaller. */
  hours: number;
  /** "Same team", "Sister team" or "" for any other team. */
  relation: string;
  /** The weeks this person can take, in date order, with the hours in each. */
  weeks: CoverWeek[];
}
export interface CoverWeek {
  from: string;
  to: string;
  /** Hours actually worked that week. */
  hours: number;
  /**
   * The weekly rate to book for those hours. The service spreads an allocation's
   * hours per week over the five days of the working week and leaves out holidays
   * (backend cost.price_hours, absence._cover_hours), so 16 h in Thanksgiving week
   * (four working days) is booked as 20 h a week. Absent on older requests: = hours.
   */
  perWeek?: number;
}

// v2 (23 Oct 2026): a new key, so staffing requests sent in rehearsals are gone
// and every "Request person" button starts unsent.
const KEY = "ripple.staffing.v2";
const listeners = new Set<() => void>();

const weekDays = (teamId: string, monday: string) =>
  Array.from({ length: 7 }, (_, i) => M.addDays(monday, i)).filter((d) => M.isWorkday(teamId, d));

/** A person's booked and available hours in a week (all projects). */
export function weekLoad(person: any, teamId: string, monday: string, state: any) {
  let booked = 0,
    available = 0;
  for (const d of weekDays(teamId, monday)) {
    const x = M.resourceDay(person, d, state);
    booked += x.hours;
    available += x.capacity;
  }
  return { booked, available };
}

/**
 * Up to `limit` people who could take `over` hours in the week starting
 * `monday` for a person on team `teamId`, none of them going above 1 FTE.
 */
export function recommendCover(forPerson: any, teamId: string, monday: string, over: number, state: any, limit = 3): Candidate[] {
  return recommendCoverWeeks(forPerson, teamId, [{ week: monday, over }], state, limit);
}

/*
 * 19 Nov 2026 (Aryan: "offer Lena's weeks earliest first, all in one request"):
 * the people who could take the extra hours across every week someone is over,
 * each week on its own rule above (at least half a day free, never above 1 FTE
 * themselves). A candidate may fit only some of the weeks; `weeks` says which,
 * `hours` is their total. Same team first, then the sister team, then everyone
 * else; within each, the most hours taken first. The request then carries all
 * those weeks, and its approval records each week as cover for the absent
 * person's work (approveStaffing below; backend services/absence.py).
 */
export function recommendCoverWeeks(forPerson: any, teamId: string, weeks: { week: string; over: number }[], state: any,
                                    limit = 3): Candidate[] {
  if (!M.LIVE) M.applyEntered(state);
  const source = M.team(teamId)?.sourceId,
    out: (Candidate & { rank: number; spare: number })[] = [];
  for (const t of M.teams as any[])
    for (const m of t.members) {
      if (m.is_unit || m.id === forPerson.id) continue;
      const taken: CoverWeek[] = [];
      let booked = 0,
        available = 0,
        spare = 0;
      for (const w of weeks) {
        const load = weekLoad(m, t.id, w.week, state),
          free = load.available - load.booked;
        if (free < 4) continue; // under half a day free is no real cover
        const hours = Math.round(Math.min(w.over, free));
        if (hours <= 0 || load.booked + hours > load.available) continue;
        // Both company calendars have five working days (D01); a holiday leaves fewer.
        const days = weekDays(t.id, w.week).length;
        taken.push({ from: w.week, to: M.addDays(w.week, 4), hours, perWeek: days ? Math.round((hours * 5) / days * 100) / 100 : hours });
        booked += load.booked;
        available += load.available;
        spare += free;
      }
      if (!taken.length) continue;
      const rank = t.id === teamId ? 0 : t.sourceId === source ? 1 : 2;
      out.push({
        person: m,
        teamId: t.id,
        teamName: t.name,
        booked: Math.round(booked),
        available: Math.round(available),
        hours: taken.reduce((n, w) => n + w.hours, 0),
        relation: rank === 0 ? "Same team" : rank === 1 ? "Sister team" : "",
        weeks: taken,
        rank,
        spare,
      });
    }
  return out
    .sort((a, b) => a.rank - b.rank || b.hours - a.hours || b.spare - a.spare)
    .slice(0, limit)
    .map(({ rank, spare, ...c }) => c);
}

/* ---------------- staffing requests ---------------- */

export type StaffingState = "PENDING" | "APPROVED" | "DENIED";
export interface StaffingRequest {
  id: string;
  projectId: string;
  projectName: string;
  personId: string;
  personName: string;
  teamId: string;
  forId: string;
  forName: string;
  from: string;
  to: string;
  hours: number;
  /** 19 Nov 2026: every week the request covers (from Monday, to Friday, hours); one week when absent. */
  weeks?: CoverWeek[];
  /** 20 Nov 2026: why cover is asked ("moved off" after a move; absent on older requests). */
  reason?: string;
  /** Where the covered person's hours went, for a move. */
  movedTo?: string | null;
  /** Connected: the team's resource plan on the project the cover goes on. */
  planId?: string;
  requestedBy: string;
  at: string;
  state: StaffingState;
  decidedBy?: string;
  decidedAt?: string;
}

/** Forgets every staffing request in this browser. */
export function clearStaffing() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((f) => f());
}

export function listStaffing(): StaffingRequest[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}
function save(list: StaffingRequest[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
  listeners.forEach((f) => f());
}

export async function requestStaffing(r: Omit<StaffingRequest, "id" | "at" | "state" | "planId">) {
  if (M.LIVE) {
    // The service records the request and opens the team's plan in one step.
    await post("/staffing-requests", {
      project_id: r.projectId,
      person_id: r.personId,
      covers_person_id: r.forId || null,
      reason: r.reason || null,
      moved_to: r.movedTo || null,
      weeks: requestWeeks(r).map((w) => ({ from_date: w.from, to_date: w.to, hours: w.hours, per_week: w.perWeek ?? w.hours })),
    });
    listeners.forEach((f) => f());
    return;
  }
  save([{ ...r, id: "STF-" + Date.now(), at: new Date().toISOString(), state: "PENDING" }, ...listStaffing()]);
}

/* ---------------- connected: the service's requests ---------------- */

// The screens name a team and a project by the app's own ids and names (model.js);
// the service by its records ("TM-07", the package's project title).
const appTeamOf = (personId: string, fallback: string) =>
  String((M.teams as any[]).find((t) => (t.members || []).some((m: any) => m.id === personId))?.id || fallback);
const appProjectName = (id: string, fallback: string) =>
  String((currentState()?.projects || []).find((p: any) => p.id === id)?.name || fallback);
const fromServer = (r: any): StaffingRequest => ({
  id: r.request_id,
  projectId: r.project_id,
  projectName: appProjectName(r.project_id, r.project_name),
  personId: r.person_id,
  personName: r.person_name,
  teamId: appTeamOf(r.person_id, r.team_id),
  forId: r.covers_person_id || "",
  forName: r.covers_name || "",
  from: r.from_date,
  to: r.to_date,
  hours: r.hours,
  weeks: (r.weeks || []).map((w: any) => ({ from: w.from_date, to: w.to_date, hours: w.hours, perWeek: w.per_week })),
  reason: r.reason || undefined,
  movedTo: r.moved_to || null,
  planId: r.plan_id || undefined,
  requestedBy: r.requested_by,
  at: r.requested_at,
  state: r.state,
  decidedBy: r.decided_by || undefined,
  decidedAt: r.decided_at || undefined,
});

/** The staffing requests, re-read whenever any view in this browser changes them.
 * Connected, they come from the service as the persona of the loaded workspace. */
export function useStaffing(): StaffingRequest[] {
  const [list, setList] = useState<StaffingRequest[]>(M.LIVE ? [] : listStaffing);
  useEffect(() => {
    let alive = true;
    const f = () => {
      if (!M.LIVE) return setList(listStaffing());
      get("/staffing-requests")
        .then((rows) => alive && setList((rows || []).map(fromServer)))
        .catch(() => alive && setList([]));
    };
    f();
    const onStorage = (e: StorageEvent) => e.key === KEY && f();
    listeners.add(f);
    window.addEventListener("storage", onStorage);
    return () => {
      alive = false;
      listeners.delete(f);
      window.removeEventListener("storage", onStorage);
    };
  }, [currentActor()]);
  return list;
}

export async function denyStaffing(id: string, by: string) {
  if (M.LIVE) {
    await post(`/staffing-requests/${id}/decide`, { decision: "DENIED" });
    listeners.forEach((f) => f());
    return;
  }
  save(listStaffing().map((r) => (r.id === id ? { ...r, state: "DENIED", decidedBy: by, decidedAt: new Date().toISOString() } : r)));
}

/**
 * Approves a request: checks the person still has the hours that week, then
 * puts them on the project for that week. Throws the reason when they do not.
 * `actorId` is the team manager (connected, the service checks they manage
 * the person).
 */
/** The weeks a request covers: its own list, or the one week of an older request. */
type Span = Pick<StaffingRequest, "from" | "to" | "hours" | "weeks">;
export const requestWeeks = (r: Span): CoverWeek[] =>
  r.weeks?.length ? r.weeks : [{ from: r.from, to: r.to, hours: r.hours }];

/** "in the week of Dec 7", or "over 4 weeks, Nov 23 – Dec 25". */
export function coverSpan(r: Span) {
  const w = requestWeeks(r);
  return w.length === 1
    ? `in the week of ${M.fmt(w[0].from)}`
    : `over ${w.length} weeks, ${M.fmt(w[0].from)} – ${M.fmt(w[w.length - 1].to)}`;
}

export async function approveStaffing(r: StaffingRequest, by: string, actorId: string) {
  const state = currentState();
  if (!M.LIVE) M.applyEntered(state);
  const person = M.team(r.teamId)?.members.find((m: any) => m.id === r.personId) || { id: r.personId },
    weeks = requestWeeks(r);
  // Every week is checked before anything is written, so an approval is all or nothing.
  for (const w of weeks) {
    const { booked, available } = weekLoad(person, r.teamId, w.from, state);
    if (booked + w.hours > available + 0.5)
      throw new Error(
        `${r.personName} now has ${Math.round(booked)}h of ${Math.round(available)}h booked in the week of ${M.fmt(w.from)}; ` +
          `${w.hours}h more would put them above 1 FTE`,
      );
  }
  if (M.LIVE) {
    // The service books one cover allocation per week, naming whose work it takes,
    // all or nothing (services/staffing_requests.py decide, plans.save_allocation),
    // so the hours covered count against the hours waiting for that person and the
    // forecast comes back by that much (services/absence.py).
    await post(`/staffing-requests/${r.id}/decide`, { decision: "APPROVED" });
    await loadWorkspace(actorId);
    listeners.forEach((f) => f());
    notifyChange();
    return;
  } else {
    state.staffed = [
      ...(state.staffed || []),
      ...weeks.map((w, i) => ({
        allocation_id: `STF:${r.id}:${i}`,
        person_id: r.personId,
        project_id: r.projectId,
        team_id: r.teamId,
        hours_per_week: w.perWeek ?? w.hours,
        from: w.from,
        to: w.to,
        source: "STAFFING_REQUEST",
      })),
    ];
    saveAppState(state);
  }
  save(listStaffing().map((x) => (x.id === r.id ? { ...x, state: "APPROVED", decidedBy: by, decidedAt: new Date().toISOString() } : x)));
  notifyChange();
}
