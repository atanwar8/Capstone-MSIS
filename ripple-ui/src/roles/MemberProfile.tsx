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
import { CalendarPlus, ChevronLeft, ChevronRight, Network, Trash2, Plane, Clock3, CalendarDays } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Status } from "../App";
import * as M from "../model";
import { LEVEL_WORD, REASONS, REASON_WORD, Reason, availabilityRow, currentProject } from "./api";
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
    tone = KIND_TONE[wk.kind];
  return (
    <div className="rv-profile">
      <div className="rv-spot">
        <Pill tone={tone} glow>
          {wk.word} · week of {M.fmt(week)}
        </Pill>
        <Monogram name={m.name} size={72} />
        <DialogTitle className="rv-spot-name">{m.name}</DialogTitle>
        <DialogDescription className="rv-spot-sub">
          {m.title} · {LEVEL_WORD[m.level] || m.level} · {team.name}
        </DialogDescription>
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
      <section className="rv-card">
        <h4>
          <Clock3 size={15} />
          Hours
        </h4>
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
        <h4>
          <CalendarDays size={15} />
          This week
        </h4>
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
        <h4>
          <Plane size={15} />
          Time off
        </h4>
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
  if (load > 1.001) return "over" + partial;
  if (load >= 0.999) return "is-full" + partial;
  if (load > 0) return "part" + partial;
  return "free" + partial;
}

export function AvailabilityCalendar({ m, state, week, update, actor, teamId }: any) {
  const [month, setMonth] = useState(monthStart(week || M.SNAPSHOT)),
    [day, setDay] = useState(() => (week && (M.SNAPSHOT < week || M.SNAPSHOT > M.addDays(week, 6)) ? week : M.SNAPSHOT)),
    [logging, setLogging] = useState(false),
    [range, setRange] = useState<{ from: string | null; to: string | null }>({ from: null, to: null }),
    [reason, setReason] = useState<Reason>("PTO"),
    [fraction, setFraction] = useState<0 | 0.5>(0);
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

  // One slot per hour of an 8-hour day: the day's work in order, then free
  // time; PTO, a holiday or a day off fills the day.
  const slots = (() => {
    const fill: { hours: number; kind: string; text: string; level?: string | null }[] = [];
    if (sel.holiday) fill.push({ hours: 8, kind: "hol", text: sel.holiday });
    else if (!sel.work) fill.push({ hours: 8, kind: "off", text: "Not a working day" });
    else if (sel.away && sel.away.fraction === 0) fill.push({ hours: 8, kind: "pto", text: M.AVAILABILITY_WORDS[sel.away.reason] || "Away" });
    else {
      for (const r of sel.rows) fill.push({ hours: r.hours, kind: "work", text: `${r.label} · ${r.name}`, level: r.level });
      const free = Math.max(0, sel.capacity - sel.assigned);
      if (free > 0) fill.push({ hours: free, kind: "free", text: "Free" });
      if (8 - sel.capacity > 0) fill.push({ hours: 8 - sel.capacity, kind: "partial", text: sel.away ? M.AVAILABILITY_WORDS[sel.away.reason] || "Away" : "Not scheduled" });
    }
    return Array.from({ length: 8 }, (_, i) => {
      let acc = 0,
        s = fill[fill.length - 1];
      for (const f of fill) {
        acc += f.hours;
        if (i < acc - 1e-6) {
          s = f;
          break;
        }
      }
      return { time: `${String(9 + i).padStart(2, "0")}:00`, ...s };
    });
  })();

  const save = async () => {
    if (!range.from) return;
    const row = availabilityRow(m.id, { from: range.from, to: range.to || range.from, fraction, reason }, actor.id);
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
          <div className="rv-slots">
            {slots.map((s, i) => (
              <div key={i} className={"rv-slot " + s.kind + (s.level ? " " + s.level : "")}>
                <time>{s.time}</time>
                <span>{i === 0 || slots[i - 1].text !== s.text ? s.text : ""}</span>
              </div>
            ))}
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
            <div className="rv-seg small" role="radiogroup" aria-label="Reason">
              {REASONS.map((r) => (
                <button key={r} role="radio" aria-checked={reason === r} className={reason === r ? "on" : ""} onClick={() => setReason(r)}>
                  {REASON_WORD[r]}
                </button>
              ))}
            </div>
            <div className="rv-seg small" role="radiogroup" aria-label="Availability">
              {(
                [
                  [0, "Away"],
                  [0.5, "Half days"],
                ] as [0 | 0.5, string][]
              ).map(([v, t]) => (
                <button key={t} role="radio" aria-checked={fraction === v} className={fraction === v ? "on" : ""} onClick={() => setFraction(v)}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <footer className="rv-cal-foot">
        <div className="rv-legend">
          <span className="free">Free</span>
          <span className="part">Partly</span>
          <span className="is-full">Full</span>
          <span className="over">Over</span>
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
    team = M.team(teamId),
    focusIsManager = !!(focus && r.manager && focus.id === r.manager.id),
    chain = [
      r.leader && { who: r.leader, role: "Leadership" },
      r.portfolio && { who: r.portfolio, role: "Portfolio manager" },
      r.manager && { who: r.manager, role: "Team manager", note: r.sharedWith.length ? `Also ${r.sharedWith.join(", ")}` : null },
    ].filter(Boolean) as { who: any; role: string; note?: string | null }[];
  return (
    <div className="rv-org">
      <div className="rv-org-chain">
        {chain.map((n, i) => (
          <div key={n.who.id} className={"rv-org-node" + (focusIsManager && n.who.id === r.manager?.id ? " focus" : "")}>
            {i > 0 && <span className="rv-org-line" aria-hidden="true" />}
            <Monogram name={n.who.name} size={36} />
            <span>
              <small>{n.role}</small>
              <strong>{n.who.name}</strong>
              <em>{n.who.title}</em>
              {n.note && <em className="rv-org-note">{n.note}</em>}
            </span>
          </div>
        ))}
        {!focusIsManager && focus && (
          <div className="rv-org-node focus">
            <span className="rv-org-line" aria-hidden="true" />
            <Monogram name={focus.name} size={36} />
            <span>
              <small>{team?.name}</small>
              <strong>{focus.name}</strong>
              <em>{focus.title}</em>
            </span>
          </div>
        )}
        <div className="rv-org-reports">
          <span className="rv-org-line" aria-hidden="true" />
          <small>{focusIsManager ? "Direct reports" : "Team"}</small>
          <div>
            {members
              .filter((x) => !focus || x.id !== focus.id)
              .map((x) => (
                <button key={x.id} className="rv-org-peer" onClick={() => onOpenMember?.(x.id)}>
                  <Monogram name={x.name} size={24} />
                  <span>
                    {x.name}
                    <small>{x.title}</small>
                  </span>
                </button>
              ))}
          </div>
        </div>
      </div>
      <aside className="rv-org-side">
        <h4>
          <Network size={15} />
          Works with
        </h4>
        {[r.program && { who: r.program, role: "Program manager" }, r.project && { who: r.project, role: "Project manager" }]
          .filter(Boolean)
          .map((n: any) => (
            <div key={n.who.id} className="rv-org-dotted">
              <Monogram name={n.who.name} size={28} />
              <span>
                <small>{n.role}</small>
                <strong>{n.who.name}</strong>
              </span>
            </div>
          ))}
        <p className="rv-fineprint">From the role assignments in the data.</p>
      </aside>
    </div>
  );
}
