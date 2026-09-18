/*
 * Attention.tsx — the Inbox's typed attention table and the contract-change
 * detail (wireframe proposal P10, review R-09; built 17 Sep 2026).
 *
 * WHY: the Inbox listed only at-risk and blocked deliverables. The fixture's
 * changed-but-unagreed interface contract (HO-0015), the one disputed
 * acknowledgement, the overdue gate and the qualified gate approval were
 * computed by RippleLogic.attentionItems but never rendered (review R-09).
 * The sponsors' own worked example (28 Aug) is exactly the contract case:
 * a team changes a contract, the receiving team has not re-agreed, and the
 * program manager finds out too late.
 *
 * HOW: design-lab pick F01 C (17 Sep): a Linear-style filter chip above a
 * shadcn Table with Type · Item · Team · When. Rows come from
 * M.attentionRows (model.js), which enriches RippleLogic.attentionItems with
 * the team, the record to open and a date. The contract row opens in place
 * into Linear property rows (who changed it, the receiver, what it blocks,
 * v1 and v2 terms) with a Notify action. Notify writes an impact
 * notification (state.notifications, the P20 feed) and an activity entry;
 * it is offered to the program manager (P1) and to the manager of the team
 * that changed the contract (M.editable on the upstream deliverable); P3 is
 * read-only. Everything is computed at render (I-13).
 */
