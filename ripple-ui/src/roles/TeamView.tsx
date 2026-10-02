/*
 * TeamView.tsx — the team manager's dashboard: one department, its people,
 * their hours and time off, and what the team owes the launch.
 *
 * WHY (product owner, 29 Sep 2026): a team manager signs in and sees only
 * their own department, and the page answers, in order: what needs me now,
 * who is free this week, and which deliverables the program manager is
 * counting on us for, by when. The sponsors' words shape it: the only
 * driver for the hours is "for the manager to know who's available" (18
 * Sep, 37:09); a person is assigned, unassigned or away (34:39); managers
 * should not be made to enter much (25 Sep, 05:18).
 *
 * LAYOUT: a dashboard row of four tiles (two graphs: hours by week and free
 * hours; two lists: due next and needs you), the people as cards, and the
 * team's deliverables on a small schedule against today and the target.
 *
 * DATA: everything is read from the state the program manager's workspace
 * writes (store.ts), so a deliverable the program manager proposes is here
 * at once under "Needs you", and time off saved here reaches the program
 * manager's Inbox and person sheet. Hours follow teamMath.ts.
 */
import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  PanelRightOpen,
  Plane,
  Search as SearchIcon,
  UserPlus,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { Icon } from "../App";
import * as M from "../model";
import { currentProject, phaseShort } from "./api";
import { Session, managerOf } from "./session";
import { Answer, LIFECYCLE_WORD, respond, setLifecycle, useSharedState } from "./store";
import { AnswerNote } from "../Notifications";
import { KIND_TONE, KIND_WORD, Kind, SNAPSHOT_WEEK, lifetime, reportingLine, teamMembers, weekFacts } from "./teamMath";
import MemberProfile, { ProfileTab, ReportingLine } from "./MemberProfile";
import AddMember from "./AddMember";
import { CountUp, Delta, Monogram, Pill, ProfileCard, RoleTopBar, Segmented, Sparkline, StatStrip } from "./kit";
import { STATUS_WORD, progressWord } from "./DeliveryBoard";
import TimelineBoard from "../TimelineBoard";
import { CommitmentPanel } from "../Panels";

// h56: the sponsors' three words, and the over-capacity flag as its own chip.
type Filter = Kind | "all" | "over";
const FILTERS: [Filter, string][] = [
  ["all", "Everyone"],
  ["assigned", "Assigned"],
  ["unassigned", "Unassigned"],
  ["away", "Away"],
  ["over", "Over capacity"],
];
const dueWord = (d: string) => {
  const n = M.days(M.SNAPSHOT, d);
  return n === 0 ? "today" : n > 0 ? `in ${n} d` : `${-n} d late`;
};

/*
 * h60 (round 9): what a deliverable waits on, and whether that has slipped,
 * in one line under it in "Due next" (P2's second question, 02 §4.4: "what am
 * I owed, and has it slipped?"). Read from the project's dependencies
 * (p.data.dependencies, successor = this deliverable) and each upstream
 * deliverable's latest forecast against its planned end, counted as the
 * board counts lateness (DeliveryBoard.tsx: M.days(planned_end, forecast)).
 * A late one reads "12 d late" (its forecast date is on the board and in its
 * sheet), so the line fits the tile. Only open upstream work is waited on
 * (M.done: delivered or closed); when the upstream work is all done the line
 * says so. With several open, the one forecast to finish last is named, since
 * it is the one that holds this up.
 */
