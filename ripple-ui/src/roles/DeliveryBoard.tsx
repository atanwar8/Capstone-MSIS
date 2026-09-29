/*
 * DeliveryBoard.tsx — the program manager's Deliverables tab as a board
 * (kanban-4 construction: columns of cards, and a master-detail panel with
 * properties, stage controls, dependencies and an activity thread).
 *
 * WHY: the product owner, 29 Sep 2026: the Deliverables table and the
 * dependency register were "non-intuitive"; the ask was a board where a
 * card opens, and approving or sending work back is one plain button.
 *
 * HOW:
 *  - Four columns follow the commitment lifecycle the data already stores
 *    (commitments.state_code): Planned (DRAFT, PROPOSED, ACCEPTED), In
 *    progress, Delivered (waiting for review) and Approved (CLOSED).
 *    Cancelled work sits in a tray under the board.
 *  - The coloured dot and edge on a card are the computed delivery status
 *    (RippleLogic.commitmentStatus, invariant I-13), not the column.
 *  - Moving a card changes the commitment's state in the app state, the
 *    same record the rest of the workspace reads, and writes a line to
 *    state.boardLog (who, when, from, to, note). For the backend this is a
 *    status_history row (field state_code) plus, for an approval or a
 *    send-back, an approvals row on the commitment.
 *  - Dragging is pointer-based (mouse and pen) rather than HTML5 drag and
 *    drop, so it behaves the same in every browser and in automated checks;
 *    on a touch screen the "Move to" buttons in the panel do the same job.
 *  - Rights (rights.js): the program manager moves anything and is the one
 *    who approves or sends back delivered work; a team manager moves their
 *    own team's cards between Planned, In progress and Delivered;
 *    leadership reads. Dragging and the "Move to" buttons follow the same
 *    rule, so the keyboard path and the mouse path agree.
 *  - Dependencies, per card, in two plain lists: "Waiting on" (what must
 *    finish first) and "Unblocks" (who waits for this). Each row opens that
 *    card. The Dependencies tab is unchanged.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CornerUpLeft,
  GitBranch,
  GripVertical,
  MessageSquare,
  PanelRightOpen,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Icon, Status } from "../App";
import * as M from "../model";
import { Monogram } from "./kit";

type Stage = "PLANNED" | "IN_PROGRESS" | "DELIVERED" | "CLOSED";
const STAGES: { key: Stage; label: string; hint: string; state: string }[] = [
  { key: "PLANNED", label: "Planned", hint: "Accepted by the team, not started", state: "ACCEPTED" },
  { key: "IN_PROGRESS", label: "In progress", hint: "Being worked on", state: "IN_PROGRESS" },
  { key: "DELIVERED", label: "Delivered", hint: "Waiting for program-manager review", state: "DELIVERED" },
  { key: "CLOSED", label: "Approved", hint: "Reviewed and closed", state: "CLOSED" },
];
const stageOf = (state: string): Stage | "CANCELLED" =>
  state === "IN_PROGRESS" || state === "DELIVERED" || state === "CLOSED"
    ? (state as Stage)
    : state === "CANCELLED"
      ? "CANCELLED"
      : "PLANNED";
const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.key, s.label]));

const isProgram = (me: any) => (me?.roles || []).some((r: any) => r.role === "PROGRAM_MANAGER");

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
  update: (fn: (s: any) => void, msg: string | null) => void;
  state: any;
  openFull: (id: string) => void;
}) {
  const [sel, setSel] = useState<string | null>(null),
    [dragging, setDragging] = useState<string | null>(null),
    [over, setOver] = useState<Stage | null>(null),
    [flash, setFlash] = useState<string | null>(null),
    // The card whose send-back form is open (a drop out of Delivered opens it).
    [sendBack, setSendBack] = useState<string | null>(null),
    // The card following the pointer while dragging (a lightweight ghost).
    [ghost, setGhost] = useState<{ id: string; x: number; y: number; w: number } | null>(null),
    drag = useRef<any>(null),
    justDragged = useRef(false),
    dropRef = useRef<(id: string, col: Stage) => void>(() => {}),
    board = useRef<HTMLDivElement>(null);
  const data = p.data,
    all = data.commitments,
    selected = all.find((c: any) => c.id === sel) || null;

  // Close the panel with Escape, the way a sheet closes.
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
  const byId = (id: string) => all.find((c: any) => c.id === id);
  const openWaits = (c: any) =>
    (deps.waits[c.id] || []).filter((d: any) => !M.done(byId(d.predecessor) || {})).length;

  const canMove = (c: any) =>
    c.state !== "CANCELLED" && (isProgram(me) || (me.view === "P2" && M.editable(c, me)));
  const canReview = isProgram(me);

  function move(c: any, to: Stage, kind: string, note = "") {
    const target = STAGES.find((s) => s.key === to)!.state,
      from = c.state,
      team = M.team(c.owner_team_id)?.name;
    if (from === target) return;
    update(
      (s) => {
        const pr = s.projects.find((x: any) => x.id === p.id),
          cm = pr.data.commitments.find((x: any) => x.id === c.id);
        cm.state = target;
        // Delivered and approved work carries a complete checklist, so the
        // card and the progress bars never show "closed at 43 %".
        if ((target === "DELIVERED" || target === "CLOSED") && cm.latest_update?.total)
          cm.latest_update.done = cm.latest_update.total;
        s.boardLog = s.boardLog || [];
        s.boardLog.unshift({
          id: `BL-${Date.now()}`,
          projectId: p.id,
          commitmentId: c.id,
          kind,
          from,
          to: target,
          note: note.trim() || null,
          by: me.name,
          byId: me.id,
          at: new Date().toISOString(),
        });
      },
      kind === "approved"
        ? `${c.label} approved and closed`
        : kind === "sent_back"
          ? `${c.label} sent back to ${team}`
          : `${c.label} moved to ${STAGE_LABEL[to]}`,
    );
  }
  function note(c: any, text: string) {
    if (!text.trim()) return;
    update((s) => {
      s.boardLog = s.boardLog || [];
      s.boardLog.unshift({
        id: `BL-${Date.now()}`,
        projectId: p.id,
        commitmentId: c.id,
        kind: "note",
        note: text.trim(),
        by: me.name,
        byId: me.id,
        at: new Date().toISOString(),
      });
    }, null);
    toast.success("Note added");
  }
  /*
   * The one rule for a stage change, used by drag and drop and by the
   * "Move to" buttons: approving (into Approved) and sending back (out of
   * Delivered) are review decisions for the program manager; a send-back
   * needs a reason, so a drop out of Delivered opens the card at the
   * send-back form instead of moving it silently.
   */
  function request(c: any, to: Stage): "done" | "needs_reason" | "refused" {
    const from = stageOf(c.state);
    if (from === to || !canMove(c)) return "refused";
    if (to === "CLOSED") {
      if (!canReview) {
        toast.error("Only the program manager approves delivered work.");
        return "refused";
      }
      move(c, to, from === "DELIVERED" ? "approved" : "moved");
      return "done";
    }
    if (from === "DELIVERED" || from === "CLOSED") {
      if (!canReview) {
        toast.error("Only the program manager can send work back.");
        return "refused";
      }
      return "needs_reason";
    }
    move(c, to, "moved");
    return "done";
  }

  // Latest drop handler for the window listeners below.
  dropRef.current = (id, col) => {
    const c = byId(id);
    if (!c) return;
    if (request(c, col) === "needs_reason") {
      setSel(c.id);
      setSendBack(c.id);
    }
  };
  const colAt = (x: number, y: number) =>
    ((document.elementFromPoint(x, y) as HTMLElement | null)?.closest("[data-col]") as HTMLElement | null)
      ?.dataset.col as Stage | undefined;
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
    const onUp = (e: PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      if (!d || !d.started) return;
      justDragged.current = true;
      window.setTimeout(() => (justDragged.current = false), 0);
      const col = colAt(e.clientX, e.clientY);
      setDragging(null);
      setGhost(null);
      setOver(null);
      if (col) dropRef.current(d.id, col);
    };
    const onCancel = () => {
      drag.current = null;
      setDragging(null);
      setGhost(null);
      setOver(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, []);

  const goTo = (id: string) => {
    setSel(id);
    setFlash(id);
    window.setTimeout(() => setFlash(null), 1400);
    requestAnimationFrame(() =>
      board.current
        ?.querySelector(`[data-card="${id}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" }),
    );
  };

  const columns = STAGES.map((st) => ({
      ...st,
      cards: items.filter((c) => stageOf(c.state) === st.key),
    })),
    cancelled = items.filter((c) => c.state === "CANCELLED");

  return (
    <div className={"kb" + (selected ? " has-panel" : "")} ref={board}>
      <div className="kb-legend" aria-label="How to read the board">
        <span>
          <GripVertical size={13} /> Columns are the stage; the dot and edge are the computed delivery status.
        </span>
        <span className="kb-legend-keys">
          <Status value="on_plan" />
          <Status value="at_risk" />
          <Status value="blocked" />
          <Status value="done" />
        </span>
      </div>
      <div className="kb-cols">
        {columns.map((col) => (
          <section
            key={col.key}
            data-col={col.key}
            className={"kb-col" + (over === col.key ? " over" : "")}
            aria-label={`${col.label}, ${col.cards.length} deliverables`}
          >
            <header className="kb-col-head">
              <strong>{col.label}</strong>
              <span className="kb-count">{col.cards.length}</span>
              {col.key === "DELIVERED" && col.cards.length > 0 && canReview && (
                <span className="kb-review-chip">Needs your review</span>
              )}
              <small>{col.hint}</small>
            </header>
            <div className="kb-col-body">
              {col.cards.map((c) => {
                const st = M.status(c, data),
                  team = M.team(c.owner_team_id),
                  fc = c.latest_update?.forecast || c.planned_end,
                  late = fc > c.planned_end && !M.done(c),
                  waits = openWaits(c),
                  notes = (state.boardLog || []).filter((b: any) => b.commitmentId === c.id).length,
                  movable = canMove(c);
                return (
                  <article
                    key={c.id}
                    data-card={c.id}
                    className={[
                      "kb-card",
                      st.level,
                      sel === c.id ? "selected" : "",
                      dragging === c.id ? "dragging" : "",
                      flash === c.id ? "flash" : "",
                    ].join(" ")}
                    data-movable={movable || undefined}
                    onPointerDown={(e) => {
                      if (!movable || e.button !== 0 || e.pointerType === "touch") return;
                      const r = e.currentTarget.getBoundingClientRect();
                      drag.current = {
                        id: c.id,
                        x0: e.clientX,
                        y0: e.clientY,
                        dx: e.clientX - r.left,
                        dy: e.clientY - r.top,
                        w: r.width,
                        started: false,
                      };
                    }}
                    onClick={() => !justDragged.current && setSel(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSel(c.id);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-pressed={sel === c.id}
                    aria-label={`${c.label} ${c.name}, ${team?.name}, ${M.stateWord(c.state)}`}
                  >
                    <div className="kb-card-top">
                      <span className={"kb-dot " + st.level} />
                      <small>{c.label}</small>
                      {movable && <GripVertical size={14} className="kb-grip" aria-hidden="true" />}
                    </div>
                    <strong className="kb-card-title">{c.name}</strong>
                    <div className="kb-card-team">
                      <Icon name={team?.icon} size={13} />
                      {team?.name}
                    </div>
                    <div className="kb-card-meta">
                      <span className="kb-chip" title="Checklist progress">
                        {c.latest_update?.total
                          ? `${c.latest_update.done}/${c.latest_update.total}`
                          : `${M.pct(c)}%`}
                      </span>
                      <span className={"kb-chip" + (late ? " late" : "")} title={late ? "Forecast past planned end" : "Forecast"}>
                        {M.fmt(fc)}
                      </span>
                      {waits > 0 && (
                        <span className="kb-chip warn" title={`Waiting on ${waits} unfinished deliverable${waits === 1 ? "" : "s"}`}>
                          <GitBranch size={11} />
                          {waits}
                        </span>
                      )}
                      {notes > 0 && (
                        <span className="kb-chip" title={`${notes} review note${notes === 1 ? "" : "s"}`}>
                          <MessageSquare size={11} />
                          {notes}
                        </span>
                      )}
                      <span className="kb-card-owner" title={team?.manager}>
                        <Monogram name={team?.manager || "?"} size={22} />
                      </span>
                    </div>
                  </article>
                );
              })}
              {!col.cards.length && (
                <div className="kb-empty">{dragging ? "Drop here" : "Nothing here"}</div>
              )}
            </div>
          </section>
        ))}
      </div>
      {ghost && (
        <div className="kb-ghost" style={{ left: ghost.x, top: ghost.y, width: ghost.w }} aria-hidden="true">
          <small>{byId(ghost.id)?.label}</small>
          <strong>{byId(ghost.id)?.name}</strong>
          <span>{over ? `Drop into ${STAGE_LABEL[over]}` : "Drag to a column"}</span>
        </div>
      )}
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
      {selected && (
        <Detail
          key={selected.id}
          c={selected}
          p={p}
          me={me}
          state={state}
          deps={deps}
          canMove={canMove(selected)}
          canReview={canReview}
          sendBackOpen={sendBack === selected.id}
          setSendBackOpen={(v) => setSendBack(v ? selected.id : null)}
          onClose={() => setSel(null)}
          onRequest={(to) => {
            const r = request(selected, to);
            if (r === "needs_reason") setSendBack(selected.id);
          }}
          onApprove={() => move(selected, "CLOSED", "approved")}
          onSendBack={(reason) => {
            move(selected, "IN_PROGRESS", "sent_back", reason);
            setSendBack(null);
          }}
          onNote={(t) => note(selected, t)}
          onGo={goTo}
          openFull={openFull}
        />
      )}
    </div>
  );
}

function Detail({
  c,
  p,
  me,
  state,
  deps,
  canMove,
  canReview,
  sendBackOpen,
  setSendBackOpen,
  onClose,
  onRequest,
  onApprove,
  onSendBack,
  onNote,
  onGo,
  openFull,
}: any) {
  const [reason, setReason] = useState(""),
    [text, setText] = useState(""),
    [showAll, setShowAll] = useState(false);
  const data = p.data,
    st = M.status(c, data),
    team = M.team(c.owner_team_id),
    stage = stageOf(c.state),
    fc = c.latest_update?.forecast || c.planned_end,
    lateBy = M.days(c.planned_end, fc),
    phase = data.phases.find((x: any) => x.id === c.phase_id),
    byId = (id: string) => data.commitments.find((x: any) => x.id === id),
    waits = (deps.waits[c.id] || []).map((d: any) => ({ d, other: byId(d.predecessor) })),
    unblocks = (deps.unblocks[c.id] || []).map((d: any) => ({ d, other: byId(d.successor) }));

  // One activity thread: review notes and moves made here, then the
  // package's own state changes and check-ins for this deliverable.
  const thread = useMemo(() => {
    const local = (state.boardLog || [])
        .filter((b: any) => b.commitmentId === c.id && b.projectId === p.id)
        .map((b: any) => ({
          id: b.id,
          who: b.by,
          at: b.at,
          text:
            b.kind === "approved"
              ? "Approved the delivery and closed it."
              : b.kind === "sent_back"
                ? `Sent back to ${team?.name}.`
                : b.kind === "note"
                  ? null
                  : `Moved from ${M.stateWord(b.from)} to ${M.stateWord(b.to)}.`,
          quote: b.note,
          tone: b.kind === "approved" ? "good" : b.kind === "sent_back" ? "bad" : "",
          local: true,
        })),
      history = M.HISTORY.status_history
        .filter((h: any) => h.entity === "COMMITMENT" && h.record_id === c.id)
        .map((h: any) => ({
          id: h.id,
          who: M.userName(h.by),
          at: h.at,
          text: `${M.stateWord(h.from)} → ${M.stateWord(h.to)}`,
          quote: null,
          tone: "",
        })),
      updates = M.HISTORY.progress_updates
        .filter((u: any) => u.commitment_id === c.id)
        .map((u: any) => ({
          id: u.id,
          who: M.userName(M.roleAssignment(u.by_role)?.user_id),
          at: u.as_of,
          text: `Check-in: ${u.done}/${u.total} · forecast ${M.fmt(u.forecast)} · ${M.REASON_WORDS[u.reason] || u.reason}`,
          quote: u.narrative,
          tone: "",
        }));
    // The package's trail is dated in the demo's 2027 calendar and ends at
    // the snapshot; anything done here happens "now", after the snapshot,
    // whatever the computer's clock says. So this browser's entries lead,
    // newest first, and the package's follow, newest first.
    const desc = (a: any, b: any) => b.at.localeCompare(a.at);
    return [...local.sort(desc), ...[...history, ...updates].sort(desc)];
  }, [state.boardLog, c.id, p.id]);

  const whenWord = (t: any) => {
    if (!t.local) return M.fmt(t.at.slice(0, 10));
    const mins = Math.round((Date.now() - new Date(t.at).getTime()) / 60000);
    return mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : "earlier";
  };

  return (
    <aside className="kb-panel" aria-label={`${c.label} details`}>
      <div className="kb-panel-head">
        <span className="kb-id">{c.label}</span>
        <span className={"kb-state " + stage.toLowerCase()}>{M.stateWord(c.state)}</span>
        <button className="kb-x" aria-label="Close details" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <h3 className="kb-panel-title">{c.name}</h3>
      <div className={"kb-why " + st.level}>
        <Status value={st.level} />
        <span>{st.reason}</span>
      </div>

      <dl className="kb-props">
        <div>
          <dt>Owner team</dt>
          <dd>
            <Icon name={team?.icon} size={14} />
            {team?.name}
          </dd>
        </div>
        <div>
          <dt>Team manager</dt>
          <dd>{team?.manager}</dd>
        </div>
        <div>
          <dt>Phase</dt>
          <dd>{phase ? `${phase.label} · ${phase.name}` : "—"}</dd>
        </div>
        <div>
          <dt>Planned</dt>
          <dd>
            {M.fmt(c.planned_start)} – {M.fmt(c.planned_end)}
          </dd>
        </div>
        <div>
          <dt>Forecast</dt>
          <dd className={lateBy > 0 && !M.done(c) ? "late" : ""}>
            {M.fmt(fc)}
            {lateBy > 0 && !M.done(c) ? ` · ${lateBy} day${lateBy === 1 ? "" : "s"} late` : ""}
          </dd>
        </div>
        <div>
          <dt>Progress</dt>
          <dd className="kb-progress">
            <span className="kb-bar">
              <i style={{ width: `${M.pct(c)}%` }} />
            </span>
            {c.latest_update?.total ? `${c.latest_update.done} of ${c.latest_update.total}` : `${M.pct(c)}%`}
          </dd>
        </div>
      </dl>

      {canMove && (
        <div className="kb-move">
          <span className="kb-label">Move to</span>
          <div className="kb-move-btns" role="group" aria-label="Move to stage">
            {STAGES.map((s) => (
              <button
                key={s.key}
                className={stage === s.key ? "on" : ""}
                aria-pressed={stage === s.key}
                disabled={stage === s.key || (s.key === "CLOSED" && !canReview)}
                onClick={() => onRequest(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {stage === "DELIVERED" && canReview && !sendBackOpen && (
        <div className="kb-review">
          <div>
            <strong>Ready for your review</strong>
            <span>{team?.name} marked this delivered. Approve it, or send it back with a reason.</span>
          </div>
          <div className="kb-review-btns">
            <button className="rv-btn approve" onClick={onApprove}>
              <Check size={15} />
              Approve
            </button>
            <button className="rv-btn reject" onClick={() => setSendBackOpen(true)}>
              <CornerUpLeft size={15} />
              Send back
            </button>
          </div>
        </div>
      )}
      {sendBackOpen && canReview && (
        <form
          className="kb-sendback"
          onSubmit={(e) => {
            e.preventDefault();
            if (reason.trim()) onSendBack(reason);
          }}
        >
          <label>
            <span className="kb-label">What needs to change?</span>
            <textarea
              autoFocus
              rows={3}
              value={reason}
              placeholder={`Tell ${team?.manager} what is missing…`}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="kb-review-btns">
            <button type="button" className="rv-btn ghost" onClick={() => setSendBackOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="rv-btn reject" disabled={!reason.trim()}>
              <CornerUpLeft size={15} />
              Send back to {team?.name}
            </button>
          </div>
        </form>
      )}

      {c.outcome && <p className="kb-outcome">{c.outcome}</p>}

      {!!c.acceptance_criteria?.length && (
        <div className="kb-block">
          <span className="kb-label">Done when</span>
          {c.acceptance_criteria.map((ac: any) => (
            <div key={ac.id} className={"kb-ac" + (ac.state === "MET" ? " met" : "")}>
              <Icon name={ac.state === "MET" ? "CircleCheck" : "Circle"} size={14} />
              {ac.text}
            </div>
          ))}
        </div>
      )}

      <div className="kb-block">
        <span className="kb-label">
          Waiting on <em>{waits.length}</em>
        </span>
        {waits.length ? (
          waits.map(({ d, other }: any) => (
            <DepRow key={d.id} d={d} other={other} data={data} onGo={onGo} direction="in" selfDone={M.done(c)} />
          ))
        ) : (
          <div className="kb-none">Nothing. This can start as soon as its team is ready.</div>
        )}
      </div>
      <div className="kb-block">
        <span className="kb-label">
          Unblocks <em>{unblocks.length}</em>
        </span>
        {unblocks.length ? (
          unblocks.map(({ d, other }: any) => (
            <DepRow key={d.id} d={d} other={other} data={data} onGo={onGo} direction="out" selfDone={M.done(c)} />
          ))
        ) : (
          <div className="kb-none">No other deliverable waits for this one.</div>
        )}
      </div>

      <div className="kb-block">
        <span className="kb-label">Activity</span>
        {me.view !== "P3" && (
          <form
            className="kb-note"
            onSubmit={(e) => {
              e.preventDefault();
              onNote(text);
              setText("");
            }}
          >
            <Monogram name={me.name} size={26} />
            <input
              value={text}
              placeholder="Add a note for the team…"
              aria-label="Add a note"
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="rv-btn ghost sm" disabled={!text.trim()}>
              Post
            </button>
          </form>
        )}
        {(showAll ? thread : thread.slice(0, 5)).map((t: any) => (
          <div key={t.id} className={"kb-event " + t.tone}>
            <Monogram name={t.who || "?"} size={26} />
            <div>
              <div className="kb-event-head">
                <strong>{t.who}</strong>
                <small>{whenWord(t)}</small>
              </div>
              {t.text && <span>{t.text}</span>}
              {t.quote && <p>“{t.quote}”</p>}
            </div>
          </div>
        ))}
        {thread.length > 5 && (
          <button className="kb-more" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show less" : `Show all ${thread.length}`}
          </button>
        )}
      </div>

      <button className="rv-btn ghost wide kb-full" onClick={() => openFull(c.id)}>
        <PanelRightOpen size={15} />
        Open full details, check-in and what-if
      </button>
    </aside>
  );
}

/*
 * One dependency in plain words. "Waiting on": is the other deliverable
 * finished (Ready) or not yet (Not ready, with its due date)? "Unblocks":
 * has this deliverable handed off (Handed off) or is the other team still
 * waiting on it (Waiting)? The stored dependency state stays in the tooltip.
 */
function DepRow({ d, other, data, onGo, direction, selfDone }: any) {
  if (!other) return null;
  const st = M.status(other, data),
    t = M.team(other.owner_team_id),
    finished = M.done(other),
    ok = direction === "in" ? finished : selfDone,
    word = direction === "in" ? (finished ? "Ready" : "Not ready") : selfDone ? "Handed off" : "Waiting";
  return (
    <button
      className="kb-dep"
      onClick={() => onGo(other.id)}
      title={`Open ${other.label} · dependency ${M.stateWord(d.state).toLowerCase()}`}
    >
      <span className={"kb-dot " + st.level} />
      <span className="kb-dep-text">
        <strong>
          {other.label} · {other.name}
        </strong>
        <small>
          {t?.name}
          {direction === "in"
            ? finished
              ? " · finished"
              : ` · due ${M.fmt(other.latest_update?.forecast || other.planned_end)}`
            : ` · starts ${M.fmt(other.planned_start)}`}
          {d.lag_days ? ` · +${d.lag_days}d lag` : ""}
        </small>
      </span>
      <span className={"kb-dep-state" + (ok ? " ok" : "")}>{word}</span>
      <ArrowRight size={14} />
    </button>
  );
}
