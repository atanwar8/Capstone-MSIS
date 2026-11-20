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
 *    browser (the service has no request table yet). Connected, the request
 *    first makes sure the person's team has a resource plan on the project
 *    (POST /projects/{id}/plans as the program manager, who alone may ask a
 *    team for a plan; an existing plan is returned, not duplicated).
 * 3. Approve: the team manager approves on the team manager view. The rule
 *    is checked again (the person may have been booked since), then the
 *    cover is recorded for that week: offline as a person-level allocation
 *    row (state.staffed); connected as an allocation on the team's plan
 *    (POST /plans/{id}/allocations as the team manager; the service applies
 *    its own rules, such as one allocation per person per project period,
 *    and opens a new plan revision if the plan was accepted). Team progress,
 *    Workload and the person sheet read it. The original person's booking is
 *    unchanged; the program manager decides what moves.
 */
import { useEffect, useState } from "react";
import * as M from "./model";
import { currentState, notifyChange, saveAppState } from "./timeoff";
import { post } from "./api/client";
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
  let planId: string | undefined;
  if (M.LIVE) {
    const out = await post(`/projects/${r.projectId}/plans`, {
      team_id: M.team(r.teamId)?.sourceId || r.teamId,
      note: `Staffing request: ${r.personName}, ${r.hours}h in the week of ${M.fmt(r.from)}, covering ${r.forName}`,
    });
    planId = out?.plan_id;
  }
  save([{ ...r, planId, id: "STF-" + Date.now(), at: new Date().toISOString(), state: "PENDING" }, ...listStaffing()]);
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
 * `actorId` is the team manager (connected, the service checks they manage
 * the person).
 */
export async function approveStaffing(r: StaffingRequest, by: string, actorId: string) {
  const state = currentState();
  if (!M.LIVE) M.applyEntered(state);
  const person = M.team(r.teamId)?.members.find((m: any) => m.id === r.personId) || { id: r.personId };
  const { booked, available } = weekLoad(person, r.teamId, r.from, state);
  if (booked + r.hours > available + 0.5)
    throw new Error(
      `${r.personName} now has ${Math.round(booked)}h of ${Math.round(available)}h booked that week; ${r.hours}h more would put them above 1 FTE`,
    );
  if (M.LIVE) {
    if (!r.planId) throw new Error("This request has no resource plan to add to; ask the program manager to send it again");
    await post(`/plans/${r.planId}/allocations`, {
      person_id: r.personId,
      hours_per_week: r.hours,
      from_date: r.from,
      to_date: r.to,
      note: `Covering ${r.forName} (staffing request)`,
      // 19 Nov 2026: the cover names whose work it takes, so its hours count against
      // the hours waiting for that person and the forecast comes back by that much
      // (backend services/absence.py, plans.save_allocation).
      covers_person_id: r.forId || undefined,
    });
    await loadWorkspace(actorId);
  } else {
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
