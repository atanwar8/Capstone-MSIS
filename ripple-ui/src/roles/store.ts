/*
 * store.ts — the one state the three role views share, and the actions that
 * carry a change from one role to the others.
 *
 * WHY (product owner, 29 Sep 2026): "If I add something in the program
 * manager ... it should show for that team. If a PTO in the team manager
 * view has been put in, then it should show to that program manager." The
 * sponsors asked for the same thing on 18 Sep (21:48): a change is analysed
 * and the program manager is notified; affected managers are always told.
 *
 * HOW: the program manager's workspace (App.tsx) already keeps its state in
 * localStorage under ripple.react.v4. The team manager and leadership views
 * read and write that same state through useSharedState, and every open tab
 * reloads it when another tab saves (the browser's storage event), so a
 * PTO saved in one window is in the program manager's Inbox and person
 * sheet in the other. The actions below are the only places a cascading
 * change is written; each writes the ERD v2 rows (api.ts), a line in the
 * project activity, and, where the ERD routes one, a NOTIFICATION.
 * Health and people states are never stored: every screen computes them
 * from these rows (invariant I-13).
 *
 * CONNECTED (since the merge with main, 1 Oct 2026): against the Ripple
 * service the browser keeps no facts (src/api/live.ts). Every action below
 * then calls main's own endpoint through act() (the call, this person's
 * workspace again, then the confirmation or the service's reason), and the
 * service writes the row, the change log and the notifications under its own
 * rules (D02 availability, D06 rights, D09 lifecycle, D12 routing). An action
 * the service has no endpoint or rule for says so (NOT_CONNECTED) instead of
 * reporting a save that did not happen. The offline build keeps the shared
 * browser state described above.
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import * as M from "../model";
import { act, loadWorkspace, registerAct } from "../api/live";
import { currentActor, post } from "../api/client";
import {
  AvailabilityRow,
  ChangeLogRow,
  PersonRow,
  REASON_WORD,
  SERVICE_REASON,
  deliverableRow,
  persist,
} from "./api";

export const STATE_KEY = "ripple.react.v4";
export type Update = (fn: (s: any) => void, message?: string | null) => void;
type Me = { id: string; name: string };

/*
 * What the connected app cannot do yet, in the words shown beside the
 * control. Each is a rule the golden rules or the service do not define for
 * these screens; they wait for Aneesh's decision (docs/role-views/README.md).
 */
export const NOT_CONNECTED = {
  propose: "Proposing a deliverable is not connected to the Ripple service yet.",
  review:
    "Approving or sending back a delivery is not connected to the Ripple service yet. There, a deliverable closes through its team's check-in once every receiving team has confirmed receipt.",
  removeTimeOff: "Removing time off is not connected to the Ripple service yet.",
  budget: "On the Ripple service a budget is set by approving the program manager's budget request under Decisions.",
};

export function useSharedState(actorName: string): [any, Update] {
  const [state, setState] = useState<any>(M.initial);
  useEffect(() => {
    if (M.LIVE) {
      /*
       * Connected: the team manager's or leadership's view is the one on
       * screen (App.tsx registers the same for the program manager), so it
       * registers how a change is saved: the API call, this person's
       * workspace again (what they may see depends on their roles, D06), then
       * the confirmation, or the service's own reason when it refused.
       */
      registerAct(async (call, message) => {
        try {
          const out = await call();
          await loadWorkspace(currentActor());
          setState(M.initial());
          if (message) toast.success(typeof message === "function" ? message(out) : message);
          return out;
        } catch (e: any) {
          toast.error(e?.message || "The change was not saved");
          return null;
        }
      });
      return;
    }
    const fn = (e: StorageEvent) => e.key === STATE_KEY && setState(M.initial());
    window.addEventListener("storage", fn);
    return () => window.removeEventListener("storage", fn);
  }, []);
  const update = useCallback<Update>(
    (fn, message) => {
      setState((s: any) => {
        const next = M.clone(s);
        fn(next);
        if (message)
          next.activity.unshift({
            id: Date.now(),
            text: message,
            person: actorName,
            at: new Date().toISOString(),
            projectId: next.current,
          });
        // Connected, the browser keeps no facts; offline it is the store.
        if (!M.LIVE)
          try {
            localStorage.setItem(STATE_KEY, JSON.stringify(next));
          } catch {}
        return next;
      });
      if (message) toast.success(message);
    },
    [actorName],
  );
  // Entered people and time off are laid over the roster before any figure
  // on the page is computed (model.js applyEntered).
  M.applyEntered(state);
  return [state, update];
}

