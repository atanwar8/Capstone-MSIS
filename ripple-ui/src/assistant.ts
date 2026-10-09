/*
 * assistant.ts — the project assistant's contract (9 Oct 2026). Not connected
 * yet: askAssistant answers that it is not connected, and nothing here calls
 * a language model. This file is where the model plugs in.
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
 * How to connect it:
 *  - The model call goes through the backend (a new route such as
 *    POST /api/assistant), never from the browser, so the API key stays on
 *    the server and the service's permission rules (D06) decide what the
 *    model may read for the person asking.
 *  - The model answers through tools, so every figure comes from Ripple's
 *    own rules rather than the model's guess. The tools map to code that
 *    exists today:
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
 *  - The assistant only proposes. Applying a forecast, recording time off or
 *    adding someone to a project stays a person's decision in the existing
 *    screens (golden rule D12, the assistant boundary).
 */
import * as M from "./model";

export interface AssistantMessage {
  role: "user" | "assistant";
  text: string;
}

export interface AssistantReply {
  connected: boolean;
  text: string;
}

/** Asks the assistant about a project. Not connected yet. */
export async function askAssistant(_projectId: string, _question: string, _history: AssistantMessage[]): Promise<AssistantReply> {
  return {
    connected: false,
    text:
      "The assistant is not connected yet, so this question was not answered. Once it is, it will reply here using this project's people, hours and timeline.",
  };
}

export interface OverAllocation {
  person: any;
  teamId: string;
  teamName: string;
  /** The Monday of the busiest week over capacity. */
  week: string;
  booked: number;
  available: number;
  /** How many of the weeks looked at are over capacity. */
  weeksOver: number;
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
      let worst: { week: string; booked: number; available: number; over: number } | null = null,
        weeksOver = 0;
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
        if (over > 0.5) {
          weeksOver += 1;
          if (!worst || over > worst.over) worst = { week: monday, booked, available, over };
        }
      }
      if (worst)
        out.push({
          person: s.person,
          teamId,
          teamName: String(M.team(teamId)?.name || teamId),
          week: worst.week,
          booked: Math.round(worst.booked),
          available: Math.round(worst.available),
          weeksOver,
        });
    }
  return out.sort((a, b) => b.booked - b.available - (a.booked - a.available));
}
