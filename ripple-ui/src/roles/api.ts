/*
 * api.ts — the seam between the role views and the backend.
 *
 * WHY: the team manager's "Add member" form and "Log time off" write records
 * that belong in the database. The backend is not wired yet (by design:
 * Aryan connects it next), so every write goes through the functions in this
 * file and nowhere else. Swapping the demo store for the real API is a change
 * to this file only.
 *
 * HOW: each write is first turned into the exact rows the database stores,
 * using the column names of ripple-data-foundation-v0.3/schema/schema.sql
 * (PKG-0003, codex/w4-w5-data-foundation): `resources`, `resource_skills`
 * and `availability_periods`. The details the form asks for that have no
 * column yet (job title, work email, location, start date, employment type,
 * working hours, reporting line);
 * they travel as a `resource_profiles` row, and
 * docs/role-views/proposed_schema_additions.sql proposes that table. Nothing
 * in the data package is changed by this branch.
 *
 *  - VITE_RIPPLE_API unset (today): rows are kept in localStorage under
 *    `ripple.team.v1` and every open tab re-renders.
 *  - VITE_RIPPLE_API=http://127.0.0.1:8000: the same rows are POSTed to
 *    the endpoints below; the response is expected to echo the rows with
 *    their stored ids.
 *
 *    POST {API}/api/teams/{team_id}/members        body: MemberRows
 *    POST {API}/api/resources/{resource_id}/availability  body: AvailabilityRow
 *
 * All data is synthetic.
 */
import * as M from "../model";

// ---------------------------------------------------------------------------
// Database enumerations (schema.sql CHECK constraints), in display order.
export const SENIORITY = ["LEAD", "SENIOR", "MID", "JUNIOR"] as const;
export const SKILL_LEVELS = ["AWARE", "WORKING", "PROFICIENT", "EXPERT"] as const;
export const AVAILABILITY_REASONS = [
  "PTO",
  "LEAVE",
  "TRAINING",
  "ONBOARDING",
  "PARTIAL_ALLOCATION",
  "OTHER",
] as const;
export const WORK_PATTERNS = ["MON_FRI", "SUN_THU", "MON_SAT", "CUSTOM"] as const;
export const EMPLOYMENT = ["EMPLOYEE", "CONTRACTOR"] as const;

export const WORDS: Record<string, string> = {
  LEAD: "Lead",
  SENIOR: "Senior",
  MID: "Mid",
  JUNIOR: "Junior",
  AWARE: "Aware",
  WORKING: "Working",
  PROFICIENT: "Proficient",
  EXPERT: "Expert",
  PTO: "PTO",
  LEAVE: "Leave",
  TRAINING: "Training",
  ONBOARDING: "Onboarding",
  PARTIAL_ALLOCATION: "Part-time",
  OTHER: "Other",
  MON_FRI: "Mon – Fri",
  SUN_THU: "Sun – Thu",
  MON_SAT: "Mon – Sat",
  CUSTOM: "Custom",
  EMPLOYEE: "Employee",
  CONTRACTOR: "Contractor",
};

// ref_skills (SK-0001 … SK-0021) from the golden data, so a skill picked on
// the form is stored as the id the database already knows.
export const SKILLS: { id: string; label: string }[] = [
  ["SK-0001", "Product Data Governance"],
  ["SK-0002", "Taxonomy Classification"],
  ["SK-0003", "Channel Attribute Standard"],
  ["SK-0004", "Content Authoring"],
  ["SK-0005", "Digital Asset Production"],
  ["SK-0006", "Pricing Configuration"],
  ["SK-0007", "Availability Configuration"],
  ["SK-0008", "Fulfilment Rules"],
  ["SK-0009", "Search Platform Config"],
  ["SK-0010", "Merchandising Rules"],
  ["SK-0011", "Storefront Engineering"],
  ["SK-0012", "Service Engineering"],
  ["SK-0013", "Integration Engineering"],
  ["SK-0014", "Test Automation"],
  ["SK-0015", "Release Coordination"],
  ["SK-0016", "Performance Engineering"],
  ["SK-0017", "Observability"],
  ["SK-0018", "Security Review"],
  ["SK-0019", "Compliance Review"],
  ["SK-0020", "Launch Measurement"],
  ["SK-0021", "Family F Domain Familiarity"],
].map(([id, label]) => ({ id, label }));