function upstreamLine(c: any, data: any) {
  const ups = data.dependencies
      .filter((d: any) => d.successor === c.id)
      .map((d: any) => data.commitments.find((x: any) => x.id === d.predecessor))
      .filter(Boolean),
    open = ups.filter((u: any) => !M.done(u)),
    fc = (u: any) => u.latest_update?.forecast || u.planned_end;
  if (!ups.length) return "waits on nothing";
  if (!open.length) return `${ups.map((u: any) => u.label).join(", ")} ${ups.length === 1 ? LIFECYCLE_WORD[ups[0].state].toLowerCase() : "done"} · nothing to wait for`;
  const last = [...open].sort((a: any, b: any) => fc(b).localeCompare(fc(a)))[0],
    late = M.days(last.planned_end, fc(last));
  return (
    `waits on ${last.label} · ${M.team(last.owner_team_id)?.name} · ` +
    (late > 0 ? `${late} d late` : `due ${M.fmt(fc(last))}`) +
    (open.length > 1 ? ` · +${open.length - 1} more` : "")
  );
}

/*
 * h61 (round 9): the functional teams this person manages. The fourteen teams
 * include split pairs that share one manager (Search and Merchandising,
 * Experience and Platform, Q&A and Release, Security and Compliance), each
 * pair under one TEAM_MANAGER role assignment (session.ts managerOf), so such
 * a manager runs both and may see and edit both (D06; "anyone views
 * everything", 18 Sep).
 */
const teamsManagedBy = (userId: string) => M.teams.filter((t: any) => managerOf(t.id)?.id === userId);
// The team in the address, "#/team/<team id>", when it is one of theirs.
const teamInHash = (mine: any[]) => {
  const id = decodeURIComponent(window.location.hash.split("/")[2] || "");
  return mine.some((t: any) => t.id === id) ? id : null;
};

