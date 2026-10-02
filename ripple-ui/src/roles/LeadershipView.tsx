/*
 * LeadershipView.tsx — the leadership (P3) view: is the launch on time, is
 * it on budget, and what is waiting for a decision.
 *
 * WHY: the sponsors framed a project's outcome as two answers (25 Sep,
 * 25:59): is it complete (yes or no), and is the budget under, met or over.
 * Budget is derived from inputs, hours times the rate for each level (18
 * Sep, 17:15), never typed in as an average. Leadership signs off the
 * budget (11 Sep, 24:44) by deciding the program manager's request under
 * Decisions (F14), and is otherwise read-only (foundation 02 §5). There is
 * no typed budget amount on this page (X2, round 8; decision RV6).
 *
 * WHAT: the desk (both answers, the dates, the decisions waiting), delivery
 * pace and four trend tiles, weekly labour and the launch's dates and
 * gates, where the budget goes, every project in the workspace, the
 * program manager's own timeline read-only, and the decisions.
 *
 * DATA: ERD v2 PROJECT.approved_budget (on the service, set when leadership
 * approves the program manager's budget request; the offline bundle carries
 * none, so offline it reads "Not approved") against the forecast cost (leadMath.ts: the model's budget plus
 * approved decisions). The hard stop is shown because leadership may read
 * it (invariant I-09). Everything else is computed on render (I-13).
 *
 * CONNECTED (since the merge with main, 1 Oct 2026): the two answers are the
 * Ripple service's. Budget: its forecast, its approved budget and its
 * outcome (D03: exact equality is "met"; actual spend is not recorded, so it
 * is shown as unavailable, never as "used"). Complete: its completion rule
 * (D09: every non-cancelled deliverable closed and every gate passed).
 * Decisions are recorded by the service (store.ts decide); a budget changes
 * only by approving the program manager's request there.
 */
import React, { useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Check, Download, Flag, GitPullRequest, ShieldAlert, TrendingUp, X, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Toaster } from "@/components/ui/sonner";
import { Icon, Status } from "../App";
import TimelineBoard from "../TimelineBoard";
import { CommitmentPanel } from "../Panels";
import { CheckinSheet } from "../Checkin";
import { AnswerNote } from "../Notifications";
import * as M from "../model";
import { Session } from "./session";
import { decide as record, useSharedState } from "./store";
import { completion as offlineCompletion, gates, history, launchDates, projectBudget, Slice } from "./leadMath";
import { CountUp, Delta, ProfileCard, RoleTopBar, Segmented, Sparkline, moneyK } from "./kit";

