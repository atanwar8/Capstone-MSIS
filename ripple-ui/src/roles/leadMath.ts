/*
 * leadMath.ts — the figures on the leadership view: where the labour budget
 * goes, how much of it the plan has used by the snapshot, the weekly run
 * rate, and the launch's dates.
 *
 * Budget rule: the one model.js budget() already applies, so leadership and
 * the program manager's Overview show the same total. For the baseline
 * launch, each deliverable-level assignment is priced as
 *   effort_fraction × 40 h × (calendar days + 1) / 7 × seniority rate
 * (model.js RATES, $100 for a capacity unit). "To date" is the same formula
 * with the assignment cut at the snapshot (5 Mar 2027): planned allocation
 * through today, not logged time — the data package has no timesheets. A
 * project built in Ripple is priced from its team-level hours
 * (state.allocations) at each team's blended rate, as budget() does.
 * Everything here is computed at render and stored nowhere (I-13).
 *
 * CONNECTED (since the merge with main, 1 Oct 2026): the Ripple service
 * prices the plan (D03: dated planned hours × the rate for each level) and
 * returns the forecast, the approved budget, its outcome and the cost by team
 * and by person (project_data.cost); liveBudget reads those as they are. The
 * service has no cost by phase, by week or "to date", and actual spend is not
 * recorded (shown as unavailable, never zero, D03), so connected the page
 * leaves those out and the weekly bars show the service's planned hours.
 */
import * as M from "../model";

const SNAP = M.SNAPSHOT;
const rateOf = (r: any) => (r?.is_unit ? M.UNIT_RATE : (M.RATES as any)[r?.seniority] || M.RATES.MID);
const weeksBetween = (a: string, b: string) => (M.days(a, b) + 1) / 7;

export interface Slice {
  key: string;
  label: string;
  icon?: string;
  total: number;
  toDate: number;
}
export interface Budget {
  total: number;
  toDate: number;
  byTeam: Slice[];
  byPhase: Slice[];
  bySeniority: Slice[];
  weekly: { week: string; cost: number; past: boolean }[];
  people: number;
  assignments: number;
  weeks: number;
  from: string;
  to: string;
  /** Connected: the figures are the service's; there is no "to date" split. */
  live?: boolean;
  /** What the weekly bars measure: cost offline, planned hours connected. */
  weeklyUnit?: "money" | "hours";
}

function liveBudget(p: any): Budget {
  const c = p.data.cost || {},
    member: Record<string, any> = Object.fromEntries((M.teams as any[]).flatMap((t) => t.members.map((m: any) => [m.id, m]))),
    byTeam = new Map<string, Slice>(),
    bySen = new Map<string, Slice>(),
    weekly = new Map<string, number>(),
    monday = (d: string) => {
      const w = new Date(d + "T12:00:00Z").getUTCDay();
      return M.addDays(d, w === 0 ? -6 : 1 - w);
    };
  for (const [teamId, v] of Object.entries(c.by_team || {}) as [string, number][]) {
    const t: any = (M.teams as any[]).find((x) => x.sourceId === teamId);
    add(byTeam, t?.id || teamId, t?.name || teamId, v, 0, t?.icon);
  }
  for (const [personId, v] of Object.entries(c.by_person || {}) as [string, number][]) {
    const r = member[personId],
      sen = r?.is_unit ? "UNIT" : r?.seniority || "MID";
    add(bySen, sen, sen === "UNIT" ? "Contract capacity" : sen[0] + sen.slice(1).toLowerCase(), v, 0);
  }
  // The service's planned hours for this project, day by day, summed by week.
  const cap = (M as any).LIVE_DATA?.capacity;
  if (cap)
    for (const row of Object.values(cap.people || {}) as any[]) {
      const arr = row.proj?.[p.id];
      if (!arr) continue;
      arr.forEach((h: number, i: number) => {
        if (!h) return;
        const k = monday(M.addDays(cap.from, i));
        weekly.set(k, (weekly.get(k) || 0) + h);
      });
    }
  const weeksList = [...weekly.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, cost]) => ({ week, cost, past: M.addDays(week, 6) < SNAP || (week <= SNAP && M.addDays(week, 6) >= SNAP) }));
  return {
    total: c.forecast_total || 0,
    toDate: 0,
    byTeam: sorted(byTeam),
    byPhase: [],
    bySeniority: sorted(bySen),
    weekly: weeksList,
    people: Object.keys(c.by_person || {}).length,
    assignments: 0,
    weeks: weeksList.length,
    from: p.start,
    to: p.target,
    live: true,
    weeklyUnit: "hours",
  };
}

