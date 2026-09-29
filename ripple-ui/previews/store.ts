import snapshot from "./snapshot.json";
import { useEffect, useState } from "react";

export const KEY = "ripple.three-view-preview.members.v1";
export const base: any = snapshot;
export const DAY = 86400000;
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10);
export const diff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const fmt = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const number = (n: number) => Number(n.toFixed(1)).toLocaleString();
export const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join("");
export function readMembers(): any[] {
  try { const rows = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(rows) ? rows : []; }
  catch { return []; }
}
export function addMember(member: any) {
  const rows = readMembers();
  localStorage.setItem(KEY, JSON.stringify([...rows, { ...member, id: "PREVIEW-" + crypto.randomUUID(), createdAt: new Date().toISOString() }]));
  window.dispatchEvent(new Event("ripple-preview-roster"));
}
export function useMembers() {
  const [rows, setRows] = useState(readMembers);
  useEffect(() => {
    const update = () => setRows(readMembers());
    const storage = (e: StorageEvent) => { if (e.key === KEY) update(); };
    window.addEventListener("storage", storage);
    window.addEventListener("ripple-preview-roster", update);
    return () => { window.removeEventListener("storage", storage); window.removeEventListener("ripple-preview-roster", update); };
  }, []);
  return rows;
}

// Additions have no allocations. Capacity is added on the team's workdays;
// neither a new budget nor a project assignment is invented by the preview.
export function workspace(rows = readMembers()) {
  const ws = structuredClone(base);
  for (const row of rows) {
    const team = ws.teams.find((t: any) => t.id === row.teamId);
    if (!team) continue;
    const member = { id: row.id, name: row.name, title: row.title, seniority: row.seniority,
      team_id: team.id, capacity: row.weeklyHours / 40, is_unit: false, user_id: null,
      skills: row.skills, availability: row.availability || [], previewAdded: true };
    team.members.push(member);
    const calendar = ws.calendars[team.calendar_id];
    const cap = Array.from({ length: diff(ws.capacity.from, ws.capacity.to) + 1 }, (_, i) => {
      const day = addDays(ws.capacity.from, i), dow = (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7 + 1;
      const work = calendar.weekdays.includes(dow) && !calendar.holidays.includes(day);
      const av = member.availability.find((a: any) => a.from <= day && a.to >= day);
      return work ? row.weeklyHours / calendar.weekdays.length * (av?.fraction ?? 1) : 0;
    });
    ws.capacity.people[row.id] = { cap, dem: cap.map(() => 0), proj: {} };
  }
  return ws;
}
export function weekOf(ws: any, person: any, from: string) {
  const row = ws.capacity.people[person.id];
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(from, i), at = diff(ws.capacity.from, date);
    return { date, cap: row?.cap[at] ?? 0, hours: row?.dem[at] ?? 0 };
  });
  const cap = days.reduce((s, d) => s + d.cap, 0), hours = days.reduce((s, d) => s + d.hours, 0);
  return { days, cap, hours, free: Math.max(0, cap - hours), over: hours > cap, load: cap ? Math.round(hours / cap * 100) : null };
}

// Reuse the actual program-manager frontend with a read-only API substitute.
// No /api request is ever forwarded to the user's working service.
export function installPreviewTransport() {
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, location.href);
    if (!url.pathname.startsWith("/api")) return original(input, init);
    const method = init?.method || (input instanceof Request ? input.method : "GET");
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    const actor = headers.get("X-Ripple-Actor");
    const json = (body: any, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (method !== "GET") return json({ detail: "Design preview only. Use the team preview to try adding a member; project changes are not saved here." }, 409);
    if (actor && actor !== "USR-001") return json({ detail: "This page previews the program manager. Team and leadership have their own preview pages." }, 403);
    const ws = workspace();
    if (url.pathname === "/api/workspace") return json(ws);
    if (url.pathname === "/api/personas") return json(ws.personas);
    if (url.pathname === "/api/notifications") return json([]);
    return json({ detail: "This action will use the existing API when the previews are connected." }, 409);
  };
  return () => { window.fetch = original; };
}
