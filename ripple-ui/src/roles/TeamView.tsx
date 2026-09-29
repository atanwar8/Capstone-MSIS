/*
 * TeamView.tsx — the team manager's view: one department, its people, their
 * hours and time off.
 *
 * WHY (product owner, 29 Sep 2026): a team manager signs in and sees only
 * their own department — "Merchandising can see only Merchandising" — with
 * the people under them as cards, their own profile at the top right, and
 * one click from a card to that person's calendar, hours and reporting
 * line. Cards, not rows (dashboard-9's worklog grid turned into card-9
 * cards). Free is green, blocked is red; limited or on at-risk work is amber.
 *
 * The page answers the team manager's questions from the persona file
 * (02_… §4.4): who is free this week, who is away and when, what my team
 * owes and to whom. Numbers follow teamMath.ts (the same rules as the
 * program manager's Workload grid); the week arrows move every figure.
 */
import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Network,
  Search as SearchIcon,
  UserPlus,
  CalendarDays,
  ArrowUpRight,
  Plane,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { Icon, Status } from "../App";
import * as M from "../model";
import { Member, subscribe, teamMembers } from "./api";
import { Session, managerOf } from "./session";
import {
  KIND_TONE,
  Kind,
  SNAPSHOT_WEEK,
  lifetime,
  reportingLine,
  standardWeek,
  weekFacts,
} from "./teamMath";
import MemberProfile, { ProfileTab, ReportingLine } from "./MemberProfile";
import AddMember from "./AddMember";
import { CountUp, Delta, Monogram, Pill, ProfileCard, RoleTopBar, Sparkline, StatStrip } from "./kit";

const FILTERS: [Kind | "all", string][] = [
  ["all", "Everyone"],
  ["free", "Available"],
  ["limited", "Limited"],
  ["full", "Fully booked"],
  ["blocked", "Blocked work"],
  ["away", "Away"],
];