const nowIso = () => new Date().toISOString();
const projectOf = (s: any, id: string) => s.projects.find((p: any) => p.id === id);

/* ------------------------------------------------------------------ */
/*  People and time off (team manager → everyone)                      */
/* ------------------------------------------------------------------ */

/*
 * The body main's availability endpoint takes (POST /people/{id}/availability,
 * D02): the service rejects a period that overlaps one the person already has,
 * and notifies the program manager and the team when the period has planned
 * hours in it (D12).
 */
const availabilityBody = (row: AvailabilityRow) => ({
  from_date: row.from_date,
  to_date: row.to_date,
  fraction: row.fraction,
  reason: SERVICE_REASON[row.reason] || "OTHER",
  description: row.reason === "OTHER_WORK" ? "Other work" : null,
});
const flaggedDays = (out: any) =>
  out?.conflict_days ? ` · ${out.conflict_days} working days with planned hours, flagged` : "";

/*
 * Returns the person's id once saved, or null when the save was refused, so
 * the form stays open with what was typed. Connected, the id is the service's
 * (POST /teams/{team}/people, D11: the owning team manager adds the person).
 */
export async function addPerson(update: Update, row: PersonRow, time: AvailabilityRow | null): Promise<string | null> {
  if (M.LIVE) {
    const t: any = M.team(row.team_id);
    const out = await act(
      () =>
        post(`/teams/${t.sourceId}/people`, {
          name: row.name,
          title: row.title || null,
          level: row.level.toUpperCase(),
          weekly_hours: row.weekly_hours,
        }),
      `${row.name} added to ${t?.name}`,
    );
    if (!out?.person_id) return null;
    if (time)
      await act(
        () => post(`/people/${out.person_id}/availability`, availabilityBody(time)),
        (r: any) => `${REASON_WORD[time.reason]} saved for ${row.name}${flaggedDays(r)}`,
      );
    return out.person_id;
  }
  update((s) => {
    s.people = [...(s.people || []), row];
    if (time) s.availability = [...(s.availability || []), time];
  }, `${row.name} added to ${M.team(row.team_id)?.name}`);
  persist("people", row);
  if (time) persist("availability", time);
  return row.person_id;
}

/*
 * The deliverables a person is on while away: their assignments that
 * overlap the period, in the baseline launch (assignments.json) and in any
 * plan that names them. This is what makes a PTO an event worth routing.
 */
export function affectedBy(state: any, personId: string, from: string, to: string) {
  const base = state.projects.find((p: any) => p.isBaseline) || state.projects[0];
  const ids = new Set(
    (M.ASSIGNMENTS as any[])
      .filter((a) => a.resource_id === personId && a.effective_from <= to && a.effective_to >= from)
      .map((a) => a.commitment_id),
  );
  return base.data.commitments.filter((c: any) => ids.has(c.id) && !M.done(c));
}

/*
 * Returns whether the time off was saved, so the calendar keeps the chosen
 * dates when the service refused them (an overlapping period, D02).
 */
export async function logTimeOff(
  update: Update,
  state: any,
  row: AvailabilityRow,
  person: { id: string; name: string },
  teamId: string,
  me: Me,
): Promise<boolean> {
  if (M.LIVE) {
    const when = `${M.fmt(row.from_date)}${row.to_date !== row.from_date ? `–${M.fmt(row.to_date)}` : ""}`;
    const out = await act(
      () => post(`/people/${person.id}/availability`, availabilityBody(row)),
      (r: any) => `${REASON_WORD[row.reason]} saved for ${person.name}, ${when}${flaggedDays(r)}`,
    );
    return !!out;
  }
  const hit = affectedBy(state, person.id, row.from_date, row.to_date),
    base = state.projects.find((p: any) => p.isBaseline) || state.projects[0],
    // Teams downstream of the deliverables the person is on.
    downstream = new Set<string>();
  for (const c of hit)
    for (const d of base.data.dependencies)
      if (d.predecessor === c.id) {
        const s = base.data.commitments.find((x: any) => x.id === d.successor);
        if (s && s.owner_team_id !== teamId) downstream.add(s.owner_team_id);
      }
  const when = `${M.fmt(row.from_date)}${row.to_date !== row.from_date ? `–${M.fmt(row.to_date)}` : ""}`;
  update((s) => {
    s.availability = [...(s.availability || []), row];
    s.notifications = s.notifications || [];
    s.notifications.unshift({
      id: `${Date.now()}-av`,
      projectId: base.id,
      kind: "availability",
      event_type: "availability change",
      source_type: "availability",
      source_id: row.availability_id,
      title: `${person.name} ${row.fraction === 0 ? "away" : "on half days"} ${when}`,
      detail: hit.length
        ? `${REASON_WORD[row.reason]} · on ${hit.map((c: any) => c.label).join(", ")} in that window`
        : `${REASON_WORD[row.reason]} · no open deliverable in that window`,
      by: me.name,
      teamIds: [teamId, ...downstream],
      pm: true,
      leadership: false,
      rule: "the program manager and the affected teams because availability changed",
      commitId: hit[0]?.id || null,
      at: nowIso(),
    });
  }, `${REASON_WORD[row.reason]} saved for ${person.name}, ${when}`);
  persist("availability", row);
  return true;
}