import React, { useMemo, useState } from "react";
import { ListFilter, X, ChevronDown, ChevronRight, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import * as M from "./model";

// Kind → the frozen status colour of its dot (amber "changed", red blocked).
const KIND_COLOR = {
  Contract: "#efa520",
  Dispute: "#fa4758",
  Blocker: "#fa4758",
  Escalation: "#fa4758",
  Risk: "#efa520",
  Gate: "#efa520",
  Approval: "#efa520",
  Acknowledgement: "#737373",
};
export function Dot({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-1.5 shrink-0 rounded-full"
      style={{ background: color }}
    />
  );
}
export function KindBadge({ kind }: { kind: string }) {
  return (
    <Badge variant="outline" className="gap-1.5 text-[11px] font-normal">
      <Dot color={KIND_COLOR[kind] || "#737373"} />
      {kind}
    </Badge>
  );
}

// The contract change opened in place: Linear property rows plus actions.
export function ContractDetail({ contract: c, p, me, update, openCommit }: any) {
  const changer = M.team(c.changerTeamId),
    receiver = M.team(c.receiverTeamId),
    canNotify = me.role === "P1" || (c.up && M.editable(c.up, me));
  const notify = () =>
    update((s) => {
      s.notifications = s.notifications || [];
      s.notifications.unshift({
        id: Date.now(),
        projectId: p.id,
        kind: "contract",
        handoffId: c.handoff.id,
        teamIds: [c.receiverTeamId],
        pm: true,
        by: me.name,
        at: new Date().toISOString(),
        title: `${receiver?.name} asked to re-agree contract v${c.version} on ${c.up?.label} → ${c.down?.label}`,
        detail: c.v2,
        rule: "the receiving team and the program manager because a contract changed",
      });
    }, `${receiver?.name} notified about contract v${c.version}`);
  return (
    <div className="contract-detail">
      <div className="contract-props">
        <span>Changed by</span>
        <span>
          {c.changedBy || changer?.manager} · {changer?.name}
          {c.changedAt ? ` · ${M.fmt(c.changedAt)}` : ""}
        </span>
        <span>Receiver</span>
        <span>
          {receiver?.name} · {receiver?.manager} · has not re-agreed
        </span>
        <span>Blocks</span>
        <span>
          {c.down?.label} {c.down?.name}
        </span>
        {c.v1 && (
          <>
            <span>v{c.version - 1} · agreed</span>
            <span className="muted">{c.v1}</span>
          </>
        )}
        <span>v{c.version} · proposed</span>
        <span>{c.v2}</span>
      </div>
      <ButtonGroup>
        {canNotify && (
          <Button size="sm" onClick={notify}>
            <Send className="size-3.5" />
            Notify {receiver?.name}
          </Button>
        )}
        {c.down && (
          <Button size="sm" variant="outline" onClick={() => openCommit(c.down.id)}>
            Open {c.down.label}
          </Button>
        )}
        {c.up && (
          <Button size="sm" variant="outline" onClick={() => openCommit(c.up.id)}>
            Open {c.up.label}
          </Button>
        )}
      </ButtonGroup>
      {!canNotify && me.role !== "P3" && (
        <p className="permission-note">
          Only {changer?.manager} or the program manager can notify {receiver?.name}.
        </p>
      )}
    </div>
  );
}

export function AttentionTable({ p, me, update, openCommit }: any) {
  const rows = useMemo(() => M.attentionRows(p.data), [p.data]),
    [types, setTypes] = useState<string[]>([]),
    [open, setOpen] = useState<string | null>(null),
    counts = rows.reduce((acc, r) => ((acc[r.kind] = (acc[r.kind] || 0) + 1), acc), {}),
    kinds = M.ATTENTION_KINDS.filter((k) => counts[k]),
    visible = rows.filter((r) => !types.length || types.includes(r.kind)),
    toggle = (k) => setTypes((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]));
  return (
    <>
      <div className="attention-tools">
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={"filter-chip-btn" + (types.length ? " active" : "")}
              aria-label="Filter by type"
            >
              <ListFilter className="size-3.5" />
              Type
              <small>{types.length ? "is" : "is any"}</small>
              {types.length > 0 && <span>{types.join(", ")}</span>}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-56 p-2">
            {kinds.map((k) => (
              <label key={k} className="attention-option">
                <input type="checkbox" checked={types.includes(k)} onChange={() => toggle(k)} />
                <Dot color={KIND_COLOR[k]} />
                <span>{k}</span>
                <small>{counts[k]}</small>
              </label>
            ))}
          </PopoverContent>
        </Popover>
        {types.length > 0 && (
          <button
            type="button"
            className="filter-chip-btn"
            aria-label="Clear type filter"
            onClick={() => setTypes([])}
          >
            <X className="size-3.5" />
            Clear
          </button>
        )}
        <span className="attention-count">
          {visible.length} of {rows.length} · computed from the {M.fmt(M.SNAPSHOT)} snapshot
        </span>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Item</TableHead>
            <TableHead>Team</TableHead>
            <TableHead className="right">When</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((r) => {
            const expandable = !!r.contract,
              isOpen = open === r.id,
              activate = () =>
                expandable ? setOpen(isOpen ? null : r.id) : r.commitId && openCommit(r.commitId);
            return (
              <React.Fragment key={r.id}>
                <TableRow
                  className={
                    (expandable || r.commitId ? "clickable" : "") + (isOpen ? " attention-open" : "")
                  }
                  onClick={activate}
                  aria-expanded={expandable ? isOpen : undefined}
                >
                  <TableCell>
                    <KindBadge kind={r.kind} />
                  </TableCell>
                  <TableCell className="attention-item">
                    <strong>{r.title}</strong>
                    {r.detail && !expandable && <small>{r.detail}</small>}
                    {/*
                      The contract detail opens inside the Item column, so its
                      property rows line up with the title above them instead
                      of spanning the whole card (Aneesh, 17 Sep: the full-width
                      row read as cluttered and misaligned).
                    */}
                    {expandable && isOpen && (
                      <div onClick={(e) => e.stopPropagation()}>
                        <ContractDetail contract={r.contract} p={p} me={me} update={update} openCommit={openCommit} />
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="muted">{r.teamName}</TableCell>
                  <TableCell className="right muted">
                    <span className="attention-when">
                      {r.when ? M.fmt(r.when) : "—"}
                      {expandable ? (
                        <ChevronDown className="size-3.5" />
                      ) : r.commitId ? (
                        <ChevronRight className="size-3.5" />
                      ) : null}
                    </span>
                  </TableCell>
                </TableRow>
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>
      {!visible.length && (
        <div className="empty-inline">
          {rows.length ? "No items of that type." : "Everything is on track."}
        </div>
      )}
    </>
  );
}