/*
 * The frontend's fourteen functional teams and their PKG-0003 team ids. The
 * data package split the four shared teams in PKG-0003 (AM-26); this is the
 * same split the frontend has shown since v4, so the payload can name the
 * database team directly.
 */
export const PKG3_TEAM: Record<string, string> = {
  category: "TM-01",
  data: "TM-02",
  content: "TM-03",
  pricing: "TM-04",
  inventory: "TM-05",
  search: "TM-06",
  experience: "TM-07",
  qa: "TM-08",
  reliability: "TM-09",
  security: "TM-10",
  merch: "TM-11",
  platform: "TM-12",
  release: "TM-13",
  compliance: "TM-14",
};

// ---------------------------------------------------------------------------
// Row shapes (column names as in schema.sql).
export interface ResourceRow {
  resource_id: string;
  display_name: string;
  description: string | null;
  synthetic_flag: 1;
  created_by_user_id: string;
  created_at: string;
  updated_by_user_id: string;
  updated_at: string;
  revision_no: 1;
  archived_at: null;
  team_id: string;
  user_id: null;
  seniority_code: (typeof SENIORITY)[number];
  base_capacity_fraction: number;
  is_capacity_unit_flag: 0 | 1;
}
export interface ResourceSkillRow {
  resource_skill_id: string;
  synthetic_flag: 1;
  created_by_user_id: string;
  created_at: string;
  resource_id: string;
  skill_id: string;
  level_code: (typeof SKILL_LEVELS)[number];
}
export interface AvailabilityRow {
  availability_period_id: string;
  synthetic_flag: 1;
  created_by_user_id: string;
  created_at: string;
  resource_id: string;
  effective_from: string;
  effective_to: string;
  availability_fraction: number;
  reason_code: (typeof AVAILABILITY_REASONS)[number];
  description: string | null;
}
/** Proposed table (docs/role-views/proposed_schema_additions.sql). */
export interface ResourceProfileRow {
  resource_id: string;
  job_title: string;
  work_email: string;
  location: string | null;
  start_date: string;
  employment_type_code: (typeof EMPLOYMENT)[number];
  working_week_pattern_code: (typeof WORK_PATTERNS)[number];
  standard_day_hours: number;
  day_start_time: string;
  reports_to_user_id: string | null;
  functional_team_code: string;
}
export interface MemberRows {
  resource: ResourceRow;
  resource_skills: ResourceSkillRow[];
  availability_periods: AvailabilityRow[];
  resource_profile: ResourceProfileRow;
}

/** What the Add member form collects. */
export interface MemberForm {
  name: string;
  title: string;
  email: string;
  location: string;
  startDate: string;
  seniority: (typeof SENIORITY)[number];
  employment: (typeof EMPLOYMENT)[number];
  capacity: number; // base_capacity_fraction, 0.1 … 1
  pattern: (typeof WORK_PATTERNS)[number];
  dayHours: number;
  dayStart: string;
  skills: { skill_id: string; level_code: (typeof SKILL_LEVELS)[number] }[];
  timeOff: {
    from: string;
    to: string;
    reason: (typeof AVAILABILITY_REASONS)[number];
    fraction: number;
    note: string;
  }[];
  focus: string;
}

