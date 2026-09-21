/*
 * Checkin.tsx — the check-in summary sheet (wireframe proposal P11; built
 * 17 Sep 2026).
 *
 * WHY: the sponsors' stated goal is to replace the PowerPoint that is built
 * before every check-in. P3 opens Ripple to ask "on track, and what changed
 * since I last looked?" (02_… §5.4) and P1 runs the check-in from an agenda
 * of what moved, not a walk of every line (03_… §5.2). Neither question had
 * an answer in the product: the bundle carried one snapshot.
 *
 * HOW: PKG-0002's history makes the question real. M.checkinSummary groups
 * M.historyEvents (status history plus the check-in trail) since a chosen
 * date into forecast moves, deliveries, starts, signals, gates and
 * acknowledgements. The date picker offers the eight real check-in dates in
 * the package (M.CHECKINS, weekly Fridays from 15 Jan to 5 Mar). The table
 * is the construction Aneesh picked in design-lab round 3 (F05 B): item,
 * before, now, delta badge, reason. "Copy as check-in summary" puts the
 * whole thing on the clipboard as plain text, which is the moment the deck
 * is replaced. Everything is computed at render (I-13); the sheet reads the
 * history and writes nothing.
 */
import React, { useMemo, useState } from "react";
import { Copy, TrendingUp, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Icon, Head, Status } from "./App";
import * as M from "./model";

const AMBER = "#efa520",
  GREEN = "#4fcb96";

// One row of the change table: what moved, from what to what, by how much.
function rowsOf(sum, data) {
  const cs = Object.fromEntries(data.commitments.map((c) => [c.id, c])),
    rows: any[] = [];
  for (const e of sum.forecasts)
    rows.push({
      id: e.id,
      commitId: e.commitment_id,
      item: e.title,
      what: "Forecast",
      before: M.fmt(e.from),
      now: M.fmt(e.to),
      delta: `${e.delta > 0 ? "+" : ""}${e.delta} days`,
      good: e.delta < 0,
      reason: M.REASON_WORDS[e.reason] || "",
      by: e.byName,
      at: e.at,
    });
  for (const e of sum.delivered)
    rows.push({
      id: e.id,
      commitId: e.commitment_id,
      item: e.title,
      what: "Delivery state",
      before: M.stateWord(e.from),
      now: M.stateWord(e.to),
      delta: "Delivered",
      good: true,
      reason: "",
      by: e.byName,
      at: e.at,
    });
  for (const e of sum.progress)
    rows.push({
      id: e.id,
      commitId: e.commitment_id,
      item: e.title,
      what: "Progress",
      before: String(e.from),
      now: `${e.to} of ${cs[e.commitment_id]?.latest_update?.total ?? "—"}`,
      delta: `+${Number(e.to) - Number(e.from)}`,
      good: true,
      reason: M.REASON_WORDS[e.reason] || "",
      by: e.byName,
      at: e.at,
    });
  return rows.sort((a, b) => b.at.localeCompare(a.at));
}

// Plain text for the clipboard: the agenda a program manager reads out.
function asText(p, since, sum, rows) {
  const line = (s) => s + "\n";
  let out = line(`${p.name} — check-in summary`);
  out += line(`Changes since ${M.fmt(since)}, as of ${M.fmt(M.SNAPSHOT)}. Synthetic demo data.`);
  out += line("");
  out += line(
    `${sum.forecasts.length} forecast moves · ${sum.delivered.length} delivered · ${sum.signals.length} signals · ${sum.gates.length} gate changes`,
  );
  if (rows.length) {
    out += line("");
    out += line("What moved");
    for (const r of rows)
      out += line(
        `  · ${r.item} — ${r.what.toLowerCase()} ${r.before} → ${r.now} (${r.delta})${r.reason ? `, ${r.reason.toLowerCase()}` : ""}`,
      );
  }
  if (sum.signals.length) {
    out += line("");
    out += line("Signals raised");
    for (const e of sum.signals) out += line(`  · ${e.title}${e.detail ? ` — ${e.detail}` : ""}`);
  }
  if (sum.gates.length) {
    out += line("");
    out += line("Gates");
    for (const e of sum.gates) out += line(`  · ${e.title}: ${e.detail}`);
  }
  return out;
}

