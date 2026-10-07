import React, { Fragment, useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Icon } from "./App";
import {
  OwnerCard,
  AnalyticsCard,
  OWNER_W,
  OWNER_H,
  ANALYTICS_W,
  ANALYTICS_H,
} from "./ProjectFlow";
import * as M from "./model";
import { act } from "./api/live";
import { del, post, put } from "./api/client";
const NODE_W = 210,
  NODE_H = 128,
  ROW_H = 190,
  extraSize = { owner: [OWNER_W, OWNER_H], analytics: [ANALYTICS_W, ANALYTICS_H] },
  normal = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] },
  clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function boxesOf(s) {
  const out = {};
  for (const n of s.nodes) out[n.id] = { x: n.x, y: n.y, w: NODE_W, h: NODE_H };
  for (const x of s.extras || [])
    out[x.id] = { x: x.x, y: x.y, w: extraSize[x.id][0], h: extraSize[x.id][1] };
  return out;
}
function sides(a, b) {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2),
    dy = b.y + b.h / 2 - (a.y + a.h / 2);
  if (Math.abs(dy) > Math.abs(dx) * 0.5)
    return dy >= 0 ? ["bottom", "top"] : ["top", "bottom"];
  return dx >= 0 ? ["right", "left"] : ["left", "right"];
}
function anchor(b, side, t) {
  if (side === "top") return [b.x + b.w * t, b.y];
  if (side === "bottom") return [b.x + b.w * t, b.y + b.h];
  if (side === "left") return [b.x, b.y + b.h * t];
  return [b.x + b.w, b.y + b.h * t];
}
// Curves between facing sides; links that share a side are spread along it so arrows never stack.
function routeAll(links, boxes) {
  const groups = {},
    out: any = {},
    specs = links
      .filter(([a, b]) => boxes[a] && boxes[b])
      .map(([a, b, key]) => {
        const [sa, sb] = sides(boxes[a], boxes[b]);
        return { key, a, b, A: boxes[a], B: boxes[b], sa, sb, ta: 0.5, tb: 0.5 };
      });
  const push = (s, id, side, other, k) => {
    const g = (groups[id + ":" + side] = groups[id + ":" + side] || []);
    g.push({
      s,
      k,
      at:
        side === "top" || side === "bottom"
          ? other.x + other.w / 2
          : other.y + other.h / 2,
    });
  };
  for (const s of specs) {
    push(s, s.a, s.sa, s.B, "ta");
    push(s, s.b, s.sb, s.A, "tb");
  }
  for (const g of Object.values(groups) as any[]) {
    g.sort((p, q) => p.at - q.at);
    g.forEach((e, i) => (e.s[e.k] = (i + 1) / (g.length + 1)));
  }
  for (const s of specs) {
    const p0 = anchor(s.A, s.sa, s.ta),
      p3 = anchor(s.B, s.sb, s.tb),
      n0 = normal[s.sa],
      n3 = normal[s.sb],
      k = Math.max(36, Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) * 0.4),
      c1 = [p0[0] + n0[0] * k, p0[1] + n0[1] * k],
      c2 = [p3[0] + n3[0] * k, p3[1] + n3[1] * k];
    out[s.key] = {
      d: `M${p0} C${c1} ${c2} ${p3}`,
      mid: [
        (p0[0] + 3 * c1[0] + 3 * c2[0] + p3[0]) / 8,
        (p0[1] + 3 * c1[1] + 3 * c2[1] + p3[1]) / 8,
      ],
    };
  }
  return out;
}
// The current project top-to-bottom: owner, teams by handoff depth, then analytics.
function projectLayout(p, width) {
  const ids = p.teamIds.filter((id) => M.team(id)),
    ownerOf = {},
    all = [];
  for (const c of p.data.commitments) ownerOf[c.id] = c.owner_team_id;
  for (const d of p.data.dependencies) {
    const a = ownerOf[d.predecessor],
      b = ownerOf[d.successor];
    if (d.schedule_bearing === false || !a || !b || a === b) continue;
    if (!ids.includes(a) || !ids.includes(b)) continue;
    if (!all.some((e) => e[0] === a && e[1] === b) && !M.createsCycle(all, a, b))
      all.push([a, b]);
  }
  // Drop handoffs already implied by a longer chain.
  const reaches = (from, to, skip) => {
    const q = [from],
      seen = new Set();
    while (q.length) {
      const n = q.shift();
      if (n === to) return true;
      if (seen.has(n)) continue;
      seen.add(n);
      for (const e of all) if (e[0] === n && e !== skip) q.push(e[1]);
    }
    return false;
  };
  const edges = all.filter((e) => !reaches(e[0], e[1], e)),
    linked = new Set(edges.flat()),
    depth = Object.fromEntries(ids.map((id) => [id, 0]));
  for (let i = 0; i < ids.length; i++)
    for (const [a, b] of edges) depth[b] = Math.max(depth[b], depth[a] + 1);
  const last = Math.max(
    0,
    ...ids.filter((id) => linked.has(id)).map((id) => depth[id]),
  );
  for (const id of ids) if (!linked.has(id)) depth[id] = last;
  const cx = {},
    nodes = [],
    top = 24 + OWNER_H + 80;
  for (let d = 0; d <= last; d++) {
    const key = (id) => {
        const ps = edges
          .filter((e) => e[1] === id && cx[e[0]] != null)
          .map((e) => cx[e[0]]);
        return ps.length ? ps.reduce((s, v) => s + v, 0) / ps.length : Infinity;
      },
      row = ids
        .filter((id) => depth[id] === d)
        .sort((a, b) => {
          const ka = key(a),
            kb = key(b);
          return ka === kb ? 0 : ka < kb ? -1 : 1;
        }),
      gap = clamp(
        (width - 48 - row.length * NODE_W) / Math.max(1, row.length - 1),
        24,
        40,
      ),
      x0 = Math.max(24, (width - (row.length * (NODE_W + gap) - gap)) / 2);
    row.forEach((id, i) => {
      cx[id] = x0 + i * (NODE_W + gap) + NODE_W / 2;
      nodes.push({ id, x: cx[id] - NODE_W / 2, y: top + d * ROW_H });
    });
  }
  return {
    name: p.name,
    target: p.target,
    nodes,
    edges,
    extras: [
      { id: "owner", x: Math.max(24, (width - OWNER_W) / 2), y: 24 },
      {
        id: "analytics",
        x: Math.max(24, (width - ANALYTICS_W) / 2),
        y: top + last * ROW_H + NODE_H + 80,
      },
    ],
  };
}
/*
 * P18 / P19 (wireframe build, 17 Sep 2026): the resource plan for the
 * project on the canvas. Each team's plan state sits inside its node card
 * (P18: the deck drew floating chips; the 17 Sep evaluation put them in the
 * card where "1 upstream · 1 downstream" already sits, so the canvas stays
 * readable), and this panel carries the roll-up (P19). Decision rights
 * (03_… §2): the program manager asks a team for a plan and sends the total
 * to leadership with a note; a team manager states the hours for their own
 * team only; leadership approves in the Inbox and is read-only here.
 */
