/*
 * DeliveryBoard.tsx — the program manager's Deliverables tab as a board
 * (kanban-4 construction: columns of cards and a side panel with the
 * properties, the stage controls, the dependencies and the history).
 *
 * WHY (product owner, 29 Sep 2026): the Deliverables table and the
 * dependency register were hard to read; the ask was a board where a card
 * opens and approving or sending work back is one plain button, framed as
 * what a product launch needs, team by team.
 *
 * HOW:
 *  - Columns are the ERD v2 DELIVERABLE lifecycle as the data stores it:
 *    Proposed, Accepted, In progress, Delivered, Closed.
 *  - The launch path above the board is the launch's ten phases (Scope to
 *    Stabilise), each with its progress and computed health; a click
 *    filters the board to that phase. It is how a product launch is run:
 *    phase by phase, each closed by a gate.
 *  - A card is neutral. The computed status (RippleLogic.commitmentStatus,
 *    invariant I-13) is a small dot and, when it matters, a word; there are
 *    no coloured edges or tinted cards.
 *  - Who can move what follows the data's roles (rights.js): the owning
 *    team accepts, starts and delivers its own work; the program manager
 *    proposes new deliverables; leadership reads. Drag and the panel's
 *    buttons use the same rule. A delivered deliverable closes through its
 *    team's check-in once every receiving team has confirmed receipt (D08,
 *    D09); there is no program-manager review on the board (X1, round 8,
 *    decision RV7, 1 Oct 2026: the charter has no delivery review).
 *  - Every change goes through roles/store.ts: the lifecycle, a CHANGE_LOG
 *    row, an APPROVAL row for a decision, and a notification to the other
 *    side, so the team manager's page shows it at once.
 *  - Connected to the Ripple service (since the merge with main, 1 Oct
 *    2026), the service's rule applies: the owning team, or the program
 *    manager (Aneesh, 2 Oct 2026, a named D06 exception recorded in
 *    decisions.md), moves a deliverable forward only, through a check-in
 *    (store.ts LIVE_MOVES); proposing is shown disabled with the reason
 *    (store.ts NOT_CONNECTED) until the service has the endpoint.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  GripVertical,
  PanelRightOpen,
  Plus,
  Play,
  X,
  PackageCheck,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Icon, Status } from "../App";
import * as M from "../model";
import { phaseShort } from "./api";
import { LIFECYCLE_WORD, NOT_CONNECTED, NewDeliverable, proposeDeliverable, setLifecycle } from "./store";
import { Monogram } from "./kit";

type Stage = "PROPOSED" | "ACCEPTED" | "IN_PROGRESS" | "DELIVERED" | "CLOSED";
const STAGES: { key: Stage; label: string; hint: string }[] = [
  { key: "PROPOSED", label: "Proposed", hint: "Waiting for the team" },
  { key: "ACCEPTED", label: "Accepted", hint: "Committed, not started" },
  { key: "IN_PROGRESS", label: "In progress", hint: "Being built" },
  { key: "DELIVERED", label: "Delivered", hint: "Closes when receiving teams confirm" },
  { key: "CLOSED", label: "Closed", hint: "Received and done" },
];
const stageOf = (state: string): Stage | "CANCELLED" => (state === "DRAFT" ? "PROPOSED" : (state as any));
const UNIT: Record<string, string> = {
  CHECKLIST_ITEM: "checklist items",
  ITEM: "items",
  ATTRIBUTE_GROUP: "attribute groups",
  RULE: "rules",
  SERVICE: "services",
  PERCENT: "%",
};
export const progressWord = (c: any) => {
  const u = c.latest_update;
  if (!u?.total) return c.state === "PROPOSED" || c.state === "ACCEPTED" ? "Not started" : `${M.pct(c)}%`;
  return u.unit === "PERCENT" ? `${u.done}%` : `${u.done} of ${u.total} ${UNIT[u.unit] || "items"}`;
};
export const STATUS_WORD: Record<string, string> = {
  on_plan: "On track",
  at_risk: "At risk",
  blocked: "Blocked",
  done: "Complete",
  cancelled: "Cancelled",
  none: "No work",
};

const has = (me: any, role: string) => (me?.roles || []).some((r: any) => r.role === role);
const byStart = (a: any, b: any) =>
  a.planned_start.localeCompare(b.planned_start) || String(a.label).localeCompare(String(b.label), undefined, { numeric: true });
/*
 * h63 (round 11): the launch path in the lifecycle's own order, L0 to L9
 * (04_ §2), the order the Timeline lists its phases in. Sorting by planned
 * start put L6 (from 8 Feb) before L5 (from 1 Mar). Every phase that contains
 * the snapshot still reads "now"; three do, which is the data.
 */