export default function TeamView({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const [state, update] = useSharedState(session.name);
  // h61: the department chosen at sign-in is the default; the address keeps a switch.
  const myTeams = teamsManagedBy(session.userId),
    [teamId, setTeamId] = useState<string>(() => teamInHash(myTeams) || session.teamId!);
  const team: any = M.team(teamId) || M.teams[0],
    me = M.personaFor(session.userId),
    actor = { id: session.userId, name: session.name },
    [week, setWeek] = useState(SNAPSHOT_WEEK),
    [filter, setFilter] = useState<Filter>("all"),
    [q, setQ] = useState(""),
    [open, setOpen] = useState<{ id: string; tab: ProfileTab } | null>(null),
    [adding, setAdding] = useState(false),
    [reporting, setReporting] = useState(false),
    [deliverable, setDeliverable] = useState<string | null>(null),
    // h58: the optional note typed under a notification, by notification id (Q10).
    [noteText, setNoteText] = useState<Record<string, string>>({}),
    // h59: the deliverable whose check-in sheet is open (Panels.tsx CommitmentPanel).
    [checkin, setCheckin] = useState<string | null>(null);

  const p = currentProject(state),
    members = teamMembers(team.id),
    facts = useMemo(() => Object.fromEntries(members.map((m) => [m.id, weekFacts(m, week, state)])), [members, week, state]),
    life = useMemo(() => Object.fromEntries(members.map((m) => [m.id, lifetime(m, state)])), [members, state]),
    owed = p.data.commitments.filter((c: any) => c.owner_team_id === team.id && c.state !== "CANCELLED"),
    open_ = owed.filter((c: any) => !M.done(c));

  // Nine weeks around the one in view, for the two graphs.
  const series = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const w = M.addDays(week, (i - 4) * 7),
          f = members.map((m) => (w === week ? facts[m.id] : weekFacts(m, w, state))),
          capacity = f.reduce((s, x) => s + x.capacity, 0),
          assigned = f.reduce((s, x) => s + x.assigned, 0);
        return { week: w, capacity, assigned, free: Math.max(0, capacity - assigned) };
      }),
    [members, week, state, facts],
  );
  const now = series[4],
    prev = series[3];

  // What needs this manager: proposals to accept, notifications addressed
  // to the team and not yet answered, and people over capacity this week.
  const acks = state.acks || {},
    feed = useMemo(() => M.notificationFeed(p.data, state, p.id), [p, state]),
    proposals = owed.filter((c: any) => c.state === "PROPOSED"),
    // Addressed to this team, not yet answered, not raised by this manager,
    // and not already listed as a proposal to accept. Connected, the feed is
    // what the service routed to this manager (D12), each with its own answer.
    notes = feed.filter(
      (n: any) =>
        (M.LIVE ? n.source === "server" && !n.ack : n.source === "app") &&
        n.teamIds.includes(team.id) &&
        !acks[n.id] &&
        n.byName !== session.name &&
        !proposals.some((c: any) => c.id === n.commitId),
    ),
    over = members.filter((m) => facts[m.id].over),
    needs = [
      ...proposals.map((c: any) => ({ key: "p" + c.id, kind: "accept", c })),
      ...over.map((m) => ({ key: "o" + m.id, kind: "over", m })),
      ...notes.map((n: any) => ({ key: n.id, kind: "note", n })),
    ],
    dueNext = open_
      .filter((c: any) => c.state !== "PROPOSED")
      .sort((a: any, b: any) => (a.latest_update?.forecast || a.planned_end).localeCompare(b.latest_update?.forecast || b.planned_end))
      .slice(0, 4);

  const visible = members.filter(
      (m) =>
        (filter === "all" || (filter === "over" ? facts[m.id].over : facts[m.id].kind === filter)) &&
        (m.name + " " + m.title).toLowerCase().includes(q.toLowerCase()),
    ),
    counts = members.reduce<Record<string, number>>((acc, m) => {
      acc[facts[m.id].kind] = (acc[facts[m.id].kind] || 0) + 1;
      if (facts[m.id].over) acc.over = (acc.over || 0) + 1;
      return acc;
    }, {}),
    rl = reportingLine(team.id),
    openMember = members.find((m) => m.id === open?.id) || null,
    isNow = week === SNAPSHOT_WEEK,
    weekLabel = `${M.fmt(week)} – ${M.fmt(M.addDays(week, 6))}`,
    // h58: the note typed in the row, if any, travels with whichever answer is clicked.
    answer = (n: any, a: Answer) => respond(update, n, actor, a, (noteText[n.id] || "").trim() || null),
    // h61: show the other team's page; the week in view stays, the filters start over.
    switchTeam = (id: string) => {
      setTeamId(id);
      setFilter("all");
      setQ("");
      window.history.replaceState(null, "", "#/team/" + encodeURIComponent(id));
    };

  const profile = (
    <ProfileCard
      name={session.name}
      title={session.title}
      place={`${team.name}${rl.sharedWith.length ? ` · ${rl.sharedWith.join(", ")}` : ""}`}
      tags={["Team manager"]}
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
      <RoleTopBar crumbs={["Team", team.name]} me={session} profile={profile} />
      <main className="rv-main">
        <header className="rv-pagehead">
          <div>
            <div className="rv-eyebrow">
              <Icon name={team.icon} size={13} />
              {p.name}
            </div>
            <h1>{team.name}</h1>
            <p>
              {members.length} people · {open_.length} open deliverables · managed by {session.name}
            </p>
          </div>
          <div className="rv-pagehead-actions">
            {/*
              h61 (round 9): a manager of two teams switches between them here,
              with the control Aryan's pages already use for one choice out of
              a few (kit.tsx Segmented, as the leadership page's Breakdown);
              people, tiles, Due next and the timeline follow the team chosen.
              Shown only to a manager of more than one team.
            */}
            {myTeams.length > 1 && (
              <Segmented label="Team" value={team.id} onChange={switchTeam} options={myTeams.map((t: any) => [t.id, t.name] as [string, string])} />
            )}
            <div className="rv-weeknav" aria-label="Week">
              <button className="rv-icon-btn" aria-label="Previous week" onClick={() => setWeek(M.addDays(week, -7))}>
                <ChevronLeft size={16} />
              </button>
              <span>
                <small>{isNow ? "This week" : week < SNAPSHOT_WEEK ? "Past week" : "Coming week"}</small>
                <strong>{weekLabel}</strong>
              </span>
              <button className="rv-icon-btn" aria-label="Next week" onClick={() => setWeek(M.addDays(week, 7))}>
                <ChevronRight size={16} />
              </button>
            </div>
            {!isNow && (
              <button className="rv-btn ghost sm" onClick={() => setWeek(SNAPSHOT_WEEK)}>
                Today
              </button>
            )}
            <button className="rv-btn primary" onClick={() => setAdding(true)}>
              <UserPlus size={16} />
              Add person
            </button>
          </div>
        </header>

        <section className="td-grid" aria-label="This week">
          <article className="rv-tile">
            {/*
              h57 (round 8): the team's hours in the words the program
              manager's Workload grid uses for a person (M.personState:
              "Assigned · 20h of 40h"; "· over capacity" when it is), over the
              same service figures the team sheet reads (M.capacity), instead
              of "25% load". The amber flag appears only when the team is over
              (D02: flagged, never refused; exactly full is not over).
            */}
            <header>
              <span>Hours assigned</span>
              {now.assigned > now.capacity + 0.01 && <Pill tone="amber">over capacity</Pill>}
            </header>
            <strong className="rv-tile-value">
              <CountUp value={now.assigned} format={(n) => `${Math.round(n)}h`} />
              <small> of {Math.round(now.capacity)}h</small>
            </strong>
            <WeekBars series={series} onPick={setWeek} />
          </article>
          <article className="rv-tile">
            <header>
              <span>Free to staff</span>
              <Delta good={now.free >= prev.free ? true : null}>
                {now.free - prev.free >= 0 ? "+" : ""}
                {Math.round(now.free - prev.free)} h vs last week
              </Delta>
            </header>
            <strong className="rv-tile-value">
              <CountUp value={now.free} />
              <small> h</small>
            </strong>
            <Sparkline points={series.map((s) => s.free)} tone="#4fcb96" marker={4} height={56} />
            <small className="rv-tile-foot">
              {members.filter((m) => facts[m.id].kind === "unassigned").map((m) => m.name.split(" ")[0]).join(", ") || "No one"} unassigned
            </small>
          </article>
          <article className="rv-tile list">
            <header>
              <span>Due next</span>
              <small>{open_.length} open</small>
            </header>
            {dueNext.length ? (
              <ul className="rv-mini">
                {dueNext.map((c: any) => {
                  const st = M.status(c, p.data),
                    fc = c.latest_update?.forecast || c.planned_end;
                  return (
                    <li key={c.id}>
                      <button onClick={() => setDeliverable(c.id)}>
                        <i className={"kb-dot " + st.level} />
                        <span>
                          <strong>{c.name}</strong>
                          <small>
                            {c.label} · {phaseShort(p.data.phases.find((x: any) => x.id === c.phase_id))}
                          </small>
                          {/* h60: what it waits on, and whether that has slipped. */}
                          <small className="reason">{upstreamLine(c, p.data)}</small>
                        </span>
                        <em className={fc < M.SNAPSHOT || fc > c.planned_end ? "late" : ""}>{dueWord(fc)}</em>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rv-empty">Nothing due. Every deliverable is done.</p>
            )}
          </article>
          <article className={"rv-tile list" + (needs.length ? " attn" : "")}>
            <header>
              <span>Needs you</span>
              {needs.length > 0 && <span className="rv-count">{needs.length}</span>}
            </header>
            {needs.length ? (
              <ul className="rv-mini">
                {needs.slice(0, 4).map((x: any) =>
                  x.kind === "accept" ? (
                    <li key={x.key}>
                      <div className="rv-mini-row">
                        <span>
                          <strong>Accept {x.c.label}</strong>
                          <small>{x.c.name}</small>
                        </span>
                        <button className="rv-btn primary sm" onClick={() => setLifecycle(update, p.id, x.c, "ACCEPTED", actor, "accepted")}>
                          Accept
                        </button>
                      </div>
                    </li>
                  ) : x.kind === "over" ? (
                    <li key={x.key}>
                      <div className="rv-mini-row">
                        <span>
                          <strong>{x.m.name} is over capacity</strong>
                          <small>
                            {Math.round(facts[x.m.id].assigned)} of {Math.round(facts[x.m.id].capacity)} h this week
                          </small>
                        </span>
                        <button className="rv-btn sm" onClick={() => setOpen({ id: x.m.id, tab: "calendar" })}>
                          Open
                        </button>
                      </div>
                    </li>
                  ) : (
                    <li key={x.key}>
                      {/*
                        h58 (round 9): both answers the program manager's Inbox
                        offers (F4; Notifications.tsx), so the manager can say
                        "this is wrong" where the notice reaches them: the tick
                        acknowledges, "Dispute" disputes, and "Add a note" opens
                        the Inbox's one-line note (Q10), kept with the answer
                        and sent to the program manager with a dispute. An
                        answered notice leaves the tile; the Inbox keeps it.
                      */}
                      <div className="rv-mini-row">
                        <span>
                          <strong title={x.n.title}>{x.n.title}</strong>
                          <small>{x.n.detail || x.n.byName}</small>
                        </span>
                        <span className="rv-mini-actions">
                          <button className="rv-btn sm" onClick={() => answer(x.n, "ACKNOWLEDGED")} aria-label={`Acknowledge ${x.n.title}`} title="Acknowledge">
                            <Check size={14} />
                          </button>
                          <button className="rv-btn sm" onClick={() => answer(x.n, "DISPUTED")}>
                            Dispute
                          </button>
                        </span>
                      </div>
                      <AnswerNote
                        value={noteText[x.n.id]}
                        onChange={(v: string) => setNoteText({ ...noteText, [x.n.id]: v })}
                        label="Add a note"
                        placeholder="Optional; kept with your answer, and sent to the program manager if you dispute"
                      />
                    </li>
                  ),
                )}
              </ul>
            ) : (
              <p className="rv-empty">You're all caught up.</p>
            )}
          </article>
        </section>

        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <h2>People</h2>
              <p>{weekLabel}</p>
            </div>
            <div className="rv-section-actions">
              <span className="rv-search">
                <SearchIcon size={14} />
                <input placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" />
              </span>
            </div>
          </div>
          <div className="rv-filters" role="group" aria-label="Filter by availability">
            {FILTERS.filter(([k]) => k === "all" || counts[k]).map(([k, label]) => (
              <button
                key={k}
                className={"rv-filter " + (k === "all" ? "" : "is-" + (k === "over" ? "amber" : KIND_TONE[k as Kind])) + (filter === k ? " on" : "")}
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
              <MemberCard key={m.id} m={m} f={facts[m.id]} life={life[m.id]} index={i} onOpen={(tab) => setOpen({ id: m.id, tab })} />
            ))}
            <button className="rv-member-add" onClick={() => setAdding(true)}>
              <UserPlus size={20} />
              <strong>Add person</strong>
            </button>
          </div>
        </section>

        {/*
          The program manager's own timeline (TimelineBoard.tsx), read-only:
          a team manager works to the dates the program manager sets, so
          phase windows cannot be moved here. It opens on the phase of the
          team's next deliverable, whose lanes show each team's part.
        */}
        <section className="rv-section">
          <div className="rv-section-head">
            <div>
              <h2>Timeline</h2>
              <p>The launch plan. Click a phase to see each team's deliverables in it.</p>
            </div>
          </div>
          <div className="ld-card ld-timeline">
            <TimelineBoard
              key={p.id}
              p={p}
              state={state}
              update={() => {}}
              open={setDeliverable}
              readOnly
              compact
              initialZoom={0.75}
              initialPhase={(dueNext[0] || open_[0])?.phase_id}
            />
          </div>
        </section>
        <footer className="rv-foot">
          <span>Ripple · synthetic demo data · snapshot {M.fmt(M.SNAPSHOT)}, {M.SNAPSHOT.slice(0, 4)}</span>
          <span>{M.LIVE ? "Saved to the Ripple service" : "Saved in this browser"}</span>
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
        update={update}
        actor={actor}
        onOpenMember={(id) => setOpen({ id, tab: "overview" })}
      />
      <AddMember
        open={adding}
        onClose={() => setAdding(false)}
        team={team}
        manager={{ name: session.name, title: session.title }}
        update={update}
        actor={actor}
        onOpenMember={(id) => setOpen({ id, tab: "overview" })}
      />
      <DeliverableDialog
        c={p.data.commitments.find((c: any) => c.id === deliverable) || null}
        p={p}
        me={me}
        actor={actor}
        update={update}
        members={members}
        facts={facts}
        onClose={() => setDeliverable(null)}
        onCheckin={(id: string) => {
          setDeliverable(null);
          setCheckin(id);
        }}
      />
      {/*
        h59 (round 9): the workspace's own deliverable sheet, the one the
        program manager's Deliverables table and the leadership page open:
        N of M, forecast, reason (with the resource change), team update and
        acceptance criteria, saved as one check-in (F2). Connected it posts to
        /deliverables/{id}/checkins and the service applies the stage rules
        (D09: forward only; Delivered needs the work complete and every
        criterion met; the first check-in on accepted work starts it,
        V-CMT-13); the tiles above reload from the service's answer. Offline
        it writes the shared state the program manager's view reads.
      */}
      <CommitmentPanel id={checkin} onClose={() => setCheckin(null)} p={p} me={me} update={update} />
      <Dialog open={reporting} onOpenChange={setReporting}>
        <DialogContent className="rv-dialog rv-org-dialog">
          <DialogTitle className="rv-dialog-title">Reporting structure</DialogTitle>
          <DialogDescription className="rv-dialog-sub">{team.name}</DialogDescription>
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
      <Toaster theme="dark" position="bottom-right" closeButton />
    </div>
  );
}

/* Hours by week: capacity as the track, assigned as the fill. */
function WeekBars({ series, onPick }: { series: { week: string; capacity: number; assigned: number }[]; onPick: (w: string) => void }) {
  const max = Math.max(1, ...series.map((s) => Math.max(s.capacity, s.assigned)));
  return (
    <div className="rv-weekbars" role="list" aria-label="Hours by week">
      {series.map((s, i) => (
        <button
          key={s.week}
          role="listitem"
          className={"rv-weekbar" + (i === 4 ? " on" : "") + (s.assigned > s.capacity + 0.01 ? " over" : "")}
          onClick={() => onPick(s.week)}
          title={`Week of ${M.fmt(s.week)}: ${Math.round(s.assigned)} of ${Math.round(s.capacity)} h`}
        >
          <span className="track" style={{ height: `${(s.capacity / max) * 100}%` }}>
            <i style={{ height: `${s.capacity ? Math.min(100, (s.assigned / s.capacity) * 100) : 0}%` }} />
          </span>
          <small>{new Date(s.week + "T12:00:00Z").toLocaleDateString("en-US", { month: "numeric", day: "numeric", timeZone: "UTC" })}</small>
        </button>
      ))}
    </div>
  );
}

/*
 * A person as a card (card-9): who they are, this week's state, the week
 * day by day, three numbers, what they are on, and two actions.
 */
function MemberCard({ m, f, life, index, onOpen }: { m: any; f: ReturnType<typeof weekFacts>; life: any; index: number; onOpen: (t: ProfileTab) => void }) {
  // The word's tone (grey, or amber when away); over capacity is flagged on the
  // hours line, as the Workload grid does ("20h of 40h · over capacity").
  const tone = KIND_TONE[f.kind];
  return (
    <article className={"rv-member is-" + tone} style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}>
      <header>
        <button className="rv-member-id" onClick={() => onOpen("overview")}>
          <Monogram name={m.name} size={42} />
          <span>
            <strong>{m.name}</strong>
            {/*
              h77 (round 10): the title alone, as the workspace's Person rows
              show a person, on up to two lines; "title · level" was cut at
              122 px on every card ("Search Engineer · …"). The level is in
              the profile's header.
            */}
            <small title={m.title}>{m.title}</small>
          </span>
        </button>
        <Pill tone={tone} glow={f.kind === "away"}>
          {f.word}
        </Pill>
      </header>
      <div className="rv-hours">
        <span>
          <strong>{Math.round(f.assigned)}</strong> of {Math.round(f.capacity)} h
          {f.over && <em className="rv-over"> · over capacity</em>}
        </span>
        <div className="rv-loadbar">
          <i className={f.over ? "is-amber" : ""} style={{ width: `${Math.min(100, f.capacity ? (f.assigned / f.capacity) * 100 : 0)}%` }} />
        </div>
      </div>
      <div className="rv-daystrip" aria-label="This week, day by day">
        {f.days
          .filter((d) => d.work || d.holiday)
          .map((d) => {
            const away = d.away && d.away.fraction === 0,
              pct = d.capacity ? Math.min(1, d.assigned / d.capacity) : 0,
              cls = d.holiday ? "hol" : away ? "pto" : d.assigned > d.capacity + 0.01 ? "over" : pct > 0 ? "is-full" : "";
            return (
              <span
                key={d.date}
                className={cls}
                title={`${M.fmt(d.date)}: ${d.holiday || (away ? M.AVAILABILITY_WORDS[d.away!.reason] : `${Math.round(d.assigned)} of ${Math.round(d.capacity)} h`)}`}
              >
                <b>
                  <i style={{ height: away || d.holiday ? "100%" : `${Math.max(14, pct * 100)}%` }} />
                </b>
                <small>{new Date(d.date + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" })}</small>
              </span>
            );
          })}
      </div>
      <StatStrip
        items={[
          { label: "Free", value: `${Math.round(f.free)} h` },
          { label: "Deliverables", value: life.deliverables, hint: "Worked on in the launch" },
          { label: "Projects", value: life.projects },
        ]}
      />
      <ul className="rv-facts">
        <li className={f.work.length ? "yes" : "no"}>
          <span>On</span>
          <strong>{f.work.length ? f.work.slice(0, 3).map((w) => w.label).join(", ") + (f.work.length > 3 ? ` +${f.work.length - 3}` : "") : "Nothing this week"}</strong>
        </li>
        {f.risky && (
          <li className={f.risky.level === "blocked" ? "is-red" : "is-amber"}>
            <span>Risk</span>
            <strong>
              {f.risky.label} {f.risky.level === "blocked" ? "blocked" : "at risk"}
            </strong>
          </li>
        )}
        {f.awayDays > 0 && f.kind !== "away" && (
          <li className="is-red">
            <span>
              <Plane size={12} /> Away
            </span>
            <strong>
              {f.awayDays} day{f.awayDays === 1 ? "" : "s"}
            </strong>
          </li>
        )}
      </ul>
      <footer>
        <button className="rv-btn ghost" onClick={() => onOpen("calendar")}>
          <CalendarDays size={15} />
          Calendar
        </button>
        <button className="rv-btn" onClick={() => onOpen("overview")}>
          Profile
          <ArrowUpRight size={15} />
        </button>
      </footer>
    </article>
  );
}

/* One deliverable, for the owning team: the facts, who is on it, and the next step. */
function DeliverableDialog({ c, p, me, actor, update, members, facts, onClose, onCheckin }: any) {
  if (!c) return null;
  const st = M.status(c, p.data),
    fc = c.latest_update?.forecast || c.planned_end,
    phase = p.data.phases.find((x: any) => x.id === c.phase_id),
    gate = p.data.milestones.find((m: any) => m.id === c.feeds_milestones?.[0]),
    byId = (id: string) => p.data.commitments.find((x: any) => x.id === id),
    waits = p.data.dependencies.filter((d: any) => d.successor === c.id).map((d: any) => byId(d.predecessor)).filter(Boolean),
    feedsTo = p.data.dependencies.filter((d: any) => d.predecessor === c.id).map((d: any) => byId(d.successor)).filter(Boolean),
    on = members.filter((m: any) => facts[m.id]?.work.some((w: any) => w.commitmentId === c.id)),
    own = M.editable(c, me),
    /*
     * h59 (round 9): the next step is accepting a proposal (the team's right,
     * one click as before) or recording a check-in. "Start" and "Mark
     * delivered" are gone: a stage changes through the owning team's
     * check-in, which carries the progress, the forecast and the criteria
     * the stage depends on (D09; the service starts accepted work on its
     * first check-in, V-CMT-13), instead of a bare stage move without them.
     */
    accept = c.state === "PROPOSED",
    checkIn = ["ACCEPTED", "IN_PROGRESS", "DELIVERED"].includes(c.state);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rv-dialog rv-form-dialog">
        <div className="kb-panel-head">
          <span className="kb-id">{c.label}</span>
          <span className="kb-state">{LIFECYCLE_WORD[c.state]}</span>
        </div>
        <DialogTitle className="rv-dialog-title">{c.name}</DialogTitle>
        <DialogDescription className="rv-dialog-sub">
          {phase?.label} · {phaseShort(phase)}
          {gate ? ` · feeds ${gate.label} ${gate.name}` : ""}
        </DialogDescription>
        <div className="kb-why">
          <i className={"kb-dot " + st.level} />
          <span>
            <strong>{STATUS_WORD[st.level]}</strong>
            {(st.level === "at_risk" || st.level === "blocked") && <small>{st.reason}</small>}
          </span>
        </div>
        <dl className="kb-props">
          <div>
            <dt>Window</dt>
            <dd>
              {M.fmt(c.planned_start)} – {M.fmt(c.planned_end)}
            </dd>
          </div>
          <div>
            <dt>Forecast</dt>
            <dd className={fc > c.planned_end && !M.done(c) ? "late" : ""}>{M.fmt(fc)}</dd>
          </div>
          <div>
            <dt>Progress</dt>
            <dd>{progressWord(c)}</dd>
          </div>
          <div>
            <dt>On it this week</dt>
            <dd>{on.length ? on.map((m: any) => m.name.split(" ")[0]).join(", ") : "No one"}</dd>
          </div>
        </dl>
        {(waits.length > 0 || feedsTo.length > 0) && (
          <div className="rv-deps">
            {waits.length > 0 && (
              <p>
                <span>Waits on</span>
                {waits.map((w: any) => (
                  <em key={w.id} className={M.done(w) ? "ok" : ""}>
                    {w.label} {M.team(w.owner_team_id)?.name}
                  </em>
                ))}
              </p>
            )}
            {feedsTo.length > 0 && (
              <p>
                <span>Unblocks</span>
                {feedsTo.map((w: any) => (
                  <em key={w.id}>
                    {w.label} {M.team(w.owner_team_id)?.name}
                  </em>
                ))}
              </p>
            )}
          </div>
        )}
        <div className="rv-form-foot">
          <span className="rv-muted">{c.state === "DELIVERED" ? "Closes when every receiving team confirms receipt" : c.state === "CLOSED" ? "Closed" : ""}</span>
          <button className="rv-btn ghost" onClick={onClose}>
            <X size={15} />
            Close
          </button>
          {accept && own && (
            <button
              className="rv-btn primary"
              onClick={() => {
                setLifecycle(update, p.id, c, "ACCEPTED", actor, "accepted");
                onClose();
              }}
            >
              <Check size={15} />
              Accept
            </button>
          )}
          {checkIn && own && (
            <button className="rv-btn primary" onClick={() => onCheckin(c.id)}>
              <PanelRightOpen size={15} />
              Record check-in
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
