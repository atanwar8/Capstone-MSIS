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
 * HOW: the view builds the row here, puts it in the shared state
 * (store.ts, which every role reads) and calls `persist`. With no backend
 * configured, `persist` does nothing and the shared state is the store.
 * With VITE_RIPPLE_API set, `persist` POSTs the same row to
 * `${VITE_RIPPLE_API}/api/<table>` and reports a failure. The deliverable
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
export const REASONS = ["PTO", "PARTIAL", "OTHER_WORK"] as const;
export type Reason = (typeof REASONS)[number];
export const REASON_WORD: Record<string, string> = {
  PTO: "PTO",
  PARTIAL: "Partial",
  OTHER_WORK: "Other work",
};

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
  fraction: 0 | 0.5 | 1;
  reason: Reason;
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
  p: { from: string; to: string; fraction: 0 | 0.5; reason: Reason },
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

const API = ((import.meta as any).env?.VITE_RIPPLE_API as string) || "";
export const API_CONNECTED = !!API;

/**
 * Send one row to the backend when one is configured. The screen has
 * already shown the change (it is in the shared state); a failure is
 * reported, not silently dropped.
 */
export async function persist(table: string, row: unknown, method: "POST" | "PATCH" = "POST") {
  if (!API) return;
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