// ---------------------------------------------------------------------------
// Demo store.
const KEY = "ripple.team.v1";
const EVENT = "ripple-team-store";
interface Store {
  members: Record<string, MemberRows[]>; // by functional team id
  timeOff: Record<string, AvailabilityRow[]>; // by resource id
  seq: number;
}
function read(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && s.members && s.timeOff) return s;
  } catch {}
  return { members: {}, timeOff: {}, seq: 0 };
}
function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
/** Re-render on any change, in this tab (custom event) or another (storage). */
export function subscribe(fn: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", onStorage);
  };
}
export function resetDemoStore() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

const API = ((import.meta as any).env?.VITE_RIPPLE_API as string) || "";
export const API_CONNECTED = !!API;

const pad = (n: number, w = 4) => String(n).padStart(w, "0");

/** Turn the form into database rows. Pure: no storage, no network. */
export function toRows(
  form: MemberForm,
  teamId: string,
  byUserId: string,
  seq: number,
): MemberRows {
  const now = new Date().toISOString(),
    resource_id = `RS-N${pad(seq)}`,
    base = { synthetic_flag: 1 as const, created_by_user_id: byUserId, created_at: now };
  return {
    resource: {
      resource_id,
      display_name: form.name.trim(),
      description: form.focus.trim() || null,
      ...base,
      updated_by_user_id: byUserId,
      updated_at: now,
      revision_no: 1,
      archived_at: null,
      team_id: PKG3_TEAM[teamId] || teamId,
      user_id: null, // engineers have no login (18 Sep, 31:09)
      seniority_code: form.seniority,
      base_capacity_fraction: Math.round(form.capacity * 100) / 100,
      is_capacity_unit_flag: 0,
    },
    resource_skills: form.skills.map((s, i) => ({
      resource_skill_id: `RSK-N${pad(seq)}-${i + 1}`,
      ...base,
      resource_id,
      skill_id: s.skill_id,
      level_code: s.level_code,
    })),
    availability_periods: form.timeOff
      .filter((t) => t.from && t.to)
      .map((t, i) => ({
        availability_period_id: `AV-N${pad(seq)}-${i + 1}`,
        ...base,
        resource_id,
        effective_from: t.from,
        effective_to: t.to < t.from ? t.from : t.to,
        availability_fraction: t.fraction,
        reason_code: t.reason,
        description: t.note.trim() || null,
      })),
    resource_profile: {
      resource_id,
      job_title: form.title.trim(),
      work_email: form.email.trim(),
      location: form.location.trim() || null,
      start_date: form.startDate,
      employment_type_code: form.employment,
      working_week_pattern_code: form.pattern,
      standard_day_hours: form.dayHours,
      day_start_time: form.dayStart,
      reports_to_user_id: byUserId.startsWith("USR-") ? byUserId : null,
      functional_team_code: teamId,
    },
  };
}

