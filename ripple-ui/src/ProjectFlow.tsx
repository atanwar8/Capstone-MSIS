import React from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Icon, Person } from "./App";
import * as M from "./model";
// Canvas footprint of the owner and analytics cards, used for layout and routing.
export const OWNER_W = 380,
  OWNER_H = 96,
  ANALYTICS_W = 460,
  ANALYTICS_H = 372;
const avg = (items) =>
  Math.round(items.reduce((s, c) => s + M.pct(c), 0) / Math.max(1, items.length));
// Share of a deliverable's planned window that has elapsed at the snapshot.
function expected(c) {
  const span = M.days(c.planned_start, c.planned_end),
    e =
      span <= 0
        ? M.SNAPSHOT >= c.planned_end
          ? 1
          : 0
        : M.days(c.planned_start, M.SNAPSHOT) / span;
  return Math.max(0, Math.min(1, e)) * 100;
}
function Ring({ value, tone, label }: any) {
  const r = 22,
    c = 2 * Math.PI * r,
    v = Math.max(0, Math.min(100, value));
  return (
    <div className={"flow-ring " + tone}>
      <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
        <circle className="track" cx="27" cy="27" r={r} />
        {v > 0 && (
          <circle
            className="value"
            cx="27"
            cy="27"
            r={r}
            strokeDasharray={`${(c * v) / 100} ${c}`}
          />
        )}
      </svg>
      <span>{label}</span>
    </div>
  );
}
export function OwnerCard({ p }: any) {
  const title =
    M.personas.find((x) => x.name === p.owner)?.title || "Project owner";
  return (
    <>
      <Person name={p.owner} title={`${title} · accountable for delivery`} />
      <span className="flow-tag">Project owner</span>
    </>
  );
}
export function AnalyticsCard({ p }: any) {
  const active = p.data.commitments.filter((c) => c.state !== "CANCELLED"),
    progress = avg(active),
    planned = Math.round(
      active.reduce((s, c) => s + expected(c), 0) / Math.max(1, active.length),
    ),
    health = p.teamIds.map((id) => M.teamHealth(id, p.data)),
    ready = health.filter((h) => h === "on_plan" || h === "done").length,
    atRisk = health.filter((h) => h === "at_risk").length,
    blocked = health.filter((h) => h === "blocked").length,
    gates = active.filter((c) =>
      ["qa", "security", "release"].includes(c.owner_team_id),
    ),
    qa = M.team("qa");
  const metrics: any[] = [
    {
      key: "delivery",
      title: "Delivery progress",
      owner: p.owner,
      value: progress,
      tone: "violet",
      delta: progress - planned,
      detail: `${active.filter(M.done).length} of ${active.length} deliverables complete`,
    },
    {
      key: "readiness",
      title: "Teams on track",
      owner: p.owner,
      value: Math.round((ready / Math.max(1, p.teamIds.length)) * 100),
      tone: "green",
      note:
        atRisk || blocked
          ? `${atRisk} at risk · ${blocked} blocked`
          : "No teams flagged",
      detail: `${ready} of ${p.teamIds.length} teams on track`,
    },
    {
      key: "gates",
      title: "Quality & release gates",
      owner: qa.manager,
      value: avg(gates),
      tone: "amber",
      note: "Q&A · Security · Release",
      detail: `${gates.filter(M.done).length} of ${gates.length} gate deliverables complete`,
    },
  ];
  return (
    <>
      <div className="flow-analytics-head">
        <span className="flow-icon">
          <Icon name="ChartNoAxesCombined" size={16} />
        </span>
        <strong>Analytics overview</strong>
        <span className="flow-owner-chip">
          <Avatar className="avatar">
            <AvatarFallback>{M.initials(p.owner)}</AvatarFallback>
          </Avatar>
          Owned by {p.owner}
        </span>
      </div>
      {metrics.map((m) => (
        <div className="flow-metric" key={m.key}>
          <Ring value={m.value} tone={m.tone} label={M.initials(m.owner)} />
          <div>
            <small>
              {m.title} · <b>{m.owner}</b>
            </small>
            <div className="flow-metric-value">
              <strong>{m.value}%</strong>
              {"delta" in m ? (
                <span
                  className={
                    "flow-delta " +
                    (m.delta > 0 ? "up" : m.delta < 0 ? "down" : "")
                  }
                >
                  {m.delta === 0
                    ? "On plan"
                    : `${m.delta > 0 ? "+" : "−"}${Math.abs(m.delta)}%`}
                  {m.delta !== 0 && <em>vs plan</em>}
                </span>
              ) : (
                <span className="flow-delta">{m.note}</span>
              )}
            </div>
            <small>{m.detail}</small>
          </div>
        </div>
      ))}
    </>
  );
}
