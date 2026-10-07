/*
 * PhaseFlow.tsx — the project's Phases tab (7 Oct 2026): every phase as a
 * left-to-right flow. Each column is one workstream stage (the letter in the
 * phase label, phases.js); phases that run in parallel are stacked in their
 * stage's column (C1 … C5), and an arrow leads to the next stage.
 *
 * A phase shows its label and name, its dates, how many of its deliverables
 * are complete, how many teams own them, and a status rolled up from those
 * deliverables (M.status, computed live, I-13): blocked if any is blocked,
 * else at risk if any is, else complete if all are, else on track. The phase
 * that covers the snapshot date is marked "Now".
 *
 * `highlight` is a phase id handed over from Team progress (clicking a phase
 * there opens this tab): that phase is scrolled into view and outlined until
 * the cursor moves (`onClearHighlight`).
 */
import React, { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Head, Icon, Status } from "./App";
import * as M from "./model";

function phaseFacts(p: any, ph: any) {
  const items = p.data.commitments.filter((c: any) => c.phase_id === ph.id && c.state !== "CANCELLED"),
    levels = items.map((c: any) => M.status(c, p.data).level),
    done = items.filter(M.done).length,
    level = !items.length
      ? "on_plan"
      : levels.includes("blocked")
        ? "blocked"
        : levels.includes("at_risk")
          ? "at_risk"
          : done === items.length
            ? "done"
            : "on_plan";
  return {
    items: items.length,
    done,
    teams: new Set(items.map((c: any) => c.owner_team_id)).size,
    level,
    now: ph.planned_start <= M.SNAPSHOT && ph.planned_end >= M.SNAPSHOT,
  };
}

export function PhaseFlow({ p, highlight, onClearHighlight }: any) {
  const phases = [...(p.data.phases || [])].sort(
      (a, b) => a.planned_start.localeCompare(b.planned_start) || a.planned_end.localeCompare(b.planned_end),
    ),
    // Stages in label order: "C3" belongs to stage "C".
    stages: [string, any[]][] = [];
  for (const ph of phases) {
    const letter = String(ph.label || "").replace(/\d+$/, "") || "–",
      stage = stages.find(([l]) => l === letter);
    if (stage) stage[1].push(ph);
    else stages.push([letter, [ph]]);
  }
  stages.sort(([a], [b]) => a.localeCompare(b));
  for (const [, list] of stages) list.sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true }));

  // The handed-over phase: bring it into view, and clear the outline on the
  // first cursor move after it has been shown.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!highlight) return;
    ref.current?.querySelector(`[data-phase="${highlight}"]`)?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    let armed = false;
    const arm = setTimeout(() => (armed = true), 600),
      move = () => armed && onClearHighlight?.();
    window.addEventListener("mousemove", move);
    return () => {
      clearTimeout(arm);
      window.removeEventListener("mousemove", move);
    };
  }, [highlight]);

  return (
    <Card className="phase-flow-card">
      <Head
        title="Phases"
        subtitle="Left to right in plan order; phases in the same column run in parallel"
      />
      {!stages.length ? (
        <div className="empty-inline">This project has no phases yet.</div>
      ) : (
        <div className="phase-flow" ref={ref}>
          {stages.map(([letter, list], si) => (
            <React.Fragment key={letter}>
              {si > 0 && (
                <div className="phase-arrow" aria-hidden="true">
                  <Icon name="ArrowRight" size={18} />
                </div>
              )}
              <div className="phase-stage">
                <div className="phase-stage-head">
                  <strong>{letter}</strong>
                  <span>{list.length > 1 ? `${list.length} in parallel` : " "}</span>
                </div>
                {list.map((ph) => {
                  const f = phaseFacts(p, ph);
                  return (
                    <div
                      key={ph.id}
                      data-phase={ph.id}
                      className={
                        "phase-node" +
                        (f.now ? " now" : "") +
                        (highlight === ph.id ? " highlight" : "")
                      }
                    >
                      <div className="phase-node-top">
                        <span className="phase-node-label">{ph.label}</span>
                        {f.now && <span className="phase-now">Now</span>}
                      </div>
                      <strong>{ph.name}</strong>
                      <small>
                        {M.fmt(ph.planned_start)} – {M.fmt(ph.planned_end)}
                      </small>
                      <small>
                        {f.items
                          ? `${f.done} of ${f.items} deliverables complete · ${f.teams} team${f.teams === 1 ? "" : "s"}`
                          : "No deliverables"}
                      </small>
                      <Status value={f.level} />
                    </div>
                  );
                })}
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </Card>
  );
}