function PlanState({ code }: any) {
  return (
    <span className={"plan-state " + code.toLowerCase()}>
      <i />
      {M.PLAN_WORDS[code]}
    </span>
  );
}
/*
 * Stage 3 (golden rules D02, D03, D06, D11; proposals P18 and P19): the resource
 * plans of a project that exists on the server, in the same table as the canvas
 * plan above. The program manager requests a team's plan and accepts it; the
 * team's own manager names people and weekly hours for the project's weeks and
 * sends the plan in; the server flags anyone over capacity and never refuses the
 * hours (18 Sep, 21:04). An unnamed request is an estimate and must be named
 * before the plan is accepted (D03). The roll-up goes to leadership with a note,
 * and leadership approves it in the Inbox. Cost is shown only to the program
 * manager, portfolio managers and leadership; a team manager's copy of the data
 * has none (D06).
 */
const SERVER_PLAN_WORDS = { REQUESTED: "Plan requested", IN: "Plan in", ACCEPTED: "Accepted" };
export function ProjectPlans({ p, me }: any) {
  const canSeeCost = M.can(me, "see_cost"),
    plans = p.plans || [],
    byTeam = Object.fromEntries(plans.map((pl) => [pl.team, pl])),
    [note, setNote] = useState(""),
    [typed, setTyped] = useState<Record<string, Record<string, string>>>({}),
    start = p.start > M.SNAPSHOT ? p.start : M.addDays(M.weekStart(M.SNAPSHOT), 7),
    pending = (p.data.pending_decisions || []).find((d) => d.target_type === "PROJECT"),
    savePlan = (teamId, pl) => {
      const t = M.team(teamId),
        rows = pl.allocations || [];
      for (const m of t?.members || []) {
        const v = typed[teamId]?.[m.id];
        if (v !== undefined && !(Number(v) >= 0)) {
          toast.error(`Enter ${m.name}'s weekly hours as a number.`);
          return;
        }
      }
      act(async () => {
        for (const m of t?.members || []) {
          const v = typed[teamId]?.[m.id];
          if (v === undefined) continue;
          const hours = Number(v),
            existing = rows.find((a) => a.person_id === m.id);
          if (existing && hours === 0) await del(`/allocations/${existing.allocation_id}`);
          else if (existing && hours !== existing.hours_per_week)
            await put(`/allocations/${existing.allocation_id}`, {
              person_id: m.id,
              hours_per_week: hours,
              from_date: existing.from,
              to_date: existing.to,
            });
          else if (!existing && hours > 0)
            await post(`/plans/${pl.plan_id}/allocations`, {
              person_id: m.id,
              hours_per_week: hours,
              from_date: start,
              to_date: p.target,
            });
        }
        // A requested or entered plan is sent in; an accepted one was reopened by
        // the first change as a new revision (state IN), which awaits acceptance.
        if (pl.state === "REQUESTED" || pl.state === "IN") return post(`/plans/${pl.plan_id}/submit`, {});
        return { revised: true };
      }, `${t?.name} plan sent to the program manager`).then((out) => {
        // act() returns null when the server refused: keep what was typed.
        if (out) setTyped({ ...typed, [teamId]: {} });
      });
    };
  return (
    <Card className="plan-card">
      <div className="card-head">
        <div>
          <h3>Resource plans</h3>
          <p>
            Named people and weekly hours per team, for {M.fmt(start)} to {M.fmt(p.target)}
            {canSeeCost ? " · priced at each person's rate" : ""}
          </p>
        </div>
        <Badge variant="secondary">
          {plans.filter((pl) => pl.state === "ACCEPTED").length} of {p.teamIds.length} accepted
        </Badge>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Team</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead className="right">Planned hours</TableHead>
            {canSeeCost && <TableHead className="right">Cost</TableHead>}
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {p.teamIds.map((teamId) => {
            const t = M.team(teamId),
              pl = byTeam[teamId],
              own = pl && M.can(me, "edit_plan", teamId) && pl.state !== "ACCEPTED" ? true : false,
              editable = pl && M.can(me, "edit_plan", teamId);
            return (
              <Fragment key={teamId}>
                <TableRow>
                  <TableCell>{t?.name}</TableCell>
                  <TableCell>
                    {pl ? (
                      <span className={"plan-state " + (pl.state === "ACCEPTED" ? "in" : pl.state.toLowerCase())}>
                        <i />
                        {SERVER_PLAN_WORDS[pl.state] || pl.state}
                      </span>
                    ) : (
                      <PlanState code="NONE" />
                    )}
                  </TableCell>
                  <TableCell className="right">
                    {pl && pl.allocations.length ? (
                      <>
                        {Math.round(pl.planned_hours)}h
                        <small className="plan-hours-note">
                          {pl.allocations.length} {pl.allocations.length === 1 ? "row" : "rows"}
                          {pl.unnamed ? ` · ${pl.unnamed} unnamed` : ""}
                          {pl.flags ? ` · ${pl.flags} over capacity` : ""}
                        </small>
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  {canSeeCost && (
                    <TableCell className="right muted">{pl?.cost != null && pl.allocations.length ? M.money(pl.cost) : "—"}</TableCell>
                  )}
                  <TableCell className="right">
                    {!pl && M.can(me, "request_plan") && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          act(
                            () => post(`/projects/${p.id}/plans`, { team_id: t?.sourceId }),
                            `Resource plan requested from ${t?.name}`,
                          )
                        }
                      >
                        Request plan
                      </Button>
                    )}
                    {pl?.state === "IN" && M.can(me, "request_plan") && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          act(() => post(`/plans/${pl.plan_id}/accept`, { expected_revision: pl.revision }), `${t?.name} plan accepted`)
                        }
                      >
                        Accept
                      </Button>
                    )}
                    {pl?.state === "REQUESTED" && !editable && (
                      <span className="muted plan-waiting">Waiting on {t?.manager}</span>
                    )}
                  </TableCell>
                </TableRow>
                {editable && (
                  <TableRow className="plan-people-row">
                    <TableCell colSpan={canSeeCost ? 5 : 4}>
                      <div className="plan-people">
                        {(t?.members || []).map((m) => {
                          const row = pl.allocations.find((a) => a.person_id === m.id),
                            value = typed[teamId]?.[m.id] ?? (row ? String(row.hours_per_week) : "");
                          return (
                            <label key={m.id} className="plan-person">
                              <span>
                                <strong>{m.name}</strong>
                                <small>
                                  {m.title} · {String(m.seniority).toLowerCase()}
                                  {/*
                                    h35 (R6): room over this plan's weeks, before anything is typed.
                                    h44 (intuitiveness pass, 29 Sep 2026): a flagged row says its
                                    state once. Before, the row read "booked in some weeks · up to
                                    20h/wk free · Chloe Dubois is over capacity": the name again,
                                    and "free" beside "over capacity" as if they disagreed. Now
                                    the flag leads, with its count of days from the server
                                    (plans.py allocation flag: over_days, away_days), and the
                                    free hours follow as where the room is.
                                  */}
                                  {(() => {
                                    const f = M.freeRange(m.id, start, p.target),
                                      room = f && f.max > 0 ? ` · up to ${f.max}h/wk free in some weeks` : "";
                                    if (row?.flag?.over_days)
                                      return (
                                        <span className="free-hours amber">
                                          {" "}· over capacity on {row.flag.over_days} working day{row.flag.over_days === 1 ? "" : "s"}
                                          {room}
                                        </span>
                                      );
                                    if (row?.flag?.away_days)
                                      return (
                                        <span className="free-hours amber">
                                          {" "}· booked on {row.flag.away_days} working day{row.flag.away_days === 1 ? "" : "s"} while away
                                          {room}
                                        </span>
                                      );
                                    return f == null ? null : (
                                      <span className={f.min > 0 ? "free-hours" : "free-hours amber"}> · {M.freeWords(f)}</span>
                                    );
                                  })()}
                                </small>
                              </span>
                              <Input
                                type="number"
                                min="0"
                                step="5"
                                aria-label={`Weekly hours for ${m.name}`}
                                value={value}
                                onChange={(e) =>
                                  setTyped({ ...typed, [teamId]: { ...(typed[teamId] || {}), [m.id]: e.target.value } })
                                }
                              />
                            </label>
                          );
                        })}
                        {pl.unnamed > 0 && (
                          <p className="permission-note">
                            {pl.unnamed} unnamed request{pl.unnamed === 1 ? "" : "s"} on this plan: name the people before
                            the program manager can accept it.
                          </p>
                        )}
                        <div className="plan-people-foot">
                          <span>Hours only; the program manager sees the cost. Anyone over capacity is flagged, not refused.</span>
                          {own && (
                            <Button size="sm" variant="outline" onClick={() => savePlan(teamId, pl)}>
                              {pl.state === "REQUESTED" ? "Send plan" : "Save plan"}
                            </Button>
                          )}
                          {pl.state === "ACCEPTED" && (
                            <Button size="sm" variant="outline" onClick={() => savePlan(teamId, pl)}>
                              Revise plan
                            </Button>
                          )}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
      {canSeeCost && p.data.cost && (
        <div className="plan-total">
          <span>
            Forecast total{p.data.cost.labour_estimated_part ? " (includes an estimate for unnamed hours)" : ""}
          </span>
          <strong>{M.money(p.data.cost.forecast_total)}</strong>
        </div>
      )}
      {M.can(me, "send_to_leadership") ? (
        <div className="plan-send">
          {pending ? (
            <p className="permission-note">The roll-up is with leadership for a decision.</p>
          ) : (
            <>
              <label>
                Note for leadership
                <Textarea
                  value={note}
                  placeholder="What this plan assumes, and what you adjusted…"
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <Button
                onClick={() =>
                  act(() => post(`/projects/${p.id}/budget-requests`, { note: note || null }), "Resource plan sent to leadership").then(
                    (out) => out && setNote(""),
                  )
                }
              >
                <Icon name="ArrowUpRight" />
                Send to leadership
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="permission-note plan-send">
          <Icon name="LockKeyhole" size={15} />
          {M.can(me, "approve_budget")
            ? "Leadership approves the plan in Attention items once the program manager sends it."
            : "The program manager sends the rolled-up plan to leadership."}
        </div>
      )}
    </Card>
  );
}
function ResourcePlan({ me, state, update, draft }: any) {
  const ids = draft.nodes.map((n) => n.id).filter((id) => M.team(id)),
    roll = M.planRollup(state, ids, "2027-03-08", draft.target),
    [note, setNote] = useState(state.planNote || ""),
    // c6-04 fix: what the team manager has typed per person, per team, before
    // Save; the saved plan (state.plans) is the fallback for each field.
    [people, setPeople] = useState<Record<string, Record<string, string>>>({});
  if (!ids.length) return null;
  /*
   * c6-02 (slice 6, 19 Sep 2026): cost is for the program manager and
   * leadership only. On the 18 Sep sync the engineer sponsor said budgeting
   * means nothing to the teams (30:04-30:30) and that budget and internal
   * dates belong with the program or portfolio manager and leadership
   * (28:44-29:45); the engineering-manager sponsor asked the team manager to
   * state hours per team per project (32:25), and our presenter said the
   * budget would leave this screen for teams (31:36-32:00). So a team manager
   * (P2) keeps the Plan and Hours / week columns, including the input for
   * their own team, and never sees the Cost column, the rate or the labour
   * total; the total line reads hours instead. Same test as the person
   * sheet (PersonSheet.tsx canSeeCost); computed at render, nothing stored
   * (I-13).
   */
  const canSeeCost = M.can(me, "see_cost");
  /*
   * ERD v2, step 3 (25 Sep 2026): the resource plan is a record with a
   * state. The program manager requests it when staffing the project
   * (state REQUESTED, requested_by, requested_at); the team manager enters
   * people and hours (state IN, entered_by, entered_at); createProject
   * copies it onto the project as ACCEPTED. The engineering-manager sponsor,
   * 11 Sep, 24:21: "The resource planning has to be the team manager. The
   * aggregate resource plan is the program manager"; 18 Sep, 23:16: the PM
   * creates the project and staffs teams, the EM staffs people. The fields
   * are additive: planFor still computes the plan's code from the hours.
   */
  const request = (teamId) =>
      update((s) => {
        s.plans = s.plans || {};
        const at = new Date().toISOString();
        s.plans[M.planKey(teamId)] = {
          hours: 0,
          by: me.name,
          at,
          state: "REQUESTED",
          requested_by: me.id,
          requested_at: at,
        };
      }, `Resource plan requested from ${M.team(teamId)?.name}`),
    /*
     * c6-04 fix (21 Sep 2026, Aneesh's pick Q2 d): the plan names people.
     * The engineering-manager sponsor's formula, 18 Sep: a person's cost is
     * their hourly rate times their hours, and the project budget is the sum
     * over the people on it; a team manager plans per resource per project
     * (32:25). Each member of the manager's team gets a weekly-hours field;
     * the team's hours are the sum, and model.js prices each person at the
     * demo rate for their seniority, so the roll-up needs no blended-rate
     * assumption. The plan is saved as { hours, people: { id: hours } }.
     */
    entered = (teamId, m, saved) =>
      people[teamId]?.[m.id] ?? (saved.find((p) => p.id === m.id)?.hours || ""),
    save = (teamId) => {
      const t = M.team(teamId),
        saved = M.planFor(state, teamId).people,
        map: Record<string, number> = {};
      for (const m of t?.members || []) {
        const h = Number(entered(teamId, m, saved) || 0);
        if (!Number.isFinite(h) || h < 0) {
          toast.error(`Enter ${m.name}'s weekly hours as a number.`);
          return;
        }
        if (h > 0) map[m.id] = h;
      }
      const total = Object.values(map).reduce((s, h) => s + h, 0),
        n = Object.keys(map).length;
      update((s) => {
        s.plans = s.plans || {};
        const at = new Date().toISOString(),
          prior = s.plans[M.planKey(teamId)] || {};
        s.plans[M.planKey(teamId)] = {
          hours: total,
          people: map,
          by: me.name,
          at,
          // ERD v2, step 3: keep who requested the plan, record who entered it.
          state: total > 0 ? "IN" : "REQUESTED",
          requested_by: prior.requested_by || null,
          requested_at: prior.requested_at || null,
          entered_by: me.id,
          entered_at: at,
        };
      }, `${t?.name} plans ${total}h / week across ${n} ${n === 1 ? "person" : "people"}`);
    },
    send = () =>
      update((s) => {
        s.planNote = note;
        s.decisions.unshift({
          id: Date.now(),
          projectId: M.DRAFT,
          kind: "plan",
          name: `Resource plan for ${draft.name.trim() || "the new project"}`,
          person: me.name,
          cost: Math.round(roll.cost),
          state: "Pending",
          note,
          teams: roll.rows.filter((r) => r.hours > 0).map((r) => `${r.name} ${r.hours}h`),
        });
      }, "Resource plan sent to leadership");
  return (
    <Card className="plan-card">
      <div className="card-head">
        <div>
          <h3>Resource plan</h3>
          <p>
            Rolled up from the people each team manager named
            {canSeeCost ? ` · each person at the demo rate for their seniority (${roll.rate}/h across the plan)` : ""}
            {" "}over {Math.round(roll.weeks)} weeks
          </p>
        </div>
        <Badge variant="secondary">
          {roll.inCount} of {roll.rows.length} teams in
        </Badge>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Team</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead className="right">Hours / week</TableHead>
            {canSeeCost && <TableHead className="right">Cost</TableHead>}
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {roll.rows.map((r) => {
            // ERD v2 personas: the team's manager edits its plan, wherever
            // the manager's id came from (rights.js edit_plan).
            const own = M.can(me, "edit_plan", r.teamId),
              members = M.team(r.teamId)?.members || [],
              // The live sum of what is typed, so the foot of the editor
              // answers before Save.
              typed = members.reduce(
                (s, m) => s + (Number(entered(r.teamId, m, r.people) || 0) || 0),
                0,
              ),
              typedPeople = members.filter(
                (m) => Number(entered(r.teamId, m, r.people) || 0) > 0,
              ).length;
            return (
              <Fragment key={r.teamId}>
              <TableRow>
                <TableCell>{r.name}</TableCell>
                <TableCell>
                  <PlanState code={r.code} />
                </TableCell>
                <TableCell className="right">
                  {r.hours ? (
                    <>
                      {r.hours}h
                      {r.people.length > 0 && (
                        <small className="plan-hours-note">
                          {r.people.length} {r.people.length === 1 ? "person" : "people"}
                        </small>
                      )}
                    </>
                  ) : (
                    "—"
                  )}
                </TableCell>
                {canSeeCost && (
                  <TableCell className="right muted">
                    {r.hours ? M.money(r.weeklyCost * roll.weeks) : "—"}
                  </TableCell>
                )}
                <TableCell className="right">
                  {M.can(me, "request_plan") && r.code === "NONE" && (
                    <Button size="sm" variant="outline" onClick={() => request(r.teamId)}>
                      Request plan
                    </Button>
                  )}
                  {r.code === "REQUESTED" && !own && (
                    <span className="muted plan-waiting">
                      Waiting on {M.team(r.teamId)?.manager}
                    </span>
                  )}
                </TableCell>
              </TableRow>
              {own && (
                <TableRow className="plan-people-row">
                  <TableCell colSpan={canSeeCost ? 5 : 4}>
                    <div className="plan-people">
                      {members.map((m) => {
                        /*
                         * ERD v2 follow-up (25 Sep 2026): the flag at the
                         * moment the hours are typed. M.personLoad reads the
                         * person's standing load across the launch and every
                         * other plan that names them (the draft plan itself
                         * is excluded); typing more than they have free shows
                         * an amber "over" note next to the field. The save
                         * still goes through: the engineering-manager
                         * sponsor, 18 Sep, 21:04, "I wouldn't think it would
                         * refuse it. I think it would flag it and let me
                         * choose what to do." Computed at render (I-13).
                         */
                        const load = M.personLoad(state, m, M.DRAFT, { from: M.NEW_PROJECT_START, to: draft.target }),
                          typedHours = Number(entered(r.teamId, m, r.people) || 0),
                          over = Math.max(0, typedHours - load.free);
                        return (
                        <label key={m.id} className="plan-person">
                          <span>
                            <strong>{m.name}</strong>
                            <small>
                              {m.title} · {String(m.seniority).toLowerCase()} · {load.free}h free of{" "}
                              {load.capacity}h
                              {load.assigned > 0 &&
                                ` (${load.assigned}h ${load.projects.length === 1 && load.projects[0] === "launch-f" ? "on the launch" : "on " + load.projects.length + " project" + (load.projects.length === 1 ? "" : "s")} while this one runs)`}
                              {over > 0 && (
                                <span className="amber"> · {over}h over capacity</span>
                              )}
                            </small>
                          </span>
                          <Input
                            type="number"
                            min="0"
                            step="5"
                            aria-label={`Weekly hours for ${m.name}`}
                            value={entered(r.teamId, m, r.people)}
                            onChange={(e) =>
                              setPeople({
                                ...people,
                                [r.teamId]: { ...(people[r.teamId] || {}), [m.id]: e.target.value },
                              })
                            }
                          />
                        </label>
                        );
                      })}
                      <div className="plan-people-foot">
                        <span>
                          {typed}h / week across {typedPeople}{" "}
                          {typedPeople === 1 ? "person" : "people"} · hours only; the program
                          manager sees the cost
                          {(() => {
                            const n = members.filter(
                              (m) =>
                                Number(entered(r.teamId, m, r.people) || 0) >
                                M.personLoad(state, m, M.DRAFT, { from: M.NEW_PROJECT_START, to: draft.target }).free,
                            ).length;
                            return n ? (
                              <span className="amber">
                                {" "}· {n} {n === 1 ? "person" : "people"} over capacity, saved as
                                entered and flagged to the program manager
                              </span>
                            ) : null;
                          })()}
                        </span>
                        <Button size="sm" variant="outline" onClick={() => save(r.teamId)}>
                          Save plan
                        </Button>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
      <div className="plan-total">
        <span>
          {canSeeCost ? "Indicative labour, teams in so far" : "Hours stated, teams in so far"}
        </span>
        <strong>{canSeeCost ? M.money(roll.cost) : `${roll.hours}h / week`}</strong>
      </div>
      {M.can(me, "send_to_leadership") ? (
        <div className="plan-send">
          <label>
            Note for leadership
            <Textarea
              value={note}
              placeholder="What this plan assumes, and what you adjusted…"
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <Button onClick={send} disabled={!roll.inCount}>
            <Icon name="ArrowUpRight" />
            Send to leadership
          </Button>
          {!roll.inCount && (
            <p className="permission-note">
              No team has stated hours yet. Request a plan from the teams first.
            </p>
          )}
        </div>
      ) : (
        <div className="permission-note plan-send">
          <Icon name="LockKeyhole" size={15} />
          {M.can(me, "approve_budget")
            ? "Leadership approves the plan in Attention items once the program manager sends it."
            : "The program manager sends the rolled-up plan to leadership."}
        </div>
      )}
    </Card>
  );
}
export default function Builder({ me, onCreate, p, state, update }: any) {
  /*
   * P18/P19 (17 Sep 2026): the canvas is kept in app state, not only in this
   * component. The plan flow the sponsors described runs across personas —
   * the program manager asks a team for a plan, the team manager states the
   * hours — and every persona switch remounts the page. Interaction stays
   * local so dragging is smooth; the draft is written back after each change.
   */
  const [draft, setDraft] = useState<any>(
      () =>
        state.draft || {
          name: "",
          target: "2027-06-04",
          nodes: [],
          edges: [],
          extras: [],
        },
    ),
    [from, setFrom] = useState<string | null>(null),
    [link, setLink] = useState<any>(null),
    [selected, setSelected] = useState("category");
  const canvas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      if (JSON.stringify(state.draft) !== JSON.stringify(draft))
        update((s) => (s.draft = draft), null);
    }, 400);
    return () => clearTimeout(t);
  }, [draft]);
  useEffect(() => {
    if (draft.nodes.some((n) => n.id === selected))
      setSelected(
        String(
          M.teams.find((t) => !draft.nodes.some((n) => n.id === t.id))?.id ||
            "",
        ),
      );
  }, [draft.nodes, selected]);
  useEffect(() => {
    const fn = (e) => {
      if (e.key === "Escape") {
        setFrom(null);
        setLink(null);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  const boxes = boxesOf(draft),
    extent = Object.values(boxes) as any[],
    canvasSize = {
      minWidth: Math.max(1020, ...extent.map((b) => b.x + b.w + 40)),
      minHeight: Math.max(0, ...extent.map((b) => b.y + b.h + 40)),
    };
  // First free spot on the original three-column grid.
  function slot(s) {
    const taken = Object.values(boxesOf(s)) as any[];
    for (let i = 0; ; i++) {
      const b = { x: 60 + (i % 3) * 255, y: 70 + Math.floor(i / 3) * 160 };
      if (
        !taken.some(
          (o) =>
            b.x < o.x + o.w + 20 &&
            o.x < b.x + NODE_W + 20 &&
            b.y < o.y + o.h + 20 &&
            o.y < b.y + NODE_H + 20,
        )
      )
        return b;
    }
  }
  function add(id, x?, y?) {
    if (draft.nodes.some((n) => n.id === id)) {
      toast.info("That team is already on the canvas");
      return;
    }
    setDraft((s) => ({
      ...s,
      nodes: [
        ...s.nodes,
        x == null ? { id, ...slot(s) } : { id, x, y },
      ],
    }));
  }
  function join(a, b) {
    if (!a || !b || a === b) return;
    if (draft.edges.some((e) => e[0] === a && e[1] === b)) {
      toast.info(`${M.team(a).name} already hands off to ${M.team(b).name}`);
      return;
    }
    if (M.createsCycle(draft.edges, a, b)) {
      toast.error("This connection would create a circular dependency");
      return;
    }
    setDraft((s) => ({ ...s, edges: [...s.edges, [a, b]] }));
  }
  function unlink(a, b) {
    setDraft((s) => ({
      ...s,
      edges: s.edges.filter((e) => e[0] !== a || e[1] !== b),
    }));
    toast(`Removed ${M.team(a).name} → ${M.team(b).name}`, {
      action: {
        label: "Undo",
        onClick: () =>
          setDraft((s) =>
            [a, b].every((id) => s.nodes.some((n) => n.id === id)) &&
            !s.edges.some((e) => e[0] === a && e[1] === b) &&
            !M.createsCycle(s.edges, a, b)
              ? { ...s, edges: [...s.edges, [a, b]] }
              : s,
          ),
      },
    });
  }
  function point(ev) {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }
  function hit(pt, not) {
    return (
      draft.nodes.find(
        (n) =>
          n.id !== not &&
          pt.x >= n.x - 14 &&
          pt.x <= n.x + NODE_W + 14 &&
          pt.y >= n.y - 14 &&
          pt.y <= n.y + NODE_H + 14,
      )?.id || null
    );
  }
  // Drag from a port to another team to connect; a plain click falls back to click-to-connect.
  function startLink(e, id) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget,
      start = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
    let moved = false;
    const onMove = (ev) => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4)
        return;
      moved = true;
      const pt = point(ev);
      setFrom(null);
      setLink({ from: id, ...pt, over: hit(pt, id) });
    };
    const onUp = (ev) => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      setLink(null);
      if (!moved) setFrom((f) => (f === id ? null : id));
      else if (ev.type === "pointerup") join(id, hit(point(ev), id));
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }
  // Drag a team card ("nodes") or an owner/analytics card ("extras").
  function move(e, list, id) {
    if (e.button !== 0 || e.target.closest("button")) return;
    if (from) {
      if (list === "nodes") join(from, id);
      setFrom(null);
      return;
    }
    const start = { x: e.clientX, y: e.clientY },
      b = boxes[id],
      maxX = Math.max(770, (canvas.current?.clientWidth || 1020) - b.w - 12),
      maxY = (canvas.current?.clientHeight || 620) - b.h - 12 + 200;
    e.currentTarget.setPointerCapture(e.pointerId);
    const node = e.currentTarget;
    const fn = (ev) =>
      setDraft((s) => ({
        ...s,
        [list]: s[list].map((x) =>
          x.id === id
            ? {
                ...x,
                x: clamp(b.x + ev.clientX - start.x, 12, maxX),
                y: clamp(b.y + ev.clientY - start.y, 12, maxY),
              }
            : x,
        ),
      }));
    const stop = () => {
      node.removeEventListener("pointermove", fn);
      node.removeEventListener("pointerup", stop);
      node.removeEventListener("pointercancel", stop);
    };
    node.addEventListener("pointermove", fn);
    node.addEventListener("pointerup", stop);
    node.addEventListener("pointercancel", stop);
  }
  function template() {
    setDraft({
      name: "Product launch",
      target: "2027-06-04",
      nodes: [
        { id: "category", x: 60, y: 235 },
        { id: "pricing", x: 365, y: 95 },
        { id: "inventory", x: 365, y: 375 },
        { id: "platform", x: 670, y: 235 },
      ],
      edges: [
        ["category", "pricing"],
        ["category", "inventory"],
        ["pricing", "platform"],
        ["inventory", "platform"],
      ],
      extras: [],
    });
    setFrom(null);
  }
  function current() {
    setDraft(
      projectLayout(p, Math.max(1020, canvas.current?.clientWidth || 1020)),
    );
    setFrom(null);
  }
  const has = (id) => (draft.extras || []).some((x) => x.id === id),
    roots = draft.nodes
      .filter(
        (n) =>
          !draft.edges.some((e) => e[1] === n.id) &&
          draft.edges.some((e) => e[0] === n.id),
      )
      .map((n) => n.id),
    leaves = draft.nodes
      .filter((n) => !draft.edges.some((e) => e[0] === n.id))
      .map((n) => n.id),
    info = [
      ...(has("owner") ? roots.map((id) => ["owner", id, "i:owner>" + id]) : []),
      ...(has("analytics")
        ? leaves.map((id) => [id, "analytics", "i:" + id + ">analytics"])
        : []),
    ],
    routes = routeAll(
      [...draft.edges.map(([a, b]) => [a, b, a + ">" + b]), ...info],
      boxes,
    );
  const hint = link
    ? link.over
      ? `Release to connect ${M.team(link.from).name} → ${M.team(link.over).name}`
      : `Drop on the team that depends on ${M.team(link.from).name}`
    : from
      ? `Choose the team that depends on ${M.team(from).name} · Esc to cancel`
      : draft.nodes.length
        ? "Drag a team to move it. Drag from any dot on its edge to another team to connect them."
        : "Drag teams from the sidebar, or add one below.";
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">CROSS-FUNCTIONAL PLANNING</div>
          <h1>Build something together.</h1>
          <p>
            Bring teams into one initiative, then connect the work between them.
          </p>
        </div>
        <div className="heading-actions builder-actions">
          <Button variant="outline" onClick={current}>
            <Icon name="Network" />
            How the current project works
          </Button>
          <Button variant="outline" onClick={template}>
            <Icon name="LayoutTemplate" />
            Use launch template
          </Button>
        </div>
      </div>
      <Card className="builder-settings">
        <label>
          Project name
          <Input
            placeholder="e.g. Summer assortment launch"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          Launch target
          <Input
            type="date"
            value={draft.target}
            onChange={(e) => setDraft({ ...draft, target: e.target.value })}
          />
        </label>
        <Button
          onClick={() => {
            try {
              onCreate(M.createProject(draft, me, state.plans));
            } catch (e) {
              toast.error(e.message);
            }
          }}
        >
          <Icon name="Plus" />
          Create project
        </Button>
      </Card>
      <div className="builder-toolbar">
        <span>
          <Icon name="MousePointer2" size={16} />
          {hint}
        </span>
        <div>
          <select
            aria-label="Team to add"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {M.teams
              .filter((t) => !draft.nodes.some((n) => n.id === t.id))
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            disabled={!selected}
            onClick={() => add(selected)}
          >
            Add team
          </Button>
        </div>
      </div>
      <div className="builder-canvas-scroll">
        <div
          className={"builder-canvas" + (link ? " linking" : "")}
          ref={canvas}
          style={canvasSize}
          onPointerDown={(e) => {
            if (from && e.target === e.currentTarget) setFrom(null);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("team");
            if (!M.team(id)) return;
            const r = canvas.current.getBoundingClientRect();
            add(
              id,
              Math.max(
                10,
                Math.min(Math.max(770, r.width - 222), e.clientX - r.left - 105),
              ),
              Math.max(10, e.clientY - r.top - 35),
            );
          }}
        >
          <svg className="connections" width="100%" height="100%">
            <defs>
              {[
                ["arrow", "#8f8f8f"],
                ["arrow-active", "#f2f2f2"],
              ].map(([id, color]) => (
                <marker
                  key={id}
                  id={id}
                  markerWidth="10"
                  markerHeight="10"
                  refX="8"
                  refY="5"
                  orient="auto"
                  markerUnits="userSpaceOnUse"
                >
                  <path
                    d="M1.5,1.5 L8,5 L1.5,8.5"
                    fill="none"
                    stroke={color}
                    strokeWidth="1.5"
                  />
                </marker>
              ))}
            </defs>
            {info.map(([, , key]) =>
              routes[key] ? (
                <path key={key} className="edge-info" d={routes[key].d} />
              ) : null,
            )}
            {draft.edges.map(([a, b]) => {
              const r = routes[a + ">" + b];
              if (!r) return null;
              return (
                <g className="edge" key={a + ">" + b} onClick={() => unlink(a, b)}>
                  <title>{`${M.team(a).name} → ${M.team(b).name} · click to remove`}</title>
                  <path className="edge-hit" d={r.d} />
                  <path className="edge-line" d={r.d} markerEnd="url(#arrow)" />
                  <g
                    className="edge-remove"
                    transform={`translate(${r.mid[0]},${r.mid[1]})`}
                  >
                    <circle r="8" />
                    <path d="M-2.8,-2.8 L2.8,2.8 M2.8,-2.8 L-2.8,2.8" />
                  </g>
                </g>
              );
            })}
            {link &&
              (() => {
                const target = link.over
                  ? boxes[link.over]
                  : { x: link.x, y: link.y, w: 0, h: 0 };
                const r = routeAll([[link.from, "cursor", "preview"]], {
                  [link.from]: boxes[link.from],
                  cursor: target,
                }).preview;
                return r ? (
                  <path
                    className="link-preview"
                    d={r.d}
                    markerEnd="url(#arrow-active)"
                  />
                ) : null;
              })()}
          </svg>
          {!draft.nodes.length && !draft.extras?.length && (
            <div className="canvas-empty">
              <div className="canvas-empty-icon">
                <Icon name="Workflow" size={32} />
              </div>
              <h2>Great launches start with the right teams.</h2>
              <p>
                Drag a team here to start your project.
                <br />
                Connect their responsibilities. Make the handoffs clear.
              </p>
              <Button variant="outline" onClick={template}>
                Start with a launch template
                <Icon name="ArrowUpRight" />
              </Button>
            </div>
          )}
          {(draft.extras || []).map((x) => (
            <div
              key={x.id}
              className={
                "builder-extra flow-node " +
                (x.id === "owner" ? "flow-owner" : "flow-analytics")
              }
              style={{ left: x.x, top: x.y }}
              onPointerDown={(e) => move(e, "extras", x.id)}
            >
              <button
                type="button"
                className="extra-remove"
                aria-label={`Remove ${x.id === "owner" ? "project owner" : "analytics"} card`}
                onClick={() =>
                  setDraft((s) => ({
                    ...s,
                    extras: s.extras.filter((y) => y.id !== x.id),
                  }))
                }
              >
                <Icon name="X" size={12} />
              </button>
              {x.id === "owner" ? <OwnerCard p={p} /> : <AnalyticsCard p={p} />}
            </div>
          ))}
          {draft.nodes.map((n) => {
            const t = M.team(n.id),
              out = draft.edges.filter((e) => e[0] === n.id).length,
              inn = draft.edges.filter((e) => e[1] === n.id).length,
              source = from === n.id || link?.from === n.id,
              target = !source && !!(from || link);
            return (
              <Card
                className={[
                  "builder-node",
                  source ? "connecting" : "",
                  target ? "connect-target" : "",
                  link?.over === n.id ? "drop-target" : "",
                ].join(" ")}
                key={n.id}
                style={{ left: n.x, top: n.y }}
                onPointerDown={(e) => move(e, "nodes", n.id)}
              >
                {["top", "right", "bottom", "left"].map((side) => (
                  <button
                    key={side}
                    type="button"
                    className={"port " + side}
                    tabIndex={side === "bottom" ? 0 : -1}
                    aria-label={`Connect ${t.name} to a downstream team`}
                    aria-hidden={side === "bottom" ? undefined : true}
                    onPointerDown={(e) => startLink(e, n.id)}
                    onClick={(e) => {
                      if (e.detail === 0)
                        setFrom((f) => (f === n.id ? null : n.id));
                    }}
                  />
                ))}
                <div>
                  <Icon name={t.icon} />
                  <strong>{t.name}</strong>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove ${t.name}`}
                    onClick={() => {
                      setDraft((s) => ({
                        ...s,
                        nodes: s.nodes.filter((x) => x.id !== n.id),
                        edges: s.edges.filter((e) => !e.includes(n.id)),
                      }));
                      if (from === n.id) setFrom(null);
                    }}
                  >
                    <Icon name="X" size={13} />
                  </Button>
                </div>
                <small>{t.manager}</small>
                {/* P18: this team's plan state, inside the card. */}
                <PlanState code={M.planFor(state, n.id).code} />
                {from && from !== n.id ? (
                  <button
                    className="connect-button"
                    onClick={() => {
                      join(from, n.id);
                      setFrom(null);
                    }}
                  >
                    <Icon name="GitBranch" size={13} />
                    Connect here
                  </button>
                ) : (
                  <span className="node-links">
                    <Icon name="GitBranch" size={13} />
                    {source
                      ? "Choose a downstream team"
                      : out || inn
                        ? `${inn} upstream · ${out} downstream`
                        : "Drag a dot to connect"}
                  </span>
                )}
              </Card>
            );
          })}
        </div>
      </div>
      <div className="builder-bottom">
        <span>
          {draft.nodes.length} teams · {draft.edges.length} handoffs
          {!!draft.edges.length && " · click a line to remove it"}
        </span>
        <span>
          <Icon name="ShieldCheck" size={15} />
          Q&A, Security, and Release gates are included on creation.
        </span>
      </div>
      {M.LIVE ? (
        /*
         * Stage 3: plans belong to a project that exists on the server, so on
         * the canvas the program manager creates the project first; each team is
         * then asked for its plan, and the plans are entered and accepted on the
         * project's Overview (ProjectPlans).
         */
        <Card className="plan-card">
          <div className="card-head">
            <div>
              <h3>Resource plan</h3>
              <p>
                Create the project to ask each team for its plan. Team managers then name their people and weekly hours on
                the project's Overview, and you accept each plan there and send the roll-up to leadership.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <ResourcePlan me={me} state={state} update={update} draft={draft} />
      )}
      {!!draft.edges.length && (
        <div className="edge-list">
          {draft.edges.map(([a, b]) => (
            <Badge variant="secondary" key={a + ">" + b}>
              {M.team(a).name}
              <Icon name="ArrowRight" size={12} />
              {M.team(b).name}
              <button
                aria-label={`Remove connection ${M.team(a).name} to ${M.team(b).name}`}
                onClick={() => unlink(a, b)}
              >
                <Icon name="X" size={13} />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </>
  );
}