const byLabel = (a: any, b: any) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true });

export default function DeliveryBoard({
  p,
  items,
  me,
  update,
  state,
  openFull,
}: {
  p: any;
  items: any[];
  me: any;
  update: (fn: (s: any) => void, msg?: string | null) => void;
  state: any;
  openFull: (id: string) => void;
}) {
  const [sel, setSel] = useState<string | null>(null),
    [phase, setPhase] = useState<string>("all"),
    [dragging, setDragging] = useState<string | null>(null),
    [over, setOver] = useState<Stage | null>(null),
    [flash, setFlash] = useState<string | null>(null),
    [adding, setAdding] = useState(false),
    [ghost, setGhost] = useState<{ id: string; x: number; y: number; w: number } | null>(null),
    drag = useRef<any>(null),
    justDragged = useRef(false),
    dropRef = useRef<(id: string, col: Stage) => void>(() => {}),
    board = useRef<HTMLDivElement>(null);
  const data = p.data,
    all = data.commitments,
    byId = (id: string) => all.find((c: any) => c.id === id),
    selected = sel ? byId(sel) || null : null,
    isPM = has(me, "PROGRAM_MANAGER");

  useEffect(() => {
    const fn = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  const deps = useMemo(() => {
    const waits: Record<string, any[]> = {},
      unblocks: Record<string, any[]> = {};
    for (const d of data.dependencies) {
      (waits[d.successor] = waits[d.successor] || []).push(d);
      (unblocks[d.predecessor] = unblocks[d.predecessor] || []).push(d);
    }
    return { waits, unblocks };
  }, [data]);
  const openWaits = (c: any) => (deps.waits[c.id] || []).filter((d: any) => !M.done(byId(d.predecessor) || {})).length;

  /*
   * The one rule for a stage change (drag, and the panel's buttons). The
   * owning team moves its own card forward to Delivered, and so does the
   * program manager (Aneesh, 2 Oct 2026: "cards move as Aryan intended";
   * connected, the service records the program manager's move as a
   * stage-only check-in and tells the team, a named D06 exception); nobody
   * but the team accepts a proposal; nobody closes a card or moves delivered
   * work back from the board: a deliverable closes through its team's
   * check-in ("Full details and check-ins") once every receiving team has
   * confirmed receipt. Connected, every move is forward only (D09).
   */
  const own = (c: any) => M.editable(c, me);
  function allowed(c: any, to: Stage): { ok: boolean; why?: string; kind?: any } {
    const from = stageOf(c.state);
    if (from === to || from === "CANCELLED" || me.view === "P3") return { ok: false };
    const order = STAGES.map((s) => s.key),
      fwd = order.indexOf(to) > order.indexOf(from as Stage);
    if (M.LIVE) {
      if (!own(c) && !isPM) return { ok: false, why: `Only ${M.team(c.owner_team_id)?.name} moves this deliverable.` };
      if (!fwd) return { ok: false, why: "Work moves forward only; moving it back needs a rebaseline approval." };
      if (to === "CLOSED") return { ok: false, why: "A deliverable closes through its team's check-in once every receiving team has confirmed receipt." };
      if (from === "PROPOSED" && !own(c)) return { ok: false, why: `Only ${M.team(c.owner_team_id)?.name} can accept this.` };
      if (from === "PROPOSED" && to !== "ACCEPTED") return { ok: false, why: "Accept it first." };
      return { ok: true, kind: to === "ACCEPTED" ? "accepted" : to === "DELIVERED" ? "delivered" : "started" };
    }
    if (from === "PROPOSED")
      return own(c) && to === "ACCEPTED"
        ? { ok: true, kind: "accepted" }
        : { ok: false, why: `Only ${M.team(c.owner_team_id)?.name} can accept this.` };
    if (to === "PROPOSED") return { ok: false, why: "Accepted work cannot go back to proposed." };
    if (to === "CLOSED") return { ok: false, why: "A deliverable closes through its team's check-in once every receiving team has confirmed receipt." };
    if (!fwd)
      return from === "DELIVERED" || from === "CLOSED"
        ? { ok: false, why: "Delivered work moves forward only; moving it back needs a rebaseline approval." }
        : isPM || own(c)
          ? { ok: true, kind: "moved" }
          : { ok: false };
    return own(c) || isPM ? { ok: true, kind: to === "DELIVERED" ? "delivered" : "started" } : { ok: false };
  }

  // Pointer dragging (mouse and pen); touch uses the panel's buttons.
  dropRef.current = (id, col) => {
    const c = byId(id);
    if (!c) return;
    const a = allowed(c, col);
    if (!a.ok) {
      if (a.why) setSel(c.id);
      return;
    }
    setLifecycle(update, p.id, c, col, me, a.kind);
  };
  const colAt = (x: number, y: number) =>
    ((document.elementFromPoint(x, y) as HTMLElement | null)?.closest("[data-col]") as HTMLElement | null)?.dataset.col as
      | Stage
      | undefined;
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      if (!d.started) {
        if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) return;
        d.started = true;
        setDragging(d.id);
      }
      setGhost({ id: d.id, x: e.clientX - d.dx, y: e.clientY - d.dy, w: d.w });
      setOver(colAt(e.clientX, e.clientY) || null);
    };
    const end = (e: PointerEvent | null) => {
      const d = drag.current;
      drag.current = null;
      if (!d || !d.started) return;
      justDragged.current = true;
      window.setTimeout(() => (justDragged.current = false), 0);
      const col = e ? colAt(e.clientX, e.clientY) : undefined;
      setDragging(null);
      setGhost(null);
      setOver(null);
      if (col) dropRef.current(d.id, col);
    };
    const up = (e: PointerEvent) => end(e),
      cancel = () => end(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, []);

  const goTo = (id: string) => {
    setSel(id);
    setFlash(id);
    window.setTimeout(() => setFlash(null), 1400);
    requestAnimationFrame(() =>
      board.current?.querySelector(`[data-card="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }),
    );
  };

  // The launch path: one step per phase, in order.
  const phases = useMemo(
    () =>
      [...data.phases].sort(byLabel).map((ph: any) => {
        const its = all.filter((c: any) => c.phase_id === ph.id && c.state !== "CANCELLED"),
          levels = its.map((c: any) => M.status(c, data).level),
          done = its.filter(M.done).length;
        return {
          ph,
          total: its.length,
          done,
          level: !its.length
            ? "none"
            : done === its.length
              ? "done"
              : levels.includes("blocked")
                ? "blocked"
                : levels.includes("at_risk")
                  ? "at_risk"
                  : "on_plan",
          now: ph.planned_start <= M.SNAPSHOT && M.SNAPSHOT <= ph.planned_end,
        };
      }),
    [data, all],
  );
  const shown = items.filter((c) => phase === "all" || c.phase_id === phase),
    columns = STAGES.map((st) => ({ ...st, cards: shown.filter((c) => stageOf(c.state) === st.key) })),
    cancelled = shown.filter((c) => c.state === "CANCELLED");

  return (
    <div className="kb" ref={board}>
      <div className="kb-top">
        <nav className="kb-path" aria-label="Launch phases">
          <button className={"kb-step all" + (phase === "all" ? " on" : "")} onClick={() => setPhase("all")} aria-pressed={phase === "all"}>
            <small>Launch</small>
            <strong>All</strong>
            <small>{items.length}</small>
          </button>
          {phases.map(({ ph, total, done, level, now }) => (
            <button
              key={ph.id}
              className={"kb-step" + (phase === ph.id ? " on" : "") + (now ? " now" : "")}
              onClick={() => setPhase(phase === ph.id ? "all" : ph.id)}
              aria-pressed={phase === ph.id}
              title={`${ph.label} · ${ph.name} · ${M.fmt(ph.planned_start)} – ${M.fmt(ph.planned_end)} · ${STATUS_WORD[level]}`}
            >
              <small>
                <i className={"kb-dot " + level} />
                {ph.label}
                {now ? " · now" : ""}
              </small>
              <strong>{phaseShort(ph)}</strong>
              <small>
                {done} of {total}
              </small>
            </button>
          ))}
        </nav>
      </div>

      {/*
        h64 (round 11): the columns are the stage the owning team records
        (D09: stage stored, health computed); the chips above filter by health.
      */}
      <div className="eyebrow kb-stage-label" aria-hidden="true">
        STAGE
      </div>
      <div className={"kb-body" + (selected ? " has-panel" : "")}>
        <div className="kb-cols">
          {columns.map((col) => {
            const flag =
                col.key === "PROPOSED" && col.cards.some(own)
                  ? "Accept"
                  : null,
              /*
               * h64: delivered or closed work whose health is not complete (it
               * feeds a gate that is late or blocked), counted beside the column's
               * number, so the stage count and the health chips can be told apart.
               */
              notDone =
                col.key === "DELIVERED" || col.key === "CLOSED"
                  ? (["at_risk", "blocked"] as const)
                      .map((lv) => [lv, col.cards.filter((c) => M.status(c, data).level === lv).length] as const)
                      .filter(([, n]) => n > 0)
                      .map(([lv, n]) => `${n} ${STATUS_WORD[lv].toLowerCase()}`)
                  : [];
            return (
              <section key={col.key} data-col={col.key} className={"kb-col" + (over === col.key ? " over" : "")} aria-label={`${col.label}, ${col.cards.length}`}>
                <header className="kb-col-head">
                  <strong>{col.label}</strong>
                  <span className="kb-count">{col.cards.length}</span>
                  {notDone.length > 0 && <span className="kb-count-note">· {notDone.join(" · ")}</span>}
                  {flag && <span className="kb-flag">{flag}</span>}
                  {/* A new deliverable starts in Proposed, so it is added here. */}
                  {col.key === "PROPOSED" && isPM && (
                    <button
                      className="kb-add"
                      onClick={() => setAdding(true)}
                      disabled={M.LIVE}
                      aria-label="New deliverable"
                      title={M.LIVE ? NOT_CONNECTED.propose : "New deliverable"}
                    >
                      <Plus size={15} />
                    </button>
                  )}
                </header>
                <div className="kb-col-body">
                  {col.cards.map((c) => (
                    <Card
                      key={c.id}
                      c={c}
                      data={data}
                      showPhase={phase === "all"}
                      selected={sel === c.id}
                      dragging={dragging === c.id}
                      flash={flash === c.id}
                      waits={openWaits(c)}
                      movable={me.view !== "P3" && (isPM || own(c))}
                      onPointerDown={(e: React.PointerEvent<HTMLElement>) => {
                        if (me.view === "P3" || !(isPM || own(c)) || e.button !== 0 || e.pointerType === "touch") return;
                        const r = e.currentTarget.getBoundingClientRect();
                        drag.current = { id: c.id, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, started: false };
                      }}
                      onOpen={() => !justDragged.current && setSel(c.id)}
                    />
                  ))}
                  {!col.cards.length &&
                    (col.key === "PROPOSED" && isPM && !dragging && M.LIVE ? (
                      <div className="kb-empty">{NOT_CONNECTED.propose}</div>
                    ) : col.key === "PROPOSED" && isPM && !dragging ? (
                      <button className="kb-empty add" onClick={() => setAdding(true)}>
                        <Plus size={14} />
                        New deliverable
                      </button>
                    ) : (
                      <div className="kb-empty">{dragging ? "Drop here" : col.hint}</div>
                    ))}
                </div>
              </section>
            );
          })}
        </div>
        {selected && (
          <Detail
            key={selected.id}
            c={selected}
            p={p}
            state={state}
            deps={deps}
            isPM={isPM}
            own={own(selected)}
            onClose={() => setSel(null)}
            onMove={(to: Stage, kind: any) => setLifecycle(update, p.id, selected, to, me, kind)}
            onGo={goTo}
            openFull={openFull}
          />
        )}
      </div>
      {cancelled.length > 0 && (
        <div className="kb-tray">
          <span>Cancelled</span>
          {cancelled.map((c) => (
            <button key={c.id} onClick={() => setSel(c.id)}>
              {c.label} · {c.name}
            </button>
          ))}
        </div>
      )}
      {ghost && (
        <div className="kb-ghost" style={{ left: ghost.x, top: ghost.y, width: ghost.w }} aria-hidden="true">
          <small>{byId(ghost.id)?.label}</small>
          <strong>{byId(ghost.id)?.name}</strong>
          <span>{over ? (allowed(byId(ghost.id), over).ok ? `Move to ${LIFECYCLE_WORD[over]}` : "Not allowed here") : "Drop on a column"}</span>
        </div>
      )}
      {isPM && (
        <NewDeliverableDialog
          open={adding}
          onClose={() => setAdding(false)}
          p={p}
          onSubmit={(d) => {
            proposeDeliverable(update, p, d, me);
            setAdding(false);
            setPhase("all");
          }}
        />
      )}
    </div>
  );
}

function Card({ c, data, showPhase, selected, dragging, flash, waits, movable, onPointerDown, onOpen }: any) {
  const st = M.status(c, data),
    team = M.team(c.owner_team_id),
    fc = c.latest_update?.forecast || c.planned_end,
    late = fc > c.planned_end && !M.done(c),
    ph = data.phases.find((x: any) => x.id === c.phase_id),
    gate = data.milestones.find((m: any) => m.id === c.feeds_milestones?.[0]),
    flagged = st.level === "at_risk" || st.level === "blocked";
  return (
    <article
      data-card={c.id}
      data-movable={movable || undefined}
      className={["kb-card", selected ? "selected" : "", dragging ? "dragging" : "", flash ? "flash" : ""].join(" ")}
      tabIndex={0}
      role="button"
      aria-pressed={selected}
      aria-label={`${c.label} ${c.name}, ${team?.name}, ${LIFECYCLE_WORD[c.state] || c.state}, ${STATUS_WORD[st.level]}`}
      onPointerDown={onPointerDown}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      {/*
        h65 (round 11): the deliverable's name first, then its code where the
        Deliverables table puts it, as the small label (with the phase only
        when every phase is shown, since a chosen phase already names it), and
        the gate it feeds as the tag. The codes stay searchable (29 Sep).
      */}
      <div className="kb-card-top">
        <strong className="kb-card-title">{c.name}</strong>
        {movable && <GripVertical size={14} className="kb-grip" aria-hidden="true" />}
      </div>
      <div className="kb-card-meta">
        <span className="kb-id">{c.label}</span>
        {showPhase && <span className="kb-phase">{phaseShort(ph)}</span>}
        {gate && (
          <span className="kb-tag" title={`Feeds ${gate.label} ${gate.name}`}>
            {gate.label}
          </span>
        )}
      </div>
      <div className="kb-card-team">
        <Icon name={team?.icon} size={13} />
        {team?.name}
      </div>
      {c.latest_update?.total > 0 && !M.done(c) && (
        <div className="kb-meter" title={progressWord(c)}>
          <i style={{ width: `${M.pct(c)}%` }} />
        </div>
      )}
      <div className="kb-card-foot">
        <span className={"kb-due" + (late ? " late" : "")} title={late ? `Forecast ${M.fmt(fc)}, planned ${M.fmt(c.planned_end)}` : "Due"}>
          {M.fmt(fc)}
        </span>
        {/*
          h66 (round 11): what the branch icon and number meant, in words, as
          the What-if's reasons say it (h41): "waits on 1" unfinished deliverable.
          The panel's "Waiting on" counts the same unfinished ones.
        */}
        {waits > 0 && (
          <span className="kb-waits" title={`Waiting on ${waits} unfinished deliverable${waits === 1 ? "" : "s"}`}>
            waits on {waits}
          </span>
        )}
        {/* h55: the status word is the workspace's Status (App.tsx 243), as in every table. */}
        {flagged && <Status value={st.level} />}
        <span className="kb-owner" title={team?.manager}>
          <Monogram name={team?.manager || "?"} size={22} />
        </span>
      </div>
    </article>
  );
}

function Detail({ c, p, state, deps, isPM, own, onClose, onMove, onGo, openFull }: any) {
  const [showAll, setShowAll] = useState(false);
  const data = p.data,
    st = M.status(c, data),
    team: any = M.team(c.owner_team_id),
    stage = stageOf(c.state) as Stage,
    fc = c.latest_update?.forecast || c.planned_end,
    lateBy = M.days(c.planned_end, fc),
    phase = data.phases.find((x: any) => x.id === c.phase_id),
    gate = data.milestones.find((m: any) => m.id === c.feeds_milestones?.[0]),
    byId = (id: string) => data.commitments.find((x: any) => x.id === id),
    waits = (deps.waits[c.id] || []).map((d: any) => ({ d, other: byId(d.predecessor) })),
    unblocks = (deps.unblocks[c.id] || []).map((d: any) => ({ d, other: byId(d.successor) }));

  // History: this browser's lifecycle moves (CHANGE_LOG) first, then the
  // package's own state changes and check-ins, newest first in each group.
  const thread = useMemo(() => {
    const aprs = state.approvals || [];
    const local = (state.changeLog || [])
        .filter((l: any) => l.record_id === c.id && l.project_id === p.id)
        .map((l: any) => {
          const apr = aprs.find((a: any) => a.target_id === c.id && Math.abs(Date.parse(a.as_of) - Date.parse(l.changed_at)) < 2000);
          return {
            id: l.log_id,
            who: M.person(l.changed_by)?.name || l.changed_by,
            at: l.changed_at,
            text: `${LIFECYCLE_WORD[l.old_value] || l.old_value} → ${LIFECYCLE_WORD[l.new_value] || l.new_value}`,
            quote: apr?.rationale || null,
            local: true,
          };
        }),
      hist = [
        ...M.HISTORY.status_history
          .filter((h: any) => h.entity === "COMMITMENT" && h.record_id === c.id)
          .map((h: any) => ({ id: h.id, who: M.userName(h.by), at: h.at, text: `${M.stateWord(h.from)} → ${M.stateWord(h.to)}`, quote: null })),
        ...M.HISTORY.progress_updates
          .filter((u: any) => u.commitment_id === c.id)
          .map((u: any) => ({
            id: u.id,
            who: M.userName(M.roleAssignment(u.by_role)?.user_id),
            at: u.as_of,
            text: `Check-in · ${u.done} of ${u.total} · forecast ${M.fmt(u.forecast)}`,
            quote: u.narrative,
          })),
      ];
    const desc = (a: any, b: any) => b.at.localeCompare(a.at);
    return [...local.sort(desc), ...hist.sort(desc)];
  }, [state.changeLog, state.approvals, c.id, p.id]);

  const when = (t: any) => {
    if (!t.local) return M.fmt(t.at.slice(0, 10));
    const mins = Math.round((Date.now() - Date.parse(t.at)) / 60000);
    return mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : `${Math.round(mins / 60)} h ago`;
  };

  // The one next step for this person at this stage, as a plain button.
  const next: { label: string; to: Stage; kind: any; icon: any } | null =
    stage === "PROPOSED" && own
      ? { label: "Accept", to: "ACCEPTED", kind: "accepted", icon: Check }
      : stage === "ACCEPTED" && (own || isPM)
        ? { label: "Start", to: "IN_PROGRESS", kind: "started", icon: Play }
        : stage === "IN_PROGRESS" && (own || isPM)
          ? { label: "Mark delivered", to: "DELIVERED", kind: "delivered", icon: PackageCheck }
          : null;

  return (
    <aside className="kb-panel" aria-label={`${c.label} details`}>
      <div className="kb-panel-head">
        <span className="kb-id">{c.label}</span>
        <span className="kb-state">{LIFECYCLE_WORD[c.state] || c.state}</span>
        <button className="kb-x" aria-label="Close" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <h3 className="kb-panel-title">{c.name}</h3>
      <div className="kb-why">
        <i className={"kb-dot " + st.level} />
        <span>
          <strong>{STATUS_WORD[st.level]}</strong>
          {(st.level === "at_risk" || st.level === "blocked") && <small>{st.reason}</small>}
        </span>
      </div>

      <dl className="kb-props">
        <div>
          <dt>Team</dt>
          <dd>
            <Icon name={team?.icon} size={14} />
            {team?.name}
          </dd>
        </div>
        <div>
          <dt>Phase</dt>
          <dd>
            {phase?.label} · {phaseShort(phase)}
            {gate ? ` → ${gate.label}` : ""}
          </dd>
        </div>
        <div>
          <dt>Window</dt>
          <dd>
            {M.fmt(c.planned_start)} – {M.fmt(c.planned_end)}
          </dd>
        </div>
        <div>
          <dt>Forecast</dt>
          <dd className={lateBy > 0 && !M.done(c) ? "late" : ""}>
            {M.fmt(fc)}
            {lateBy > 0 && !M.done(c) ? ` · ${lateBy} d late` : ""}
          </dd>
        </div>
        <div>
          <dt>Progress</dt>
          <dd>{progressWord(c)}</dd>
        </div>
      </dl>

      {next && (
        <div className="kb-actions">
          <button className="rv-btn primary" onClick={() => onMove(next.to, next.kind)}>
            <next.icon size={15} />
            {next.label}
          </button>
        </div>
      )}
      {stage === "PROPOSED" && !own && <p className="kb-note">Waiting for {team?.manager} to accept.</p>}

      <section className="kb-block">
        <h4>
          {/* h66: the unfinished ones, as the card's "waits on n"; a finished one is listed as "Ready". */}
          Waiting on <em>{waits.filter((w: any) => !M.done(w.other || {})).length}</em>
        </h4>
        {waits.length ? (
          waits.map(({ d, other }: any) => <DepRow key={d.id} other={other} data={data} onGo={onGo} dir="in" selfDone={M.done(c)} />)
        ) : (
          <p className="kb-none">Nothing. Ready when the team is.</p>
        )}
      </section>
      <section className="kb-block">
        <h4>
          Unblocks <em>{unblocks.length}</em>
        </h4>
        {unblocks.length ? (
          unblocks.map(({ d, other }: any) => <DepRow key={d.id} other={other} data={data} onGo={onGo} dir="out" selfDone={M.done(c)} />)
        ) : (
          <p className="kb-none">No deliverable waits on this one.</p>
        )}
      </section>
      {!!c.acceptance_criteria?.length && (
        <section className="kb-block">
          <h4>Done when</h4>
          {c.acceptance_criteria.map((ac: any, i: number) => (
            <div key={ac.id || i} className={"kb-ac" + (ac.state === "MET" ? " met" : "")}>
              <Icon name={ac.state === "MET" ? "CircleCheck" : "Circle"} size={14} />
              {ac.text}
            </div>
          ))}
        </section>
      )}
      <section className="kb-block">
        <h4>History</h4>
        {(showAll ? thread : thread.slice(0, 4)).map((t: any) => (
          <div key={t.id} className="kb-event">
            <Monogram name={t.who || "?"} size={24} />
            <div>
              <span className="kb-event-head">
                <strong>{t.who}</strong>
                <small>{when(t)}</small>
              </span>
              <span>{t.text}</span>
              {t.quote && <p>“{t.quote}”</p>}
            </div>
          </div>
        ))}
        {!thread.length && <p className="kb-none">No changes yet.</p>}
        {thread.length > 4 && (
          <button className="kb-more" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show less" : `Show all ${thread.length}`}
          </button>
        )}
      </section>
      <button className="rv-link kb-full" onClick={() => openFull(c.id)}>
        <PanelRightOpen size={14} />
        Full details and check-ins
      </button>
    </aside>
  );
}

function DepRow({ other, data, onGo, dir, selfDone }: any) {
  if (!other) return null;
  const st = M.status(other, data),
    t = M.team(other.owner_team_id),
    finished = M.done(other),
    ok = dir === "in" ? finished : selfDone,
    word = dir === "in" ? (finished ? "Ready" : `Due ${M.fmt(other.latest_update?.forecast || other.planned_end)}`) : selfDone ? "Handed off" : "Waiting";
  return (
    <button className="kb-dep" onClick={() => onGo(other.id)}>
      <i className={"kb-dot " + st.level} />
      <span className="kb-dep-text">
        <strong>
          {other.label} · {other.name}
        </strong>
        <small>{t?.name}</small>
      </span>
      <span className={"kb-dep-state" + (ok ? " ok" : "")}>{word}</span>
      <ArrowRight size={14} />
    </button>
  );
}

/*
 * A new deliverable, proposed to a team. Few fields, all with defaults:
 * the team, what it is (suggestions from the product-launch templates and
 * the team's own deliverables), the phase (its gate follows), the due date
 * and the effort. "Waits on" is optional.
 */
function NewDeliverableDialog({ open, onClose, p, onSubmit }: { open: boolean; onClose: () => void; p: any; onSubmit: (d: NewDeliverable) => void }) {
  const data = p.data,
    phases = useMemo(() => [...data.phases].sort(byStart), [data]),
    current =
      phases.find((x: any) => x.planned_start <= M.SNAPSHOT && M.SNAPSHOT < x.planned_end) ||
      phases.find((x: any) => x.planned_start > M.SNAPSHOT) ||
      phases[phases.length - 1],
    gateOf = (phaseId: string) => data.milestones.find((m: any) => m.phase_id === phaseId && m.kind === "GATE")?.id || null,
    // A team's default phase is where its open work is; else the phase in
    // progress at the snapshot. Its due date is the phase end (never in the
    // past) and its gate is the gate that closes the phase.
    defaultsFor = (teamId: string) => {
      const open = data.commitments
          .filter((c: any) => c.owner_team_id === teamId && !M.done(c) && c.state !== "CANCELLED")
          .sort((a: any, b: any) => b.planned_end.localeCompare(a.planned_end))[0],
        ph = (open && phases.find((x: any) => x.id === open.phase_id)) || current;
      return { phaseId: ph.id, due: ph.planned_end < M.SNAPSHOT ? M.addDays(M.SNAPSHOT, 7) : ph.planned_end, gateId: gateOf(ph.id) };
    },
    blank = (): NewDeliverable => ({ teamId: "merch", name: "", effortHours: 40, waitsOn: null, ...defaultsFor("merch") }),
    [d, setD] = useState<NewDeliverable>(blank);
  useEffect(() => {
    if (open) setD(blank());
  }, [open]);
  const set = (patch: Partial<NewDeliverable>) => setD((x) => ({ ...x, ...patch }));
  const team: any = M.team(d.teamId),
    ideas = [...(M.templates[d.teamId] || []), ...data.commitments.filter((c: any) => c.owner_team_id === d.teamId).map((c: any) => c.name)]
      .filter((v, i, a) => a.indexOf(v) === i)
      .slice(0, 5),
    gates = data.milestones.filter((m: any) => m.kind === "GATE"),
    valid = d.name.trim().length > 2 && !!d.due;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rv-dialog rv-form-dialog">
        <DialogTitle className="rv-dialog-title">New deliverable</DialogTitle>
        <DialogDescription className="rv-dialog-sub">Proposed to a team. It starts once their manager accepts.</DialogDescription>
        <form
          className="rv-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) onSubmit(d);
          }}
        >
          <label className="rv-f">
            <span>Team</span>
            <span className="rv-select">
              <select value={d.teamId} onChange={(e) => set({ teamId: e.target.value, name: "", ...defaultsFor(e.target.value) })}>
                {M.teams.map((t: any) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <label className="rv-f">
            <span>Deliverable</span>
            <input autoFocus value={d.name} placeholder="What the team will deliver" onChange={(e) => set({ name: e.target.value })} />
          </label>
          <div className="rv-suggest" aria-label="Suggestions">
            {ideas.map((t) => (
              <button type="button" key={t} className={d.name === t ? "on" : ""} onClick={() => set({ name: t })}>
                {t}
              </button>
            ))}
          </div>
          <div className="rv-grid2">
            <label className="rv-f">
              <span>Phase</span>
              <span className="rv-select">
                <select
                  value={d.phaseId}
                  onChange={(e) => {
                    const ph = phases.find((x: any) => x.id === e.target.value);
                    set({ phaseId: ph.id, due: ph.planned_end < M.SNAPSHOT ? M.addDays(M.SNAPSHOT, 7) : ph.planned_end, gateId: gateOf(ph.id) });
                  }}
                >
                  {phases.map((ph: any) => (
                    <option key={ph.id} value={ph.id}>
                      {ph.label} · {phaseShort(ph)}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <label className="rv-f">
              <span>Due</span>
              <input type="date" value={d.due} min={M.SNAPSHOT} onChange={(e) => set({ due: e.target.value })} />
            </label>
          </div>
          <div className="rv-f">
            <span>Effort</span>
            <div className="rv-seg" role="radiogroup" aria-label="Effort">
              {[16, 40, 80, 160].map((h) => (
                <button type="button" role="radio" aria-checked={d.effortHours === h} key={h} className={d.effortHours === h ? "on" : ""} onClick={() => set({ effortHours: h })}>
                  {h} h
                </button>
              ))}
            </div>
          </div>
          <div className="rv-grid2">
            <label className="rv-f">
              <span>Feeds gate</span>
              <span className="rv-select">
                <select value={d.gateId || ""} onChange={(e) => set({ gateId: e.target.value || null })}>
                  <option value="">None</option>
                  {gates.map((m: any) => (
                    <option key={m.id} value={m.id}>
                      {m.label} · {m.name}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <label className="rv-f">
              <span>Waits on</span>
              <span className="rv-select">
                <select value={d.waitsOn || ""} onChange={(e) => set({ waitsOn: e.target.value || null })}>
                  <option value="">Nothing</option>
                  {data.commitments
                    .filter((c: any) => !M.done(c) && c.state !== "CANCELLED")
                    .map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.label} · {c.name}
                      </option>
                    ))}
                </select>
              </span>
            </label>
          </div>
          <div className="rv-form-foot">
            <span className="rv-muted">Goes to {team?.manager}</span>
            <button type="button" className="rv-btn ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="rv-btn primary" disabled={!valid}>
              Propose
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