export default function LeadershipView({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const [state, update] = useSharedState(session.name);
  const [projectId, setProjectId] = useState<string | null>(null),
    [basis, setBasis] = useState<"plan" | "date">("plan"),
    [cut, setCut] = useState<"team" | "phase" | "seniority">("team"),
    [commitId, setCommitId] = useState<string | null>(null),
    // h68: the check-in summary sheet (Checkin.tsx, P11), as the Overview opens it.
    [checkin, setCheckin] = useState(false),
    // h69: the optional note typed under a pending decision (Q10), by decision id.
    [notes, setNotes] = useState<Record<string, string>>({});
  const me = M.personaFor(session.userId),
    actor = { id: session.userId, name: session.name },
    p = state.projects.find((x: any) => x.id === (projectId || state.current)) || state.projects[0],
    b = useMemo(() => projectBudget(p, state), [p, state]),
    dates = useMemo(() => launchDates(p), [p]),
    hist = useMemo(() => history(p), [p]),
    gateRows = useMemo(() => gates(p), [p]),
    active = p.data.commitments.filter((c: any) => c.state !== "CANCELLED"),
    levels = active.map((c: any) => M.status(c, p.data).level),
    count = (l: string) => levels.filter((x: string) => x === l).length,
    delivered = active.filter(M.done).length,
    progress = Math.round(active.reduce((s: number, c: any) => s + M.pct(c), 0) / Math.max(1, active.length)),
    decisions = state.decisions.filter((d: any) => d.projectId === p.id),
    pending = decisions.filter((d: any) => d.state === "Pending"),
    pendingCost = pending.reduce((s: number, d: any) => s + (d.cost || 0), 0),
    approvedExtra = decisions.filter((d: any) => d.state === "Approved" || d.state === "Applied").reduce((s: number, d: any) => s + (d.cost || 0), 0),
    cost = M.LIVE ? p.data.cost || {} : null,
    forecast = M.LIVE ? b.total : b.total + approvedExtra,
    approved = M.LIVE ? cost.approved_budget ?? null : p.approved_budget || null,
    /*
     * D03 (RF2, round 8): money is compared at the displayed total, whole
     * dollars, and exact equality is "on budget"; there is no hidden
     * tolerance. Connected, the service's own outcome is shown.
     */
    variance = approved ? Math.round(forecast) - Math.round(approved) : 0,
    budgetState = M.LIVE
      ? ({ UNDER: "under", MET: "on", OVER: "over" } as Record<string, string>)[cost.budget_outcome] || "unset"
      : !approved
        ? "unset"
        : variance > 0
          ? "over"
          : variance < 0
            ? "under"
            : "on",
    completion = M.LIVE ? p.data.status?.completion || null : offlineCompletion(p),
    complete = completion ? !!completion.complete : delivered === active.length,
    canApprove = M.can(me, "approve_budget"),
    seeHard = M.can(me, "see_hard_stop"),
    passed = p.data.milestones.filter((g: any) => g.state === "PASSED").length,
    // h68: the last check-in before the snapshot and the changes recorded since,
    // computed as the Overview computes them (App.tsx; M.checkinSummary, I-13).
    lastCheckin = M.CHECKINS.filter((d: string) => d < M.SNAPSHOT).at(-1) || M.CHECKINS[0],
    checkinCount = M.checkinSummary(p.data, lastCheckin).total,
    last = hist[hist.length - 1],
    prev = hist[hist.length - 2] || last,
    // Offline: planned allocation through today as a share of the plan.
    // Connected: the forecast as a share of the approved budget (no actuals).
    burnPct = M.LIVE
      ? approved
        ? Math.min(100, Math.round((forecast / approved) * 100))
        : 0
      : b.total
        ? Math.round((b.toDate / b.total) * 100)
        : 0;

  const decide = (d: any, outcome: "Approved" | "Declined") => record(update, d, outcome, actor, (notes[d.id] || "").trim() || null);

  const exportBudget = () => {
    const blob = new Blob(
        [
          JSON.stringify(
            {
              project: p.name,
              snapshot: M.SNAPSHOT,
              approved_budget: approved,
              forecast_cost: Math.round(forecast),
              planned_to_date: Math.round(b.toDate),
              by_team: b.byTeam,
              by_phase: b.byPhase,
              by_level: b.bySeniority,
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
      tags={me.roles.map((r: any) => (r.role === "PORTFOLIO_MANAGER" ? "Portfolio manager" : r.role === "LEADERSHIP" ? "Senior leader" : r.role))}
      stats={[
        { label: "Projects", value: state.projects.length },
        { label: "Decisions", value: state.decisions.filter((d: any) => d.state === "Pending").length },
        { label: "Gates passed", value: `${passed}/${p.data.milestones.length}` },
      ]}
      onSignOut={onSignOut}
    />
  );

  return (
    <div className="rv-page">
      <RoleTopBar crumbs={["Leadership", p.name]} me={session} profile={profile}>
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
        <header className="rv-pagehead">
          <div>
            <div className="rv-eyebrow">
              Snapshot {new Date(M.SNAPSHOT + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
            </div>
            <h1>{p.name}</h1>
            <p>
              {p.subtitle} · {p.owner} · {p.teamIds.length} teams
            </p>
          </div>
          <div className="rv-pagehead-actions">
            <button className="rv-btn ghost" onClick={exportBudget}>
              <Download size={15} />
              Export
            </button>
            <a className="rv-btn" href="#ld-decisions">
              <GitPullRequest size={15} />
              Decisions{pending.length ? ` · ${pending.length}` : ""}
            </a>
          </div>
        </header>

        {/* The two answers the sponsors asked for, then the dates. */}
        <section className="ld-answers">
          <article className="ld-answer">
            <header>
              <Wallet size={15} />
              <span>Budget</span>
              {/*
                h70 (round 12): the Overview budget card's words (App.tsx, h36):
                "At budget" for exact equality (D03), and the difference as
                "under by" / "over by" rather than a signed figure.
              */}
              <span className={"ld-verdict " + budgetState}>
                {budgetState === "unset" ? "Not approved" : budgetState === "on" ? "At budget" : budgetState === "under" ? "Under budget" : "Over budget"}
              </span>
            </header>
            <strong className="ld-big">
              <CountUp value={forecast} format={(n) => M.money(n)} ms={1100} />
            </strong>
            <p>
              Forecast cost
              {approved ? (
                <>
                  {" "}
                  · approved {M.money(approved)} ·{" "}
                  {variance > 0 ? (
                    <span className="amber">over by {M.money(variance)}</span>
                  ) : variance < 0 ? (
                    `under by ${M.money(-variance)}`
                  ) : (
                    "at budget"
                  )}
                </>
              ) : (
                " · no approved budget yet"
              )}
            </p>
            <div className="ld-burn" aria-label={M.LIVE ? `Forecast is ${burnPct}% of the approved budget` : `${burnPct}% of the plan is planned through today`}>
              <i style={{ width: `${burnPct}%` }} />
            </div>
            <div className="ld-answer-foot">
              <small>
                {M.LIVE ? (approved ? `${burnPct}% of approved · actual spend not recorded yet` : "Actual spend not recorded yet") : `${M.money(b.toDate)} planned to date · ${burnPct}%`}
                {pendingCost ? ` · ${M.money(pendingCost)} pending` : ""}
              </small>
            </div>
          </article>
          <article className="ld-answer">
            <header>
              <Check size={15} />
              <span>Complete</span>
              <span className={"ld-verdict " + (complete ? "on" : "unset")}>{complete ? "Yes" : "Not yet"}</span>
            </header>
            <strong className="ld-big">
              <CountUp value={delivered} />
              <small> of {active.length}</small>
            </strong>
            <p>
              Deliverables delivered · {progress}% of the work done
              {completion && !completion.complete && completion.reason ? ` · ${completion.reason}` : ""}
            </p>
            <div className="ld-burn" aria-label={`${progress}% done`}>
              <i style={{ width: `${progress}%` }} />
            </div>
            <div className="ld-answer-foot">
              <small>
                {count("blocked")} blocked · {count("at_risk")} at risk · {passed} of {p.data.milestones.length} gates passed
              </small>
            </div>
          </article>
          <div className="ld-tiles">
            <Tile icon={<Flag size={14} />} label="Target" value={M.fmt(dates.target)} sub="Communicated go-live" />
            <Tile
              icon={<TrendingUp size={14} />}
              label="Forecast"
              value={M.fmt(dates.forecast)}
              sub={dates.lateBy > 0 ? `${dates.lateBy} days late` : dates.lateBy < 0 ? `${-dates.lateBy} days early` : "On target"}
              tone={dates.lateBy > 0 ? "amber" : undefined}
            />
            {seeHard && dates.hardStop && (
              <Tile icon={<ShieldAlert size={14} />} label="Hard stop" value={M.fmt(dates.hardStop)} sub={`${dates.slack} days of slack`} tone={dates.slack != null && dates.slack < 7 ? "red" : undefined} />
            )}
            <Tile
              icon={<GitPullRequest size={14} />}
              label="Decisions"
              value={String(pending.length)}
              sub={pending.length ? `${moneyK(pendingCost)} waiting` : "None waiting"}
              tone={pending.length ? "amber" : undefined}
            />
          </div>
        </section>
        {/*
          h68 (round 12): P3's second question, "what changed since I last
          looked?" (02 §5.4), answered by the sheet the Overview opens for it
          (P11): the changes recorded since the last check-in, each opening
          its deliverable. The same words and count as the Overview's link.
        */}
        <div className="ld-changed">
          <button type="button" className="text-action" onClick={() => setCheckin(true)}>
            What changed since {M.fmt(lastCheckin)} ({checkinCount})
            <ArrowRight size={14} />
          </button>
        </div>

        <section className="ld-bento">
          <article className="ld-card ld-pace">
            <header>
              <div>
                <h3>Delivery pace</h3>
                <p>Deliverables due by date: plan against forecast</p>
              </div>
              <div className="ld-legend">
                <span>
                  <i className="plan" />
                  Plan
                </span>
                <span>
                  <i className="fc" />
                  Forecast
                </span>
              </div>
            </header>
            <div className="ld-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={M.effortTrend(p)} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ldPlan" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#ededed" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#ededed" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#222" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: "#8a8a8a", fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fill: "#8a8a8a", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ stroke: "#555", strokeDasharray: "3 3" }}
                    contentStyle={{ background: "#1b1b1b", border: "1px solid #2e2e2e", borderRadius: 10, fontSize: 12 }}
                    labelStyle={{ color: "#ededed" }}
                  />
                  <Area type="monotone" dataKey="planned" name="Plan" stroke="#ededed" strokeWidth={2} fill="url(#ldPlan)" />
                  <Area type="monotone" dataKey="forecast" name="Forecast" stroke="#8a8a8a" strokeWidth={2} strokeDasharray="5 4" fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>
          <div className="ld-kpis">
            <KpiTile label="Work done" value={progress} unit="%" points={hist.map((h) => h.progress)} delta={last.progress - prev.progress} deltaUnit=" pts" goodUp tone="#ededed" />
            <KpiTile label="Delivered" value={delivered} unit={` of ${active.length}`} points={hist.map((h) => h.closed)} delta={last.closed - prev.closed} goodUp tone="#c9c9c9" />
            <KpiTile label="Open risks" value={last.risks} unit="" points={hist.map((h) => h.risks)} delta={last.risks - prev.risks} tone="#efa520" />
            <KpiTile label="Open blockers" value={last.blockers} unit="" points={hist.map((h) => h.blockers)} delta={last.blockers - prev.blockers} tone="#fa4758" />
          </div>
        </section>

        <section className="ld-bento two">
          <Histogram weekly={b.weekly} unit={b.weeklyUnit || "money"} />
          <DatesCard dates={dates} gates={gateRows} seeHard={seeHard} />
        </section>

        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <h2>Where the budget goes</h2>
              <p>
                {b.live
                  ? "Planned hours × the rate for each level, priced by the Ripple service."
                  : "Hours × the rate for each level. “To date” is planned allocation through today."}
              </p>
            </div>
            <div className="rv-section-actions">
              {!b.live && <Segmented label="Basis" value={basis} onChange={setBasis} options={[["plan", "Full plan"], ["date", "To date"]]} />}
              <Segmented
                label="Break down by"
                value={b.live && cut === "phase" ? "team" : cut}
                onChange={setCut}
                options={b.live ? [["team", "Team"], ["seniority", "Level"]] : [["team", "Team"], ["phase", "Phase"], ["seniority", "Level"]]}
              />
            </div>
          </div>
          <article className="ld-card">
            <Breakdown
              slices={cut === "seniority" ? b.bySeniority : cut === "phase" && !b.live ? b.byPhase : b.byTeam}
              basis={b.live ? "plan" : basis}
              split={!b.live}
              total={b.live || basis === "plan" ? b.total : b.toDate}
            />
          </article>
        </section>

        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <h2>Projects</h2>
              <p>Every project in the workspace.</p>
            </div>
          </div>
          <div className="ld-portfolio" role="table" aria-label="Projects">
            <div className="ld-row head" role="row">
              <span role="columnheader">Project</span>
              <span role="columnheader">Forecast cost</span>
              <span role="columnheader">Budget</span>
              <span role="columnheader">Target</span>
              <span role="columnheader">Forecast</span>
              <span role="columnheader">Health</span>
            </div>
            {state.projects.map((pr: any) => {
              const pb = projectBudget(pr, state),
                d = launchDates(pr),
                ls = pr.data.commitments.filter((c: any) => c.state !== "CANCELLED").map((c: any) => M.status(c, pr.data).level),
                h = ls.includes("blocked") ? "blocked" : ls.includes("at_risk") ? "at_risk" : ls.length && ls.every((l: string) => l === "done") ? "done" : "on_plan",
                ab = M.LIVE ? pr.data.cost?.approved_budget ?? null : pr.approved_budget;
              return (
                <button key={pr.id} className={"ld-row" + (pr.id === p.id ? " on" : "")} role="row" onClick={() => setProjectId(pr.id)}>
                  <span role="cell" className="ld-proj">
                    <strong>{pr.name}</strong>
                    <small>
                      {pr.owner} · {pr.teamIds.length} teams
                    </small>
                  </span>
                  <span role="cell">{M.money(pb.total)}</span>
                  <span role="cell" className="rv-muted">
                    {ab ? M.money(ab) : "Not approved"}
                  </span>
                  <span role="cell">{M.fmt(pr.target)}</span>
                  <span role="cell" className={d.lateBy > 0 ? "late" : ""}>
                    {M.fmt(d.forecast)}
                    {d.lateBy > 0 ? ` · +${d.lateBy} d` : ""}
                  </span>
                  <span role="cell">
                    <Status value={h} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <h2>Timeline</h2>
              <p>The program manager's board, read-only. Click a phase for its teams.</p>
            </div>
          </div>
          <div className="ld-card ld-timeline">
            <TimelineBoard key={p.id} p={p} state={state} update={() => {}} open={setCommitId} readOnly compact initialZoom={0.75} />
          </div>
        </section>

        <section className="rv-section" id="ld-decisions">
          <div className="rv-section-head">
            <div>
              <h2>Decisions</h2>
              <p>{canApprove ? "Budget and resource requests from the program manager." : "A senior leader signs these."}</p>
            </div>
          </div>
          <div className="ld-decisions">
            {decisions.length ? (
              decisions.map((d: any) => (
                <article key={d.id} className="ld-decision">
                  <span className="ld-decision-icon">
                    <GitPullRequest size={15} />
                  </span>
                  {/*
                    h69 (round 12): the Inbox's decision row (App.tsx), so
                    leadership reads a request the same way in both places: a
                    resource plan as the program manager's forecast total, the
                    teams in it and the note they wrote; a support request as
                    its additional cost and the total if approved, against the
                    approved budget (h47). The optional note (Q10) goes with
                    Approve or Decline and stays on the decided row.
                  */}
                  <div>
                    <strong>{d.name}</strong>
                    <p>
                      {d.kind === "plan" ? (
                        `${d.person} · ${M.money(d.cost || 0)} ${M.LIVE ? "forecast total" : "indicative labour"}${d.teams?.length ? ` · ${d.teams.join(" · ")}` : ""}`
                      ) : (
                        <>
                          {d.person} · {M.money(d.cost || 0)} estimated additional cost
                          {d.state === "Pending" &&
                            (() => {
                              const total = M.budget(p, state) + (d.cost || 0);
                              return (
                                <>
                                  {" "}· if approved {M.money(total)}
                                  {approved != null &&
                                    (total > approved ? (
                                      <span className="amber">
                                        , {M.money(total - approved)} over the {M.money(approved)} budget
                                      </span>
                                    ) : (
                                      `, within the ${M.money(approved)} budget`
                                    ))}
                                </>
                              );
                            })()}
                        </>
                      )}
                    </p>
                    {d.kind === "plan" && d.note && <p className="decision-note">“{d.note}”</p>}
                    {M.LIVE && canApprove && d.state === "Pending" && (
                      <AnswerNote
                        value={notes[d.id]}
                        onChange={(v: string) => setNotes({ ...notes, [d.id]: v })}
                        label="Add a note"
                        placeholder={`Optional; sent to ${d.person || "the requester"} with your decision`}
                      />
                    )}
                    {d.decisionNote && (
                      <p className="decision-note">
                        {d.state}: “{d.decisionNote}”
                      </p>
                    )}
                  </div>
                  <span className={"ld-decision-state " + String(d.state).toLowerCase()}>{d.state}</span>
                  {canApprove && d.state === "Pending" && (
                    <span className="ld-decision-btns">
                      <button className="rv-btn ghost sm" onClick={() => decide(d, "Declined")}>
                        <X size={14} />
                        Decline
                      </button>
                      <button className="rv-btn primary sm" onClick={() => decide(d, "Approved")}>
                        <Check size={14} />
                        Approve
                      </button>
                    </span>
                  )}
                </article>
              ))
            ) : (
              <p className="rv-empty box">Nothing waiting. Requests from the program manager appear here.</p>
            )}
          </div>
        </section>
        <footer className="rv-foot">
          <span>Ripple · synthetic demo data · snapshot {M.fmt(M.SNAPSHOT)}, {M.SNAPSHOT.slice(0, 4)}</span>
          <span>Indicative figures, not sponsor-approved</span>
        </footer>
      </main>
      <CommitmentPanel id={commitId} onClose={() => setCommitId(null)} p={p} me={me} update={() => {}} />
      <CheckinSheet
        open={checkin}
        onClose={() => setCheckin(false)}
        p={p}
        openCommit={(id: string) => {
          setCheckin(false);
          setCommitId(id);
        }}
      />
      <Toaster theme="dark" position="bottom-right" closeButton />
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
  goodUp = false,
  tone,
}: {
  label: string;
  value: number;
  unit: string;
  points: number[];
  delta: number;
  deltaUnit?: string;
  goodUp?: boolean;
  tone: string;
}) {
  return (
    <article className="ld-kpi">
      <div className="ld-kpi-top">
        <small>{label}</small>
        <Delta good={delta === 0 ? null : goodUp ? delta > 0 : delta < 0}>
          {delta > 0 ? "+" : ""}
          {delta}
          {deltaUnit}
        </Delta>
      </div>
      <strong className="ld-kpi-value">
        <CountUp value={value} />
        <small>{unit}</small>
      </strong>
      <Sparkline points={points} tone={tone} marker={points.length - 1} />
      <small className="ld-kpi-note">Since last check-in</small>
    </article>
  );
}

/* bento-9: weekly labour around a today marker, with a readout. */
function Histogram({ weekly, unit = "money" }: { weekly: { week: string; cost: number; past: boolean }[]; unit?: "money" | "hours" }) {
  const show = (v: number) => (unit === "hours" ? `${Math.round(v).toLocaleString("en-US")} h` : M.money(v));
  const [hover, setHover] = useState<number | null>(null),
    max = Math.max(1, ...weekly.map((w) => w.cost)),
    todayIdx = weekly.findIndex((w) => w.week <= M.SNAPSHOT && M.addDays(w.week, 6) >= M.SNAPSHOT),
    peakIdx = weekly.reduce((bi, w, i) => (w.cost > weekly[bi].cost ? i : bi), 0),
    shown = hover ?? todayIdx;
  return (
    <article className="ld-card ld-hist">
      <header>
        <div>
          <h3>Weekly labour</h3>
          <p>{unit === "hours" ? "Planned hours each week" : "Planned cost of each week"}</p>
        </div>
        <div className="ld-readout">
          <small>{shown >= 0 ? `Week of ${M.fmt(weekly[shown]?.week)}` : "—"}</small>
          <strong>{shown >= 0 ? show(weekly[shown]?.cost || 0) : "—"}</strong>
        </div>
      </header>
      <div className="ld-bars" onMouseLeave={() => setHover(null)}>
        {weekly.map((w, i) => (
          <button
            key={w.week}
            className={"ld-bar" + (w.past ? " past" : "") + (i === hover ? " on" : "")}
            style={{ "--h": `${(w.cost / max) * 100}%`, animationDelay: `${i * 25}ms` } as any}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            aria-label={`Week of ${M.fmt(w.week)}: ${show(w.cost)}`}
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
          <small>Peak · {M.fmt(weekly[peakIdx]?.week)}</small>
          <strong>{show(weekly[peakIdx]?.cost || 0)}</strong>
        </span>
        <span>
          <small>Average</small>
          <strong>{show(weekly.reduce((s, w) => s + w.cost, 0) / Math.max(1, weekly.length))}</strong>
        </span>
        <span>
          <small>Weeks</small>
          <strong>{weekly.length}</strong>
        </span>
      </div>
    </article>
  );
}

/* The launch's dates on one track, and each gate below it. */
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
          <p>{dates.lateBy > 0 ? `Forecast ${dates.lateBy} days after target` : "Forecast on target"}</p>
        </div>
        <CalendarDays size={17} className="rv-muted" />
      </header>
      <div className="ld-track">
        <span className="ld-track-line" />
        <span className="ld-track-done" style={{ width: at(dates.today) }} />
        {dates.forecast > dates.target && <span className="ld-track-slip" style={{ left: at(dates.target), width: `calc(${at(dates.forecast)} - ${at(dates.target)})` }} />}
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
          <div key={g.id} className={"ld-gate" + (g.state === "PASSED" ? " passed" : "")}>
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

function Breakdown({ slices, basis, total, split = true }: { slices: Slice[]; basis: "plan" | "date"; total: number; split?: boolean }) {
  const list = slices.filter((s) => (basis === "plan" ? s.total : s.toDate) > 0),
    max = Math.max(1, ...list.map((s) => (basis === "plan" ? s.total : s.toDate)));
  return (
    <div className="ld-break">
      {basis === "plan" && split && (
        <div className="ld-break-key">
          <span>
            <i className="used" />
            Planned to date
          </span>
          <span>
            <i className="left" />
            Still to come
          </span>
        </div>
      )}
      {list.map((s, i) => {
        const v = basis === "plan" ? s.total : s.toDate,
          share = total ? Math.round((v / total) * 100) : 0;
        return (
          <div key={s.key} className="ld-break-row" style={{ animationDelay: `${i * 30}ms` }}>
            <span className="ld-break-label">
              {s.icon && <Icon name={s.icon} size={14} />}
              {s.label}
            </span>
            <span className="ld-break-bar">
              <span className="ld-break-track" style={{ width: `${(v / max) * 100}%` }}>
                {basis === "plan" && split ? (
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
              <CountUp value={v} format={(n) => moneyK(n)} ms={600} />
              <small>{share}%</small>
            </span>
          </div>
        );
      })}
    </div>
  );
}
