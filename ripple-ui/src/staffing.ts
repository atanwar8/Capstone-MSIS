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
 *    request to that person's team manager. Requests are kept in this
 *    browser (the service has no request table yet).
 * 3. Approve: the team manager approves on the team manager view. The rule
 *    is checked again (the person may have been booked since), then the
 *    cover is recorded as a person-level allocation row on the project for
 *    that week (state.staffed, offline), which Team progress, Workload and
 *    the person sheet read. The original person's booking is unchanged; the
 *    program manager decides what moves.
 */
import { useEffect, useState } from "react";
import * as M from "./model";
import { currentState, notifyChange, saveAppState } from "./timeoff";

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
}

const KEY = "ripple.staffing.v1";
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
  if (!M.LIVE) M.applyEntered(state);
  const source = M.team(teamId)?.sourceId,
    out: (Candidate & { rank: number; spare: number })[] = [];
  for (const t of M.teams as any[])
    for (const m of t.members) {
      if (m.is_unit || m.id === forPerson.id) continue;
      const { booked, available } = weekLoad(m, t.id, monday, state),
        spare = available - booked;
      if (spare < 4) continue; // under half a day free is no real cover
      const hours = Math.round(Math.min(over, spare));
      if (booked + hours > available) continue;
      const rank = t.id === teamId ? 0 : t.sourceId === source ? 1 : 2;
      out.push({
        person: m,
        teamId: t.id,
        teamName: t.name,
        booked: Math.round(booked),
        available: Math.round(available),
        hours,
        relation: rank === 0 ? "Same team" : rank === 1 ? "Sister team" : "",
        rank,
        spare,
      });
    }
  return out
    .sort((a, b) => a.rank - b.rank || b.spare - a.spare)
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
  requestedBy: string;
  at: string;
  state: StaffingState;
  decidedBy?: string;
  decidedAt?: string;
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

export function requestStaffing(r: Omit<StaffingRequest, "id" | "at" | "state">) {
  save([{ ...r, id: "STF-" + Date.now(), at: new Date().toISOString(), state: "PENDING" }, ...listStaffing()]);
}

export function useStaffing(): StaffingRequest[] {
  const [list, setList] = useState<StaffingRequest[]>(listStaffing);
  useEffect(() => {
    const f = () => setList(listStaffing());
    const onStorage = (e: StorageEvent) => e.key === KEY && f();
    listeners.add(f);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(f);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return list;
}

export function denyStaffing(id: string, by: string) {
  save(listStaffing().map((r) => (r.id === id ? { ...r, state: "DENIED", decidedBy: by, decidedAt: new Date().toISOString() } : r)));
}

/**
 * Approves a request: checks the person still has the hours that week, then
 * puts them on the project for that week. Throws the reason when they do not.
 */
export function approveStaffing(r: StaffingRequest, by: string) {
  const state = currentState();
  if (!M.LIVE) M.applyEntered(state);
  const person = M.team(r.teamId)?.members.find((m: any) => m.id === r.personId) || { id: r.personId };
  const { booked, available } = weekLoad(person, r.teamId, r.from, state);
  if (booked + r.hours > available + 0.5)
    throw new Error(
      `${r.personName} now has ${Math.round(booked)}h of ${Math.round(available)}h booked that week; ${r.hours}h more would put them above 1 FTE`,
    );
  if (!M.LIVE) {
    state.staffed = [
      ...(state.staffed || []),
      {
        allocation_id: "STF:" + r.id,
        person_id: r.personId,
        project_id: r.projectId,
        team_id: r.teamId,
        hours_per_week: r.hours,
        from: r.from,
        to: r.to,
        source: "STAFFING_REQUEST",
      },
    ];
    saveAppState(state);
  }
  save(listStaffing().map((x) => (x.id === r.id ? { ...x, state: "APPROVED", decidedBy: by, decidedAt: new Date().toISOString() } : x)));
  notifyChange();
}
