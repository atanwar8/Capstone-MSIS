/*
 * timeoff.ts — time-off requests and the schedule writes behind them
 * (9 Oct 2026).
 *
 * An employee asks for time off from the employee view; the request goes to
 * their team's manager, who approves or denies it on the team manager view.
 * Approving records the time off as an AVAILABILITY row, the same record the
 * program manager's screens read (Workload, the person sheet, People &
 * capacity), so an approval shows up there.
 *
 * 1 Dec 2026 (Aryan: "yes, server-side"): connected, requests are a table of
 * the service (backend/app/services/timeoff.py). The engineer sends one for
 * themselves (POST /time-off, the persona header naming them, D05); the team
 * manager sees their teams' requests (GET /time-off) and decides one (POST
 * /time-off/{id}/decide), and the service records the time off on approval
 * (intake.add_availability), so the forecast, the alerts and every screen move
 * at once, on any computer. A demo can start with a request waiting (seeds/
 * time_off_requests.json). Offline (the design build), requests stay in this
 * browser (localStorage) and an approval goes into the saved app state
 * (state.availability), which model.js applyEntered lays over the roster.
 */
import { useEffect, useState } from "react";
import * as M from "./model";
import { api, currentActor, post } from "./api/client";
import { loadWorkspace } from "./api/live";

export type RequestState = "PENDING" | "APPROVED" | "DENIED";
export interface TimeOffRequest {
  id: string;
  personId: string;
  personName: string;
  teamId: string;
  from: string;
  to: string;
  reason: string;
  /** Share of the week still available while away, 0–100 (0 = fully away). */
  share: number;
  note: string;
  at: string;
  state: RequestState;
  decidedBy?: string;
  decidedAt?: string;
}

export const REASONS: [string, string][] = [
  ["PTO", "PTO"],
  ["LEAVE", "Leave"],
  ["TRAINING", "Training"],
  ["OTHER", "Other"],
];

// v3 (23 Oct 2026): a new key, so every browser drops the requests made in
// rehearsals, including the v2 sample request, and starts with none. The demo
// begins blank: the employee sends the request live, the team manager approves
// it, and the approval writes the time off to the service, which flags the
// clashing hours and raises "… is away with hours planned".
const KEY = "ripple.timeoff.v3";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/** Forgets every request in this browser; the next read starts empty. */
export function clearRequests() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  notify();
}

export function listRequests(): TimeOffRequest[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function saveRequests(list: TimeOffRequest[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
  notify();
}

export function addRequest(r: Omit<TimeOffRequest, "id" | "at" | "state">) {
  saveRequests([
    { ...r, id: "TOR-" + Date.now(), at: new Date().toISOString(), state: "PENDING" },
    ...listRequests(),
  ]);
}

export function setRequestState(id: string, state: RequestState, by: string) {
  saveRequests(
    listRequests().map((r) => (r.id === id ? { ...r, state, decidedBy: by, decidedAt: new Date().toISOString() } : r)),
  );
}

/* ---------------- connected: the service's requests ---------------- */

// The service's request (services/timeoff.py _view) in the shape the screens read.
// The screens name a team by the app's own id (model.js, "experience"), the service by
// its record id ("TM-07"); the person's team in the app is the one that lists them.
const appTeamOf = (personId: string, fallback: string) =>
  String((M.teams as any[]).find((t) => (t.members || []).some((m: any) => m.id === personId))?.id || fallback);
const fromServer = (r: any): TimeOffRequest => ({
  id: r.request_id,
  personId: r.person_id,
  personName: r.person_name,
  teamId: appTeamOf(r.person_id, r.team_id),
  from: r.from_date,
  to: r.to_date,
  reason: r.reason,
  share: Math.round((r.fraction || 0) * 100),
  note: r.note || "",
  at: r.requested_at,
  state: r.state,
  decidedBy: r.decided_by || undefined,
  decidedAt: r.decided_at || undefined,
});

/** The requests `viewer` may see (connected), newest first. The viewer is named in the
 * persona header: an engineer reads their own, a team manager their teams'. */
async function fetchRequests(viewer: string): Promise<TimeOffRequest[]> {
  const rows = await api("GET", "/time-off", undefined, { "X-Ripple-Actor": viewer });
  return (rows || []).map(fromServer);
}

/** Connected: an engineer sends a request for themselves. Offline: kept in this browser. */
export async function sendRequest(r: Omit<TimeOffRequest, "id" | "at" | "state">) {
  if (!M.LIVE) return addRequest(r);
  await api(
    "POST",
    "/time-off",
    { person_id: r.personId, from_date: r.from, to_date: r.to, reason: r.reason, fraction: (r.share || 0) / 100, note: r.note || null },
    { "X-Ripple-Actor": r.personId },
  );
  notify();
}

/** Connected: the team manager approves or denies; approving records the time off on the
 * service, so the workspace is reloaded for the manager. Returns the service's answer. */
export async function decideRequest(id: string, decision: "APPROVED" | "DENIED", actorId: string) {
  const out = await post(`/time-off/${id}/decide`, { decision });
  if (decision === "APPROVED") await loadWorkspace(actorId);
  notify();
  return out;
}

/** The requests, re-read whenever any view in this browser changes them. Connected, they
 * come from the service as `viewer` (default: the persona of the loaded workspace). */
export function useRequests(viewer?: string): TimeOffRequest[] {
  const [list, setList] = useState<TimeOffRequest[]>(M.LIVE ? [] : listRequests);
  useEffect(() => {
    let alive = true;
    const f = () => {
      if (!M.LIVE) return setList(listRequests());
      fetchRequests(viewer || currentActor())
        .then((rows) => alive && setList(rows))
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
  }, [viewer]);
  return list;
}

/* ---------------- schedule writes ---------------- */

const STATE_KEY = "ripple.react.v4";

// Offline: the saved app state every view reads (model.js initial()).
// Connected: the service's workspace, never a copy saved in the browser.
function readState() {
  if (M.LIVE) return M.initial();
  try {
    const s = JSON.parse(localStorage.getItem(STATE_KEY) || "null");
    if (s?.projects?.length) return s;
  } catch {}
  return M.initial();
}
function writeState(s: any) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(s));
  } catch {}
  notify();
}

