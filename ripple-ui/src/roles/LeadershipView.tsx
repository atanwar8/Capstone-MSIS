/*
 * LeadershipView.tsx — the leadership (P3) view: budget, launch dates and
 * the timeline, read-only apart from the budget decisions leadership signs.
 *
 * WHY (product owner, 29 Sep 2026): leadership needs project budgets, the
 * actual launch dates, and where the budget is going; the earlier budget
 * and timeline screens "looked very bad". The timeline here is the program
 * manager's own board (TimelineBoard.tsx), smaller and read-only, so both
 * roles read the launch the same way.
 *
 * Construction, from the React Bits blocks named in the brief (rebuilt with
 * shadcn primitives; the Pro registry is licence-gated):
 *  - dashboard-12: a "desk" header with one headline figure and four tiles,
 *    and a dual-series pace chart;
 *  - bento-6: KPI tiles with counting values, drawing sparklines and delta
 *    chips; bento-9: a weekly histogram with a today marker and a readout;
 *  - pricing-2: the budget as a bento of cards with a toggle and animated
 *    figures (the "was → if approved" price);
 *  - bento-2: the wide chart with a tooltip that walks the curve.
 *
 * Decision rights (rights.js): leadership sees cost, buffers and the hard
 * stop (I-09 allows P1 and P3); it signs off budget decisions
 * (approve_budget); it edits nothing else (foundation 02 §5).
 */
import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  Download,
  Flag,
  GitPullRequest,
  Hourglass,
  Layers,
  ShieldAlert,
  TrendingUp,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Icon, Status } from "../App";
import TimelineBoard from "../TimelineBoard";
import { CommitmentPanel } from "../Panels";
import * as M from "../model";
import { Session } from "./session";
import { gates, history, launchDates, projectBudget, Slice } from "./leadMath";
import {
  CountUp,
  Delta,
  Monogram,
  ProfileCard,
  RoleTopBar,
  Segmented,
  Sparkline,
  moneyK,
} from "./kit";

