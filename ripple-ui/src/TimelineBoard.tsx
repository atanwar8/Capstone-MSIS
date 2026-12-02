import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Icon, Status } from "./App";
import { ZoomControls } from "./Panels";
import * as M from "./model";
const BASE = 20,
  HEAD_H = 58,
  LANE_H = 104,
  PAD = 10,
  tones = ["#f08a4b", "#9d8fff", "#5b8def", "#4fcb96", "#f06a8a", "#efa520"],
  MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" "),
  clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)),
  latest = (list) => list.reduce((m, d) => (d > m ? d : m)),
  earliest = (list) => list.reduce((m, d) => (d < m ? d : m)),
  utc = (d) => new Date(d + "T12:00:00Z");
// A deliverable's forecast end: computed, else reported, else planned.
const fcOf = (c) => c.forecast?.end || c.latest_update?.forecast || c.planned_end;
// One card per phase: its planned window plus rolled-up delivery facts.
function chunksOf(p) {
  return [...p.data.phases]
    .sort(
      (a, b) =>
        a.planned_start.localeCompare(b.planned_start) ||
        String(a.label).localeCompare(String(b.label), undefined, {
          numeric: true,
        }),
    )
    .map((ph, i) => {
      const items = p.data.commitments.filter(
          (c) => c.phase_id === ph.id && c.state !== "CANCELLED",
        ),
        levels = items.map((c) => M.status(c, p.data).level);
      return {
        id: ph.id,
        label: ph.label,
        name: ph.name,
        start: ph.planned_start,
        end: ph.planned_end,
        // h87 (A/B round 14): the phase ends when its last deliverable is
        // forecast to end. The service's computed forecast (services/schedule.py:
        // absences, moves and dependencies included) comes first, then the
        // team's reported forecast, then the plan, the order deps.ts uses, so a
        // person away or moved off grows the card the moment it is recorded.
        forecast: latest([
          ph.planned_end,
          ...items.map(fcOf),
        ]),
        items,
        done: items.filter(M.done).length,
        teams: new Set(items.map((c) => c.owner_team_id)).size,
        managers: Array.from(
          new Set<string>(
            items.map((c) => M.team(c.owner_team_id)?.manager).filter(Boolean),
          ),
        ),
        status:
          items.length && items.every(M.done)
            ? "done"
            : levels.includes("blocked")
              ? "blocked"
              : levels.includes("at_risk")
                ? "at_risk"
                : "on_plan",
        tone: tones[i % tones.length],
      };
    });
}
// Stack cards into lanes with a day of breathing room; pinned lanes win, the dragged card first.
function pack(list, first) {
  const lanes = [],
    out = {},
    num = (d) => M.days(M.SNAPSHOT, d),
    free = (l, s, e) =>
      !(lanes[l] || []).some(([a, b]) => s <= b + 1 && e >= a - 1),
    place = (c, want) => {
      const s = num(c.start),
        e = num(c.vend || c.end);
      let l = want;
      while (!free(l, s, e)) l++;
      (lanes[l] = lanes[l] || []).push([s, e]);
      out[c.id] = l;
    };
  list
    .filter((c) => c.lane != null)
    .sort((a, b) =>
      a.id === first ? -1 : b.id === first ? 1 : a.start.localeCompare(b.start),
    )
    .forEach((c) => place(c, Math.max(0, c.lane)));
  list
    .filter((c) => c.lane == null)
    .sort((a, b) => a.start.localeCompare(b.start))
    .forEach((c) => place(c, 0));
  return { lane: out, count: Math.max(1, lanes.length) };
}
/*
 * Team lanes for the selected phase (wireframe proposal P7; built 17 Sep
 * 2026 in the construction Aneesh picked in design-lab round 4, F07 A).
 *
 * WHY: the sponsors said it twice — integration and testing appear as one
 * bar on the board, so the team that is late is invisible until the phase
 * itself slips. The phase's own deliverables are one per team (the test-exit
 * commitments, plus the security and resilience checks), so the information
 * is there; the board just never split it.
 *
 * HOW: one thin bar per deliverable on the phase's own day scale, the board's
 * grammar rather than a second list: the planned window is the solid bar
 * coloured by the deliverable's computed status, and where the owning team's
 * forecast runs past its planned end, a striped amber tail carries the
 * forecast date. Week ticks above, the phase window as the frame. Clicking a
 * lane opens that deliverable; without `open` (the employee's read-only
 * timeline, 7 Oct 2026) a lane is a plain row, so nothing looks clickable
 * that is not. Status is computed live (I-13).
 */
