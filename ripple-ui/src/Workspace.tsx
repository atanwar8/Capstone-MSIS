/*
 * Workspace.tsx — the program manager's landing page and the budget revision
 * request form.
 *
 * 7 Oct 2026: after sign-in the program manager lands on a
 * hub of every project, one tile per project in the style of an SAP Fiori
 * launchpad, and clicks a tile to open that project's existing views
 * (Overview, Workload, Timeline, Dependencies …). Each project also gets a
 * "Budget revision" tab where the program manager asks leadership for a
 * higher or lower budget.
 *
 * Both are composed from the app's existing primitives (Card, Head, Button,
 * Input, Textarea, the sheet forms' labels) so they read as the same product.
 */
import React, { useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Head, Icon } from "./App";
import * as M from "./model";

/*
 * People staffed on a project: the people with work on it (M.projectStaff,
 * from assignments or allocations), the same people the Overview's Team
 * readiness table lists under their teams, so the tile and the table agree.
 * Capacity units are not people and are not counted.
 */
const peopleStaffed = (p: any): number =>
  Object.values(M.projectStaff(p) as Record<string, any[]>).reduce((n, list) => n + list.length, 0);

/*
 * Estimated completion: the computed launch forecast (M.launchForecast, the
 * same figure as the Overview's "Computed forecast" line) when the project's
 * schedule can be computed, else the project's planned target date.
 */
const estimatedCompletion = (p: any) => {
  const f = M.launchForecast(p);
  return f ? { date: f.date, computed: true } : { date: p.target, computed: false };
};

// "Mar 5, 2027": the tile shows the year, because projects span more than one.
const fmtYear = (d: string) => (d ? `${M.fmt(d)}, ${d.slice(0, 4)}` : "Not set");

/*
 * One project tile, shared by the program manager's workspace and the
 * employee's "My projects". 16 Oct 2026 (product owner: "make this look
 * cleaner"): in the headline cards' style. The name with the forecast badge
 * (On target / Nd late, M.launchForecast), the delivery progress (the
 * Overview's figure: the average of M.pct over live deliverables) with its
 * bar, the blocked and at-risk counts (M.status, computed, I-13), then the
 * count and the completion date side by side, and a footer saying what a
 * click does. `selected` marks the tile whose detail is shown below it (the
 * employee view).
 */
export function ProjectTile({ p, count, footer, selected, onClick }: {
  p: any;
  count: { icon: string; label: string; value: number };
  footer: { label: string; icon: string };
  selected?: boolean;
  onClick: () => void;
}) {
  const done = estimatedCompletion(p),
    forecast = M.launchForecast(p),
    live = (p.data?.commitments || []).filter((c: any) => c.state !== "CANCELLED"),
    progress = Math.round(live.reduce((n: number, c: any) => n + M.pct(c), 0) / Math.max(1, live.length)),
    complete = live.filter(M.done).length,
    levels = live.map((c: any) => M.status(c, p.data).level),
    blocked = levels.filter((l: string) => l === "blocked").length,
    atRisk = levels.filter((l: string) => l === "at_risk").length;
  return (
    <button
      className={"project-tile" + (selected ? " on" : "")}
      aria-pressed={selected}
      onClick={onClick}
    >
      <Card>
        <div className="pt-head">
          <span className="metric-icon">
            <Icon name="FolderKanban" size={15} />
          </span>
          <h3>{p.name}</h3>
          {forecast && (
            <span className={"metric-badge " + (forecast.days > 0 ? "danger" : "ok")}>
              {forecast.days === 0 ? "On target" : forecast.days > 0 ? `${forecast.days}d late` : `${-forecast.days}d early`}
            </span>
          )}
        </div>
        <div className="pt-progress">
          <strong>{progress}%</strong>
          <span>
            {complete} of {live.length} deliverables complete
          </span>
        </div>
        <div className="pt-bar" aria-hidden="true">
          <i style={{ width: `${progress}%` }} />
        </div>
        <div className="pt-flags">
          {blocked || atRisk ? (
            <>
              {blocked > 0 && (
                <span className="metric-flag blocked">
                  <i />
                  {blocked} blocked
                </span>
              )}
              {atRisk > 0 && (
                <span className="metric-flag at_risk">
                  <i />
                  {atRisk} at risk
                </span>
              )}
            </>
          ) : (
            <span>None flagged</span>
          )}
        </div>
        <div className="pt-facts">
          <div>
            <span>
              <Icon name={count.icon} size={13} />
              {count.label}
            </span>
            <strong>{count.value}</strong>
          </div>
          <div>
            <span>
              <Icon name="CalendarCheck" size={13} />
              {done.computed ? "Est. completion" : "Target"}
            </span>
            <strong>{fmtYear(done.date)}</strong>
          </div>
        </div>
        <span className="project-tile-open">
          {footer.label}
          <Icon name={footer.icon} size={14} />
        </span>
      </Card>
    </button>
  );
}