function add(map: Map<string, Slice>, key: string, label: string, total: number, toDate: number, icon?: string) {
  const s = map.get(key) || { key, label, icon, total: 0, toDate: 0 };
  s.total += total;
  s.toDate += toDate;
  map.set(key, s);
}
const sorted = (m: Map<string, Slice>) => [...m.values()].sort((a, b) => b.total - a.total);

export function projectBudget(p: any, state: any): Budget {
  if (M.LIVE) return liveBudget(p);
  const byTeam = new Map<string, Slice>(),
    byPhase = new Map<string, Slice>(),
    bySen = new Map<string, Slice>(),
    weekly = new Map<string, number>(),
    monday = (d: string) => {
      const w = new Date(d + "T12:00:00Z").getUTCDay();
      return M.addDays(d, w === 0 ? -6 : 1 - w);
    };
  let total = 0,
    toDate = 0,
    from = p.start,
    to = p.target;
  const people = new Set<string>();
  if (p.isBaseline) {
    const res = Object.fromEntries((M.SOURCE as any).resources.map((r: any) => [r.id, r])),
      cm = Object.fromEntries(p.data.commitments.map((c: any) => [c.id, c])),
      ph = Object.fromEntries(p.data.phases.map((x: any) => [x.id, x]));
    for (const a of M.ASSIGNMENTS as any[]) {
      const r = res[a.resource_id],
        rate = rateOf(r),
        perWeek = a.effort_fraction * 40 * rate,
        cost = perWeek * weeksBetween(a.effective_from, a.effective_to),
        done =
          a.effective_from > SNAP
            ? 0
            : perWeek * weeksBetween(a.effective_from, a.effective_to < SNAP ? a.effective_to : SNAP),
        team: any = M.personTeam(r) || null,
        c = cm[a.commitment_id],
        phase = c && ph[c.phase_id];
      total += cost;
      toDate += done;
      people.add(a.resource_id);
      if (a.effective_from < from) from = a.effective_from;
      if (a.effective_to > to) to = a.effective_to;
      add(byTeam, team?.id || "other", team?.name || "Other", cost, done, team?.icon);
      add(byPhase, phase?.id || "other", phase ? `${phase.label} · ${phase.name}` : "Other", cost, done);
      const sen = r?.is_unit ? "UNIT" : r?.seniority || "MID";
      add(bySen, sen, sen === "UNIT" ? "Contract capacity" : sen[0] + sen.slice(1).toLowerCase(), cost, done);
      // Spread the assignment over its calendar weeks, day by day, so the
      // weekly bars add up to the total exactly.
      for (let d = a.effective_from; d <= a.effective_to; d = M.addDays(d, 1)) {
        const k = monday(d);
        weekly.set(k, (weekly.get(k) || 0) + perWeek / 7);
      }
    }
  } else {
    const weeks = weeksBetween(p.start, p.target);
    for (const id of p.teamIds) {
      const hours = Number(state.allocations?.[p.id + ":" + id] || 0),
        t: any = M.team(id),
        rate = M.teamRate(id),
        cost = hours * rate * weeks,
        done = p.start > SNAP ? 0 : hours * rate * weeksBetween(p.start, p.target < SNAP ? p.target : SNAP);
      if (!hours) continue;
      total += cost;
      toDate += done;
      add(byTeam, id, t?.name || id, cost, done, t?.icon);
      for (let d = p.start; d <= p.target; d = M.addDays(d, 1)) {
        const k = monday(d);
        weekly.set(k, (weekly.get(k) || 0) + (hours * rate) / 7);
      }
    }
    for (const r of Object.values(p.plan || {}) as any[]) Object.keys(r?.people || {}).forEach((id) => people.add(id));
  }
  const weeksList = [...weekly.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, cost]) => ({ week, cost, past: M.addDays(week, 6) < SNAP || (week <= SNAP && M.addDays(week, 6) >= SNAP) }));
  return {
    total,
    toDate,
    byTeam: sorted(byTeam),
    byPhase: [...byPhase.values()].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })),
    bySeniority: sorted(bySen),
    weekly: weeksList,
    people: people.size,
    assignments: p.isBaseline ? (M.ASSIGNMENTS as any[]).length : p.teamIds.length,
    weeks: Math.round(weeksBetween(from, to)),
    from,
    to,
    weeklyUnit: "money",
  };
}

