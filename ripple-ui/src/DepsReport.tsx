/*
 * DepsReport.tsx — the Dependencies tab of a project (1 Dec 2026: moved out of
 * App.tsx unchanged, so the team manager view can show the same report for
 * its own teams without a second copy).
 *
 * What it shows is decided in deps.ts (depRows, filterRows, teamOwns): one row
 * per link of the project, "<deliverable> needed by <dependent deliverable>",
 * each end with its scheduled date from the service's forecast and its status
 * (computed live, I-13). The filter state lives here, one per project page.
 * Table · Map (P9) and the in-place contract review of a handoff (P10) are as
 * they were on the project page.
 */
import React, { useState } from "react";
import * as M from "./model";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Head, Icon, Status, TeamIcon } from "./App";
import { ContractDetail } from "./Attention";
import { TeamMap } from "./TeamMap";
import { DEP_STATUS, DepStatusFilter, STAGE_WORD, depRows, filterRows, rowAlert, stageOf, teamOwns } from "./deps";

/*
 * h89 (round 14): the team manager's view shows the same report. `initialTeam`
 * opens it filtered to that manager's team (what the team owns and what waits
 * for it); `readOnly` leaves out the contract review, which is the program
 * manager's and the receiving team's decision (D08).
 */
export function DepsReport({
  p,
  me,
  update,
  initialTeam = null,
  readOnly = false,
}: {
  p: any;
  me: any;
  update: any;
  initialTeam?: string | null;
  readOnly?: boolean;
}) {
  // P9: Table · Map, and the team a map click filtered the table to (null = every team).
  const [depView, setDepView] = useState("table"),
    [depTeam, setDepTeam] = useState<string | null>(initialTeam),
    // 20 Nov 2026: the report's status and text filters (deps.ts).
    [depStatus, setDepStatus] = useState<DepStatusFilter>("all"),
    [depText, setDepText] = useState(""),
    // P10: the handoff whose contract change is open in place (null = none).
    [openHandoff, setOpenHandoff] = useState<string | null>(null);
  return (
    <Card>
      <Head title="Dependencies">
        {/*
          P9 (wireframe build, 17 Sep 2026): Table · Map, the
          toggle group Aneesh picked in design-lab round 5 (F09 A).
          The table stays the default working surface; the map is
          the shape of the launch and a way in (17 Sep evaluation,
          screen 6), so a node click filters the table to that team.
        */}
        <div className="dep-tools">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={depView}
            onValueChange={(v) => v && setDepView(v)}
          >
            <ToggleGroupItem value="table" aria-label="Table" className="gap-1.5 px-2.5 text-[11.5px]">
              <Icon name="Table2" size={14} />
              Table
            </ToggleGroupItem>
            <ToggleGroupItem value="map" aria-label="Map" className="gap-1.5 px-2.5 text-[11.5px]">
              <Icon name="Network" size={14} />
              Map
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </Head>
      {depView === "map" ? (
        <TeamMap
          p={p}
          onTeam={(id) => {
            setDepTeam(id);
            setDepView("table");
          }}
        />
      ) : (
      /*
       * 20 Nov 2026 (Aryan: "dependencies should look like this", a planning
       * tool's dependency report): one row per link, "<deliverable> needed by
       * <dependent deliverable>", each end with its code, team, the people on
       * it, its scheduled date against the plan, why it moved (who it waits
       * for, deps.ts endOf) and its status; a filter bar for team, status and
       * text; a chosen team lists what it is responsible for. Replaces the
       * grouped rows (h12), which showed two names and an arrow. The handoff
       * column and its in-place contract review (P10) stay.
       */
      (() => {
        const all = depRows(p),
          rows = filterRows(all, depTeam, depStatus, depText),
          owns = depTeam ? teamOwns(p, depTeam) : [],
          /*
           * h86 (A/B round 14): one line per end, as in the planning tool's report.
           * The team is its sidebar icon (TeamIcon), the way a planning tool marks an
           * issue's type; the team and the people on it are in the tooltip instead of
           * a second line under the name.
           */
          end = (e: any) => (
            <span className="dep-line" title={`${e.code} ${e.name}\n${e.teamName}${e.people.length ? " · " + e.people.join(", ") : ""}`}>
              <TeamIcon id={e.teamId} size={12} className="dep-team" />
              <span className="dep-code">{e.code}</span>
              <span className="dep-name">{e.name}</span>
            </span>
          ),
          // The scheduled date, and how many days it moved from the plan as a red chip.
          date = (e: any, kind: "end" | "start") => {
            const late = kind === "end" ? e.late : e.startLate,
              planned = kind === "end" ? e.plannedEnd : e.plannedStart;
            return (
              <span className="dep-when" title={late > 0 ? `Planned ${M.fmt(planned)}` : undefined}>
                {M.fmt(kind === "end" ? e.end : e.start)}
                {late > 0 && <span className="dep-delta">+{late}d</span>}
              </span>
            );
          },
          stage = (e: any) => {
            const st = stageOf(e.state);
            return <span className={"lozenge " + st}>{STAGE_WORD[st]}</span>;
          };
        return (
          <>
            <div className="dep-filters">
              <Select value={depTeam || "all"} onValueChange={(v) => setDepTeam(v === "all" ? null : v)}>
                <SelectTrigger className="dep-filter" aria-label="Team">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Teams: All</SelectItem>
                  {p.teamIds.map((id: string) => (
                    <SelectItem key={id} value={id}>
                      {M.team(id)?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={depStatus} onValueChange={(v) => setDepStatus(v as DepStatusFilter)}>
                <SelectTrigger className="dep-filter" aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEP_STATUS.map(([v, l]) => (
                    <SelectItem key={v} value={v}>
                      {v === "all" ? "Status: All" : l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                className="dep-search"
                placeholder="Contains text"
                aria-label="Filter by code, name, team or person"
                value={depText}
                onChange={(e) => setDepText(e.target.value)}
              />
              <span className="muted">
                {rows.length === all.length ? `${all.length} links` : `${rows.length} of ${all.length} links`}
              </span>
              {(depTeam || depStatus !== "all" || depText) && (
                <button
                  type="button"
                  className="text-action"
                  onClick={() => {
                    setDepTeam(null);
                    setDepStatus("all");
                    setDepText("");
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
            {depTeam && (
              <div className="dep-owns">
                <strong>{M.team(depTeam)?.name} is responsible for</strong>
                {owns.length ? (
                  owns.map((o) => (
                    <span key={o.id} className="dep-own" title={`${o.code} ${o.name}${o.people.length ? ` · ${o.people.join(", ")}` : ""}`}>
                      <Status value={o.done ? "done" : o.level} />
                      <span className="item-code">{o.code}</span>
                      {o.people.length > 0 && <small>{o.people.join(", ")}</small>}
                    </span>
                  ))
                ) : (
                  <span className="muted">no deliverables on this project</span>
                )}
              </div>
            )}
            <Table className="dep-report jira">
              <TableHeader>
                <TableRow>
                  <TableHead>Deliverable</TableHead>
                  <TableHead>Scheduled end</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="dep-link-head">Dependency</TableHead>
                  <TableHead>Dependent deliverable</TableHead>
                  <TableHead>Scheduled start</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Alert</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const h = M.latestHandoff(p.data, r.id),
                    // The team manager's copy (readOnly) leaves the contract review out (D08).
                    review = !!h?.contract_changed_unagreed && !readOnly,
                    alert = rowAlert(r),
                    // A link is in conflict when the dependent deliverable starts late because of it.
                    clash = r.drives && r.down.startLate > 0;
                  return (
                    <React.Fragment key={r.id}>
                      <TableRow>
                        <TableCell>{end(r.up)}</TableCell>
                        <TableCell>{date(r.up, "end")}</TableCell>
                        <TableCell>{stage(r.up)}</TableCell>
                        <TableCell>
                          <span
                            className={"dep-link" + (r.needed ? "" : " info") + (clash ? " clash" : "")}
                            title={clash ? `${r.down.code} starts ${r.down.startLate} days late because ${r.up.code} ends ${M.fmt(r.up.end)}` : undefined}
                          >
                            <i />
                            <b>{r.needed ? "needed by" : "informs"}</b>
                            <Icon name="ArrowRight" size={12} />
                          </span>
                        </TableCell>
                        <TableCell>{end(r.down)}</TableCell>
                        <TableCell>{date(r.down, "start")}</TableCell>
                        <TableCell>{stage(r.down)}</TableCell>
                        <TableCell>
                          <span className="dep-alerts">
                            {alert && (
                              <span className={"alert-pill " + alert.kind} title={alert.reason}>
                                <Icon name={alert.kind === "at_risk" ? "TriangleAlert" : "OctagonAlert"} size={12} />
                                {alert.label}
                              </span>
                            )}
                            {/*
                              P10: a handoff whose contract changed without the receiver's
                              agreement is an alert of its own; it opens the contract change
                              in place under the row (who changed it, v1 and v2, Notify).
                            */}
                            {review && (
                              <button
                                type="button"
                                className="alert-pill review"
                                aria-expanded={openHandoff === h.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenHandoff(openHandoff === h.id ? null : h.id);
                                }}
                              >
                                Review handoff
                                <Icon name="ChevronDown" size={12} />
                              </button>
                            )}
                            {!alert && !review && <span className="muted">—</span>}
                          </span>
                        </TableCell>
                      </TableRow>
                      {review && openHandoff === h.id && (
                        <TableRow className="detail-row">
                          <TableCell colSpan={8}>
                            <ContractDetail contract={M.contractChange(p.data, h.id)} p={p} me={me} update={update} />
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
            {!rows.length && <div className="empty-inline">No links match these filters.</div>}
          </>
        );
      })()
      )}
    </Card>
  );
}
