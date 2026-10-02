/*
 * MemberProfile.tsx — one person, opened from a card on the team page.
 *
 * Construction: profile-5 (a spotlight: state, name, a stat strip, tabs)
 * over three tabs:
 *  - Overview: the person's week (ERD PERSON weekly_hours and the team's
 *    working week), what they are on, and their time off;
 *  - Calendar: the month (scheduling-4: quick ranges above a calendar and
 *    an hour-by-hour column), PTO as a red block, company holidays marked,
 *    and "Log time off", which writes an AVAILABILITY row and tells the
 *    program manager (store.ts logTimeOff);
 *  - Reporting line: derived from the data's role assignments.
 * The team manager answers "can I move this person, and when are they
 * away?" (02_… §4.4) without leaving the page.
 */
import React, { useMemo, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Person, Status } from "../App";
import { OrgProps } from "../Panels";
import * as M from "../model";
import { LEVEL_WORD, REASONS, REASON_WORD, Reason, availabilityRow, currentProject, defaultShare } from "./api";
import { Update, logTimeOff, removeTimeOff } from "./store";
import { KIND_TONE, Member, SNAPSHOT_WEEK, dayFacts, lifetime, mondayOf, reportingLine, weekFacts, workday } from "./teamMath";
import { Monogram, Pill, StatStrip } from "./kit";

export type ProfileTab = "overview" | "calendar" | "reporting";