/** The launch's dates: start, today, target, computed forecast, hard stop. */
export function launchDates(p: any) {
  const hard = p.data.constraints?.find((c: any) => c.kind === "HARD_STOP")?.date_value || null,
    buffer = p.data.constraints?.find((c: any) => c.kind === "BUFFER_POLICY")?.numeric_value ?? null,
    fc = M.launchForecast(p),
    forecast = fc?.date || p.target;
  return {
    start: p.start,
    today: SNAP,
    target: p.target,
    forecast,
    lateBy: fc?.days ?? 0,
    hardStop: hard,
    slack: hard ? M.days(forecast, hard) : null,
    buffer,
  };
}

/** Delivery signals over the weekly check-ins, for the KPI sparklines. */
export function history(p: any) {
  const H: any = M.HISTORY,
    active = p.data.commitments.filter((c: any) => c.state !== "CANCELLED"),
    dates = M.CHECKINS.filter((d: string) => d <= SNAP),
    rows = dates.map((d: string) => {
      const until = d + "T23:59:59Z";
      // Progress: each deliverable's latest check-in on or before the date.
      let sum = 0;
      for (const c of active) {
        const u = H.progress_updates
          .filter((x: any) => x.commitment_id === c.id && x.as_of <= until)
          .sort((a: any, b: any) => b.as_of.localeCompare(a.as_of))[0];
        sum += u && u.total ? Math.min(1, u.done / u.total) : 0;
      }
      const closed = new Set(
          H.status_history
            .filter((h: any) => h.entity === "COMMITMENT" && ["DELIVERED", "CLOSED"].includes(h.to) && h.at <= until)
            .map((h: any) => h.record_id),
        ).size,
        resolvedBy = new Set(
          H.status_history
            .filter((h: any) => h.entity === "IMPEDIMENT" && h.to === "RESOLVED" && h.at <= until)
            .map((h: any) => h.record_id),
        ),
        live = p.data.impediments.filter((i: any) => i.raised_on <= d && !resolvedBy.has(i.id)),
        risks = live.filter((i: any) => i.kind === "RISK").length,
        blockers = live.filter((i: any) => i.kind === "BLOCKER").length;
      return {
        date: d,
        progress: Math.round((sum / Math.max(1, active.length)) * 100),
        closed,
        open: live.length,
        risks,
        blockers,
      };
    });
  return rows;
}

/*
 * D09 (RF3, round 8): a project is complete only when every non-cancelled
 * deliverable is closed and every gate has passed; a date passing or 100 %
 * progress alone is not completion, and an empty project is not complete.
 * The same rule and the same words as the service's project_completion
 * (backend/app/services/health.py), for the offline build; connected, the
 * page reads the service's own answer (project_data.status.completion).
 */
export function completion(p: any) {
  const ds = p.data.commitments || [],
    open = ds.filter((c: any) => c.state !== "CLOSED" && c.state !== "CANCELLED").length,
    openGates = (p.data.milestones || []).filter((g: any) => g.kind === "GATE" && g.state !== "PASSED").length,
    complete = ds.length > 0 && !open && !openGates;
  return {
    complete,
    open_deliverables: open,
    open_gates: openGates,
    reason: !ds.length
      ? "No deliverables yet"
      : complete
        ? "Complete"
        : `${open} deliverables not closed, ${openGates} gates not passed`,
  };
}

/** Gate dates with their computed status (the service's when connected, D08). */
export function gates(p: any) {
  return p.data.milestones.map((g: any) => ({
    ...g,
    level: M.gateStatus(g, p.data).level,
  }));
}