/** A person's availability periods as the screens see them (seeded and entered). */
export function periodsOf(personId: string) {
  if (!M.LIVE) M.applyEntered(readState());
  for (const t of M.teams) {
    const m = t.members.find((x: any) => x.id === personId);
    if (m) return (m.availability || []) as any[];
  }
  return [];
}

/**
 * Records time away or a reduced week for a person. `actorId` is the team
 * manager (connected, the service checks they manage the person). Throws the
 * reason when it cannot be recorded, such as an overlapping period.
 */
export async function recordAvailability(
  person: { id: string; name: string },
  p: { from: string; to: string; reason: string; share: number },
  actorId: string,
) {
  if (!p.from || !p.to || p.to < p.from) throw new Error("Choose a start and an end on or after it.");
  const fraction = Math.max(0, Math.min(100, Number(p.share) || 0)) / 100;
  if (M.LIVE) {
    const out = await post(`/people/${person.id}/availability`, {
      from_date: p.from,
      to_date: p.to,
      fraction,
      reason: p.reason,
    });
    await loadWorkspace(actorId);
    notify();
    return out;
  }
  const clash = periodsOf(person.id).find((a) => a.from <= p.to && p.from <= a.to);
  if (clash)
    throw new Error(
      `${person.name} already has ${(M.AVAILABILITY_WORDS[clash.reason] || clash.reason).toLowerCase()} from ${M.fmt(clash.from)} to ${M.fmt(clash.to)}; remove that period first`,
    );
  const s = readState();
  s.availability = [
    ...(s.availability || []),
    {
      availability_id: "AV-L" + Date.now(),
      person_id: person.id,
      from_date: p.from,
      to_date: p.to,
      fraction,
      reason: p.reason,
    },
  ];
  writeState(s);
  return null;
}

/** Offline only: removes a period entered in Ripple (the service has no delete). */
export function removeAvailability(id: string) {
  const s = readState();
  s.availability = (s.availability || []).filter((a: any) => a.availability_id !== id);
  writeState(s);
}

/** Re-renders a component when a schedule or a request changes. */
export function useScheduleVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const f = () => setV((x) => x + 1);
    const onStorage = (e: StorageEvent) => (e.key === STATE_KEY || e.key === KEY) && f();
    listeners.add(f);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(f);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return v;
}

/** The saved app state, for a view outside the program manager's workspace. */
export const currentState = readState;
/** Saves the app state (offline) and tells every view in this browser. */
export const saveAppState = writeState;
/** Re-renders views that use useScheduleVersion or useRequests. */
export const notifyChange = notify;
