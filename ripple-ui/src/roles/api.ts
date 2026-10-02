/*
 * api.ts — the records the role views write, shaped exactly as ERD v2.
 *
 * WHY: every write from the team manager and leadership views (a person
 * added to a team, time off, a deliverable accepted or proposed, a budget
 * approved) must land in the tables the version 2 data model defines, so
 * the backend can take them as they are. Field names and allowed values
 * follow the ERD (Ripple Entity Relationship Diagram, version 2, revised
 * 25 Sep 2026):
 *
 *   PERSON        person_id, team_id, name, title, level (junior · mid ·
 *                 senior · lead), has_login (managers yes, engineers no),
 *                 weekly_hours (40 = 100 %); state is calculated, never stored
 *   AVAILABILITY  availability_id, person_id, from_date, to_date,
 *                 fraction (0 away · 0.5 half · 1 full),
 *                 reason (PTO · partial · other work)
 *   DELIVERABLE   deliverable_id, phase_id, owner_team_id (exactly one),
 *                 milestone_id (feeds), name, planned_start, planned_end,
 *                 effort_hours, acceptance_criteria,
 *                 lifecycle (proposed · accepted · delivered · closed);
 *                 health is calculated
 *   DEPENDENCY    upstream_deliverable_id, downstream_deliverable_id, type
 *                 (finish-to-start), lag_days, schedule_bearing
 *   APPROVAL      target_type, target_id, kind, outcome (approved ·
 *                 qualified · waived · rejected), decided_at, rationale
 *   CHANGE_LOG    table_name, record_id, field, old_value, new_value,
 *                 changed_by, changed_at, source (entered · derived · system)
 *   NOTIFICATION  recipient, event_type (slip · contract change ·
 *                 availability change · scenario · over capacity · hard-stop
 *                 risk), source_type, source_id, created_at, ack_state
 *
 * HOW: connected to the Ripple service (the default since the merge with
 * main), store.ts sends each change to main's own endpoints through act()
 * and the service writes the rows, the change log and the notifications. In
 * the offline design build (VITE_RIPPLE_API=off) the view builds the row
 * here, puts it in the shared state (store.ts, which every role reads) and
 * calls `persist`, which does nothing unless VITE_RIPPLE_API is an explicit
 * http(s) address, where it POSTs the row to `<address>/api/<table>` and
 * reports a failure. The deliverable
 * rows keep the bundle's field names (commitments[], owner_team_id,
 * state) because every screen of the program manager's workspace reads
 * them; `deliverableRow` maps them to the ERD names for the API.
 *
 * All data is synthetic.
 */
import { toast } from "sonner";
import * as M from "../model";

export const LEVELS = ["junior", "mid", "senior", "lead"] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_WORD: Record<string, string> = {
  junior: "Junior",
  mid: "Mid",
  senior: "Senior",
  lead: "Lead",
  JUNIOR: "Junior",
  MID: "Mid",
  SENIOR: "Senior",
  LEAD: "Lead",
};
/*
 * RF4 (round 10, D02): the six reasons the service records
 * (backend/app/api/schemas.py AvailabilityIn) and the workspace's "Record
 * availability" form offers (Intake.tsx AvailabilityForm), in that form's
 * words. The share of the week still available travels with the reason as
 * AVAILABILITY.fraction: 0 is away, a part is part-time or onboarding, and
 * the service and teamMath.dayFacts take the day's capacity from it. Until
 * round 10 the role views offered three reasons and saved "Partial" with a
 * share of 0, which the service reads as fully away.
 */
export const REASONS = ["PTO", "LEAVE", "TRAINING", "ONBOARDING", "PARTIAL_ALLOCATION", "OTHER"] as const;
export type Reason = (typeof REASONS)[number];
export const REASON_WORD: Record<string, string> = {
  PTO: "PTO",
  LEAVE: "Leave",
  TRAINING: "Training",
  ONBOARDING: "Onboarding",
  PARTIAL_ALLOCATION: "Part-time",
  OTHER: "Other",
  // Periods the offline build saved before round 10 keep their words.
  PARTIAL: "Partial",
  OTHER_WORK: "Other work",
};
/** The share of the week (%) a reason starts with, as the workspace's form sets it. */
export const defaultShare = (r: string) => (r === "PARTIAL_ALLOCATION" || r === "ONBOARDING" ? 50 : 0);

export interface PersonRow {
  person_id: string;
  team_id: string; // functional team (model.js teams); PKG-0003 id in PKG3_TEAM
  name: string;
  title: string;
  level: Level;
  has_login: false;
  weekly_hours: number;
  created_by: string;
  created_at: string;
}
export interface AvailabilityRow {
  availability_id: string;
  person_id: string;
  from_date: string;
  to_date: string;
  fraction: number; // share of the week still available: 0 away … 1 full (RF4)
  reason: Reason | "PARTIAL" | "OTHER_WORK"; // the last two: offline rows saved before round 10
  entered_by: string;
  entered_at: string;
}
export interface ChangeLogRow {
  log_id: string;
  table_name: "deliverable";
  record_id: string;
  field: "lifecycle";
  old_value: string;
  new_value: string;
  changed_by: string;
  changed_at: string;
  source: "entered";
  project_id: string;
}