export default function LeadershipView({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const [state, setState] = useState<any>(M.initial),
    [projectId, setProjectId] = useState<string | null>(null),
    [basis, setBasis] = useState<"plan" | "date">("plan"),
    [cut, setCut] = useState<"team" | "phase" | "seniority">("team"),
    [rate, setRate] = useState<"week" | "month">("week"),
    [commitId, setCommitId] = useState<string | null>(null);
  const me = M.personaFor(session.userId),
    p = state.projects.find((x: any) => x.id === (projectId || state.current)) || state.projects[0],
    b = useMemo(() => projectBudget(p, state), [p, state]),
    dates = useMemo(() => launchDates(p), [p]),
    hist = useMemo(() => history(p), [p]),
    gateRows = useMemo(() => gates(p), [p]),
    portfolio = useMemo(
      () => state.projects.map((pr: any) => ({ pr, b: projectBudget(pr, state), d: launchDates(pr) })),
      [state],
    ),
    active = p.data.commitments.filter((c: any) => c.state !== "CANCELLED"),
    levels = active.map((c: any) => M.status(c, p.data).level),
    count = (l: string) => levels.filter((x: string) => x === l).length,
    progress = Math.round(active.reduce((s: number, c: any) => s + M.pct(c), 0) / Math.max(1, active.length)),
    pending = state.decisions.filter((d: any) => d.state === "Pending"),
    pendingHere = pending.filter((d: any) => d.projectId === p.id),
    pendingCost = pendingHere.reduce((s: number, d: any) => s + (d.cost || 0), 0),
    canApprove = M.can(me, "approve_budget"),
    seeHard = M.can(me, "see_hard_stop"),
    passed = p.data.milestones.filter((g: any) => g.state === "PASSED").length;

  // Leadership's one write: a budget decision. Same record and fields the
  // program manager's Inbox writes (App.tsx), saved to the same state.
  function update(fn: (s: any) => void, message: string) {
    setState((s: any) => {
      const next = M.clone(s);
      fn(next);
      next.activity.unshift({ id: Date.now(), text: message, person: me.name, at: new Date().toISOString(), projectId: p.id });
      try {
        localStorage.setItem("ripple.react.v4", JSON.stringify(next));
      } catch {}
      return next;
    });
    toast.success(message);
  }
  const decide = (d: any, outcome: "Approved" | "Declined") =>
    update((s) => {
      const x = s.decisions.find((y: any) => y.id === d.id);
      x.state = outcome;
      x.decided_by = me.id;
      x.decided_at = new Date().toISOString();
    }, `Decision ${outcome.toLowerCase()}: ${d.name}`);

  const exportBudget = () => {
    const blob = new Blob(
        [
          JSON.stringify(
            {
              project: p.name,
              basis: "Indicative labour: hours × seniority rate (model.js RATES); to date = planned allocation through the snapshot",
              snapshot: M.SNAPSHOT,
              total: Math.round(b.total),
              to_date: Math.round(b.toDate),
              by_team: b.byTeam,
              by_phase: b.byPhase,
              by_seniority: b.bySeniority,
              weekly: b.weekly,
              dates,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `${p.name.toLowerCase().replaceAll(" ", "-")}-budget.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const profile = (
    <ProfileCard
      name={me.name}
      title={me.title}
      place="Leadership · read-only"
      about="Budget, launch dates and decisions across the portfolio."
      tags={me.roles.map((r: any) => (r.role === "PORTFOLIO_MANAGER" ? "Portfolio manager" : r.role === "LEADERSHIP" ? "Senior leader" : r.role))}
      stats={[
        { label: "Projects", value: state.projects.length },
        { label: "Decisions", value: pending.length },
        { label: "Gates passed", value: `${passed}/${p.data.milestones.length}` },
      ]}
      onSignOut={onSignOut}
    />
  );

  const last = hist[hist.length - 1],
    prev = hist[hist.length - 2] || last,
    burnPct = b.total ? Math.round((b.toDate / b.total) * 100) : 0;

  return (
    <div className="rv-page lead">
      <RoleTopBar crumbs={["Leadership", "Launch portfolio"]} me={session} profile={profile}>
        {state.projects.length > 1 && (
          <span className="rv-select top">
            <select value={p.id} onChange={(e) => setProjectId(e.target.value)} aria-label="Project">
              {state.projects.map((pr: any) => (
                <option key={pr.id} value={pr.id}>
                  {pr.name}
                </option>
              ))}
            </select>
          </span>
        )}
      </RoleTopBar>
      <main className="rv-main">
        {/* dashboard-12: the desk header */}
        <section className="ld-desk">
          <div className="ld-desk-top">
            <div>
              <div className="ld-desk-eyebrow">
                <span className="rv-chip">Leadership · read-only</span>
                <span>Snapshot {new Date(M.SNAPSHOT + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })}</span>
              </div>
              <h1>{p.name}</h1>
              <p>
                {p.subtitle} · owned by {p.owner} · {p.teamIds.length} teams
              </p>
            </div>
            <div className="ld-desk-figure">
              <small>Indicative labour budget</small>
              <strong>
                <CountUp value={b.total} format={(n) => M.money(n)} ms={1200} />
              </strong>
              <span>
                {M.money(b.toDate)} planned through today · {burnPct}% of plan
              </span>
            </div>
            <div className="ld-desk-actions">
              <button className="rv-btn ghost" onClick={exportBudget}>
                <Download size={15} />
                Export
              </button>
              <a className="rv-btn primary" href="#ld-decisions">
                <GitPullRequest size={15} />
                Decisions{pending.length ? ` · ${pending.length}` : ""}
              </a>
            </div>
          </div>
          <div className="ld-tiles">
            <Tile icon={<Flag size={15} />} label="Launch target" sub="Communicated go-live" value={`${M.fmt(dates.target)}, ${dates.target.slice(0, 4)}`} />
            <Tile
              icon={<TrendingUp size={15} />}
              label="Computed forecast"
              sub={dates.lateBy > 0 ? `${dates.lateBy} days after target` : dates.lateBy < 0 ? `${-dates.lateBy} days early` : "On target"}
              value={M.fmt(dates.forecast)}
              tone={dates.lateBy > 0 ? "amber" : "green"}
            />
            {seeHard && dates.hardStop && (
              <Tile
                icon={<ShieldAlert size={15} />}
                label="Hard stop"
                sub={`${dates.slack} days of slack after forecast`}
                value={M.fmt(dates.hardStop)}
                tone={dates.slack != null && dates.slack < 7 ? "red" : undefined}
              />
            )}
            <Tile
              icon={<GitPullRequest size={15} />}
              label="Awaiting decision"
              sub={pendingHere.length ? `${moneyK(pendingCost)} if approved` : "Nothing pending"}
              value={String(pendingHere.length)}
              tone={pendingHere.length ? "amber" : undefined}
            />
          </div>
        </section>

        {/* bento-2 + bento-6 */}
        <section className="ld-bento">
          <article className="ld-card ld-pace">
            <header>
              <div>
                <h3>Delivery pace</h3>
                <p>Deliverables due by each date: the plan against today's forecasts</p>
              </div>
              <div className="ld-legend">
                <span>
                  <i className="plan" />
                  Planned <strong>{active.length}</strong>
                </span>
                <span>
                  <i className="fc" />
                  Forecast
                </span>
              </div>
            </header>
            <div className="ld-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={M.effortTrend(p)} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ldPlan" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#ededed" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#ededed" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ldFc" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#efa520" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#efa520" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#232323" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "#8a8a8a", fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fill: "#8a8a8a", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ stroke: "#555", strokeDasharray: "3 3" }}
                    contentStyle={{ background: "#1b1b1b", border: "1px solid #2e2e2e", borderRadius: 10, fontSize: 12 }}
                    labelStyle={{ color: "#ededed" }}
                  />
                  <Area type="monotone" dataKey="planned" name="Planned" stroke="#ededed" strokeWidth={2} fill="url(#ldPlan)" />
                  <Area type="monotone" dataKey="forecast" name="Forecast" stroke="#efa520" strokeWidth={2} fill="url(#ldFc)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>
          <div className="ld-kpis">
            <KpiTile
              label="Delivery progress"
              value={progress}
              unit="%"
              points={hist.map((h) => h.progress)}
              delta={last && prev ? last.progress - prev.progress : 0}
              deltaUnit=" pts"
              good={(n) => n >= 0}
              tone="#ededed"
            />
            <KpiTile
              label="Delivered or closed"
              value={count("done")}
              unit={` of ${active.length}`}
              points={hist.map((h) => h.closed)}
              delta={last && prev ? last.closed - prev.closed : 0}
              good={(n) => n >= 0}
              tone="#c9c9c9"
            />
            <KpiTile
              label="At risk"
              value={count("at_risk")}
              unit=" deliverables"
              points={hist.map((h) => h.risks)}
              delta={last && prev ? last.risks - prev.risks : 0}
              deltaUnit=" risks"
              good={(n) => n <= 0}
              tone="#efa520"
              note={`${last?.risks ?? 0} open risk${last?.risks === 1 ? "" : "s"} logged, by check-in`}
            />
            <KpiTile
              label="Blocked"
              value={count("blocked")}
              unit=" deliverables"
              points={hist.map((h) => h.blockers)}
              delta={last && prev ? last.blockers - prev.blockers : 0}
              deltaUnit=" blockers"
              good={(n) => n <= 0}
              tone="#fa4758"
              note={`${passed} of ${p.data.milestones.length} gates passed`}
            />
          </div>
        </section>

        {/* bento-9 + launch dates */}
        <section className="ld-bento two">
          <Histogram weekly={b.weekly} />
          <DatesCard dates={dates} gates={gateRows} seeHard={seeHard} />
        </section>

        {/* pricing-2: the budget */}
        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <div className="rv-eyebrow">BUDGET</div>
              <h2>Where the budget goes</h2>
              <p>Indicative labour: planned hours × the demo rate for each seniority. No timesheets, so “to date” is planned allocation through today.</p>
            </div>
            <div className="rv-section-actions">
              <Segmented
                label="Budget basis"
                value={basis}
                onChange={setBasis}
                options={[
                  ["plan", "Full plan"],
                  ["date", "To date"],
                ]}
              />
            </div>
          </div>
          <div className="ld-budget">
            <article className="ld-price">
              <h3>Committed</h3>
              <p>The labour the whole plan needs, from the first assignment to the last.</p>
              <small className="ld-price-eyebrow">{basis === "plan" ? "FULL PLAN" : "PLANNED THROUGH " + M.fmt(M.SNAPSHOT).toUpperCase()}</small>
              <strong className="ld-price-figure">
                <CountUp value={basis === "plan" ? b.total : b.toDate} format={(n) => M.money(n)} />
              </strong>
              <span className="ld-price-note">
                {basis === "plan" ? `${M.money(b.total - b.toDate)} still to come` : `${burnPct}% of ${M.money(b.total)}`}
              </span>
              <div className="ld-burn" aria-label={`${burnPct}% of the plan used`}>
                <i style={{ width: `${burnPct}%` }} />
              </div>
              <ul className="ld-includes">
                <li>
                  <Check size={13} /> {p.teamIds.length} teams, {b.people} people and units
                </li>
                <li>
                  <Check size={13} /> {b.assignments} assignments over {b.weeks} weeks
                </li>
                <li>
                  <Check size={13} /> Rates: lead $150 · senior $120 · mid $90 · junior $60 / h
                </li>
              </ul>
              <button className="rv-btn primary wide" onClick={exportBudget}>
                <Download size={15} />
                Download the budget
              </button>
            </article>
            <article className="ld-price plus">
              <div className="ld-price-head">
                <span className="ld-badge">Run rate</span>
                <Segmented
                  label="Rate period"
                  value={rate}
                  onChange={setRate}
                  options={[
                    ["week", "Weekly"],
                    ["month", "Monthly"],
                  ]}
                />
              </div>
              <p>What the launch costs to run, on average and at its peak.</p>
              <small className="ld-price-eyebrow">AVERAGE</small>
              <div className="ld-price-row">
                {pendingCost > 0 && (
                  <s className="ld-was">{moneyK(((b.total) / Math.max(1, b.weekly.length)) * (rate === "week" ? 1 : 4.33))}</s>
                )}
                <strong className="ld-price-figure">
                  <CountUp
                    value={((b.total + (pendingCost > 0 ? pendingCost : 0)) / Math.max(1, b.weekly.length)) * (rate === "week" ? 1 : 4.33)}
                    format={(n) => M.money(n)}
                  />
                </strong>
                <span className="ld-per">/{rate}</span>
              </div>
              <span className="ld-price-note">
                {pendingCost > 0
                  ? `Includes ${M.money(pendingCost)} awaiting your decision; struck-through is today's rate`
                  : "No budget decisions pending"}
              </span>
              {/* The weekly cost across the launch, today marked (bento-2's walking curve, in miniature). */}
              <div className="ld-runrate-spark">
                <Sparkline
                  points={b.weekly.map((w) => w.cost)}
                  tone="#efa520"
                  height={56}
                  marker={Math.max(0, b.weekly.findIndex((w) => w.week <= M.SNAPSHOT && M.addDays(w.week, 6) >= M.SNAPSHOT))}
                />
                <span>
                  <small>{M.fmt(b.weekly[0]?.week)}</small>
                  <small>{M.fmt(b.weekly[b.weekly.length - 1]?.week)}</small>
                </span>
              </div>
              <div className="ld-mini">
                <div>
                  <small>Peak {rate}</small>
                  <strong>
                    {moneyK(Math.max(...b.weekly.map((w) => w.cost), 0) * (rate === "week" ? 1 : 4.33))}
                  </strong>
                </div>
                <div>
                  <small>This {rate}</small>
                  <strong>
                    {moneyK((b.weekly.find((w) => w.week <= M.SNAPSHOT && M.addDays(w.week, 6) >= M.SNAPSHOT)?.cost || 0) * (rate === "week" ? 1 : 4.33))}
                  </strong>
                </div>
                <div>
                  <small>If approved</small>
                  <strong>{moneyK(b.total + pendingCost)}</strong>
                </div>
              </div>
            </article>
            <article className="ld-card ld-where">
              <header>
                <div>
                  <h3>By {cut}</h3>
                  <p>{basis === "plan" ? "Solid: used to date · hatched: still to come" : "Planned allocation through today"}</p>
                </div>
                <Segmented
                  label="Break the budget down by"
                  value={cut}
                  onChange={setCut}
                  options={[
                    ["team", "Team"],
                    ["phase", "Phase"],
                    ["seniority", "Seniority"],
                  ]}
                />
              </header>
              <Breakdown
                slices={cut === "team" ? b.byTeam : cut === "phase" ? b.byPhase : b.bySeniority}
                basis={basis}
                total={basis === "plan" ? b.total : b.toDate}
              />
            </article>
          </div>
        </section>

        {/* project budgets */}
        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <div className="rv-eyebrow">PORTFOLIO</div>
              <h2>Project budgets and launch dates</h2>
              <p>Every project in the workspace, including the ones the program manager builds in Ripple.</p>
            </div>
          </div>
          <div className="ld-portfolio" role="table" aria-label="Project budgets">
            <div className="ld-row head" role="row">
              <span role="columnheader">Project</span>
              <span role="columnheader">Budget</span>
              <span role="columnheader">Used to date</span>
              <span role="columnheader">Target</span>
              <span role="columnheader">Forecast</span>
              <span role="columnheader">Health</span>
            </div>
            {portfolio.map(({ pr, b: pb, d }: any) => {
              const h = (() => {
                const ls = pr.data.commitments.filter((c: any) => c.state !== "CANCELLED").map((c: any) => M.status(c, pr.data).level);
                return ls.includes("blocked") ? "blocked" : ls.includes("at_risk") ? "at_risk" : ls.length && ls.every((l: string) => l === "done") ? "done" : "on_plan";
              })();
              const used = pb.total ? Math.round((pb.toDate / pb.total) * 100) : 0;
              return (
                <button key={pr.id} className={"ld-row" + (pr.id === p.id ? " on" : "")} role="row" onClick={() => setProjectId(pr.id)}>
                  <span role="cell" className="ld-proj">
                    <Layers size={15} />
                    <span>
                      <strong>{pr.name}</strong>
                      <small>
                        {pr.owner} · {pr.teamIds.length} teams
                      </small>
                    </span>
                  </span>
                  <span role="cell">{M.money(pb.total)}</span>
                  <span role="cell" className="ld-used">
                    <span className="ld-burn small">
                      <i style={{ width: `${used}%` }} />
                    </span>
                    {used}%
                  </span>
                  <span role="cell">{M.fmt(pr.target)}</span>
                  <span role="cell" className={d.lateBy > 0 ? "late" : ""}>
                    {M.fmt(d.forecast)}
                    {d.lateBy > 0 ? ` · +${d.lateBy}d` : ""}
                  </span>
                  <span role="cell">
                    <Status value={h} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* the program manager's timeline, smaller and read-only */}
        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <div className="rv-eyebrow">TIMELINE</div>
              <h2>Launch timeline</h2>
              <p>The program manager's board, read-only. Click a phase to see each team's part and forecast.</p>
            </div>
          </div>
          <div className="ld-card ld-timeline">
            <TimelineBoard key={p.id} p={p} state={state} update={() => {}} open={setCommitId} readOnly compact initialZoom={0.75} />
          </div>
        </section>

        {/* decisions */}
        <section className="rv-section" id="ld-decisions">
          <div className="rv-section-head">
            <div>
              <div className="rv-eyebrow">DECISIONS</div>
              <h2>Awaiting leadership</h2>
              <p>
                {canApprove
                  ? "Budget and resource decisions the program manager sent up. Approving records who decided and when."
                  : "Budget decisions are signed by a senior leader; you can read them here."}
              </p>
            </div>
          </div>
          <div className="ld-decisions">
            {state.decisions.length ? (
              state.decisions.map((d: any) => (
                <article key={d.id} className={"ld-decision " + d.state.toLowerCase()}>
                  <span className="ld-decision-icon">
                    <GitPullRequest size={16} />
                  </span>
                  <div>
                    <strong>{d.name}</strong>
                    <p>
                      {d.person} · {M.money(d.cost || 0)} {d.kind === "plan" ? "indicative labour" : "estimated additional cost"}
                      {d.teams?.length ? ` · ${d.teams.join(" · ")}` : ""}
                    </p>
                    {d.note && <p className="ld-quote">“{d.note}”</p>}
                  </div>
                  <span className={"ld-decision-state " + d.state.toLowerCase()}>{d.state}</span>
                  {canApprove && d.state === "Pending" && (
                    <span className="ld-decision-btns">
                      <button className="rv-btn reject" onClick={() => decide(d, "Declined")}>
                        <X size={15} />
                        Decline
                      </button>
                      <button className="rv-btn approve" onClick={() => decide(d, "Approved")}>
                        <Check size={15} />
                        Approve
                      </button>
                    </span>
                  )}
                </article>
              ))
            ) : (
              <div className="ld-empty">
                <Hourglass size={22} />
                <strong>Nothing waiting for you</strong>
                <span>When the program manager sends a what-if scenario or a resource plan up, it appears here to approve or decline.</span>
              </div>
            )}
          </div>
        </section>
        <footer className="rv-foot">
          <span>
            <Icon name="Waves" size={14} /> Ripple · leadership
          </span>
          <span>Synthetic demo data · snapshot {M.fmt(M.SNAPSHOT)}, 2027 · indicative figures, not sponsor-approved</span>
        </footer>
      </main>
      <CommitmentPanel id={commitId} onClose={() => setCommitId(null)} p={p} me={me} update={() => {}} />
      <Toaster theme="dark" position="bottom-right" richColors closeButton />
    </div>
  );
}

function Tile({ icon, label, sub, value, tone }: { icon: React.ReactNode; label: string; sub: string; value: string; tone?: string }) {
  return (
    <div className={"ld-tile" + (tone ? " is-" + tone : "")}>
      <span className="ld-tile-label">
        {icon}
        {label}
      </span>
      <strong>{value}</strong>
      <small>{sub}</small>
    </div>
  );
}

function KpiTile({
  label,
  value,
  unit,
  points,
  delta,
  deltaUnit = "",
  good,
  tone,
  note,
}: {
  label: string;
  value: number;
  unit: string;
  points: number[];
  delta: number | null;
  deltaUnit?: string;
  good: (n: number) => boolean;
  tone: string;
  note?: string;
}) {
  return (
    <article className="ld-kpi">
      <div className="ld-kpi-top">
        <span className="ld-kpi-arrow" style={{ color: tone }}>
          <TrendingUp size={13} />
        </span>
        {delta != null ? (
          <Delta good={delta === 0 ? null : good(delta)}>
            {delta > 0 ? "+" : ""}
            {delta}
            {deltaUnit} vs last check-in
          </Delta>
        ) : (
          <Delta good={null}>{points.length} check-ins</Delta>
        )}
      </div>
      <Sparkline points={points} tone={tone} marker={points.length - 1} />
      <small className="ld-kpi-label">{label}</small>
      <strong className="ld-kpi-value">
        <CountUp value={value} />
        <small>{unit}</small>
      </strong>
      {note && <small className="ld-kpi-note">{note}</small>}
    </article>
  );
}

/* bento-9: weekly labour as bars around a today marker, with a readout. */
function Histogram({ weekly }: { weekly: { week: string; cost: number; past: boolean }[] }) {
  const [hover, setHover] = useState<number | null>(null),
    max = Math.max(1, ...weekly.map((w) => w.cost)),
    todayIdx = weekly.findIndex((w) => w.week <= M.SNAPSHOT && M.addDays(w.week, 6) >= M.SNAPSHOT),
    peakIdx = weekly.reduce((bi, w, i) => (w.cost > weekly[bi].cost ? i : bi), 0),
    shown = hover ?? todayIdx,
    four = weekly.slice(Math.max(0, todayIdx - 3), todayIdx + 1),
    rolling = four.reduce((s, w) => s + w.cost, 0) / Math.max(1, four.length);
  return (
    <article className="ld-card ld-hist">
      <header>
        <div>
          <h3>Weekly labour</h3>
          <p>Planned cost of each week of the launch</p>
        </div>
        <div className="ld-readout">
          <small>{shown >= 0 ? `Week of ${M.fmt(weekly[shown]?.week)}` : "—"}</small>
          <strong>{shown >= 0 ? M.money(weekly[shown]?.cost || 0) : "—"}</strong>
        </div>
      </header>
      <div className="ld-bars" onMouseLeave={() => setHover(null)}>
        {weekly.map((w, i) => (
          <button
            key={w.week}
            className={"ld-bar" + (w.past ? " past" : "") + (i === peakIdx ? " peak" : "") + (i === hover ? " on" : "")}
            style={{ "--h": `${(w.cost / max) * 100}%`, animationDelay: `${i * 25}ms` } as any}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            aria-label={`Week of ${M.fmt(w.week)}: ${M.money(w.cost)}`}
          >
            <i />
          </button>
        ))}
        {todayIdx >= 0 && (
          <span className="ld-today" style={{ left: `${((todayIdx + 0.5) / weekly.length) * 100}%` }}>
            <em>Today</em>
          </span>
        )}
      </div>
      <div className="ld-hist-foot">
        <span>
          <small>4-week average</small>
          <strong>{M.money(rolling)}</strong>
        </span>
        <span>
          <small>Peak · {M.fmt(weekly[peakIdx]?.week)}</small>
          <strong>{M.money(weekly[peakIdx]?.cost || 0)}</strong>
        </span>
        <span>
          <small>Weeks</small>
          <strong>{weekly.length}</strong>
        </span>
      </div>
    </article>
  );
}

/* The launch's actual dates on one track, and each gate below it. */
function DatesCard({ dates, gates, seeHard }: any) {
  const end = seeHard && dates.hardStop ? dates.hardStop : M.addDays(dates.forecast > dates.target ? dates.forecast : dates.target, 7),
    span = Math.max(1, M.days(dates.start, end)),
    at = (d: string) => `${Math.min(100, Math.max(0, (M.days(dates.start, d) / span) * 100))}%`,
    marks = [
      { key: "start", d: dates.start, label: "Start" },
      { key: "today", d: dates.today, label: "Today" },
      { key: "target", d: dates.target, label: "Target" },
      { key: "forecast", d: dates.forecast, label: "Forecast" },
      ...(seeHard && dates.hardStop ? [{ key: "hard", d: dates.hardStop, label: "Hard stop" }] : []),
    ];
  return (
    <article className="ld-card ld-dates">
      <header>
        <div>
          <h3>Launch dates</h3>
          <p>
            {dates.lateBy > 0
              ? `Forecast ${dates.lateBy} days past the communicated target`
              : "Forecast on the communicated target"}
            {seeHard && dates.slack != null ? ` · ${dates.slack} days before the hard stop` : ""}
          </p>
        </div>
        <CalendarDays size={18} className="rv-muted" />
      </header>
      <div className="ld-track">
        <span className="ld-track-line" />
        <span className="ld-track-done" style={{ width: at(dates.today) }} />
        {dates.forecast > dates.target && (
          <span className="ld-track-slip" style={{ left: at(dates.target), width: `calc(${at(dates.forecast)} - ${at(dates.target)})` }} />
        )}
        {marks.map((m, i) => (
          <span key={m.key} className={"ld-mark " + m.key + (i % 2 ? " below" : "")} style={{ left: at(m.d) }}>
            <i />
            <em>
              {m.label}
              <strong>{M.fmt(m.d)}</strong>
            </em>
          </span>
        ))}
      </div>
      <div className="ld-gates">
        {gates.map((g: any) => (
          <div key={g.id} className={"ld-gate " + g.level + (g.state === "PASSED" ? " passed" : "")}>
            <span className="ld-gate-label">{g.label}</span>
            <span className="ld-gate-name">{g.name}</span>
            <span className="ld-gate-date">{M.fmt(g.planned_date)}</span>
            <Status value={g.state === "PASSED" ? "done" : g.level} />
          </div>
        ))}
      </div>
    </article>
  );
}

function Breakdown({ slices, basis, total }: { slices: Slice[]; basis: "plan" | "date"; total: number }) {
  const list = slices.filter((s) => (basis === "plan" ? s.total : s.toDate) > 0),
    max = Math.max(1, ...list.map((s) => (basis === "plan" ? s.total : s.toDate)));
  return (
    <div className="ld-break">
      {list.map((s, i) => {
        const v = basis === "plan" ? s.total : s.toDate,
          share = total ? Math.round((v / total) * 100) : 0;
        return (
          <div key={s.key} className="ld-break-row" style={{ animationDelay: `${i * 35}ms` }}>
            <span className="ld-break-label">
              {s.icon && <Icon name={s.icon} size={14} />}
              {s.label}
            </span>
            <span className="ld-break-bar">
              <span className="ld-break-track" style={{ width: `${(v / max) * 100}%` }}>
                {basis === "plan" ? (
                  <>
                    <i className="used" style={{ width: `${s.total ? (s.toDate / s.total) * 100 : 0}%` }} />
                    <i className="left" style={{ width: `${s.total ? ((s.total - s.toDate) / s.total) * 100 : 0}%` }} />
                  </>
                ) : (
                  <i className="used" style={{ width: "100%" }} />
                )}
              </span>
            </span>
            <span className="ld-break-value">
              <CountUp value={v} format={(n) => moneyK(n)} ms={700} />
              <small>{share}%</small>
            </span>
          </div>
        );
      })}
    </div>
  );
}
