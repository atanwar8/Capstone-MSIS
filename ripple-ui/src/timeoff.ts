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
 * Requests are a proof of concept: they are kept in this browser
 * (localStorage, shared by every view in it) in both builds, because the
 * service has no request table yet. The availability an approval writes is a
 * real record: connected, it goes to the service (POST /people/{id}/
 * availability, as the team manager, who is the only one allowed to write a
 * team member's availability), which also flags hours that now clash and
 * notifies the affected projects; offline, it goes into the saved app state
 * (state.availability), which model.js applyEntered lays over the roster.
 */
import { useEffect, useState } from "react";
import * as M from "./model";
import { post } from "./api/client";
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

// v2 (23 Oct 2026): a new key, so every browser drops the requests decided in
// rehearsals and starts again from the one sample request below.
const KEY = "ripple.timeoff.v2";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/*
 * The demo's starting point (23 Oct 2026): exactly one request waiting, from
 * the Search team's engineer (the member who is not the team's manager; Umar
 * Sheikh in the baseline) for PTO 12–16 April, over hours already planned on
 * Search refresh. The demo shows it waiting in the employee view, the team
 * manager approves it, and the approval writes the time off to the service,
 * which flags the clashing hours and raises "… is away with hours planned".
 * Nothing is decided yet, so no history shows until the demo makes some.
 */
function seed(): TimeOffRequest[] {
  const team = M.team("search"),
    people = (team?.members || []).filter((m: any) => !m.is_unit),
    engineer = people.find((m: any) => m.name !== team?.manager) || people[0];
  if (!engineer) return [];
  return [
    {
      id: "TOR-SEED-1",
      personId: engineer.id,
      personName: engineer.name,
      teamId: "search",
      from: "2027-04-12",
      to: "2027-04-16",
      reason: "PTO",
      share: 0,
      note: "Family trip, booked last year.",
      at: "2027-03-04T10:00:00Z",
      state: "PENDING",
    },
  ];
}

/** Forgets every request in this browser; the next read starts from the sample. */
export function clearRequests() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  notify();
}

export function listRequests(): TimeOffRequest[] {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return JSON.parse(saved);
    const first = seed();
    localStorage.setItem(KEY, JSON.stringify(first));
    return first;
  } catch {
    return seed();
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

/** The requests, re-read whenever any view in this browser changes them. */
export function useRequests(): TimeOffRequest[] {
  const [list, setList] = useState<TimeOffRequest[]>(listRequests);
  useEffect(() => {
    const f = () => setList(listRequests());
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