/*
 * The fourteen functional teams and their PKG-0003 team ids (the data
 * package split the four shared teams in PKG-0003, AM-26), so a row sent to
 * the database names the database's team.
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

const now = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}`;

export function personRow(
  f: { name: string; title: string; level: Level; weeklyHours: number },
  teamId: string,
  by: string,
): PersonRow {
  return {
    person_id: uid("PER"),
    team_id: teamId,
    name: f.name.trim(),
    title: f.title.trim(),
    level: f.level,
    has_login: false, // engineers have no login (18 Sep, 31:09)
    weekly_hours: Math.max(1, Math.min(60, Math.round(f.weeklyHours))),
    created_by: by,
    created_at: now(),
  };
}

export function availabilityRow(
  personId: string,
  p: { from: string; to: string; fraction: number; reason: Reason },
  by: string,
): AvailabilityRow {
  return {
    availability_id: uid("AV"),
    person_id: personId,
    from_date: p.from,
    to_date: p.to < p.from ? p.from : p.to,
    fraction: p.fraction,
    reason: p.reason,
    entered_by: by,
    entered_at: now(),
  };
}

/** ERD names for a deliverable held in the bundle's shape. */
export function deliverableRow(c: any) {
  return {
    deliverable_id: c.id,
    phase_id: c.phase_id,
    owner_team_id: PKG3_TEAM[c.owner_team_id] || c.owner_team_id,
    milestone_id: c.feeds_milestones?.[0] || null,
    name: c.name,
    planned_start: c.planned_start,
    planned_end: c.planned_end,
    effort_hours: c.effort_hours ?? Math.round((c.effort_value || 0) * 40),
    acceptance_criteria: (c.acceptance_criteria || []).map((a: any) => a.text).join("; "),
    lifecycle: String(c.state || "").toLowerCase(),
  };
}

/*
 * Since the merge with main (1 Oct 2026), VITE_RIPPLE_API follows main's
 * meaning (src/api/live.ts): unset runs the app against the Ripple service
 * through the /api forwarder, and "off" is the offline design build. Against
 * the service, store.ts writes through main's endpoints with act() and never
 * reaches persist(). In the offline build there is no service, so persist()
 * only sends a row when VITE_RIPPLE_API is an explicit http(s) address, the
 * hand-off this file was written for.
 */
const API_SETTING = ((import.meta as any).env?.VITE_RIPPLE_API as string) || "";
const API = /^https?:\/\//.test(API_SETTING) ? API_SETTING.replace(/\/$/, "") : "";
export const API_CONNECTED = !!API;

/**
 * Offline build only: send one row to a backend at an explicit address. The
 * screen has already shown the change (it is in the shared state); a failure
 * is reported, not silently dropped.
 */
export async function persist(table: string, row: unknown, method: "POST" | "PATCH" = "POST") {
  if (M.LIVE || !API) return;
  try {
    const r = await fetch(`${API}/api/${table}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row),
    });
    if (!r.ok) throw new Error(String(r.status));
  } catch (e: any) {
    toast.error(`Not saved to the server (${table}, ${e.message || "network"}). Kept in this browser.`);
  }
}

/** The project a role view reads: the one the program manager has open. */
export const currentProject = (state: any) =>
  state.projects.find((p: any) => p.id === state.current) || state.projects[0];

/*
 * The launch itself, for screens that render before any state exists (the
 * sign-in page): the service's baseline project when connected, else the
 * offline bundle's. Its subtitle and dates come from the data, not from text
 * written into a screen.
 */
export const launchProject = () =>
  M.LIVE
    ? (M as any).LIVE_DATA.projects.find((p: any) => p.isBaseline) || (M as any).LIVE_DATA.projects[0]
    : M.baseline();

/*
 * The service's AVAILABILITY.reason for the reasons the offline build saved
 * before round 10; since RF4 the role views offer the service's own values,
 * which pass through unchanged. "Other work" is stored as OTHER with that
 * description, so the record still says why.
 */
export const SERVICE_REASON: Record<string, string> = { PARTIAL: "PARTIAL_ALLOCATION", OTHER_WORK: "OTHER" };

/** Short phase names for the launch path (bundle phases L0 to L9). */
export const PHASE_SHORT: Record<string, string> = {
  "PH-00": "Scope",
  "PH-01": "Definition",
  "PH-02": "Product data",
  "PH-03": "Content",
  "PH-04": "Commercial",
  "PH-05": "Discovery",
  "PH-06": "Experience",
  "PH-07": "QA & release",
  "PH-08": "Cutover",
  "PH-09": "Stabilise",
};
export const phaseShort = (ph: any) => (ph ? PHASE_SHORT[ph.id] || ph.name : "—");

/** The functional team's manager, from the data's role assignments. */
export const teamManagerName = (teamId: string) => (M.team(teamId) as any)?.manager || "the team manager";