function PhaseLanes({ phase, p, open }: any) {
  const Lane: any = open ? "button" : "div";
  const items = phase.items.map((c) => ({
      c,
      team: M.team(c.owner_team_id),
      level: M.status(c, p.data).level,
      fc: fcOf(c),
    })),
    t0 = M.addDays(
      earliest([phase.start, ...items.map((x) => x.c.planned_start)]),
      -3,
    ),
    t1 = M.addDays(latest([phase.end, ...items.map((x) => x.fc)]), 3),
    span = Math.max(1, M.days(t0, t1)),
    pos = (d) => (M.days(t0, d) / span) * 100,
    mondays = Array.from({ length: span + 1 }, (_, i) => M.addDays(t0, i)).filter(
      (d) => utc(d).getUTCDay() === 1,
    );
  return (
    <div className="tl-detail" style={{ "--tone": phase.tone } as any}>
      <div className="tl-detail-head">
        <i />
        <strong>
          {phase.label} · {phase.name}
        </strong>
        <span>
          {M.fmt(phase.start)} – {M.fmt(phase.end)} · {phase.done} of{" "}
          {items.length} complete · {phase.teams} teams
        </span>
      </div>
      <div className="tl-lanes">
        <div className="tl-lane-ticks">
          {mondays.map((d) => (
            <span key={d} style={{ left: `${pos(d)}%` }}>
              M {utc(d).getUTCDate()}
            </span>
          ))}
        </div>
        {items.map(({ c, team, level, fc }) => (
          <Lane
            key={c.id}
            className={"tl-lane" + (open ? "" : " static")}
            onClick={open ? () => open(c.id) : undefined}
            title={`${c.name} · ${team?.name}`}
          >
            <span className="tl-lane-name">
              {team?.name} · {c.label}
            </span>
            <span className="tl-lane-track">
              <span
                className={"tl-lane-bar " + level}
                style={{
                  left: `${pos(c.planned_start)}%`,
                  width: `${Math.max(1.5, pos(c.planned_end) - pos(c.planned_start))}%`,
                }}
              />
              {fc > c.planned_end && (
                <span
                  className="tl-lane-bar late"
                  style={{
                    left: `${pos(c.planned_end)}%`,
                    width: `${Math.max(1, pos(fc) - pos(c.planned_end))}%`,
                  }}
                >
                  <small>Forecast {M.fmt(fc)}</small>
                </span>
              )}
            </span>
            <Status value={level} />
          </Lane>
        ))}
      </div>
    </div>
  );
}
/*
 * Role views (29 Sep 2026): a read-only viewer sees this same board.
 * `readOnly` keeps panning, zoom and
 * the phase lanes but turns off moving and resizing cards (P3 is read-only,
 * foundation 02 §5) and shows the plan, not the program manager's saved
 * layout adjustments. `compact` shortens the lanes; `initialZoom` sets the
 * starting scale. The program manager's board is unchanged (all default).
 * 7 Oct 2026: the employee view shows the board read-only with no `open`
 * (see PhaseLanes); the leadership view that used it before is removed.
 */