export default function MemberProfile({
  member,
  team,
  members,
  week,
  state,
  tab,
  setTab,
  onClose,
  update,
  actor,
  onOpenMember,
}: {
  member: Member | null;
  team: any;
  members: Member[];
  week: string;
  state: any;
  tab: ProfileTab;
  setTab: (t: ProfileTab) => void;
  onClose: () => void;
  update: Update;
  actor: { id: string; name: string };
  onOpenMember: (id: string) => void;
}) {
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rv-dialog rv-profile-dialog">
        {member && (
          <Body
            key={member.id}
            m={member}
            team={team}
            members={members}
            week={week}
            state={state}
            tab={tab}
            setTab={setTab}
            update={update}
            actor={actor}
            onOpenMember={onOpenMember}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Body({ m, team, members, week, state, tab, setTab, update, actor, onOpenMember }: any) {
  const wk = useMemo(() => weekFacts(m, week, state), [m, week, state]),
    life = useMemo(() => lifetime(m, state), [m, state]),
    tone = wk.over ? "amber" : KIND_TONE[wk.kind];
  return (
    <div className="rv-profile">
      {/*
        h75 (round 10): the header in the workspace's sheet-header construction
        (index.css .detail-sheet header and .sheet-eyebrow): left-aligned; the
        eyebrow line names the team, with the week's state on the right as the
        sheet puts a status; the person as the title, at the sheet title's
        size, with the 42 px monogram beside it as on the person cards; "title
        · level" under it; the stat strip and the tabs on one row. About 170 px
        instead of 300, so the calendar's foot is on a 900 px screen.
      */}
      <div className="rv-spot">
        <div className="sheet-eyebrow rv-spot-eyebrow">
          <span>{team.name.toUpperCase()} / PERSON</span>
          <Pill tone={tone} glow>
            {wk.word}
            {wk.over ? " · over capacity" : ""} · week of {M.fmt(week)}
          </Pill>
        </div>
        <div className="rv-spot-id">
          <Monogram name={m.name} size={42} />
          <span>
            <DialogTitle className="rv-spot-name">{m.name}</DialogTitle>
            <DialogDescription className="rv-spot-sub">
              {m.title} · {LEVEL_WORD[m.level] || m.level}
            </DialogDescription>
          </span>
        </div>
        <div className="rv-spot-row">
        <StatStrip
          items={[
            { label: "Available", value: `${Math.round(wk.capacity)} h` },
            { label: "Assigned", value: `${Math.round(wk.assigned)} h` },
            { label: "Deliverables", value: life.deliverables, hint: "Worked on in the launch" },
            { label: "Projects", value: life.projects },
          ]}
        />
        <div className="rv-tabs3" role="tablist" aria-label="Profile">
          {(
            [
              ["overview", "Overview"],
              ["calendar", "Calendar"],
              ["reporting", "Reporting line"],
            ] as [ProfileTab, string][]
          ).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              {label}
            </button>
          ))}
        </div>
        </div>
      </div>
      <div className="rv-profile-body">
        {tab === "overview" && <Overview m={m} wk={wk} update={update} setTab={setTab} />}
        {tab === "calendar" && <AvailabilityCalendar m={m} state={state} week={week} update={update} actor={actor} teamId={team.id} />}
        {tab === "reporting" && <ReportingLine teamId={team.id} focus={m} members={members} onOpenMember={onOpenMember} />}
      </div>
    </div>
  );
}

function Overview({ m, wk, update, setTab }: any) {
  const periods = [...m.availability].sort((a: any, b: any) => a.from.localeCompare(b.from));
  return (
    <div className="rv-ov">
      {/* N1 (round 10): card heads in words only, as the workspace's Head has no icons. */}
      <section className="rv-card">
        <h4>Hours</h4>
        <div className="rv-weekdays" aria-label="Working days">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className={workday(m, M.addDays(SNAPSHOT_WEEK, i)) ? "on" : ""}>
              {d}
            </span>
          ))}
        </div>
        <dl className="rv-dl">
          <div>
            <dt>Standard week</dt>
            <dd>
              {m.weeklyHours} h · {Math.round(m.capacity * 100)}%
            </dd>
          </div>
          <div>
            <dt>This week</dt>
            <dd>
              {Math.round(wk.capacity)} h available · {Math.round(wk.free)} h free
            </dd>
          </div>
        </dl>
      </section>
      <section className="rv-card">
        <h4>This week</h4>
        {wk.work.length ? (
          wk.work.map((w: any) => (
            <div key={w.commitmentId || w.projectId} className="rv-linkrow">
              <span>
                <strong>
                  {w.label} · {w.name}
                </strong>
                {w.level && <Status value={w.level} />}
              </span>
              <em>{Math.round(w.hours)} h</em>
            </div>
          ))
        ) : (
          <p className="rv-empty">Nothing assigned. {Math.round(wk.free)} h free.</p>
        )}
      </section>
      <section className="rv-card wide">
        <h4>Time off</h4>
        {periods.length ? (
          periods.map((a: any, i: number) => (
            <div key={a.id || i} className="rv-period">
              <span className={"rv-period-chip" + (a.fraction === 0 ? " away" : "")}>{M.AVAILABILITY_WORDS[a.reason] || a.reason}</span>
              <span>
                {M.fmt(a.from)} – {M.fmt(a.to)}
                <small>{a.fraction === 0 ? "Away" : `${Math.round(a.fraction * 100)}% available`}</small>
              </span>
              {a.entered && a.id && (
                <button className="rv-icon-btn" aria-label="Remove" onClick={() => removeTimeOff(update, a.id)}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))
        ) : (
          <p className="rv-empty">None planned.</p>
        )}
        <button className="rv-btn ghost sm" onClick={() => setTab("calendar")}>
          <CalendarPlus size={14} />
          Log time off
        </button>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  The month calendar                                                       */
/* ------------------------------------------------------------------------ */

const MONTHS = "January February March April May June July August September October November December".split(" ");
const monthStart = (d: string) => d.slice(0, 8) + "01";
const addMonths = (d: string, n: number) => {
  const u = new Date(d.slice(0, 8) + "01T12:00:00Z");
  u.setUTCMonth(u.getUTCMonth() + n);
  return u.toISOString().slice(0, 10);
};
const longDate = (d: string) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

function dayClass(f: ReturnType<typeof dayFacts>) {
  if (f.holiday) return "hol";
  if (!f.work) return "off";
  if (f.away && f.away.fraction === 0) return "pto";
  const load = f.capacity ? f.assigned / f.capacity : 1,
    partial = f.away && f.away.fraction > 0 ? " partial" : "";
  // h56: assigned (any hours within capacity), over capacity (amber), or unassigned.
  if (load > 1.001) return "over" + partial;
  if (load > 0) return "is-full" + partial;
  return partial.trim();
}

export function AvailabilityCalendar({ m, state, week, update, actor, teamId }: any) {
  const [month, setMonth] = useState(monthStart(week || M.SNAPSHOT)),
    [day, setDay] = useState(() => (week && (M.SNAPSHOT < week || M.SNAPSHOT > M.addDays(week, 6)) ? week : M.SNAPSHOT)),
    [logging, setLogging] = useState(false),
    [range, setRange] = useState<{ from: string | null; to: string | null }>({ from: null, to: null }),
    [reason, setReason] = useState<Reason>("PTO"),
    // RF4: the share of the week (%) still available in the period; 0 is away.
    [share, setShare] = useState(0);
  const first = monthStart(month),
    gridStart = mondayOf(first),
    cells = Array.from({ length: 42 }, (_, i) => M.addDays(gridStart, i)),
    facts = useMemo(() => Object.fromEntries(cells.map((d) => [d, dayFacts(m, d, state)])), [m, state, first]),
    inMonth = (d: string) => d.slice(0, 7) === first.slice(0, 7),
    monthDays = cells.filter(inMonth).map((d) => facts[d]),
    totals = {
      work: monthDays.filter((f) => f.work).length,
      capacity: monthDays.reduce((s, f) => s + f.capacity, 0),
      assigned: monthDays.reduce((s, f) => s + f.assigned, 0),
      away: monthDays.filter((f) => f.work && f.away && f.away.fraction === 0).length,
    },
    sel = dayFacts(m, day, state);

  const presets = [
    { label: "This week", from: SNAPSHOT_WEEK, to: M.addDays(SNAPSHOT_WEEK, 6) },
    { label: "Next week", from: M.addDays(SNAPSHOT_WEEK, 7), to: M.addDays(SNAPSHOT_WEEK, 13) },
    // The target of the project the program manager has open (data, not a typed date).
    { label: "To launch", from: M.SNAPSHOT, to: currentProject(state).target },
  ].map((p) => {
    let cap = 0,
      asg = 0;
    for (let d = p.from; d <= p.to; d = M.addDays(d, 1)) {
      const f = dayFacts(m, d, state);
      cap += f.capacity;
      asg += f.assigned;
    }
    return { ...p, free: Math.max(0, Math.round(cap - asg)), cap: Math.round(cap) };
  });

  const pick = (d: string) => {
    setDay(d);
    if (!logging) return;
    if (!range.from || range.to) setRange({ from: d, to: null });
    else setRange(d < range.from ? { from: d, to: range.from } : { from: range.from, to: d });
  };
  const inRange = (d: string) => logging && range.from && d >= range.from && d <= (range.to || range.from);

  /*
   * The chosen day: what the person is on and how many hours, then the free
   * hours, from the same day facts as the month grid (teamMath.ts dayFacts;
   * connected, the service's capacity and planned hours). No clock times: the
   * data has no hours of the day, and the charter puts hour-by-hour reporting
   * out of scope (X3, round 8). Planned rows on a day away are listed like
   * any other, so a conflict shows (D02 keeps demand visible).
   */
  const dayFree = sel.work ? Math.max(0, sel.capacity - sel.assigned) : 0;

  const save = async () => {
    if (!range.from) return;
    const row = availabilityRow(m.id, { from: range.from, to: range.to || range.from, fraction: Math.max(0, Math.min(100, share)) / 100, reason }, actor.id);
    // Keep the chosen dates when the save was refused (an overlapping period, D02).
    if (!(await logTimeOff(update, state, row, { id: m.id, name: m.name }, teamId, actor))) return;
    setLogging(false);
    setRange({ from: null, to: null });
  };

  return (
    <div className="rv-cal">
      <div className="rv-cal-presets" role="list">
        {presets.map((p) => (
          <button
            key={p.label}
            role="listitem"
            className={day >= p.from && day <= p.to && p.label !== "To launch" ? "on" : ""}
            onClick={() => {
              setMonth(monthStart(p.from));
              setDay(p.from < M.SNAPSHOT && p.to >= M.SNAPSHOT ? M.SNAPSHOT : p.from);
              if (logging) setRange({ from: p.from, to: p.to });
            }}
          >
            <strong>{p.label}</strong>
            <small>
              {p.free} of {p.cap} h free
            </small>
          </button>
        ))}
      </div>
      <div className="rv-cal-main">
        <div className="rv-cal-month">
          <div className="rv-cal-head">
            <button className="rv-icon-btn" aria-label="Previous month" onClick={() => setMonth(addMonths(first, -1))}>
              <ChevronLeft size={16} />
            </button>
            <strong>
              {MONTHS[Number(first.slice(5, 7)) - 1]} {first.slice(0, 4)}
            </strong>
            <button className="rv-icon-btn" aria-label="Next month" onClick={() => setMonth(addMonths(first, 1))}>
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="rv-cal-grid" role="grid" aria-label="Month">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} className="rv-cal-dow" role="columnheader">
                {d}
              </span>
            ))}
            {cells.map((d) => {
              const f = facts[d],
                pct = f.capacity ? Math.min(1, f.assigned / f.capacity) : 0,
                away = f.work && f.away && f.away.fraction === 0;
              return (
                <button
                  key={d}
                  role="gridcell"
                  className={["rv-day", dayClass(f), inMonth(d) ? "" : "out", d === day ? "sel" : "", d === M.SNAPSHOT ? "today" : "", inRange(d) ? "range" : ""].join(" ")}
                  aria-label={`${longDate(d)}: ${
                    f.holiday || (!f.work ? "day off" : away ? M.AVAILABILITY_WORDS[f.away!.reason] || "away" : `${Math.round(f.assigned)} of ${Math.round(f.capacity)} hours`)
                  }`}
                  aria-selected={d === day}
                  onClick={() => pick(d)}
                >
                  <span className="n">{Number(d.slice(8))}</span>
                  {f.work && !away && (
                    <span className="bar">
                      <i style={{ width: `${Math.round(pct * 100)}%` }} />
                    </span>
                  )}
                  {(away || f.holiday) && <span className="tag">{f.holiday ? "Holiday" : M.AVAILABILITY_WORDS[f.away!.reason]}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="rv-cal-day">
          <div className="rv-cal-day-head">
            <strong>{longDate(day)}</strong>
            <small>
              {sel.holiday ||
                (!sel.work
                  ? "Day off"
                  : sel.away && sel.away.fraction === 0
                    ? M.AVAILABILITY_WORDS[sel.away.reason] || "Away"
                    : `${Math.round(sel.assigned)} of ${Math.round(sel.capacity)} h assigned`)}
            </small>
          </div>
          <div className="rv-cal-day-rows">
            {sel.rows.map((r: any) => (
              <div key={r.key} className="rv-linkrow">
                <span>
                  <strong>
                    {r.label} · {r.name}
                  </strong>
                  {r.level && <Status value={r.level} />}
                </span>
                <em>{Math.round(r.hours)} h</em>
              </div>
            ))}
            {dayFree > 0 && (
              <div className="rv-linkrow">
                <span>
                  <strong>Free</strong>
                </span>
                <em>{Math.round(dayFree)} h</em>
              </div>
            )}
            {!sel.rows.length && !dayFree && <p className="rv-empty">No hours on this day.</p>}
          </div>
        </div>
      </div>
      {logging && (
        <div className="rv-timeoff">
          <div className="rv-timeoff-row">
            <span className="rv-label">Dates</span>
            <strong className="rv-range">
              {range.from ? `${M.fmt(range.from)}${range.to && range.to !== range.from ? ` – ${M.fmt(range.to)}` : ""}` : "Pick days on the calendar"}
            </strong>
          </div>
          <div className="rv-timeoff-row">
            <span className="rv-label">Reason</span>
            {/*
              RF4 (round 10, D02): the service's six reasons, in the
              workspace's words, and the share of the week still available
              (50 % to start for part-time and onboarding; 0 is away), in
              place of the fixed Away / Half days switch.
            */}
            <div className="rv-seg small" role="radiogroup" aria-label="Reason">
              {REASONS.map((r) => (
                <button
                  key={r}
                  role="radio"
                  aria-checked={reason === r}
                  className={reason === r ? "on" : ""}
                  onClick={() => {
                    setReason(r);
                    setShare(defaultShare(r));
                  }}
                >
                  {REASON_WORD[r]}
                </button>
              ))}
            </div>
          </div>
          <div className="rv-timeoff-row">
            <span className="rv-label">Available</span>
            <label className="rv-share">
              <input type="number" min={0} max={100} step={5} value={share} aria-label="Share of the week available, %" onChange={(e) => setShare(Number(e.target.value))} />
              <span>% of the week{share === 0 ? " · away" : ""}</span>
            </label>
          </div>
        </div>
      )}
      <footer className="rv-cal-foot">
        <div className="rv-legend">
          <span>Unassigned</span>
          <span className="is-full">Assigned</span>
          <span className="over">Over capacity</span>
          <span className="pto">Away</span>
        </div>
        <span className="rv-cal-totals">
          {totals.work} days · {Math.round(totals.assigned)} of {Math.round(totals.capacity)} h
          {totals.away ? ` · ${totals.away} away` : ""}
        </span>
        {logging ? (
          <span className="rv-cal-actions">
            <button
              className="rv-btn ghost sm"
              onClick={() => {
                setLogging(false);
                setRange({ from: null, to: null });
              }}
            >
              Cancel
            </button>
            <button className="rv-btn primary sm" disabled={!range.from} onClick={save}>
              Save
            </button>
          </span>
        ) : (
          <button
            className="rv-btn primary sm"
            onClick={() => {
              setLogging(true);
              setRange({ from: day, to: day });
            }}
          >
            <CalendarPlus size={14} />
            Log time off
          </button>
        )}
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/*  Reporting line                                                           */
/* ------------------------------------------------------------------------ */

/*
 * h74 (round 10): the team's reporting structure in the workspace's own org
 * chart construction, the team sheet's (Panels.tsx OrgChart, Aneesh's pick of
 * 17 Sep, P16/P17; index.css .org-chart, .org-root, .org-branch, .org-node):
 * above the manager, the chain the role assignments hold, Leadership (every
 * leadership role, as one node; RV11) and the portfolio manager where one is
 * named for the team; the manager as the root with the count of direct
 * reports; the reports as branches, each with the availability chip and free
 * hours the team sheet shows under a person (OrgProps), a click opening the
 * profile; and under the tree the people who work with the team (program and
 * project manager). In the person profile the person's own branch takes the
 * board's selected-card look (.kb-card.selected) and the others are the
 * sibling branches, so the person is not drawn twice; the root is never
 * marked, so the dialog the manager opens from their own card marks nothing. No search or zoom head:
 * the largest team has five people, which fits; a narrower screen scrolls
 * the tree sideways as the team sheet's does. A shared manager's other team
 * is already in their title ("Manager, Search & Merchandising").
 */
export function ReportingLine({
  teamId,
  focus,
  members,
  onOpenMember,
}: {
  teamId: string;
  focus: { id: string; name: string; title: string } | null;
  members: Member[];
  onOpenMember?: (id: string) => void;
}) {
  const r = reportingLine(teamId),
    team: any = M.team(teamId),
    // The model's own member row, which OrgProps reads (availability, skills, M.resourceDay).
    raw = (id: string) => (team?.members || []).find((x: any) => x.id === id) || null,
    reports = members.filter((m) => !r.manager || m.id !== r.manager.id),
    width = Math.max(560, reports.length * 150 + 40),
    above = [
      r.leaders.length ? { role: "Leadership", people: r.leaders } : null,
      r.portfolio ? { role: "Portfolio manager", people: [r.portfolio] } : null,
    ].filter(Boolean) as { role: string; people: any[] }[],
    works = [r.program && { who: r.program, role: "Program manager" }, r.project && { who: r.project, role: "Project manager" }].filter(Boolean) as { who: any; role: string }[],
    isFocus = (id: string) => !!focus && focus.id === id,
    open = (id: string) => !isFocus(id) && onOpenMember?.(id);
  return (
    <div className="rv-orgtree">
      <div className="org-chart">
        <div className="org-scroll">
          <div className="org-tree" style={{ minWidth: width }}>
            {above.map((n) => (
              <div key={n.role} className={"org-node rv-org-up" + (n.people.length > 1 ? " two" : "")}>
                <small className="eyebrow">{n.role}</small>
                <div>
                  {n.people.map((p: any) => (
                    <Person key={p.id} name={p.name} title={p.title} small />
                  ))}
                </div>
              </div>
            ))}
            {r.manager && (
              <div className="org-root">
                <Person name={r.manager.name} title={r.manager.title} />
                <div className="org-root-foot">
                  <span>
                    {reports.length} direct report{reports.length === 1 ? "" : "s"}
                  </span>
                  <Badge variant="secondary">Team manager</Badge>
                </div>
              </div>
            )}
            <div className="org-reports" style={{ gridTemplateColumns: `repeat(${Math.max(1, reports.length)}, minmax(0, 1fr))` }}>
              {reports.map((m) => (
                <div className="org-branch" key={m.id}>
                  <div
                    role={isFocus(m.id) ? undefined : "button"}
                    tabIndex={isFocus(m.id) ? undefined : 0}
                    aria-label={isFocus(m.id) ? undefined : `Open ${m.name}`}
                    aria-current={isFocus(m.id) ? "true" : undefined}
                    className={"org-node" + (isFocus(m.id) ? " is-focus" : " clickable")}
                    onClick={() => open(m.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        open(m.id);
                      }
                    }}
                  >
                    <Person name={m.name} title={m.title} />
                    {raw(m.id) && <OrgProps r={raw(m.id)} />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {works.length > 0 && (
        <div className="rv-orgtree-foot">
          <small className="eyebrow">Works with</small>
          {works.map((n) => (
            <Person key={n.who.id} name={n.who.name} title={n.role} small />
          ))}
        </div>
      )}
    </div>
  );
}