export function removeTimeOff(update: Update, availabilityId: string) {
  // The service has no endpoint for removing a period (MemberProfile offers
  // removal only for time off entered in the offline build).
  if (M.LIVE) {
    toast.error(NOT_CONNECTED.removeTimeOff);
    return;
  }
  update((s) => {
    s.availability = (s.availability || []).filter((a: any) => a.availability_id !== availabilityId);
  }, "Time off removed");
}

/* ------------------------------------------------------------------ */
/*  Deliverables (program manager ⇄ team manager)                      */
/* ------------------------------------------------------------------ */

export const LIFECYCLE = ["PROPOSED", "ACCEPTED", "IN_PROGRESS", "DELIVERED", "CLOSED"] as const;
export const LIFECYCLE_WORD: Record<string, string> = {
  DRAFT: "Proposed",
  PROPOSED: "Proposed",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In progress",
  DELIVERED: "Delivered",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

type Move = "accepted" | "started" | "delivered" | "approved" | "sent_back" | "moved";

/*
 * Connected: the stage moves the service supports. A deliverable's stage
 * changes only through its owning team's check-in (POST
 * /deliverables/{id}/checkins, right edit_forecast, D06), forward only, and to
 * Delivered only when the work is complete and every acceptance criterion is
 * met or waived (backend/app/services/checkins.py check_transition, data
 * package rules V-CMT-09/11/12). The board and the team page ask this before
 * offering a move; the service still decides and its reason is shown.
 */
export const LIVE_MOVES: Move[] = ["accepted", "started", "delivered"];

/*
 * One lifecycle change: the deliverable's state, a CHANGE_LOG row, and an
 * APPROVAL row when the move is a decision (a team accepting the
 * commitment, the program manager approving or rejecting a delivery).
 * Delivered work carries a complete checklist so no card reads "closed at
 * 40 %". A send-back and a delivery each notify the other side.
 */
export function setLifecycle(
  update: Update,
  projectId: string,
  c: any,
  to: string,
  me: Me,
  kind: Move,
  rationale = "",
) {
  if (c.state === to) return;
  if (M.LIVE) {
    if (!LIVE_MOVES.includes(kind)) {
      toast.error(NOT_CONNECTED.review);
      return;
    }
    /*
     * A stage-only check-in restates the latest progress, forecast and reason
     * unchanged, so the record changes nothing but the stage; the service
     * rejects it if someone saved a newer check-in first (based_on_update_id).
     */
    const u = c.latest_update,
      word = M.team(c.owner_team_id)?.name;
    return act(
      () =>
        post(`/deliverables/${c.id}/checkins`, {
          done: u?.done ?? null,
          total: u?.total ?? null,
          forecast_end: u?.forecast || c.planned_end,
          reason: u?.reason || "ON_PLAN",
          lifecycle: to,
          based_on_update_id: u?.update_id || null,
        }),
      kind === "accepted"
        ? `${c.label} accepted by ${word}`
        : kind === "delivered"
          ? `${c.label} delivered`
          : `${c.label} moved to ${LIFECYCLE_WORD[to]}`,
    );
  }
  const team = M.team(c.owner_team_id)?.name,
    log: ChangeLogRow = {
      log_id: `LOG-${Date.now().toString(36).toUpperCase()}`,
      table_name: "deliverable",
      record_id: c.id,
      field: "lifecycle",
      old_value: c.state,
      new_value: to,
      changed_by: me.id,
      changed_at: nowIso(),
      source: "entered",
      project_id: projectId,
    };
  const approval =
    kind === "accepted"
      ? { kind: "COMMITMENT_ACCEPTANCE", outcome: "APPROVED" }
      : kind === "approved"
        ? { kind: "DELIVERY_REVIEW", outcome: "APPROVED" }
        : kind === "sent_back"
          ? { kind: "DELIVERY_REVIEW", outcome: "REJECTED" }
          : null;
  const message =
    kind === "accepted"
      ? `${c.label} accepted by ${team}`
      : kind === "approved"
        ? `${c.label} approved and closed`
        : kind === "sent_back"
          ? `${c.label} sent back to ${team}`
          : kind === "delivered"
            ? `${c.label} delivered, waiting for review`
            : `${c.label} moved to ${LIFECYCLE_WORD[to]}`;
  update((s) => {
    const cm = projectOf(s, projectId)?.data.commitments.find((x: any) => x.id === c.id);
    if (!cm) return;
    cm.state = to;
    if ((to === "DELIVERED" || to === "CLOSED") && cm.latest_update?.total)
      cm.latest_update.done = cm.latest_update.total;
    s.changeLog = [log, ...(s.changeLog || [])];
    // Accepting a proposal answers the notice that announced it.
    if (kind === "accepted") {
      s.acks = s.acks || {};
      for (const n of s.notifications || [])
        if (n.commitId === c.id && !s.acks["n:" + n.id])
          s.acks["n:" + n.id] = { state: "ACKNOWLEDGED", by: me.name, at: nowIso() };
    }
    if (approval)
      s.approvals = [
        ...(s.approvals || []),
        {
          id: `APR-APP-${Date.now()}`,
          target_type: "COMMITMENT",
          target_id: c.id,
          ...approval,
          by: me.id,
          as_of: nowIso(),
          rationale: rationale.trim() || null,
        },
      ];
    if (kind === "sent_back" || kind === "delivered") {
      s.notifications = s.notifications || [];
      s.notifications.unshift({
        id: `${Date.now()}-lc`,
        projectId,
        kind: "decision",
        title: kind === "sent_back" ? `${c.label} sent back: ${c.name}` : `${c.label} delivered: ${c.name}`,
        detail: kind === "sent_back" ? rationale.trim() || null : `${team} marked it delivered`,
        by: me.name,
        teamIds: [c.owner_team_id],
        pm: kind === "delivered",
        leadership: false,
        rule:
          kind === "sent_back"
            ? "the owning team because its delivery was sent back"
            : "the program manager because a delivery is waiting for review",
        commitId: c.id,
        at: nowIso(),
      });
    }
  }, message);
  persist(`deliverables/${c.id}`, { lifecycle: to.toLowerCase() }, "PATCH");
  persist("change-log", log);
}

export interface NewDeliverable {
  teamId: string;
  name: string;
  phaseId: string;
  due: string;
  effortHours: number;
  gateId: string | null;
  waitsOn: string | null;
}

/*
 * The program manager proposes a deliverable to a team. It enters the
 * lifecycle as PROPOSED, is on the team manager's page under "Needs you"
 * until the team accepts it, and appears on the timeline in its phase.
 */
export function proposeDeliverable(update: Update, p: any, d: NewDeliverable, me: Me) {
  // The service has no endpoint that adds a deliverable to an existing project.
  if (M.LIVE) {
    toast.error(NOT_CONNECTED.propose);
    return;
  }
  const count = p.data.commitments.length,
    id = `CMT-N${String(count + 1).padStart(3, "0")}`,
    label = `C-${count + 1}`,
    phase = p.data.phases.find((x: any) => x.id === d.phaseId),
    days = Math.max(2, Math.round((d.effortHours || 40) / 8)),
    start = M.addDays(d.due, -Math.round(days * 1.4)),
    t: any = M.team(d.teamId);
  const c = {
    id,
    label,
    name: d.name.trim(),
    outcome: null,
    phase_id: d.phaseId,
    phase_label: phase?.label,
    owner_team_id: d.teamId,
    owner_team_name: t?.name,
    source_team_id: t?.sourceId,
    parent_id: null,
    planned_start: start < M.SNAPSHOT ? M.SNAPSHOT : start,
    planned_end: d.due,
    effort_value: Math.round(((d.effortHours || 40) / 40) * 10) / 10,
    effort_unit: "PERSON_WEEK",
    effort_hours: d.effortHours || 40,
    state: "PROPOSED",
    latest_update: null,
    acceptance_criteria: [],
    consumers: [],
    feeds_milestones: d.gateId ? [d.gateId] : [],
    impediment_ids: [],
    assignment_count: 0,
    entered: true,
  };
  update((s) => {
    const pr = projectOf(s, p.id);
    pr.data.commitments.push(c);
    if (d.waitsOn) {
      const up = pr.data.commitments.find((x: any) => x.id === d.waitsOn);
      pr.data.dependencies.push({
        id: `DEP-N${String(pr.data.dependencies.length + 1).padStart(3, "0")}`,
        label: `${up?.label} → ${label}`,
        predecessor: d.waitsOn,
        successor: id,
        type: "FINISH_TO_START",
        required_predecessor_state: "DELIVERED",
        lag_days: 0,
        schedule_bearing: true,
        state: "DECLARED",
      });
    }
    s.notifications = s.notifications || [];
    s.notifications.unshift({
      id: `${Date.now()}-dl`,
      projectId: p.id,
      kind: "decision",
      title: `New deliverable for ${t?.name}: ${c.name}`,
      detail: `Due ${M.fmt(d.due)} · ${d.effortHours || 40} h · waiting for ${t?.manager} to accept`,
      by: me.name,
      teamIds: [d.teamId],
      pm: false,
      leadership: false,
      rule: "the owning team because a deliverable was proposed to it",
      commitId: id,
      at: nowIso(),
    });
  }, `${label} proposed to ${t?.name}`);
  persist("deliverables", deliverableRow(c));
}

/* ------------------------------------------------------------------ */
/*  Budget (leadership)                                                */
/* ------------------------------------------------------------------ */

/*
 * PROJECT.approved_budget is set by the program manager and leadership
 * (ERD v2). Leadership signs it here; the record is an APPROVAL of kind
 * budget on the project, and the project's forecast cost is compared with
 * it on every render (under · on · over plan, 25 Sep, 25:59).
 */
export function approveBudget(update: Update, projectId: string, amount: number, me: Me) {
  // On the service the approved budget changes only by deciding the program
  // manager's budget request (POST /decisions/{id}, D03, D06 leadership exception).
  if (M.LIVE) {
    toast.error(NOT_CONNECTED.budget);
    return;
  }
  update((s) => {
    const pr = projectOf(s, projectId);
    pr.approved_budget = Math.round(amount);
    s.approvals = [
      ...(s.approvals || []),
      {
        id: `APR-BUD-${Date.now()}`,
        target_type: "PROJECT",
        target_id: projectId,
        kind: "BUDGET",
        outcome: "APPROVED",
        by: me.id,
        as_of: nowIso(),
        rationale: null,
        value: Math.round(amount),
      },
    ];
  }, `Budget approved: ${M.money(amount)}`);
  persist("approvals", { target_type: "budget", target_id: projectId, kind: "budget", outcome: "approved", value: Math.round(amount) });
}

/* ------------------------------------------------------------------ */
/*  Notifications and decisions                                        */
/* ------------------------------------------------------------------ */

/*
 * A team manager acknowledges a notification addressed to the team.
 * Connected, the service records it (POST /notifications/{id}/respond, D12:
 * acknowledged or disputed, with who and when); offline it is an entry in the
 * shared state's acks, which the Inbox reads.
 */
export function acknowledge(update: Update, n: any, me: Me) {
  if (M.LIVE) return act(() => post(`/notifications/${n.id}/respond`, { state: "ACKNOWLEDGED" }), `Acknowledged: ${n.title}`);
  update((s) => {
    s.acks = s.acks || {};
    s.acks[n.id] = { state: "ACKNOWLEDGED", by: me.name, at: nowIso() };
  }, `Acknowledged: ${n.title}`);
}

/*
 * Leadership approves or declines a request from the program manager.
 * Connected, the service records the decision (POST /decisions/{id}); an
 * approved budget request sets the project's approved budget (D03, D06
 * leadership budget-approval exception). Offline, the decision's state.
 */
export function decide(update: Update, d: any, outcome: "Approved" | "Declined", me: Me) {
  if (M.LIVE)
    return act(
      () => post(`/decisions/${d.id}`, { outcome: outcome === "Approved" ? "APPROVED" : "REJECTED", note: null }),
      outcome === "Approved" ? "Decision approved" : "Decision declined",
    );
  update((s) => {
    const x = s.decisions.find((y: any) => y.id === d.id);
    x.state = outcome;
    x.decided_by = me.id;
    x.decided_at = nowIso();
  }, `${outcome}: ${d.name}`);
}
