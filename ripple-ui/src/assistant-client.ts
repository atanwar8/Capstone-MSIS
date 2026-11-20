/*
 * assistant-client.ts — the project assistant (9 Oct 2026). Connected to the Ripple
 * service, a question goes to POST /api/assistant with a summary of the
 * project's facts (projectFacts below); the service passes both to the
 * configured model (backend services/assistant.py: REALLMS, IU's Open WebUI,
 * through its OpenAI-compatible endpoint; the key stays in backend/.env).
 * The offline build has no service, so it answers that it is not connected.
 *
 * What the assistant is for (program manager, a project's Assistant tab):
 *  1. Staffing. When someone on the project is booked above 1 FTE
 *     (overAllocated below), suggest a person from a team with spare hours.
 *     A suggestion becomes a staffing request to that person's team manager,
 *     who approves or denies it on the team manager view ("Staffing
 *     requests"); once approved, the person joins the project team and their
 *     hours show in Workload.
 *  2. What-if questions, such as "What happens if Sam Whitfield takes two
 *     weeks of PTO from Apr 12?": the assistant runs the scenario and explains
 *     the downstream effects: which deliverables slip, which phases and gates
 *     move, whether the launch date moves, and who is affected.
 *
 * How it is connected (and what comes next):
 *  - The model call goes through the backend (a new route such as
 *    POST /api/assistant), never from the browser, so the API key stays on
 *    the server and the service's permission rules (D06) decide what the
 *    model may read for the person asking.
 *  - Today the app computes the facts and sends them with the question
 *    (projectFacts); the model explains them. Next, the model can call tools
 *    so a what-if is computed rather than reasoned through. The tools map to
 *    code that exists today:
 *      project_summary(projectId)          the Overview's figures (model.js)
 *      over_allocated(projectId, weeks)    overAllocated() below
 *      available_people(team, from, to)    M.resourceDay over a team's members
 *      simulate_time_off(person, from, to) the What-if engine
 *                                          (POST /projects/{id}/scenarios/preview
 *                                          connected; RippleImpact.schedule offline)
 *      propose_staffing(person, project, hours, from, to)
 *                                          creates a staffing request for the
 *                                          person's team manager (a new service
 *                                          table; nothing is assigned until the
 *                                          manager approves)
 *  - Bring your own key (15 Oct 2026, for the public deployment): a visitor
 *    enters their own OpenAI-compatible address, model and API key under
 *    "Model settings" (readModelSettings / saveModelSettings below). They are
 *    kept in this browser tab only (sessionStorage: gone when the tab closes,
 *    never in localStorage, the database or the server's logs) and sent with
 *    each assistant request as X-Ripple-LLM-* headers. The backend uses them
 *    for that call only and checks the address first (services/assistant.py).
 *  - The assistant only proposes. Applying a forecast, recording time off or
 *    adding someone to a project stays a person's decision in the existing
 *    screens (golden rule D12, the assistant boundary).
 */
import * as M from "./model";
import { api } from "./api/client";
import { recommendCoverWeeks } from "./staffing";

export interface AssistantMessage {
  role: "user" | "assistant";
  text: string;
}

export interface AssistantReply {
  connected: boolean;
  text: string;
}

export interface AssistantStatus {
  configured: boolean;
  /** The service accepted the key and listed its models. */
  connected: boolean;
  model: string | null;
  problem: string | null;
  /** Whose key: "visitor" (entered in this tab) or "server" (the deployment's). */
  source?: "visitor" | "server";
}

/** A visitor's own model settings (bring your own key). */
export interface ModelSettings {
  provider: string;
  base: string;
  model: string;
  key: string;
}

/*
 * Ready-made OpenAI-compatible providers. REALLMS is IU's service (an IU key;
 * it may only answer from the IU network). OpenRouter offers free models to
 * anyone with a free account; its free list changes, so the model stays
 * editable (https://openrouter.ai/models?q=free).
 */
export const PROVIDERS: { id: string; name: string; base: string; model: string; keyHelp: string; keyUrl?: string }[] = [
  {
    id: "openrouter",
    name: "OpenRouter (free models)",
    base: "https://openrouter.ai/api/v1",
    model: "google/gemma-4-31b-it:free",
    keyHelp: "A free OpenRouter key starts with sk-or-.",
    keyUrl: "https://openrouter.ai/keys",
  },
  {
    id: "reallms",
    name: "REALLMS (IU)",
    base: "https://reallms.rescloud.iu.edu/direct/v1",
    model: "gpt-oss-120b",
    keyHelp: "An IU REALLMS API key (sk- and 22 characters). REALLMS may only answer from the IU network.",
  },
  { id: "custom", name: "Other OpenAI-compatible service", base: "", model: "", keyHelp: "The service's API key." },
];

