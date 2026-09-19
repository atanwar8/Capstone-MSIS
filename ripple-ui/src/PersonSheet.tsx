/*
 * PersonSheet.tsx — where one person's hours go (wireframe proposals P15 and
 * P17; built 18 Sep 2026).
 *
 * WHY: a team manager's question when a plan moves is "can I move this
 * person?" (03_… §2; sponsors, 11 Sep). The Workload grid answers it for a
 * team and the org chart answers it for a card, but neither opens the person:
 * clicking either surface opened the team sheet. This is the missing
 * per-person view, and it serves both entry points, which is why the 17 Sep
 * evaluation folded P15 and P17 into one sheet.
 *
 * HOW: the construction Aneesh picked in design-lab round 4 (F08 B): the
 * facts as a badge in the header, then a table of the person's assignments
 * for the chosen week — deliverable, team, hours, and a share bar — with a
 * Free row for what is not allocated. Hours are counted day by day
 * (M.assignmentHours), so an assignment that covers two days of the week
 * contributes two days of hours and a day the person is away carries none;
 * capacity follows the availability record (M.personCapacity) rather than
 * assuming forty hours. Both rules are shared with the Workload grid.
 *
 * Decision rights (03_… §2, 17 Sep evaluation §2.5): a team manager sees
 * hours, never cost; the program manager and leadership see the indicative
 * cost of those hours at the demo role rate. Both actions are offers, not
 * reassignments: "Offer hours to a project" and "Plan cover for leave" write
 * a request the program manager acts on, because cross-project allocation is
 * P1's call. Leadership is read-only. Everything is computed at render (I-13).
 */
import React, { useMemo } from "react";
import { Send, CalendarOff, LockKeyhole } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Icon, Person, Head, Status } from "./App";
import * as M from "./model";