export default function TeamView({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const team: any = M.team(session.teamId!) || M.teams[0],
    me = managerOf(team.id),
    [state, setState] = useState<any>(M.initial),
    [version, setVersion] = useState(0),
    [week, setWeek] = useState(SNAPSHOT_WEEK),
    [filter, setFilter] = useState<Kind | "all">("all"),
    [q, setQ] = useState(""),
    [open, setOpen] = useState<{ id: string; tab: ProfileTab } | null>(null),
    [adding, setAdding] = useState(false),
    [reporting, setReporting] = useState(false);

  // New members and time off (api.ts) and the program manager's changes
  // (ripple.react.v4) both re-render this page, in this tab or another.
  useEffect(() => subscribe(() => setVersion((v) => v + 1)), []);
  useEffect(() => {
    const fn = (e: StorageEvent) => e.key === "ripple.react.v4" && setState(M.initial());
    window.addEventListener("storage", fn);
    return () => window.removeEventListener("storage", fn);
  }, []);

  const members = useMemo(() => teamMembers(team.id), [team.id, version]),
    facts = useMemo(
      () => Object.fromEntries(members.map((m) => [m.id, weekFacts(m, week, state)])),
      [members, week, state],
    ),
    life = useMemo(() => Object.fromEntries(members.map((m) => [m.id, lifetime(m, state)])), [members, state]),
    base = state.projects.find((p: any) => p.isBaseline) || state.projects[0],
    owed = base.data.commitments.filter((c: any) => c.owner_team_id === team.id && c.state !== "CANCELLED");

  // Team totals for this week, and the load of the nine weeks around it for
  // the sparklines.
  const sum = (w: string) => {
    const f = members.map((m) => (w === week ? facts[m.id] : weekFacts(m, w, state)));
    const capacity = f.reduce((s, x) => s + x.capacity, 0),
      assigned = f.reduce((s, x) => s + x.assigned, 0);
    return {
      capacity,
      assigned,
      free: Math.max(0, capacity - assigned),
      away: f.filter((x) => x.kind === "away").length,
      freePeople: f.filter((x) => x.kind === "free").length,
      load: capacity ? assigned / capacity : 0,
    };
  };
  const now = useMemo(() => sum(week), [facts]),
    prev = useMemo(() => sum(M.addDays(week, -7)), [members, week, state]),
    series = useMemo(
      () => Array.from({ length: 9 }, (_, i) => sum(M.addDays(week, (i - 4) * 7))),
      [members, week, state],
    );

  const visible = members.filter(
      (m) =>
        (filter === "all" || facts[m.id].kind === filter) &&
        (m.name + " " + m.title + " " + m.skills.map((s) => s.skill).join(" ")).toLowerCase().includes(q.toLowerCase()),
    ),
    counts = members.reduce<Record<string, number>>((acc, m) => {
      acc[facts[m.id].kind] = (acc[facts[m.id].kind] || 0) + 1;
      return acc;
    }, {}),
    rl = reportingLine(team.id),
    openMember = members.find((m) => m.id === open?.id) || null,
    weekLabel = `${M.fmt(week)} – ${M.fmt(M.addDays(week, 6))}`,
    isNow = week === SNAPSHOT_WEEK;

  const profile = (
    <ProfileCard
      name={session.name}
      title={session.title}
      place={`${team.name}${rl.sharedWith.length ? ` · also ${rl.sharedWith.join(", ")}` : ""}`}
      about={team.purpose}
      tags={[
        "Team manager",
        ...(me?.roles || [])
          .filter((r: any) => r.role === "GATE_APPROVER")
          .map((r: any) => `Signs ${base.data.milestones.find((g: any) => g.id === r.milestone_id)?.label || r.milestone_id}`),
      ]}
      stats={[
        { label: "People", value: members.length },
        { label: "Hours / week", value: Math.round(now.capacity) },
        { label: "Deliverables", value: owed.length },
      ]}
      onReporting={() => setReporting(true)}
      onSignOut={onSignOut}
    />
  );

  return (
    <div className="rv-page">
      <RoleTopBar crumbs={["Team workspace", team.name]} me={session} profile={profile} />
      <main className="rv-main">
        <section className="rv-hero">
          <div className="rv-hero-copy">
            <div className="rv-eyebrow">
              <Icon name={team.icon} size={13} />
              YOUR DEPARTMENT
            </div>
            <h1>{team.name}</h1>
            <p>{team.purpose}</p>
            <div className="rv-hero-meta">
              <span>
                <Monogram name={session.name} size={22} />
                Managed by {session.name}
              </span>
              <span>{members.length} people</span>
              {rl.sharedWith.length > 0 && <span>Shares a manager with {rl.sharedWith.join(", ")}</span>}
            </div>
          </div>
          <div className="rv-hero-actions">
            <div className="rv-weeknav" aria-label="Week">
              <button className="rv-icon-btn" aria-label="Previous week" onClick={() => setWeek(M.addDays(week, -7))}>
                <ChevronLeft size={16} />
              </button>
              <span>
                <small>{isNow ? "This week" : week < SNAPSHOT_WEEK ? "Past week" : "Upcoming week"}</small>
                <strong>{weekLabel}</strong>
              </span>
              <button className="rv-icon-btn" aria-label="Next week" onClick={() => setWeek(M.addDays(week, 7))}>
                <ChevronRight size={16} />
              </button>
              {!isNow && (
                <button className="rv-btn ghost sm" onClick={() => setWeek(SNAPSHOT_WEEK)}>
                  Today
                </button>
              )}
            </div>
            <button className="rv-btn primary" onClick={() => setAdding(true)}>
              <UserPlus size={16} />
              Add member
            </button>
          </div>
        </section>

        <section className="rv-kpis" aria-label="This week at a glance">
          <Kpi
            label="Hours available"
            value={now.capacity}
            unit="h"
            delta={Math.round(now.capacity - prev.capacity)}
            deltaGood={now.capacity >= prev.capacity}
            points={series.map((s) => s.capacity)}
            tone="#ededed"
            foot={`${members.length} people, after time off`}
          />
          <Kpi
            label="Hours assigned"
            value={now.assigned}
            unit="h"
            delta={Math.round(now.load * 100) + "% load"}
            deltaGood={now.load <= 0.9 ? null : false}
            points={series.map((s) => s.load * 100)}
            tone="#b9b9b9"
            foot="Deliverables and project plans"
          />
          <Kpi
            label="Free to staff"
            value={now.free}
            unit="h"
            delta={`${now.freePeople} available`}
            deltaGood={now.freePeople > 0}
            points={series.map((s) => s.free)}
            tone="#4fcb96"
            foot="Capacity minus assigned"
          />
          <Kpi
            label="Away this week"
            value={now.away}
            unit={now.away === 1 ? " person" : " people"}
            delta={now.away ? "PTO / leave" : "Everyone in"}
            deltaGood={now.away ? false : true}
            points={series.map((s) => s.away)}
            tone="#fa4758"
            foot="Away for most of the working week"
          />
        </section>

        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <div className="rv-eyebrow">PEOPLE · {weekLabel.toUpperCase()}</div>
              <h2>Your team</h2>
              <p>Open a card for their calendar, hours and reporting line.</p>
            </div>
            <div className="rv-section-actions">
              <span className="rv-search">
                <SearchIcon size={14} />
                <input placeholder="Search people or skills" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people or skills" />
              </span>
            </div>
          </div>
          <div className="rv-filters" role="group" aria-label="Filter by availability">
            {FILTERS.map(([k, label]) => (
              <button
                key={k}
                className={"rv-filter " + (k === "all" ? "" : "is-" + KIND_TONE[k as Kind]) + (filter === k ? " on" : "")}
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
              >
                {k !== "all" && <i />}
                {label}
                <small>{k === "all" ? members.length : counts[k] || 0}</small>
              </button>
            ))}
          </div>
          <div className="rv-member-grid">
            {visible.map((m, i) => (
              <MemberCard
                key={m.id}
                m={m}
                f={facts[m.id]}
                life={life[m.id]}
                index={i}
                onOpen={(tab) => setOpen({ id: m.id, tab })}
              />
            ))}
            <button className="rv-member-add" onClick={() => setAdding(true)}>
              <span>
                <UserPlus size={20} />
              </span>
              <strong>Add a team member</strong>
              <small>Name, hours, skills and planned time off. Saved to the team straight away.</small>
            </button>
          </div>
          {!visible.length && <div className="rv-none">No one matches this filter this week.</div>}
        </section>

        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <div className="rv-eyebrow">WHAT {team.name.toUpperCase()} OWES</div>
              <h2>Team deliverables</h2>
              <p>Commitments this team owns in the launch, with who is on them this week.</p>
            </div>
          </div>
          <div className="rv-owed">
            {owed.length ? (
              owed.map((c: any) => {
                const st = M.status(c, base.data),
                  on = members.filter((m) => facts[m.id].work.some((w) => w.commitmentId === c.id));
                return (
                  <article key={c.id} className={"rv-owed-card " + st.level}>
                    <div className="rv-owed-top">
                      <small>{c.label}</small>
                      <Status value={st.level} />
                    </div>
                    <strong>{c.name}</strong>
                    <div className="rv-loadbar">
                      <i className="neutral" style={{ width: `${M.pct(c)}%` }} />
                    </div>
                    <div className="rv-owed-meta">
                      <span>
                        {M.pct(c)}% · due {M.fmt(c.latest_update?.forecast || c.planned_end)}
                      </span>
                      <span className="rv-avatars">
                        {on.map((m) => (
                          <span key={m.id} title={m.name}>
                            <Monogram name={m.name} size={22} />
                          </span>
                        ))}
                        {!on.length && <em>No one this week</em>}
                      </span>
                    </div>
                    {c.consumers?.length > 0 && (
                      <small className="rv-muted">For {c.consumers.map((x: any) => x.team_name.split(" ")[0]).join(", ")}</small>
                    )}
                  </article>
                );
              })
            ) : (
              <div className="rv-none">This team owns no deliverables in the launch.</div>
            )}
          </div>
        </section>
        <footer className="rv-foot">
          <span>
            <Icon name="Waves" size={14} /> Ripple · team workspace
          </span>
          <span>Synthetic demo data · snapshot {M.fmt(M.SNAPSHOT)}, 2027 · changes saved in this browser</span>
        </footer>
      </main>

      <MemberProfile
        member={openMember}
        team={team}
        members={members}
        week={week}
        state={state}
        tab={open?.tab || "overview"}
        setTab={(tab) => open && setOpen({ ...open, tab })}
        onClose={() => setOpen(null)}
        byUserId={session.userId}
        onOpenMember={(id) => setOpen({ id, tab: "overview" })}
      />
      <AddMember
        open={adding}
        onClose={() => setAdding(false)}
        team={team}
        manager={{ name: session.name, title: session.title }}
        byUserId={session.userId}
        onOpenMember={(id) => setOpen({ id, tab: "overview" })}
      />
      <Dialog open={reporting} onOpenChange={setReporting}>
        <DialogContent className="rv-dialog rv-org-dialog">
          <DialogTitle className="rv-dialog-title">Reporting structure</DialogTitle>
          <DialogDescription className="rv-dialog-sub">
            {session.name} and the people around {team.name}.
          </DialogDescription>
          <ReportingLine
            teamId={team.id}
            focus={me ? { id: me.id, name: me.name, title: me.title } : null}
            members={members}
            onOpenMember={(id) => {
              setReporting(false);
              setOpen({ id, tab: "overview" });
            }}
          />
        </DialogContent>
      </Dialog>
      <Toaster theme="dark" position="bottom-right" richColors closeButton />
    </div>
  );
}

function Kpi({
  label,
  value,
  unit,
  delta,
  deltaGood,
  points,
  tone,
  foot,
}: {
  label: string;
  value: number;
  unit: string;
  delta: React.ReactNode;
  deltaGood: boolean | null;
  points: number[];
  tone: string;
  foot: string;
}) {
  return (
    <article className="rv-kpi">
      <div className="rv-kpi-top">
        <span>{label}</span>
        <Delta good={deltaGood}>{typeof delta === "number" ? (delta > 0 ? `+${delta}h` : `${delta}h`) : delta}</Delta>
      </div>
      <Sparkline points={points} tone={tone} marker={4} />
      <strong className="rv-kpi-value">
        <CountUp value={value} />
        <small>{unit}</small>
      </strong>
      <small className="rv-kpi-foot">{foot}</small>
    </article>
  );
}

/*
 * A person's card (card-9): identity and the week's word at the top, the
 * week as five small day bars, skills, a framed stat strip, the two facts a
 * manager asks first (assigned now? on risky work?), and two actions.
 */
function MemberCard({ m, f, life, index, onOpen }: { m: Member; f: ReturnType<typeof weekFacts>; life: any; index: number; onOpen: (t: ProfileTab) => void }) {
  const tone = KIND_TONE[f.kind],
    std = standardWeek(m),
    risky = f.work.find((w) => w.level === "blocked") || f.work.find((w) => w.level === "at_risk");
  return (
    <article
      className={"rv-member is-" + tone + " kind-" + f.kind}
      style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
    >
      <header>
        <button className="rv-member-id" onClick={() => onOpen("overview")}>
          <Monogram name={m.name} size={46} />
          <span>
            <strong>{m.name}</strong>
            <span>{m.title}</span>
            <small>
              {m.seniority ? m.seniority[0] + m.seniority.slice(1).toLowerCase() : ""} · {std.weekly}h / week
              {m.isNew ? " · new" : ""}
            </small>
          </span>
        </button>
        <Pill tone={tone} glow={f.kind !== "limited"}>
          {f.word}
        </Pill>
      </header>
      <p className="rv-member-why">{f.why}</p>
      <div className="rv-daystrip" aria-label="This week, day by day">
        {f.days
          .filter((d) => d.work)
          .map((d) => {
            const away = d.away && d.away.fraction === 0,
              pct = d.capacity ? Math.min(1, d.assigned / d.capacity) : 0,
              cls = away ? "pto" : d.rows.some((r) => r.level === "blocked") ? "blocked" : pct >= 0.999 ? "is-full" : pct > 0 ? "part" : "free";
            return (
              <span key={d.date} className={cls} title={`${M.fmt(d.date)}: ${away ? M.AVAILABILITY_WORDS[d.away!.reason] : `${Math.round(d.assigned)}h of ${Math.round(d.capacity)}h`}`}>
                <b>
                  <i style={{ height: away ? "100%" : `${Math.max(14, pct * 100)}%` }} />
                </b>
                <small>{new Date(d.date + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" })}</small>
              </span>
            );
          })}
      </div>
      <div className="rv-tags">
        {m.skills.slice(0, 3).map((s) => (
          <span key={s.skill}>{s.skill}</span>
        ))}
        {m.skills.length > 3 && <span>+{m.skills.length - 3}</span>}
      </div>
      <StatStrip
        items={[
          { label: "Free this week", value: `${Math.round(f.free)}h`, hint: `${Math.round(f.capacity)}h available, ${Math.round(f.assigned)}h assigned` },
          { label: "Deliverables", value: life.deliverables, hint: "Worked on across the launch" },
          { label: "Projects", value: life.projects },
        ]}
      />
      <ul className="rv-facts">
        <li className={f.work.length ? "yes" : "no"}>
          <span>Assigned now</span>
          <strong>
            {f.work.length
              ? f.work
                  .slice(0, 2)
                  .map((w) => w.label)
                  .join(", ") + (f.work.length > 2 ? ` +${f.work.length - 2}` : "")
              : "No"}
          </strong>
        </li>
        <li className={risky ? (risky.level === "blocked" ? "is-red" : "is-amber") : "no"}>
          <span>Risky work</span>
          <strong>{risky ? `${risky.label} · ${risky.level === "blocked" ? "blocked" : "at risk"}` : "None"}</strong>
        </li>
        {f.awayDays > 0 && (
          <li className="is-red">
            <span>
              <Plane size={12} /> Away
            </span>
            <strong>
              {f.awayDays} day{f.awayDays === 1 ? "" : "s"} · {M.AVAILABILITY_WORDS[f.awayReason] || "time off"}
            </strong>
          </li>
        )}
      </ul>
      <footer>
        <button className="rv-btn ghost" onClick={() => onOpen("calendar")}>
          <CalendarDays size={15} />
          Calendar
        </button>
        <button className="rv-btn primary" onClick={() => onOpen("overview")}>
          Profile
          <ArrowUpRight size={15} />
        </button>
      </footer>
    </article>
  );
}