const SETTINGS_KEY = "ripple.assistant.model";

export function readModelSettings(): ModelSettings | null {
  try {
    const raw = sessionStorage.getItem(SETTINGS_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return s && s.key ? s : null;
  } catch {
    return null;
  }
}

export function saveModelSettings(s: ModelSettings | null) {
  try {
    if (s && s.key.trim()) sessionStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(SETTINGS_KEY);
  } catch {
    /* Private windows can refuse storage; the settings then last until reload. */
  }
  memory = s && s.key.trim() ? s : null;
}

// Kept in memory as well, for browsers that refuse sessionStorage.
let memory: ModelSettings | null = null;

function modelHeaders(): Record<string, string> {
  const s = readModelSettings() || memory;
  if (!s) return {};
  return { "X-Ripple-LLM-Base": s.base.trim(), "X-Ripple-LLM-Model": s.model.trim(), "X-Ripple-LLM-Key": s.key.trim() };
}

/** Whether a model answers: with the visitor's key if one is entered, else the server's. */
export async function assistantStatus(): Promise<AssistantStatus> {
  if (!M.LIVE)
    return { configured: false, connected: false, model: null, problem: "This offline demo has no Ripple service; run the app with the backend." };
  try {
    return await api("GET", "/assistant/status", undefined, modelHeaders());
  } catch (e: any) {
    return { configured: false, connected: false, model: null, problem: e?.message || "The Ripple service did not answer." };
  }
}

/** Asks the assistant about a project, with the facts the app computed. */
export async function askAssistant(p: any, state: any, question: string, history: AssistantMessage[]): Promise<AssistantReply> {
  if (!M.LIVE)
    return {
      connected: false,
      text: "The assistant needs the Ripple service, which this offline demo does not run. Run the app with the backend to ask it questions.",
    };
  try {
    const out = await api("POST", "/assistant", { project_id: p.id, question, facts: projectFacts(p, state), history }, modelHeaders());
    return { connected: true, text: out.text };
  } catch (e: any) {
    return { connected: false, text: e?.message || "The assistant could not answer." };
  }
}

/*
 * The project's facts as plain text for the model: dates, phases, each team's
 * progress and people, who is above 1 FTE with the recommended cover,
 * dependencies (the at-risk and blocked ones in full), and upcoming time off.
 * Everything comes from the app's own rules; the model only explains it.
 */
export function projectFacts(p: any, state: any): string {
  if (!M.LIVE) M.applyEntered(state);
  const d = p.data,
    cs = d.commitments.filter((c: any) => c.state !== "CANCELLED"),
    byId = Object.fromEntries(cs.map((c: any) => [c.id, c])),
    st = (c: any) => M.status(c, d).level,
    f = M.launchForecast(p),
    lines: string[] = [];
  lines.push(`Project: ${p.name} (${p.subtitle || ""}). Snapshot date ${M.SNAPSHOT}. Start ${p.start}, target ${p.target}${f ? `, computed launch forecast ${f.date}` : ""}.`);
  lines.push(`Deliverables: ${cs.filter(M.done).length} of ${cs.length} complete; ${cs.filter((c: any) => st(c) === "blocked").length} blocked, ${cs.filter((c: any) => st(c) === "at_risk").length} at risk.`);
  lines.push("", "Phases (same letter = run in parallel):");
  for (const ph of d.phases || []) lines.push(`- ${ph.label} ${ph.name}: ${ph.planned_start} to ${ph.planned_end}`);
  lines.push("", "Teams and people on the project (phase now, deliverable, status):");
  const staff = projectStaff(p);
  for (const id of p.teamIds) {
    const t = M.team(id),
      people = staff[id] || [];
    lines.push(`- ${t?.name} (manager ${t?.manager}), health ${M.teamHealth(id, d)}${people.length ? "" : ", nobody staffed"}`);
    for (const s of people)
      lines.push(`  - ${s.person.name}, ${s.person.title}: ${s.when === "now" ? "now" : s.when === "next" ? `from ${s.from}` : `finished ${s.to}`} on ${s.phase?.label || "?"}${s.commitment ? `, ${s.commitment.label} ${s.commitment.name} (${st(s.commitment)})` : ""}`);
  }
  const over = overAllocated(p, state);
  lines.push("", "Over 1 FTE in the next 8 weeks:" + (over.length ? "" : " nobody"));
  for (const o of over) {
    lines.push(`- ${o.person.name} (${o.teamName}), weeks over: ${o.weeks.map((w) => `${w.week} (${w.booked}h booked, ${w.available}h available)`).join(", ")}`);
    const cover = recommendCoverWeeks(o.person, o.teamId, o.weeks, state);
    lines.push(`  Recommended cover across those weeks (stays within 1 FTE): ${cover.map((c) => `${c.person.name} (${c.teamName}${c.relation ? ", " + c.relation.toLowerCase() : ""}, takes ${c.hours}h in ${c.weeks.length} of ${o.weeks.length} weeks)`).join("; ") || "nobody with enough free hours"}`);
  }
  const left = movedOff(p, state);
  lines.push("", "Work waiting because someone was moved off this project:" + (left.length ? "" : " none"));
  for (const o of left) {
    lines.push(`- ${o.person.name} (${o.teamName})${o.movedTo ? `, moved to ${o.movedTo}` : ""}: ${o.hours}h on ${o.labels.join(", ")} wait for them, weeks ${o.weeks.map((w) => `${w.week} (${Math.round(w.over)}h)`).join(", ")}`);
    const cover = recommendCoverWeeks(o.person, o.teamId, o.weeks, state);
    lines.push(`  Recommended to request (stays within 1 FTE): ${cover.map((c) => `${c.person.name} (${c.teamName}, takes ${c.hours}h in ${c.weeks.length} of ${o.weeks.length} weeks)`).join("; ") || "nobody with enough free hours"}`);
  }
  if (f && f.away?.length && f.withoutAbsences < f.date)
    lines.push(`Go-live without the waiting work above and any time away: ${f.withoutAbsences} (now ${f.date}, because of ${f.away.join(", ")}).`);
  lines.push("", "Dependencies (upstream -> downstream; status of each end):");
  for (const dep of d.dependencies || []) {
    const a = byId[dep.predecessor],
      b = byId[dep.successor];
    if (!a || !b) continue;
    lines.push(`- ${a.label} ${a.name} [${a.owner_team_name}, ${st(a)}, ends ${a.latest_update?.forecast || a.planned_end}] -> ${b.label} ${b.name} [${b.owner_team_name}, ${st(b)}, starts ${b.planned_start}]`);
  }
  const away: string[] = [];
  for (const id of p.teamIds)
    for (const m of M.team(id)?.members || [])
      for (const a of m.availability || [])
        if (a.to >= M.SNAPSHOT) away.push(`- ${m.name}: ${M.AVAILABILITY_WORDS[a.reason] || a.reason} ${a.from} to ${a.to}${a.fraction ? ` (${Math.round(a.fraction * 100)}% available)` : ""}`);
  lines.push("", "Upcoming time off:" + (away.length ? "" : " none recorded"), ...away);
  return lines.join("\n");
}
const projectStaff = (p: any) => M.projectStaff(p) as Record<string, any[]>;

export interface OverWeek {
  week: string;
  booked: number;
  available: number;
  over: number;
}
export interface OverAllocation {
  person: any;
  teamId: string;
  teamName: string;
  /**
   * The Monday of the EARLIEST week over capacity (19 Nov 2026, Aryan: it was the
   * busiest week, so Lena Fischer's Dec 7 week came before her Nov 23 week, the one
   * that holds go-live back; the earliest is what to cover first).
   */
  week: string;
  booked: number;
  available: number;
  /** How many of the weeks looked at are over capacity. */
  weeksOver: number;
  /** Every week over capacity, in date order, so one request can cover them all. */
  weeks: OverWeek[];
}

/*
 * People on the project booked above 1 FTE: in any of the next `weeks` weeks
 * from the snapshot, their booked hours (across every project) exceed their
 * available hours (M.resourceDay, with time off applied), the figures the
 * Workload tab shows. Plain arithmetic, no model: the assistant's trigger.
 */
export function overAllocated(p: any, state: any, weeks = 8): OverAllocation[] {
  const staff = M.projectStaff(p),
    start = M.weekStart(M.SNAPSHOT),
    out: OverAllocation[] = [];
  for (const [teamId, list] of Object.entries(staff) as [string, any[]][])
    for (const s of list) {
      const overWeeks: OverWeek[] = [];
      for (let w = 0; w < weeks; w++) {
        const monday = M.addDays(start, w * 7),
          days = Array.from({ length: 7 }, (_, i) => M.addDays(monday, i)).filter((d) => M.isWorkday(teamId, d));
        let booked = 0,
          available = 0;
        for (const d of days) {
          const x = M.resourceDay(s.person, d, state);
          booked += x.hours;
          available += x.capacity;
        }
        const over = booked - available;
        if (over > 0.5) overWeeks.push({ week: monday, booked: Math.round(booked), available: Math.round(available), over });
      }
      if (overWeeks.length)
        out.push({
          person: s.person,
          teamId,
          teamName: String(M.team(teamId)?.name || teamId),
          week: overWeeks[0].week,
          booked: overWeeks[0].booked,
          available: overWeeks[0].available,
          weeksOver: overWeeks.length,
          weeks: overWeeks,
        });
    }
  // The earliest trouble first; on the same week, the larger overload.
  const total = (o: OverAllocation) => o.weeks.reduce((n, w) => n + w.over, 0);
  return out.sort((a, b) => a.week.localeCompare(b.week) || total(b) - total(a));
}

/*
 * 20 Nov 2026 (Aryan: the Assistant should say "request X person for X hours"
 * after a move): work on this project that waits because someone was moved off
 * it (their hours there cut, or moved to the other project), from the service's
 * own forecast (schedule.absences, backend services/absence.py, reason "moved
 * off"). Time away and over-booking already show in overAllocated above; these
 * are the hours a move left behind, spread over the working days they fall on,
 * week by week, so the same cover rule (staffing.ts recommendCoverWeeks) and the
 * same one-request-for-every-week flow apply. Connected only: the forecast is
 * the service's.
 */
export interface Shortfall {
  person: any;
  teamId: string;
  teamName: string;
  /** The deliverables the waiting hours belong to ("B-06"). */
  labels: string[];
  /** Hours waiting for the person, across those deliverables. */
  hours: number;
  /** Where their hours went, when the move put them on another project. */
  movedTo: string | null;
  week: string;
  weeks: OverWeek[];
}
export function movedOff(p: any, state: any): Shortfall[] {
  const s = p.data.schedule;
  if (!M.LIVE || !s) return [];
  const byPerson = new Map<string, any[]>();
  for (const a of s.absences || [])
    if (a.reason === "moved off" && a.waiting_hours > 0.5) byPerson.set(a.person_id, [...(byPerson.get(a.person_id) || []), a]);
  const out: Shortfall[] = [];
  for (const [pid, list] of byPerson) {
    const team = (M.teams as any[]).find((t) => (t.members || []).some((m: any) => m.id === pid));
    if (!team) continue;
    const person = team.members.find((m: any) => m.id === pid),
      perWeek = new Map<string, number>();
    for (const a of list) {
      const days: string[] = [];
      for (let d = a.away_from; d <= a.away_to; d = M.addDays(d, 1)) if (M.isWorkday(team.id, d)) days.push(d);
      for (const d of days) {
        const monday = M.weekStart(d);
        perWeek.set(monday, (perWeek.get(monday) || 0) + a.waiting_hours / Math.max(1, days.length));
      }
    }
    const weeks = [...perWeek.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, h]) => ({ week, booked: Math.round(h), available: 0, over: Math.round(h * 100) / 100 }));
    if (!weeks.length) continue;
    // Where their hours went: their rows on another project in the same weeks.
    const first = list[0],
      elsewhere = ((M.ALLOCATIONS as any[]) || []).find(
        (r) => r.person_id === pid && r.project_id !== p.id && r.from <= first.away_to && r.to >= first.away_from,
      ),
      other = elsewhere ? (state?.projects || []).find((x: any) => x.id === elsewhere.project_id) : null;
    out.push({
      person,
      teamId: team.id,
      teamName: String(team.name),
      labels: [...new Set(list.map((a) => a.label))],
      hours: Math.round(list.reduce((n, a) => n + a.waiting_hours, 0)),
      movedTo: other ? other.name : null,
      week: weeks[0].week,
      weeks,
    });
  }
  return out.sort((a, b) => a.week.localeCompare(b.week));
}