/** Save a new team member. Returns the rows as stored. */
export async function createTeamMember(
  form: MemberForm,
  teamId: string,
  byUserId: string,
): Promise<MemberRows> {
  const s = read(),
    rows = toRows(form, teamId, byUserId, s.seq + 1);
  if (API) {
    const r = await fetch(`${API}/api/teams/${rows.resource.team_id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rows),
    });
    if (!r.ok) throw new Error(`Save failed (${r.status})`);
    return (await r.json()) as MemberRows;
  }
  s.seq += 1;
  (s.members[teamId] = s.members[teamId] || []).push(rows);
  write(s);
  return rows;
}

/** Log time off (an availability period) for anyone on the team. */
export async function addTimeOff(
  resourceId: string,
  period: { from: string; to: string; reason: AvailabilityRow["reason_code"]; fraction: number; note: string },
  byUserId: string,
): Promise<AvailabilityRow> {
  const s = read(),
    n = (s.timeOff[resourceId]?.length || 0) + 1,
    row: AvailabilityRow = {
      availability_period_id: `AV-T${pad(s.seq + 1)}-${n}`,
      synthetic_flag: 1,
      created_by_user_id: byUserId,
      created_at: new Date().toISOString(),
      resource_id: resourceId,
      effective_from: period.from,
      effective_to: period.to < period.from ? period.from : period.to,
      availability_fraction: period.fraction,
      reason_code: period.reason,
      description: period.note.trim() || null,
    };
  if (API) {
    const r = await fetch(`${API}/api/resources/${resourceId}/availability`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row),
    });
    if (!r.ok) throw new Error(`Save failed (${r.status})`);
    return (await r.json()) as AvailabilityRow;
  }
  s.seq += 1;
  (s.timeOff[resourceId] = s.timeOff[resourceId] || []).push(row);
  write(s);
  return row;
}

export function removeTimeOff(resourceId: string, periodId: string) {
  const s = read();
  s.timeOff[resourceId] = (s.timeOff[resourceId] || []).filter(
    (r) => r.availability_period_id !== periodId,
  );
  write(s);
}

// ---------------------------------------------------------------------------
// Reading: the team as the views use it.
export interface Member {
  id: string;
  name: string;
  title: string;
  seniority: string;
  capacity: number;
  is_unit: boolean;
  skills: { skill: string; level: string }[];
  availability: { from: string; to: string; fraction: number; reason: string; id?: string; local?: boolean; note?: string | null }[];
  teamId: string;
  pattern: string;
  dayHours: number;
  dayStart: string;
  email?: string;
  location?: string | null;
  startDate?: string;
  employment?: string;
  focus?: string | null;
  isNew?: boolean;
}

const skillLabel = (id: string) => SKILLS.find((s) => s.id === id)?.label || id;

/** The people a team manager manages: the bundle's members, then the ones added here. */
export function teamMembers(teamId: string): Member[] {
  const s = read(),
    t = M.team(teamId);
  if (!t) return [];
  const pattern = teamId === "reliability" ? "SUN_THU" : "MON_FRI";
  const extra = (id: string) =>
    (s.timeOff[id] || []).map((r) => ({
      from: r.effective_from,
      to: r.effective_to,
      fraction: r.availability_fraction,
      reason: r.reason_code,
      id: r.availability_period_id,
      local: true,
      note: r.description,
    }));
  const base: Member[] = t.members.map((m: any) => ({
    id: m.id,
    name: m.name,
    title: m.title,
    seniority: m.seniority,
    capacity: m.capacity,
    is_unit: m.is_unit,
    skills: m.skills,
    availability: [...(m.availability || []), ...extra(m.id)],
    teamId,
    pattern,
    dayHours: 8,
    dayStart: "09:00",
  }));
  const added: Member[] = (s.members[teamId] || []).map((r) => ({
    id: r.resource.resource_id,
    name: r.resource.display_name,
    title: r.resource_profile.job_title,
    seniority: r.resource.seniority_code,
    capacity: r.resource.base_capacity_fraction,
    is_unit: false,
    skills: r.resource_skills.map((k) => ({ skill: skillLabel(k.skill_id), level: k.level_code })),
    availability: [
      ...r.availability_periods.map((a) => ({
        from: a.effective_from,
        to: a.effective_to,
        fraction: a.availability_fraction,
        reason: a.reason_code,
        id: a.availability_period_id,
        note: a.description,
      })),
      ...extra(r.resource.resource_id),
    ],
    teamId,
    pattern: r.resource_profile.working_week_pattern_code,
    dayHours: r.resource_profile.standard_day_hours,
    dayStart: r.resource_profile.day_start_time,
    email: r.resource_profile.work_email,
    location: r.resource_profile.location,
    startDate: r.resource_profile.start_date,
    employment: r.resource_profile.employment_type_code,
    focus: r.resource.description,
    isNew: true,
  }));
  return [...base, ...added];
}

/** The stored rows of a member added here (for the "saved rows" view). */
export function memberRows(teamId: string, resourceId: string): MemberRows | null {
  return read().members[teamId]?.find((r) => r.resource.resource_id === resourceId) || null;
}