export function WorkspaceHub({ projects, onOpen, onBuild }: any) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>All projects</h1>
          <p>Open a project to see its overview, workload, timeline and dependencies.</p>
        </div>
        <Button variant="outline" onClick={onBuild}>
          <Icon name="SquarePlus" />
          Build new project
        </Button>
      </div>
      <div className="project-tiles">
        {projects.map((p: any) => (
          <ProjectTile
            key={p.id}
            p={p}
            count={{ icon: "UsersRound", label: "People staffed", value: peopleStaffed(p) }}
            footer={{ label: "Open project", icon: "ArrowRight" }}
            onClick={() => onOpen(p.id)}
          />
        ))}
      </div>
    </>
  );
}

/*
 * The budget the request revises. Connected, the server's approved budget
 * (p.data.cost.approved_budget) when one exists; otherwise the forecast cost
 * the Overview's budget card shows (M.budget).
 */
function currentBudget(p: any, state: any) {
  const approved = M.LIVE ? p.data.cost?.approved_budget : null;
  return approved != null
    ? { amount: approved, label: "Approved budget" }
    : { amount: Math.round(M.budget(p, state)), label: "Current forecast cost" };
}

/*
 * Budget revision request: the program manager enters the budget they want
 * and why, sees the email leadership will receive, and sends it.
 *
 * Sending is NOT built yet: "Send request" records the request in this
 * session's list below and shows a confirmation, but no email leaves the
 * app. When the send logic is added, it belongs in `send` (one call with
 * the subject and body built here).
 */
export function BudgetRequest({ p, state, me, sent, onSent }: any) {
  const [amount, setAmount] = useState(""),
    [reason, setReason] = useState("");
  const current = currentBudget(p, state),
    requested = Number(amount),
    valid = amount.trim() !== "" && Number.isFinite(requested) && requested > 0,
    delta = valid ? requested - current.amount : 0,
    direction = delta > 0 ? "increase" : delta < 0 ? "decrease" : "no change",
    ready = valid && delta !== 0 && reason.trim().length > 0;
  const subject = `Budget revision request: ${p.name}`,
    body = [
      "Hello,",
      "",
      `I am requesting a budget ${direction === "no change" ? "revision" : direction} for ${p.name}.`,
      "",
      `${current.label}: ${M.money(current.amount)}`,
      `Requested budget: ${valid ? M.money(requested) : "—"}`,
      `Change: ${valid ? (delta > 0 ? "+" : delta < 0 ? "−" : "") + M.money(Math.abs(delta)) : "—"}`,
      "",
      "Reason:",
      reason.trim() || "—",
      "",
      `${me.name}`,
      `${me.title}`,
    ].join("\n");
  const send = () => {
    // No email is sent yet (see the note above); the request is kept for
    // this session so the program manager can see what went out.
    onSent({
      id: Date.now(),
      projectId: p.id,
      at: new Date().toISOString(),
      from: current.amount,
      to: requested,
      reason: reason.trim(),
    });
    toast.success(`Budget revision request for ${p.name} sent to leadership`);
    setAmount("");
    setReason("");
  };
  const mine = sent.filter((r: any) => r.projectId === p.id);
  return (
    <div className="budget-request">
      <Card>
        <Head
          title="Budget revision request"
          subtitle="Ask leadership for a higher or lower budget for this project"
        />
        <div className="budget-request-body sheet-body">
          <div className="budget-line">
            <span>{current.label}</span>
            <strong>{M.money(current.amount)}</strong>
          </div>
          <label>
            Requested budget (new total, USD)
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              placeholder={String(current.amount)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          {valid && (
            <p className={"budget-request-delta" + (delta > 0 ? " up" : "")}>
              {delta === 0
                ? "Same as the current budget; enter a higher or lower figure."
                : `${delta > 0 ? "+" : "−"}${M.money(Math.abs(delta))} ${direction} from the ${current.label.toLowerCase()}`}
            </p>
          )}
          <label>
            Reason
            <Textarea
              rows={5}
              placeholder="Why the budget should change: scope, staffing, timing …"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <Button onClick={send} disabled={!ready}>
            <Icon name="Send" />
            Send request
          </Button>
          <p className="permission-note">
            <Icon name="Info" size={14} />
            The request goes to leadership by email as shown in the preview. Demo: no email is
            actually sent yet.
          </p>
        </div>
      </Card>
      <Card>
        <Head title="Email preview" subtitle="What leadership receives" />
        <div className="email-preview">
          <div className="email-preview-row">
            <span>To</span>
            <strong>Leadership · budget approvers</strong>
          </div>
          <div className="email-preview-row">
            <span>From</span>
            <strong>{me.name}</strong>
          </div>
          <div className="email-preview-row">
            <span>Subject</span>
            <strong>{subject}</strong>
          </div>
          <pre className="email-preview-body">{body}</pre>
        </div>
        {mine.length > 0 && (
          <>
            <Head title="Sent this session" subtitle={`${mine.length} request${mine.length === 1 ? "" : "s"}`} />
            {mine.map((r: any) => (
              <div className="budget-line budget-request-sent" key={r.id}>
                <span>
                  {M.money(r.from)} → {M.money(r.to)}
                  <small>{r.reason}</small>
                </span>
                <strong>{new Date(r.at).toLocaleString()}</strong>
              </div>
            ))}
          </>
        )}
      </Card>
    </div>
  );
}
