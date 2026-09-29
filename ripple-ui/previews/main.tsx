/// <reference types="vite/client" />
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "../src/index.css";
import "./preview.css";
import { Waves, Users, CalendarDays, ArrowUpRight, Plus, Search, ChevronLeft, ChevronRight, Clock3, ShieldCheck, Check, ArrowRight, ChartNoAxesCombined, CircleDollarSign, LayoutDashboard, CircleDot, BriefcaseBusiness } from "lucide-react";
import { Button } from "../src/components/ui/button";
import { Input } from "../src/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../src/components/ui/dialog";
import { Toaster } from "../src/components/ui/sonner";
import { toast } from "sonner";
import App from "../src/App";
import * as M from "../src/model";
import { adapt } from "../src/api/adapter";
import { base, workspace, useMembers, addMember, weekOf, addDays, diff, fmt, number, money, initials, installPreviewTransport } from "./store";

function Avatar({ name, large = false }: any) {
  return <span className={"pv-avatar" + (large ? " pv-avatar-lg" : "")}>{initials(name)}</span>;
}
function Pill({ children, warning = false }: any) {
  return <span className={"pv-pill" + (warning ? " pv-warning" : "")}><i />{children}</span>;
}
function Metric({ label, value, note, icon: Icon }: any) {
  return <section className="pv-metric"><div><span>{label}</span><Icon size={16} /></div><strong>{value}</strong><p>{note}</p></section>;
}
function Panel({ title, subtitle, children, aside, className = "" }: any) {
  return <section className={"pv-panel " + className}><div className="pv-panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div>{aside}</div>{children}</section>;
}
function Shell({ children, type, team, teams, selectTeam, tab, setTab }: any) {
  return <div className="pv-shell">
    <aside className="pv-sidebar">
      <a className="pv-brand" href={location.pathname}><Waves size={28} /><span>Ripple<span className="pv-brand-sub">Workspace</span></span></a>
      <div className="pv-workspace"><span className="pv-workspace-icon">{type === "team" ? <Users size={18} /> : <ChartNoAxesCombined size={18} />}</span><div>{type === "team" ? "Team workspace" : "Leadership"}<small>{type === "team" ? team.manager : "Executive overview"}</small></div></div>
      <div className="pv-nav-caption">{type === "team" ? "Your teams" : "Workspace"}</div>
      {type === "team" ? teams.map((t: any) => <button key={t.id} className={"pv-nav " + (team.id === t.id ? "is-active" : "")} onClick={() => selectTeam(t.id)}><Users size={16} />{t.name}<span>{t.members.length}</span></button>) :
        <div className="pv-nav is-active"><LayoutDashboard size={16} />Overview</div>}
      {type === "team" && <><div className="pv-nav-caption pv-spaced">Team</div><button className={"pv-nav " + (tab === "people" ? "is-active" : "")} onClick={() => setTab("people")}><Users size={16} />People</button><button className={"pv-nav " + (tab === "availability" ? "is-active" : "")} onClick={() => setTab("availability")}><CalendarDays size={16} />Availability</button></>}
      <div className="pv-side-bottom"><div className="pv-preview-note"><CircleDot size={13} />Design preview<span>Synthetic data</span></div><div className="pv-account"><Avatar name={type === "team" ? team.manager : "Daniel Brooks"} /><div>{type === "team" ? team.manager : "Daniel Brooks"}<small>{type === "team" ? "Team manager" : "Leadership · view only"}</small></div></div></div>
    </aside>
    <div className="pv-work">
      <header className="pv-topbar"><span>{type === "team" ? "Your workspace" : "Portfolio"}<b>/</b><strong>{type === "team" ? team.name : "Overview"}</strong></span><span className="pv-asof"><i />As of {fmt(base.meta.as_of)}, 2027</span></header>
      <main className="pv-main">{children}</main>
      <footer className="pv-footer"><span>Ripple · Synthetic data</span><span>Three-view design preview</span></footer>
    </div>
    <Toaster />
  </div>;
}