export default function TimelineBoard({
  p,
  state,
  update,
  open,
  readOnly = false,
  compact = false,
  initialZoom = 1,
  // The phase whose team lanes open first (the team manager's page opens on
  // the phase of the team's next deliverable); the current phase otherwise.
  initialPhase = null,
  // 9 Oct 2026: a phase handed over from the Overview's Team progress: the
  // board scrolls to its card, opens its team lanes and outlines the card
  // until the cursor moves (onClearHighlight).
  highlight = null,
  onClearHighlight = null,
}: any) {
  const LANE = compact ? 78 : LANE_H;
  const [zoom, setZoomRaw] = useState(initialZoom),
    [drag, setDrag] = useState<any>(null),
    [sel, setSel] = useState<string | null>(initialPhase),
    [scrollX, setScrollX] = useState(0),
    scroll = useRef<HTMLDivElement>(null),
    anchorDay = useRef<number | null>(null),
    base = useMemo(() => chunksOf(p), [p]);
  const px = BASE * zoom,
    edits = (!readOnly && state.timeline?.[p.id]) || {},
    committed = base.map((c) => ({
      ...c,
      ...edits[c.id],
      edited: !!edits[c.id],
    })),
    // h87: a phase forecast to end after its planned window is drawn to its
    // forecast end (vend), so the card itself grows; packing and the board's
    // span use the grown card.
    chunks = committed
      .map((c) => (drag?.id === c.id ? { ...c, ...drag } : c))
      .map((c) => ({ ...c, vend: c.forecast > c.end && c.status !== "done" ? c.forecast : c.end })),
    t0 = M.addDays(earliest([p.start, ...committed.map((c) => c.start)]), -PAD),
    t1 = M.addDays(latest([p.target, ...chunks.map((c) => c.vend)]), PAD),
    total = M.days(t0, t1) + 1,
    x = (d) => M.days(t0, d) * px,
    packed = pack(chunks, drag?.id),
    days = Array.from({ length: total }, (_, i) => M.addDays(t0, i)),
    mondays = days
      .map((d, i) => [d, i] as [string, number])
      .filter(([d]) => utc(d).getUTCDay() === 1),
    current =
      chunks.find((c) => c.start <= M.SNAPSHOT && M.SNAPSHOT <= c.end) ||
      chunks.find((c) => c.status !== "done") ||
      chunks[0],
    selected = chunks.find((c) => c.id === sel) || current;
  const toToday = (smooth) => {
    const el = scroll.current;
    if (el)
      el.scrollTo({
        left: Math.max(0, x(M.SNAPSHOT) - el.clientWidth * 0.35),
        behavior: smooth ? "smooth" : "auto",
      });
  };
  useLayoutEffect(() => toToday(false), [p.id]);
  useEffect(() => {
    if (!highlight) return;
    setSel(highlight);
    const c = base.find((x) => x.id === highlight),
      el = scroll.current;
    if (c && el) {
      el.scrollTo({ left: Math.max(0, x(c.start) - el.clientWidth * 0.3), behavior: "smooth" });
      el.querySelector(`[data-phase="${highlight}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    let armed = false;
    const arm = setTimeout(() => (armed = true), 700),
      move = () => armed && onClearHighlight?.();
    window.addEventListener("mousemove", move);
    return () => {
      clearTimeout(arm);
      window.removeEventListener("mousemove", move);
    };
  }, [highlight]);
  // Keep the centred date in place when zooming.
  const setZoom = (next) => {
    const el = scroll.current;
    if (el) anchorDay.current = (el.scrollLeft + el.clientWidth / 2) / px;
    setZoomRaw(next);
  };
  useLayoutEffect(() => {
    const el = scroll.current;
    if (el && anchorDay.current != null) {
      el.scrollLeft = anchorDay.current * px - el.clientWidth / 2;
      anchorDay.current = null;
    }
  }, [px]);
  const save = (id, v) =>
    update((s) => {
      s.timeline = s.timeline || {};
      s.timeline[p.id] = { ...(s.timeline[p.id] || {}), [id]: v };
    }, null);
  function pan(e) {
    if (e.button !== 0) return;
    const el = scroll.current,
      board = e.currentTarget,
      x0 = e.clientX,
      left = el.scrollLeft;
    board.setPointerCapture(e.pointerId);
    board.classList.add("panning");
    const mv = (ev) => (el.scrollLeft = left - (ev.clientX - x0));
    const up = () => {
      board.classList.remove("panning");
      board.removeEventListener("pointermove", mv);
      board.removeEventListener("pointerup", up);
      board.removeEventListener("pointercancel", up);
    };
    board.addEventListener("pointermove", mv);
    board.addEventListener("pointerup", up);
    board.addEventListener("pointercancel", up);
  }
  // mode: "move" shifts dates and lane, "start"/"end" resize one edge.
  function grab(e, c, mode) {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (readOnly) {
      // Read-only: a click selects the phase (its team lanes open below);
      // nothing moves.
      if (mode === "move") setSel(c.id);
      return;
    }
    const el = e.currentTarget,
      x0 = e.clientX,
      y0 = e.clientY,
      len = M.days(c.start, c.end),
      lane0 = packed.lane[c.id],
      lanes = packed.count;
    el.setPointerCapture(e.pointerId);
    let last = null;
    const mv = (ev) => {
      const dx = ev.clientX - x0,
        dy = ev.clientY - y0;
      if (!last && Math.hypot(dx, dy) < 4) return;
      const dd = Math.round(dx / px);
      let start = c.start,
        end = c.end,
        lane = lane0;
      if (mode === "move") {
        const d = clamp(dd, M.days(c.start, t0), M.days(c.end, t1));
        start = M.addDays(c.start, d);
        end = M.addDays(c.end, d);
        lane = clamp(lane0 + Math.round(dy / LANE), 0, lanes);
      } else if (mode === "start")
        start = M.addDays(c.start, clamp(dd, M.days(c.start, t0), len));
      else end = M.addDays(c.end, clamp(dd, -len, M.days(c.end, t1)));
      last = { id: c.id, start, end, lane };
      setDrag(last);
    };
    const up = (ev) => {
      el.removeEventListener("pointermove", mv);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      if (!last) {
        if (ev.type === "pointerup") setSel(c.id);
        return;
      }
      save(c.id, { start: last.start, end: last.end, lane: last.lane });
      setDrag(null);
    };
    el.addEventListener("pointermove", mv);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }
  function onKey(e, c) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSel(c.id);
      return;
    }
    if (readOnly || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const d = e.key === "ArrowLeft" ? -1 : 1,
      end = M.addDays(c.end, d),
      lane = packed.lane[c.id];
    save(
      c.id,
      e.shiftKey
        ? { start: c.start, end: end < c.start ? c.start : end, lane }
        : { start: M.addDays(c.start, d), end, lane },
    );
  }
  const today = M.SNAPSHOT >= t0 && M.SNAPSHOT <= t1;
  return (
    <>
      <div className="tl-toolbar">
        <Button variant="outline" size="sm" onClick={() => toToday(true)}>
          <Icon name="CalendarDays" />
          Today
        </Button>
        <span className="tl-hint">
          <Icon name="MousePointer2" size={14} />
          {readOnly
            ? "Drag the board to pan. Click a phase to see each team’s part of it. Read-only."
            : "Drag the board to pan, a card to move it, or its edges to change dates. Board changes don’t alter reported forecasts."}
        </span>
        {!readOnly && Object.keys(edits).length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="tl-reset"
            onClick={() =>
              update((s) => {
                if (s.timeline) delete s.timeline[p.id];
              }, null)
            }
          >
            <Icon name="RotateCcw" />
            Reset layout
          </Button>
        )}
      </div>
      <div className={"tl-wrap" + (compact ? " tl-compact" : "") + (readOnly ? " tl-readonly" : "")}>
        <div
          className="tl-scroll"
          ref={scroll}
          onScroll={(e) => setScrollX(e.currentTarget.scrollLeft)}
        >
          <div
            className="tl-board"
            style={{
              width: total * px,
              height: HEAD_H + 14 + packed.count * LANE + (compact ? 24 : 44),
            }}
            onPointerDown={pan}
          >
            {mondays.map(([d, i], k) => (
              <div
                key={"w" + d}
                className={"tl-week" + (k % 2 ? " alt" : "")}
                style={{ left: i * px, width: 7 * px }}
              />
            ))}
            <div className="tl-head">
              {days.map((d, i) => {
                const u = utc(d),
                  soon = days
                    .slice(1, 6)
                    .some((n) => utc(n).getUTCDate() === 1);
                return (i === 0 && !soon) || u.getUTCDate() === 1 ? (
                  <span
                    key={"m" + d}
                    className="tl-month"
                    style={{ left: i * px }}
                  >
                    {MONTHS[u.getUTCMonth()]}
                  </span>
                ) : null;
              })}
              {mondays.map(([d, i]) => (
                <span key={"d" + d} className="tl-day" style={{ left: i * px }}>
                  M {utc(d).getUTCDate()}
                </span>
              ))}
            </div>
            {today && (
              <div className="tl-today" style={{ left: x(M.SNAPSHOT) + px / 2 }}>
                <span>Today · {M.fmt(M.SNAPSHOT)}</span>
              </div>
            )}
            {/*
              h17 (A/B round 4): the communicated target date as a marker on
              the board, built like the today line but grey, dashed and beneath
              the cards. Measured on the baseline at 1440: the target sat 283 px
              past the right edge at the initial scroll and appeared nowhere on
              the board, so no phase card could be read against the advertised
              date (P1: never let the advertised date drift, 02_… §3.2; P3: on
              track against the advertised date, §5.4). p.target is the
              TARGET_DATE constraint, visibility ALL; the privileged hard stop
              is deliberately not drawn (I-09). The board always spans to
              p.target plus padding, so the marker is always inside it.
            */}
            <div className="tl-target" style={{ left: x(p.target) + px / 2 }}>
              <span>Target · {M.fmt(p.target)}</span>
            </div>
            {chunks.map((c) => {
              const late = c.forecast > c.end && c.status !== "done",
                // The planned window, and the card's full width to its forecast end.
                wPlan = Math.max(24, (M.days(c.start, c.end) + 1) * px - 4),
                w = late ? Math.max(24, (M.days(c.start, c.vend) + 1) * px - 4) : wPlan,
                left = x(c.start) + 2,
                // Keep the title in view when the card starts off-screen.
                shift = clamp(scrollX - left, 0, Math.max(0, w - 200)),
                // Red when the phase is blocked, amber otherwise: the frozen status colours.
                tone = late ? (c.status === "blocked" ? "red" : "amber") : "",
                over = late ? M.days(c.end, c.forecast) : 0;
              return (
                <div
                  key={c.id}
                  data-phase={c.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${c.label} ${c.name}, ${M.fmt(c.start)} to ${M.fmt(c.end)}.${late ? ` Won't fit: forecast ${M.fmt(c.forecast)}, ${over} days late.` : ""}${readOnly ? " Enter shows its teams." : " Arrow keys move it a day; Shift changes its length."}`}
                  className={[
                    "tl-card",
                    selected?.id === c.id ? "selected" : "",
                    highlight === c.id ? "tl-highlight" : "",
                    drag?.id === c.id ? "dragging" : "",
                    w < 190 ? "compact" : "",
                    w < 90 ? "tiny" : "",
                    late ? "overrun " + tone : "",
                  ].join(" ")}
                  style={
                    {
                      left,
                      top: HEAD_H + 14 + packed.lane[c.id] * LANE,
                      width: w,
                      "--tone": c.tone,
                    } as any
                  }
                  onPointerDown={(e) => grab(e, c, "move")}
                  onKeyDown={(e) => onKey(e, c)}
                >
                  {/* h87: the days past the planned end, striped in the warning colour. */}
                  {late && <span className="tl-overrun" style={{ width: w - wPlan + 4 }} aria-hidden="true" />}
                  {!readOnly && (
                    <>
                      <span
                        className="tl-handle start"
                        onPointerDown={(e) => grab(e, c, "start")}
                      />
                      <span
                        className="tl-handle end"
                        onPointerDown={(e) => grab(e, c, "end")}
                      />
                    </>
                  )}
                  <div className="tl-card-body" style={{ marginLeft: shift }}>
                    {/* 7 Oct 2026: the phase's workstream label (phases.js) before its name. */}
                    <strong title={`${c.label} · ${c.name}`}>
                      <span className="tl-card-label">{c.label}</span>
                      {c.name}
                    </strong>
                    <div className="tl-card-meta">
                      <Icon name="Flag" size={13} />
                      {M.fmt(c.start)} – {M.fmt(c.end)}
                      <span>·</span>
                      <Status value={c.status} />
                    </div>
                    <div className="tl-card-stats">
                      <span title="Deliverables complete">
                        <Icon name="CircleCheck" size={13} />
                        {c.done}/{c.items.length}
                      </span>
                      <span title="Teams">
                        <Icon name="UsersRound" size={13} />
                        {c.teams}
                      </span>
                      {late && (
                        <span className={"late " + tone}>
                          Won't fit · forecast {M.fmt(c.forecast)} (+{over}d)
                        </span>
                      )}
                      {c.edited && <span className="tl-edited">Adjusted</span>}
                    </div>
                  </div>
                  <div className="tl-avatars" title={c.managers.join(", ")}>
                    {c.managers.slice(0, 3).map((m) => (
                      <Avatar className="avatar" key={m}>
                        <AvatarFallback>{M.initials(m)}</AvatarFallback>
                      </Avatar>
                    ))}
                    {c.managers.length > 3 && (
                      <span className="avatar-more">
                        +{c.managers.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <ZoomControls
          zoom={zoom}
          setZoom={setZoom}
          onFit={() => {
            const el = scroll.current;
            if (el) setZoom(clamp((el.clientWidth - 8) / (total * BASE), 0.4, 1.5));
          }}
        />
      </div>
      {selected && <PhaseLanes phase={selected} p={p} open={open} />}
    </>
  );
}