export function PersonSheet({ person, week, onClose, p, me, update, openCommit }: any) {
  const view = useMemo(() => {
    if (!person) return null;
    const start = week || M.SNAPSHOT,
      dates = Array.from({ length: 7 }, (_, i) => M.addDays(start, i)),
      // Capacity across the week from the person's availability record, so a
      // PTO or part-time week shows the hours they actually have.
      capacity = M.personCapacity(person, dates),
      // Hours are counted day by day (M.assignmentHours): an assignment that
      // covers two days of this week contributes two days of hours, not a
      // full week, and a day the person is away carries none.
      rows = M.ASSIGNMENTS.filter(
        (a) =>
          a.resource_id === person.id &&
          a.effective_from <= dates[6] &&
          a.effective_to >= dates[0],
      ).map((a) => {
        const c = p.data.commitments.find((x) => x.id === a.commitment_id) || null;
        return {
          id: a.assignment_id,
          c,
          team: c ? M.team(c.owner_team_id) : null,
          hours: Math.round(M.assignmentHours(a, person, dates)),
          level: c ? M.status(c, p.data).level : null,
        };
      }).filter((r) => r.hours > 0).sort((x, y) => y.hours - x.hours),
      assigned = rows.reduce((sum, r) => sum + r.hours, 0),
      away = person.availability?.find((a) => a.from <= dates[6] && a.to >= dates[0]) || null,
      // c6-04: one rates table for every surface (model.js RATES).
      rate = M.RATES[person.seniority] || M.RATES.MID;
    return {
      dates, capacity, rows, assigned,
      free: Math.max(0, capacity - assigned),
      load: capacity ? Math.round((assigned / capacity) * 100) : 0,
      away, rate,
    };
  }, [person, week, p.data]);
  if (!person || !view) return null;
  const canSeeCost = me.role !== "P2",
    canAct = me.role !== "P3",
    offer = (kind) =>
      update((s) => {
        s.notifications = s.notifications || [];
        s.notifications.unshift({
          id: Date.now(),
          projectId: p.id,
          kind: "decision",
          teamIds: [],
          pm: true,
          by: me.name,
          at: new Date().toISOString(),
          title:
            kind === "hours"
              ? `${person.name} offered ${view.free}h / week to another project`
              : `Cover requested for ${person.name} during ${M.AVAILABILITY_WORDS[view.away?.reason] || "leave"}`,
          detail:
            kind === "hours"
              ? `${person.title} · ${view.free}h free in the week of ${M.fmt(view.dates[0])}`
              : view.away
                ? `${M.fmt(view.away.from)}–${M.fmt(view.away.to)} · ${view.rows.length} deliverable${view.rows.length === 1 ? "" : "s"} affected`
                : "No leave recorded",
          rule: "the program manager, because cross-project allocation is their decision",
        });
      }, kind === "hours" ? "Hours offered to the program manager" : "Cover request sent to the program manager");
  return (
    <Sheet open={!!person} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="detail-sheet">
        <SheetHeader>
          <div className="sheet-eyebrow">
            <Icon name="UserRound" />
            <span>PERSON</span>
            <Badge
              variant="outline"
              className="person-load"
              style={view.free ? undefined : { color: "#e8ad42" }}
            >
              {view.free}h free · {view.load}% load
            </Badge>
          </div>
          <SheetTitle>{person.name}</SheetTitle>
          <SheetDescription>
            {person.title} · week of {M.fmt(view.dates[0])}. Hours come from the team's own
            allocations; capacity follows the availability record.
          </SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          <div className="team-facts">
            <div>
              <span>Free this week</span>
              <strong className={view.free ? "" : "amber"}>{view.free}h</strong>
            </div>
            <div>
              <span>Capacity</span>
              <strong>{view.capacity}h</strong>
            </div>
            <div>
              <span>Availability</span>
              <strong className={view.away ? "amber" : ""}>
                {view.away ? M.availabilityWord(view.away) : "Full week"}
              </strong>
            </div>
          </div>
          {view.away && (
            <div className="signal-note">
              <Icon name="Info" size={17} />
              <p>
                {M.availabilityWord(view.away)} from {M.fmt(view.away.from)} to{" "}
                {M.fmt(view.away.to)}. Capacity for this week is reduced accordingly.
              </p>
            </div>
          )}
          <Head
            title="Where the hours go"
            subtitle={
              view.rows.length
                ? "The deliverables this person is allocated to in this week, counted day by day"
                : "No hours fall in this week"
            }
          />
          {view.rows.length > 0 && (
            <div className="person-table">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Deliverable</TableHead>
                    <TableHead className="right">Hours</TableHead>
                    {canSeeCost && <TableHead className="right">Cost</TableHead>}
                    <TableHead>Share</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {view.rows.map((r) => (
                    <TableRow
                      key={r.id}
                      className={r.c ? "clickable" : ""}
                      onClick={() => r.c && openCommit(r.c.id)}
                    >
                      <TableCell>
                        <div className="person-item">
                          <strong>
                            {r.c ? `${r.c.label} ${r.c.name}` : "Unassigned work"}
                          </strong>
                          <small>
                            {r.team?.name}
                            {r.level ? " · " : ""}
                          </small>
                          {r.level && <Status value={r.level} />}
                        </div>
                      </TableCell>
                      <TableCell className="right">{r.hours}h</TableCell>
                      {canSeeCost && (
                        <TableCell className="right muted">
                          {M.money(r.hours * view.rate)}
                        </TableCell>
                      )}
                      <TableCell className="person-share">
                        <Progress
                          value={Math.min(100, (r.hours / Math.max(1, view.capacity)) * 100)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell className="muted">Free · not yet allocated</TableCell>
                    <TableCell className="right">{view.free}h</TableCell>
                    {canSeeCost && <TableCell className="right muted">—</TableCell>}
                    <TableCell className="person-share">
                      <Progress
                        value={Math.min(100, (view.free / Math.max(1, view.capacity)) * 100)}
                      />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
          {canSeeCost && (
            <p className="muted person-rate-note">
              Cost is indicative, at the demo {person.seniority?.toLowerCase()} rate of{" "}
              {M.money(view.rate)} an hour. Team managers see hours only.
            </p>
          )}
          <Head
            title="Offer this person's time"
            subtitle="Both actions ask the program manager; neither moves anyone on its own"
          />
          {canAct ? (
            <ButtonGroup>
              <Button variant="outline" onClick={() => offer("hours")} disabled={!view.free}>
                <Send className="size-3.5" />
                Offer {view.free}h to a project
              </Button>
              <Button variant="outline" onClick={() => offer("cover")} disabled={!view.away}>
                <CalendarOff className="size-3.5" />
                Plan cover for leave
              </Button>
            </ButtonGroup>
          ) : (
            <div className="permission-note">
              <LockKeyhole className="size-4" />
              Leadership reads this view; the team manager offers the hours and the program
              manager places them.
            </div>
          )}
          {canAct && !view.free && !view.away && (
            <p className="permission-note">
              Nothing to offer: this week is fully allocated and no leave is recorded.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