function PersonDialog({ person, team, ws, week, close }: any) {
  const stats = person ? weekOf(ws, person, week) : null;
  return <Dialog open={!!person} onOpenChange={(v) => !v && close()}>
    <DialogContent className="pv-dialog">
      {person && <><DialogHeader><div className="pv-profile-title"><Avatar name={person.name} large /><div><DialogTitle>{person.name}</DialogTitle><DialogDescription>{person.title || "Team member"} · {team.name}</DialogDescription></div></div></DialogHeader>
      <div className="pv-profile-meta"><Pill>{person.seniority.toLowerCase()}</Pill><span>{person.is_unit ? "Contract capacity" : person.user_id ? "Manager & team member" : "Team member"}</span><span>{person.id.startsWith("PREVIEW") ? "New member" : person.id}</span></div>
      <div className="pv-profile-stats"><div><small>Weekly hours</small><strong>{number(person.capacity * 40)}h</strong></div><div><small>Planned this week</small><strong>{number(stats.hours)}h</strong></div><div><small>Available this week</small><strong>{number(stats.free)}h</strong></div></div>
      <div className="pv-profile-block"><div className="pv-section-line"><h3>This week</h3><span>{fmt(week)} – {fmt(addDays(week, 6))}</span></div><div className="pv-week">{stats.days.map((d: any) => <div key={d.date} className={d.cap === 0 ? "pv-offday" : ""}><small>{new Date(d.date + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}</small><strong>{number(d.hours)}h</strong><div className="pv-track"><i style={{ width: (d.cap ? Math.min(100, d.hours / d.cap * 100) : 0) + "%" }} /></div><small>{number(d.cap)}h capacity</small></div>)}</div></div>
      <div className="pv-profile-block"><h3>Skills & experience</h3>{person.skills.length ? <div className="pv-skills">{person.skills.map((s: any, i: number) => <span key={i}>{s.skill}<small>{s.level.toLowerCase().replaceAll("_", " ")}</small></span>)}</div> : <p>No skills recorded yet.</p>}</div>
      <div className="pv-profile-block"><div className="pv-section-line"><h3>Availability & time away</h3><span>{team.calendar_id === "SUN_THU" ? "Sunday – Thursday" : "Monday – Friday"}</span></div>{person.availability.length ? person.availability.map((a: any, i: number) => <div className="pv-availability-row" key={i}><CalendarDays size={16} /><div><strong>{a.reason.replaceAll("_", " ").toLowerCase()}</strong><small>{fmt(a.from)} – {fmt(a.to)} · {Math.round(a.fraction * 100)}% available</small></div></div>) : <p>No time away recorded. Standard weekly availability applies.</p>}</div>
      <DialogFooter><Button variant="outline" onClick={close}>Cancel</Button></DialogFooter></>}
    </DialogContent>
  </Dialog>;
}

function AddPerson({ open, close, team }: any) {
  const [error, setError] = useState("");
  const [away, setAway] = useState(false);
  useEffect(() => { if (open) { setError(""); setAway(false); } }, [open]);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget), name = String(fields.get("name") || "").trim(), title = String(fields.get("title") || "").trim();
    const hours = Number(fields.get("hours")), from = String(fields.get("from") || ""), to = String(fields.get("to") || "");
    if (!name || !title || !Number.isFinite(hours) || hours <= 0 || hours > 40) { setError("Enter a name, job title and weekly hours between 1 and 40."); return; }
    if (away && (!from || !to || to < from)) { setError("Choose a valid availability date range."); return; }
    try {
      addMember({ teamId: team.id, name, title, seniority: fields.get("level"), weeklyHours: hours,
        skills: String(fields.get("skills") || "").split(",").map(s => s.trim()).filter(Boolean).map(skill => ({ skill, level: "WORKING" })),
        availability: away ? [{ from, to, fraction: Number(fields.get("fraction")) / 100, reason: fields.get("reason") }] : [],
      });
      close(); toast.success(name + " added to " + team.name, { description: "The program-manager preview has the updated roster and availability." });
    } catch { setError("Browser storage is unavailable. The member was not saved."); }
  }
  return <Dialog open={open} onOpenChange={(v) => !v && close()}><DialogContent className="pv-dialog pv-add-dialog"><DialogHeader><span className="pv-dialog-symbol"><Users size={22} /></span><DialogTitle>Add a team member</DialogTitle><DialogDescription>A new member of {team.name}. Their availability will be visible to the program manager.</DialogDescription></DialogHeader>
    <form onSubmit={submit} className="pv-form">
      <div className="pv-form-grid"><label>Full name<Input name="name" autoComplete="off" placeholder="e.g. Alex Morgan" required maxLength={100} /></label><label>Job title<Input name="title" placeholder="e.g. Search Engineer" required maxLength={120} /></label><label>Level<select name="level" defaultValue="MID"><option value="JUNIOR">Junior</option><option value="MID">Mid-level</option><option value="SENIOR">Senior</option><option value="LEAD">Lead</option></select></label><label>Weekly hours<Input name="hours" type="number" min="1" max="40" step="0.5" defaultValue="40" required /></label></div>
      <label>Skills <span className="pv-optional">optional</span><Input name="skills" placeholder="Search configuration, merchandising" maxLength={500} /><small>Separate skills with commas.</small></label>
      <div className="pv-form-team"><Avatar name={team.manager} /><div><strong>{team.name}</strong><small>Managed by {team.manager} · {team.calendar_id === "SUN_THU" ? "Sun–Thu" : "Mon–Fri"}</small></div><ShieldCheck size={17} /></div>
      <label className="pv-checkbox"><input type="checkbox" checked={away} onChange={e => setAway(e.target.checked)} />Add time away or reduced availability</label>
      {away && <div className="pv-form-grid"><label>From<Input name="from" type="date" required /></label><label>To<Input name="to" type="date" required /></label><label>Reason<select name="reason"><option value="PTO">PTO</option><option value="ONBOARDING">Onboarding</option><option value="TRAINING">Training</option><option value="PARTIAL_ALLOCATION">Part-time</option><option value="LEAVE">Leave</option><option value="OTHER">Other</option></select></label><label>Availability during period<select name="fraction"><option value="0">0% · Away</option><option value="50">50% · Half time</option><option value="75">75%</option><option value="100">100%</option></select></label></div>}
      {error && <p role="alert" className="pv-error">{error}</p>}
      <p className="pv-form-hint">Saves in this browser preview only. No account or access permissions are created.</p>
      <DialogFooter><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button type="submit"><Plus size={16} />Add member</Button></DialogFooter>
    </form>
  </DialogContent></Dialog>;
}