export function CheckinSheet({ open, onClose, p, openCommit }: any) {
  // Default to the last check-in before the snapshot, so the sheet opens on
  // "since the last check-in" rather than the whole project.
  const dates = M.CHECKINS.filter((d) => d < M.SNAPSHOT),
    [since, setSince] = useState(dates.at(-1) || M.CHECKINS[0]),
    [copied, setCopied] = useState(false),
    sum = useMemo(() => M.checkinSummary(p.data, since), [p.data, since]),
    rows = useMemo(() => rowsOf(sum, p.data), [sum, p.data]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText(p, since, sum, rows));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Check-in summary copied");
    } catch {
      toast.error("The browser blocked the clipboard. Select the text instead.");
    }
  };
  const counts = [
    ["Forecast moves", sum.forecasts.length],
    ["Delivered", sum.delivered.length],
    ["Signals", sum.signals.length],
    ["Gates", sum.gates.length],
  ];
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="detail-sheet team-sheet">
        <SheetHeader>
          <div className="sheet-eyebrow">
            <Icon name="CalendarDays" />
            <span>CHECK-IN SUMMARY</span>
          </div>
          <SheetTitle>What changed since {M.fmt(since)}</SheetTitle>
          <SheetDescription>
            Computed from the teams' own updates and the recorded state changes, up to the{" "}
            {M.fmt(M.SNAPSHOT)} snapshot. Nothing here is a stored status.
          </SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          <div className="checkin-tools">
            <label>
              Since
              <Select value={since} onValueChange={setSince}>
                <SelectTrigger aria-label="Check-in date">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dates.map((d) => (
                    <SelectItem key={d} value={d}>
                      {M.fmt(d)}
                      {d === dates.at(-1) ? " · last check-in" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <Button variant="outline" onClick={copy}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy as check-in summary"}
            </Button>
          </div>
          <div className="checkin-counts">
            {counts.map(([label, n]) => (
              <div key={label as string}>
                <span>{label}</span>
                <strong>{n as number}</strong>
              </div>
            ))}
          </div>
          <Head
            title="What moved"
            subtitle={
              rows.length
                ? "Forecasts, deliveries and progress reported by the owning teams"
                : "No team reported a change in this window"
            }
          />
          {rows.length > 0 && (
            <div className="checkin-table">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Before</TableHead>
                    <TableHead>Now</TableHead>
                    <TableHead>Δ</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow
                      key={r.id}
                      className={r.commitId ? "clickable" : ""}
                      onClick={() => r.commitId && openCommit(r.commitId)}
                    >
                      <TableCell className="checkin-item">
                        <strong>{r.item}</strong>
                        <small>
                          {r.what} · {r.by} · {M.fmt(r.at)}
                        </small>
                      </TableCell>
                      <TableCell className="muted">{r.before}</TableCell>
                      <TableCell>{r.now}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="checkin-delta"
                          style={{ color: r.good ? GREEN : AMBER }}
                        >
                          <TrendingUp className="size-3" />
                          {r.delta}
                        </Badge>
                      </TableCell>
                      <TableCell className="muted">{r.reason || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {sum.signals.length > 0 && (
            <>
              <Head
                title="Signals raised"
                subtitle="Blockers, escalations, disputed handoffs and changed contracts"
              />
              {sum.signals.map((e) => (
                <button
                  key={e.id}
                  className="panel-deliverable"
                  onClick={() => e.commitment_id && openCommit(e.commitment_id)}
                >
                  <span>
                    <strong>{e.title}</strong>
                    <small>
                      {[e.detail, e.byName, M.fmt(e.at)].filter(Boolean).join(" · ")}
                    </small>
                  </span>
                  <Icon name="ChevronRight" size={15} />
                </button>
              ))}
            </>
          )}
          {sum.gates.length > 0 && (
            <>
              <Head title="Gates" subtitle="Checkpoints that opened, passed or failed" />
              {sum.gates.map((e) => {
                const ms = p.data.milestones.find((m) => m.id === e.milestone_id);
                return (
                  <div className="panel-deliverable" key={e.id}>
                    <span>
                      <strong>{e.title}</strong>
                      <small>
                        {e.detail} · {M.fmt(e.at)}
                      </small>
                    </span>
                    {ms && (
                      <Status
                        value={
                          (window as any).RippleLogic.gateStatus(ms, { data: p.data }).level
                        }
                      />
                    )}
                  </div>
                );
              })}
            </>
          )}
          <p className="muted checkin-foot">
            {sum.total} recorded changes in this window. Reasons are the codes the owning
            team chose; dates are the team's own forecasts.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
