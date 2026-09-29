/*
 * MemberProfile.tsx — one person, opened from a card on the team page.
 *
 * Construction: profile-5 (a spotlight card: status pill, portrait, name,
 * a one-line bio, a stat strip and tabs) above three tabs:
 *  - Overview: working hours, this week's work, skills, time off;
 *  - Calendar: the month (scheduling-4: quick presets above a calendar and
 *    a time-slot column), with PTO as a neon red block, and "Log time off";
 *  - Reporting line: who the person reports to, derived from the data's role
 *    assignments (teamMath.reportingLine).
 * The team manager answers "can I move this person, and when are they
 * away?" (02_… §4.4) without leaving the page. Hours follow teamMath.ts.
 */
import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Mail,
  MapPin,
  Network,
  Trash2,
  Plane,
  Sun,
  CalendarRange,
  CalendarClock,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Status } from "../App";
import * as M from "../model";
import { AVAILABILITY_REASONS, Member, WORDS, addTimeOff, removeTimeOff } from "./api";
import {
  DOW,
  KIND_TONE,
  SNAPSHOT_WEEK,
  dayFacts,
  lifetime,
  mondayOf,
  reportingLine,
  standardWeek,
  weekFacts,
  workday,
} from "./teamMath";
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
  byUserId,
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
  byUserId: string;
  onOpenMember: (id: string) => void;
}) {
  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rv-dialog rv-profile-dialog" showCloseButton>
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
            byUserId={byUserId}
            onOpenMember={onOpenMember}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Body({ m, team, members, week, state, tab, setTab, byUserId, onOpenMember }: any) {
  const wk = useMemo(() => weekFacts(m, week, state), [m, week, state]),
    life = useMemo(() => lifetime(m, state), [m, state]),
    std = standardWeek(m),
    tone = KIND_TONE[wk.kind];
  const topSkill = [...m.skills].sort(
      (a: any, b: any) => ["AWARE", "WORKING", "PROFICIENT", "EXPERT"].indexOf(b.level) -
        ["AWARE", "WORKING", "PROFICIENT", "EXPERT"].indexOf(a.level),
    )[0],
    bio =
      m.focus ||
      `${m.title} on ${team.name}${topSkill ? `, ${WORDS[topSkill.level]?.toLowerCase()} in ${topSkill.skill}` : ""}. ${
        std.weekly
      } hours a week, ${WORDS[m.pattern] || "Mon – Fri"}.`;
  return (
    <div className="rv-profile">
      <div className={"rv-spot is-" + tone}>
        <Pill tone={tone} glow>
          {wk.word} · week of {M.fmt(week)}
        </Pill>
        <div className="rv-spot-portrait">
          <Monogram name={m.name} size={86} />
        </div>
        <DialogTitle className="rv-spot-name">{m.name}</DialogTitle>
        <DialogDescription className="rv-spot-sub">
          {m.title} · {team.name}
          {m.isNew ? " · added in Ripple" : ""}
        </DialogDescription>
        <p className="rv-spot-bio">{bio}</p>
        <StatStrip
          items={[
            { label: "Hours this week", value: `${Math.round(wk.capacity)}h` },
            { label: "Assigned", value: `${Math.round(wk.assigned)}h` },
            { label: "Deliverables", value: life.deliverables, hint: "Deliverables worked on across the launch" },
            { label: "Projects", value: life.projects },
          ]}
        />
        <div className="rv-tabs3" role="tablist" aria-label="Profile sections">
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
        {tab === "overview" && <Overview m={m} wk={wk} std={std} setTab={setTab} byUserId={byUserId} />}
        {tab === "calendar" && <AvailabilityCalendar m={m} state={state} week={week} byUserId={byUserId} />}
        {tab === "reporting" && (
          <ReportingLine teamId={team.id} focus={m} members={members} onOpenMember={onOpenMember} />
        )}
      </div>
    </div>
  );
}

function Overview({ m, wk, std, setTab, byUserId }: any) {
  const levels = ["AWARE", "WORKING", "PROFICIENT", "EXPERT"],
    periods = [...m.availability].sort((a: any, b: any) => a.from.localeCompare(b.from));
  return (
    <div className="rv-ov">
      <section className="rv-ov-card">
        <h4>
          <Clock3 size={15} />
          Working hours
        </h4>
        <div className="rv-weekdays" aria-label="Working days">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => {
            const date = M.addDays(SNAPSHOT_WEEK, i);
            return (
              <span key={d} className={workday(m, date) ? "on" : ""}>
                {d[0]}
              </span>
            );
          })}
        </div>
        <dl className="rv-dl">
          <div>
            <dt>Pattern</dt>
            <dd>{WORDS[m.pattern] || m.pattern}</dd>
          </div>
          <div>
            <dt>Day</dt>
            <dd>
              {std.window} · {std.daily}h
            </dd>
          </div>
          <div>
            <dt>Standard week</dt>
            <dd>
              {std.weekly}h at {Math.round(m.capacity * 100)}%
            </dd>
          </div>
          <div>
            <dt>This week</dt>
            <dd>
              {Math.round(wk.capacity)}h available · {Math.round(wk.free)}h free
            </dd>
          </div>
          {m.email && (
            <div>
              <dt>
                <Mail size={12} /> Email
              </dt>
              <dd>{m.email}</dd>
            </div>
          )}
          {m.location && (
            <div>
              <dt>
                <MapPin size={12} /> Location
              </dt>
              <dd>{m.location}</dd>
            </div>
          )}
          {m.startDate && (
            <div>
              <dt>Started</dt>
              <dd>{M.fmt(m.startDate)}</dd>
            </div>
          )}
        </dl>
      </section>
      <section className="rv-ov-card">
        <h4>
          <CalendarDays size={15} />
          This week's work
        </h4>
        {wk.work.length ? (
          wk.work.map((w: any) => (
            <div key={w.commitmentId || w.projectId} className="rv-linkrow">
              <span className={"kb-dot " + (w.level || "on_plan")} />
              <span>
                <strong>
                  {w.label} · {w.name}
                </strong>
                {w.level && <Status value={w.level} />}
              </span>
              <em>{Math.round(w.hours)}h</em>
            </div>
          ))
        ) : (
          <div className="rv-none">Nothing assigned this week. {Math.round(wk.free)}h free to staff.</div>
        )}
        <div className="rv-loadbar big">
          <i
            className={"is-" + KIND_TONE[wk.kind]}
            style={{ width: `${Math.min(100, wk.capacity ? (wk.assigned / wk.capacity) * 100 : 0)}%` }}
          />
        </div>
        <small className="rv-muted">
          {Math.round(wk.assigned)}h of {Math.round(wk.capacity)}h · {wk.why}
        </small>
      </section>
      <section className="rv-ov-card">
        <h4>Skills</h4>
        {m.skills.length ? (
          m.skills.map((s: any) => (
            <div key={s.skill} className="rv-skill">
              <span>{s.skill}</span>
              <span className="rv-skill-level" aria-label={WORDS[s.level]}>
                {levels.map((l, i) => (
                  <i key={l} className={i <= levels.indexOf(s.level) ? "on" : ""} />
                ))}
              </span>
              <small>{WORDS[s.level] || s.level}</small>
            </div>
          ))
        ) : (
          <div className="rv-none">No skills recorded.</div>
        )}
      </section>
      <section className="rv-ov-card">
        <h4>
          <Plane size={15} />
          Time off & availability
        </h4>
        {periods.length ? (
          periods.map((a: any, i: number) => (
            <div key={a.id || i} className="rv-period">
              <span className={"rv-period-chip " + (a.fraction === 0 ? "is-red" : "is-amber")}>
                {M.AVAILABILITY_WORDS[a.reason] || a.reason}
              </span>
              <span>
                {M.fmt(a.from)} – {M.fmt(a.to)}
                <small>{a.fraction === 0 ? "Away all day" : `${Math.round(a.fraction * 100)}% available`}</small>
              </span>
              {a.local && (
                <button
                  className="rv-icon-btn"
                  aria-label="Remove this time off"
                  onClick={() => {
                    removeTimeOff(m.id, a.id);
                    toast.success("Time off removed");
                  }}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="rv-none">No time off on record.</div>
        )}
        <button className="rv-btn ghost sm" onClick={() => setTab("calendar")}>
          <CalendarPlus size={14} />
          Open calendar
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
  new Date(d + "T12:00:00Z").toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function dayClass(f: ReturnType<typeof dayFacts>) {
  if (!f.work) return "off";
  if (f.away && f.away.fraction === 0) return "pto";
  const load = f.capacity ? f.assigned / f.capacity : 1;
  const partial = f.away && f.away.fraction > 0 ? " partial" : "";
  if (f.rows.some((r) => r.level === "blocked")) return "blocked" + partial;
  if (load > 1.001) return "over" + partial;
  if (load >= 0.999) return "is-full" + partial;
  if (load > 0) return "part" + partial;
  return "free" + partial;
}

export function AvailabilityCalendar({ m, state, week, byUserId, readOnly = false }: any) {
  const [month, setMonth] = useState(monthStart(week || M.SNAPSHOT)),
    // The selected day opens on the snapshot ("today") when it falls in the
    // week the team page is showing, else on that week's Monday.
    [day, setDay] = useState(() =>
      week && (M.SNAPSHOT < week || M.SNAPSHOT > M.addDays(week, 6)) ? week : M.SNAPSHOT,
    ),
    [logging, setLogging] = useState(false),
    [range, setRange] = useState<{ from: string | null; to: string | null }>({ from: null, to: null }),
    [reason, setReason] = useState<(typeof AVAILABILITY_REASONS)[number]>("PTO"),
    [fraction, setFraction] = useState(0),
    [note, setNote] = useState("");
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

  // Quick presets (scheduling-4's top list), anchored to the demo snapshot.
  const presets: { icon: any; label: string; from: string; to: string }[] = [
    { icon: Sun, label: "This week", from: SNAPSHOT_WEEK, to: M.addDays(SNAPSHOT_WEEK, 6) },
    { icon: CalendarClock, label: "Next week", from: M.addDays(SNAPSHOT_WEEK, 7), to: M.addDays(SNAPSHOT_WEEK, 13) },
    { icon: CalendarRange, label: "Rest of the launch", from: M.SNAPSHOT, to: "2027-04-23" },
  ];
  const presetFacts = (from: string, to: string) => {
    let cap = 0,
      asg = 0;
    for (let d = from; d <= to; d = M.addDays(d, 1)) {
      const f = dayFacts(m, d, state);
      cap += f.capacity;
      asg += f.assigned;
    }
    return { free: Math.max(0, Math.round(cap - asg)), cap: Math.round(cap) };
  };

  const pick = (d: string) => {
    setDay(d);
    if (!logging) return;
    if (!range.from || (range.from && range.to)) setRange({ from: d, to: null });
    else setRange(d < range.from ? { from: d, to: range.from } : { from: range.from, to: d });
  };
  const inRange = (d: string) =>
    logging && range.from && d >= range.from && d <= (range.to || range.from);

  // The time-slot column: one slot per hour of the person's day, filled by
  // the day's assignments in order, then "Free"; PTO fills the day.
  const slots = (() => {
    const [h0, m0] = (m.dayStart || "09:00").split(":").map(Number),
      n = Math.max(1, Math.round(m.dayHours)),
      out: { time: string; kind: string; text: string; level?: string | null }[] = [];
    const fill: { hours: number; kind: string; text: string; level?: string | null }[] = [];
    if (!sel.work) fill.push({ hours: n, kind: "off", text: "Not a working day" });
    else if (sel.away && sel.away.fraction === 0)
      fill.push({ hours: n, kind: "pto", text: M.AVAILABILITY_WORDS[sel.away.reason] || "Away" });
    else {
      for (const r of sel.rows) fill.push({ hours: r.hours, kind: "work", text: `${r.label} · ${r.name}`, level: r.level });
      const free = Math.max(0, sel.capacity - sel.assigned);
      if (free > 0) fill.push({ hours: free, kind: "free", text: "Free to staff" });
      const unavailable = n - sel.capacity;
      if (unavailable > 0)
        fill.push({
          hours: unavailable,
          kind: "partial",
          text: sel.away ? `${M.AVAILABILITY_WORDS[sel.away.reason] || "Away"} (part day)` : "Outside part-time hours",
        });
    }
    for (let i = 0; i < n; i++) {
      let acc = 0,
        pickSlot = fill[fill.length - 1];
      for (const f of fill) {
        acc += f.hours;
        if (i < acc - 1e-6) {
          pickSlot = f;
          break;
        }
      }
      const mins = h0 * 60 + m0 + i * 60;
      out.push({
        time: `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`,
        kind: pickSlot?.kind || "free",
        text: pickSlot?.text || "",
        level: pickSlot?.level,
      });
    }
    return out;
  })();

  const save = async () => {
    if (!range.from) return;
    try {
      await addTimeOff(m.id, { from: range.from, to: range.to || range.from, reason, fraction, note }, byUserId);
      toast.success(
        `${WORDS[reason]} saved for ${m.name}: ${M.fmt(range.from)}${range.to && range.to !== range.from ? ` – ${M.fmt(range.to)}` : ""}`,
      );
      setLogging(false);
      setRange({ from: null, to: null });
      setNote("");
    } catch (e: any) {
      toast.error(e.message || "Could not save");
    }
  };

  return (
    <div className="rv-cal">
      <div className="rv-cal-presets" role="list">
        {presets.map((p) => {
          const f = presetFacts(p.from, p.to);
          return (
            <button
              key={p.label}
              role="listitem"
              className={day >= p.from && day <= p.to && p.label !== "Rest of the launch" ? "on" : ""}
              onClick={() => {
                setMonth(monthStart(p.from));
                setDay(p.from < M.SNAPSHOT && p.to >= M.SNAPSHOT ? M.SNAPSHOT : p.from);
                if (logging) setRange({ from: p.from, to: p.to });
              }}
            >
              <p.icon size={15} />
              <span>{p.label}</span>
              <small>
                {M.fmt(p.from)} – {M.fmt(p.to)} · {f.free}h free of {f.cap}h
              </small>
            </button>
          );
        })}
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
          <div className="rv-cal-grid" role="grid" aria-label="Month calendar">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} className="rv-cal-dow" role="columnheader">
                {d}
              </span>
            ))}
            {cells.map((d) => {
              const f = facts[d],
                cls = dayClass(f),
                pct = f.capacity ? Math.min(1, f.assigned / f.capacity) : 0;
              return (
                <button
                  key={d}
                  role="gridcell"
                  className={[
                    "rv-day",
                    cls,
                    inMonth(d) ? "" : "out",
                    d === day ? "sel" : "",
                    d === M.SNAPSHOT ? "today" : "",
                    inRange(d) ? "range" : "",
                  ].join(" ")}
                  aria-label={`${longDate(d)}: ${
                    !f.work
                      ? "not a working day"
                      : f.away && f.away.fraction === 0
                        ? M.AVAILABILITY_WORDS[f.away.reason] || "away"
                        : `${Math.round(f.assigned)} of ${Math.round(f.capacity)} hours assigned`
                  }`}
                  aria-selected={d === day}
                  onClick={() => pick(d)}
                >
                  <span className="n">{Number(d.slice(8))}</span>
                  {f.work && !(f.away && f.away.fraction === 0) && (
                    <span className="bar">
                      <i style={{ width: `${Math.round(pct * 100)}%` }} />
                    </span>
                  )}
                  {f.away && f.away.fraction === 0 && f.work && <span className="tag">{M.AVAILABILITY_WORDS[f.away.reason]}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="rv-cal-day">
          <div className="rv-cal-day-head">
            <strong>{longDate(day)}</strong>
            <small>
              {!sel.work
                ? "Day off"
                : sel.away && sel.away.fraction === 0
                  ? M.AVAILABILITY_WORDS[sel.away.reason] || "Away"
                  : `${Math.round(sel.assigned)}h of ${Math.round(sel.capacity)}h assigned`}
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
      {logging && !readOnly && (
        <div className="rv-timeoff">
          <div className="rv-timeoff-row">
            <span className="rv-label">Dates</span>
            <span className="rv-range">
              {range.from ? (
                <>
                  <strong>{M.fmt(range.from)}</strong>
                  {range.to && range.to !== range.from && (
                    <>
                      {" "}
                      – <strong>{M.fmt(range.to)}</strong>
                    </>
                  )}
                </>
              ) : (
                "Click the first and last day on the calendar, or pick a preset"
              )}
            </span>
          </div>
          <div className="rv-timeoff-row">
            <span className="rv-label">Reason</span>
            <div className="rv-seg small" role="radiogroup" aria-label="Reason">
              {AVAILABILITY_REASONS.map((r) => (
                <button key={r} role="radio" aria-checked={reason === r} className={reason === r ? "on" : ""} onClick={() => setReason(r)}>
                  {WORDS[r]}
                </button>
              ))}
            </div>
          </div>
          <div className="rv-timeoff-row">
            <span className="rv-label">Availability</span>
            <div className="rv-seg small" role="radiogroup" aria-label="Availability">
              {[
                [0, "Away all day"],
                [0.5, "Half days"],
              ].map(([v, t]) => (
                <button key={t} role="radio" aria-checked={fraction === v} className={fraction === v ? "on" : ""} onClick={() => setFraction(v as number)}>
                  {t}
                </button>
              ))}
            </div>
            <input className="rv-text" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
      )}
      <footer className="rv-cal-foot">
        <div className="rv-legend">
          <span className="free">Free</span>
          <span className="part">Partly booked</span>
          <span className="is-full">Fully booked</span>
          <span className="over">Over / blocked</span>
          <span className="pto">PTO / leave</span>
        </div>
        <span className="rv-cal-totals">
          {totals.work} working days · {Math.round(totals.capacity)}h available · {Math.round(totals.assigned)}h assigned
          {totals.away ? ` · ${totals.away} day${totals.away === 1 ? "" : "s"} away` : ""}
        </span>
        {!readOnly &&
          (logging ? (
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
                Save time off
              </button>
            </span>
          ) : (
            <button
              className="rv-btn primary sm"
              onClick={() => {
                setLogging(true);
                // The selected day is the one-day default; the next click on
                // the calendar starts a new range, the one after ends it.
                setRange({ from: day, to: day });
              }}
            >
              <CalendarPlus size={14} />
              Log time off
            </button>
          ))}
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
  focus: Member | { id: string; name: string; title: string } | null;
  members: Member[];
  onOpenMember?: (id: string) => void;
}) {
  const r = reportingLine(teamId),
    team = M.team(teamId),
    focusIsManager = focus && r.manager && focus.id === r.manager.id,
    chain = [
      r.leader && { who: r.leader, role: "Leadership" },
      r.portfolio && { who: r.portfolio, role: "Portfolio manager" },
      r.manager && {
        who: r.manager,
        role: "Team manager",
        note: r.sharedWith.length ? `Also manages ${r.sharedWith.join(", ")}` : null,
      },
    ].filter(Boolean) as { who: any; role: string; note?: string | null }[];
  return (
    <div className="rv-org">
      <div className="rv-org-chain">
        {chain.map((n, i) => (
          <div key={n.who.id} className={"rv-org-node" + (focusIsManager && n.who.id === r.manager?.id ? " focus" : "")}>
            {i > 0 && <span className="rv-org-line" aria-hidden="true" />}
            <Monogram name={n.who.name} size={38} />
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
            <Monogram name={focus.name} size={38} />
            <span>
              <small>{team?.name}</small>
              <strong>{focus.name}</strong>
              <em>{focus.title}</em>
            </span>
          </div>
        )}
        <div className="rv-org-reports">
          <span className="rv-org-line" aria-hidden="true" />
          <small>{focusIsManager ? `Direct reports · ${team?.name}` : "Works alongside"}</small>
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
          Launch coordination
        </h4>
        <p>Dotted lines: they direct the launch work, not the person.</p>
        {[r.program && { who: r.program, role: "Program manager" }, r.project && { who: r.project, role: "Project manager" }]
          .filter(Boolean)
          .map((n: any) => (
            <div key={n.who.id} className="rv-org-dotted">
              <Monogram name={n.who.name} size={30} />
              <span>
                <small>{n.role}</small>
                <strong>{n.who.name}</strong>
                <em>{n.who.title}</em>
              </span>
            </div>
          ))}
        <p className="rv-fineprint">
          Derived from the data package's role assignments (team manager, portfolio manager, leadership). The package has no
          reports-to column yet; docs/role-views/proposed_schema_additions.sql proposes one.
        </p>
      </aside>
    </div>
  );
}