function Team() {
  const rows = useMembers(), ws = useMemo(() => workspace(rows), [rows]);
  const requested = new URLSearchParams(location.search).get("team") || "search";
  const first = ws.teams.find((t: any) => t.slug === requested) || ws.teams[1];
  const managed = ws.teams.filter((t: any) => t.managers.some((m: any) => first.managers.some((f: any) => f.person_id === m.person_id)));
  const [teamId, setTeam] = useState(first.id), [tab, setTab] = useState("people"), [week, setWeek] = useState("2027-03-01"), [query, setQuery] = useState(""), [filter, setFilter] = useState("all"), [person, setPerson] = useState<any>(null), [add, setAdd] = useState(false);
  const team = managed.find((t: any) => t.id === teamId) || first;
  const totals = team.members.reduce((s: any, m: any) => { const w = weekOf(ws, m, week); return { cap: s.cap + w.cap, hours: s.hours + w.hours, free: s.free + w.free }; }, { cap: 0, hours: 0, free: 0 });
  const members = team.members.filter((m: any) => (m.name + " " + m.title + " " + m.skills.map((s: any) => s.skill).join(" ")).toLowerCase().includes(query.toLowerCase()) && (filter === "all" || (filter === "available" ? weekOf(ws, m, week).free > 0 : weekOf(ws, m, week).over)));
  return <Shell type="team" team={team} teams={managed} selectTeam={(id: string) => { setTeam(id); setQuery(""); setFilter("all"); }} tab={tab} setTab={setTab}>
    <div className="pv-page-heading"><div><div className="pv-eyebrow">YOUR TEAM</div><h1>{team.name}</h1><p>Your people, their skills, and the time they have available.</p></div><Button onClick={() => setAdd(true)}><Plus size={16} />Add member</Button></div>
    <div className="pv-team-summary"><span><Users size={16} /><strong>{team.members.length}</strong> members</span><span><Clock3 size={16} /><strong>{number(totals.cap)}h</strong> weekly capacity</span><span><CircleDot size={16} /><strong>{number(totals.free)}h</strong> available</span><div className="pv-week-control"><button aria-label="Previous week" disabled={week <= ws.capacity.from} onClick={() => setWeek(addDays(week, -7))}><ChevronLeft size={16} /></button><span>{fmt(week)} – {fmt(addDays(week, 6))}</span><button aria-label="Next week" disabled={addDays(week, 13) > ws.capacity.to} onClick={() => setWeek(addDays(week, 7))}><ChevronRight size={16} /></button></div></div>
    <div className="pv-content-tabs"><button className={tab === "people" ? "selected" : ""} onClick={() => setTab("people")}>People <span>{team.members.length}</span></button><button className={tab === "availability" ? "selected" : ""} onClick={() => setTab("availability")}>Weekly availability</button></div>
    <div className="pv-toolbar"><div className="pv-search"><Search size={15} /><Input aria-label="Search team members" placeholder="Search people or skills…" value={query} onChange={e => setQuery(e.target.value)} /></div><select aria-label="Filter members" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All members</option><option value="available">Has availability</option><option value="over">Over capacity</option></select><span>{members.length} {members.length === 1 ? "person" : "people"}</span></div>
    {tab === "people" ? <div className="pv-people-grid">{members.map((m: any) => {
      const w = weekOf(ws, m, week);
      return <button className="pv-person-card" key={m.id} onClick={() => setPerson(m)} aria-label={"View " + m.name}>
        <div className="pv-person-top"><Avatar name={m.name} large /><ArrowUpRight size={18} /></div><h3>{m.name}</h3><p>{m.title || "Team member"}</p><div className="pv-person-labels"><span>{m.seniority.toLowerCase()}</span>{m.previewAdded && <span>New</span>}</div>
        <div className="pv-person-hours"><div><strong>{number(w.hours)}<small> / {number(w.cap)}h</small></strong><span>{w.load === null ? "Away" : w.load + "% planned"}</span></div><div className={"pv-track " + (w.over ? "over" : "")}><i style={{ width: (w.cap ? Math.min(100, w.hours / w.cap * 100) : w.hours ? 100 : 0) + "%" }} /></div></div>
        <div className="pv-person-footer"><Pill warning={w.over}>{w.over ? number(w.hours - w.cap) + "h over capacity" : w.cap === 0 ? "Away this week" : w.free ? number(w.free) + "h available" : "Fully allocated"}</Pill><span>View profile</span></div>
      </button>;
    })}<button className="pv-add-card" onClick={() => setAdd(true)}><span><Plus size={22} /></span><strong>Grow your team</strong><p>Add a person and their availability.</p></button></div> :
    <Panel title="Weekly availability" subtitle="Planned hours and capacity for your people"><div className="pv-table-scroll"><table className="pv-availability-table"><thead><tr><th>Person</th>{Array.from({ length: 7 }, (_, i) => <th key={i}>{new Date(addDays(week, i) + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}</th>)}<th>Free</th></tr></thead><tbody>{members.map((m: any) => { const w = weekOf(ws, m, week); return <tr key={m.id}><td><button onClick={() => setPerson(m)}><Avatar name={m.name} /><span>{m.name}</span></button></td>{w.days.map((d: any) => <td key={d.date}><strong>{number(d.hours)}h</strong><small>of {number(d.cap)}h</small></td>)}<td>{number(w.free)}h</td></tr>; })}</tbody></table></div></Panel>}
    {members.length === 0 && <p className="pv-empty">No people match this search. Try another name or change the filter.</p>}
    <div className="pv-team-foot"><ShieldCheck size={15} /><span>Your workspace shows people and availability for the teams you manage.</span></div>
    <PersonDialog person={person} team={team} ws={ws} week={week} close={() => setPerson(null)} />
    <AddPerson open={add} close={() => setAdd(false)} team={team} />
  </Shell>;
}

function ProgressChart({ data, project }: any) {
  const active = data.commitments.filter((c: any) => c.state !== "CANCELLED");
  const span = Math.max(1, diff(project.start, project.target));
  const dates = Array.from({ length: 9 }, (_, i) => addDays(project.start, Math.round(span * i / 8)));
  const values = dates.map(day => ({ day, planned: active.filter((c: any) => c.planned_end <= day).length,
    recorded: day > base.meta.as_of ? null : active.filter((c: any) => ["CLOSED", "DELIVERED"].includes(c.state) && c.latest_update?.as_of?.slice(0, 10) <= day).length }));
  const x = (i: number) => 44 + i * 75, y = (n: number) => 205 - n / Math.max(1, active.length) * 165;
  const points = (key: string) => values.map((v: any, i) => v[key] === null ? null : x(i) + "," + y(v[key])).filter(Boolean).join(" ");
  const today = 44 + diff(project.start, base.meta.as_of) / span * 600;
  const inWindow = base.meta.as_of >= project.start && base.meta.as_of <= project.target;
  return <div className="pv-chart"><svg viewBox="0 0 680 246" role="img" aria-label="Cumulative planned deliverables and recorded delivered or closed items through the snapshot date">
    {[0, .25, .5, .75, 1].map(v => <g key={v}><line x1="44" x2="644" y1={y(v * active.length)} y2={y(v * active.length)} stroke="#292929" /><text x="30" y={y(v * active.length) + 4} textAnchor="end" fill="#8f8f8f" fontSize="11">{Math.round(v * active.length)}</text></g>)}
    <polyline points={points("planned")} fill="none" stroke="#646464" strokeWidth="2" strokeDasharray="5 5" /><polyline points={points("recorded")} fill="none" stroke="#ededed" strokeWidth="2.5" strokeLinejoin="round" />
    {inWindow && <g><line x1={today} x2={today} y1="28" y2="205" stroke="#777" strokeDasharray="3 5" /><text x={today + 5} y="21" fill="#aaa" fontSize="10">Snapshot</text></g>}
    {values.filter((_, i) => i % 2 === 0).map((v, i) => <text key={v.day} x={x(i * 2)} y="232" textAnchor="middle" fill="#8f8f8f" fontSize="11">{fmt(v.day)}</text>)}
  </svg></div>;
}

function Leadership() {
  const rows = useMembers(), ws = useMemo(() => workspace(rows), [rows]);
  const [id, setId] = useState(ws.projects[0].id), [detail, setDetail] = useState<any>(null);
  const project = ws.projects.find((p: any) => p.id === id), data = ws.project_data[id], cost = data.cost;
  const active = data.commitments.filter((c: any) => c.state !== "CANCELLED"), closed = active.filter((c: any) => c.state === "CLOSED").length;
  const gates = data.milestones.filter((m: any) => m.kind === "GATE"), passed = gates.filter((m: any) => m.outcome === "PASSED").length;
  const progress = Math.round(closed / Math.max(1, active.length) * 100);
  const span = Math.max(1, diff(project.start, project.target));
  const currentPct = diff(project.start, ws.meta.as_of) / span * 100;
  const inWindow = currentPct >= 0 && currentPct <= 100;
  const biggest = Object.entries(cost.by_team).sort((a: any, b: any) => b[1] - a[1]).slice(0, 4);
  return <Shell type="leadership">
    <div className="pv-page-heading"><div><div className="pv-eyebrow">THE BIG PICTURE</div><h1>Leadership overview</h1><p>Delivery, timing, and investment. In one place.</p></div><select className="pv-project-select" aria-label="Select project" value={id} onChange={e => setId(e.target.value)}>{ws.projects.map((p: any) => <option key={p.id} value={p.id}>{p.short_name}</option>)}</select></div>
    <div className="pv-project-context"><div><span className="pv-project-symbol"><BriefcaseBusiness size={19} /></span><div><h3>{project.short_name}</h3><p>{project.subtitle}</p></div></div><Pill warning={data.schedule.late}>{data.schedule.late ? "Forecast beyond target" : "Target holding"}</Pill></div>
    <div className="pv-metrics">
      <Metric label="Closed deliverables" value={progress + "%"} note={closed + " of " + active.length + " deliverables closed"} icon={ChartNoAxesCombined} />
      <Metric label="Forecast completion" value={fmt(data.schedule.launch_forecast || project.target)} note={"Target · " + fmt(project.target) + ", 2027"} icon={CalendarDays} />
      <Metric label="Forecast budget" value={money(cost.forecast_total)} note={cost.approved_budget == null ? "Approved budget not set" : money(cost.approved_budget) + " approved"} icon={CircleDollarSign} />
      <Metric label="Needs attention" value={data.status.counts.blocked + data.status.counts.at_risk} note={data.status.counts.blocked + " blocked · " + data.status.counts.at_risk + " at risk"} icon={CircleDot} />
    </div>
    <div className="pv-lead-grid">
      <Panel title="Delivery pace" subtitle="Deliverables over the planned window" aside={<div className="pv-legend"><span><i />Recorded</span><span><i />Planned</span></div>}><ProgressChart data={data} project={project} /><div className="pv-chart-foot"><span>Latest updates · delivered or closed by {fmt(ws.meta.as_of)}</span><strong>{passed} / {gates.length} gates passed</strong></div></Panel>
      <Panel title="Budget overview" subtitle="Forecast, compared with the approved plan">
        <div className="pv-budget-total"><strong>{money(cost.forecast_total)}</strong><span>Forecast total</span></div>
        <div className="pv-budget-rows"><div><span>Approved budget</span><strong>{cost.approved_budget == null ? "Not set" : money(cost.approved_budget)}</strong></div><div><span>Labor</span><strong>{money(cost.labour)}</strong></div><div><span>Other costs</span><strong>{money(cost.non_labour)}</strong></div><div><span>Actual spend</span><span>Not recorded</span></div></div>
        <div className="pv-budget-outcome">{cost.approved_budget == null ? <><CircleDot size={16} />Budget approval is still needed.</> : <><CircleDollarSign size={16} />{money(Math.abs(cost.approved_budget - cost.forecast_total))} {cost.forecast_total <= cost.approved_budget ? "within" : "above"} approved budget.</>}</div>
        <div className="pv-cost-breakdown"><small>Largest planned investments</small>{biggest.map(([teamId, value]: any) => <div key={teamId}><span>{ws.teams.find((t: any) => t.id === teamId)?.name}</span><strong>{money(value)}</strong></div>)}</div>
      </Panel>
      <Panel title="Project timeline" subtitle={fmt(project.start) + " – " + fmt(project.target) + ", 2027 · Click a phase for its summary"} className="pv-timeline-panel" aside={<span className="pv-muted">Read only</span>}>
        <div className="pv-timeline-labels"><span>Phases</span><div>{[0, 1, 2, 3, 4].map(i => <span key={i}>{fmt(addDays(project.start, Math.round(span * i / 4)))}</span>)}</div></div>
        <div className="pv-timeline-rows">{data.phases.map((phase: any) => {
          const items = active.filter((c: any) => c.phase_id === phase.id), done = items.filter((c: any) => c.state === "CLOSED").length;
          const left = Math.max(0, diff(project.start, phase.planned_start) / span * 100), width = Math.min(100 - left, Math.max(2, (diff(phase.planned_start, phase.planned_end) + 1) / span * 100));
          return <button className="pv-phase-row" key={phase.id} onClick={() => setDetail({ ...phase, items, done })}><span><small>{phase.label}</small>{phase.name}</span><div className="pv-phase-lane">{inWindow && <i className="pv-today-line" style={{ left: currentPct + "%" }} />}<div className={"pv-phase-bar " + (done === items.length && items.length ? "complete" : "")} style={{ left: left + "%", width: width + "%" }} /></div><small>{done}/{items.length}</small></button>;
        })}</div>
        <div className="pv-timeline-footer"><span><i />Phase window</span><span><i />Completed phase</span><span>{inWindow ? "Vertical line · " + fmt(ws.meta.as_of) : currentPct < 0 ? "Project starts " + fmt(project.start) : "Planned window ended " + fmt(project.target)}</span></div>
      </Panel>
    </div>
    <div className="pv-lead-bottom"><span><ShieldCheck size={16} />{project.team_ids.length} teams contributing</span><span>{number(cost.planned_hours)}h planned</span><span>{data.status.completion.complete ? "Project complete" : ws.meta.as_of < project.start ? "Project not started" : "Project in progress"}</span><span>{data.status.counts.cancelled} cancelled deliverable{data.status.counts.cancelled === 1 ? "" : "s"} excluded from progress</span></div>
    <Dialog open={!!detail} onOpenChange={v => !v && setDetail(null)}><DialogContent className="pv-dialog"><DialogHeader><DialogTitle>{detail?.name}</DialogTitle><DialogDescription>{detail && fmt(detail.planned_start) + " – " + fmt(detail.planned_end) + " · " + detail.done + " of " + detail.items.length + " deliverables closed"}</DialogDescription></DialogHeader><div className="pv-phase-details">{detail?.items.map((c: any) => <div key={c.id}><span>{c.name}</span><Pill warning={["at_risk", "blocked"].includes(c.health.level)}>{c.health.level.replaceAll("_", " ")}</Pill></div>)}</div><DialogFooter><Button variant="outline" onClick={() => setDetail(null)}>Close</Button></DialogFooter></DialogContent></Dialog>
  </Shell>;
}

function ProgramManager() {
  const rows = useMembers();
  useMemo(() => { M.hydrate(adapt(workspace(rows))); }, [rows]);
  return <><App key={rows.map((r: any) => r.id).join(",")} /><div className="pv-pm-note"><CircleDot size={12} />Program manager preview · Synthetic data{rows.length > 0 && <span> · {rows.length} new team member{rows.length === 1 ? "" : "s"}</span>}</div></>;
}

const restoreTransport = installPreviewTransport();
const path = location.pathname;
const View = path.includes("leadership") ? Leadership : path.includes("program-manager") ? ProgramManager : Team;
const root = createRoot(document.getElementById("root")!);
root.render(<View />);
if (import.meta.hot) import.meta.hot.dispose(() => { root.unmount(); restoreTransport(); });
