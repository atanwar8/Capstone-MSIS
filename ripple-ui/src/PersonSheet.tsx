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
import React, { Fragment, useMemo } from "react";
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
import { act } from "./api/live";
import { AvailabilityForm } from "./Intake";
import { post } from "./api/client";

export function PersonSheet({ person, week, onClose, p, state, me, update, openCommit }: any) {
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
      assignments = M.ASSIGNMENTS.filter(
        (a) =>
          a.resource_id === person.id &&
          a.effective_from <= dates[6] &&
          a.effective_to >= dates[0],
      ),
      /*
       * c6-07 (slice 6, 19 Sep 2026): hours by project first, deliverables
       * as the detail beneath. The engineering-manager sponsor, 18 Sep,
       * 36:16-36:37: "if I don't know where the 20 hours of allocation are,
       * what project that's assigned to, how do I know where to assign them
       * next? ... 20 to project A and 20 to project B ... an individual's
       * hours allocation against the project is all that we're modeling
       * here"; the engineer sponsor, 37:09: the only driver is for the
       * manager to know who is available. One group per project the
       * person's team is in (state.projects), with the person's assignments
       * resolved inside that project's own deliverables. A project created in
       * the builder carries hours at team level only (state.allocations), so
       * it is named with its team-level plan until the data package models
       * allocation per person per project. Computed at render (I-13).
       */
      teamId = M.personTeam(person)?.id || null,
      allProjects = state?.projects?.length ? state.projects : [p],
      projects = allProjects
        .filter((pr) => pr.id === p.id || !teamId || pr.teamIds.includes(teamId))
        .map((pr) => {
          const mine = assignments
            .map((a) => {
              const c = pr.data.commitments.find((x) => x.id === a.commitment_id) || null;
              return c
                ? {
                    id: a.assignment_id,
                    c,
                    team: M.team(c.owner_team_id),
                    hours: Math.round(M.assignmentHours(a, person, dates)),
                    level: M.status(c, pr.data).level,
                    projectId: pr.id,
                  }
                : null;
            })
            .filter((r) => r && r.hours > 0)
            .sort((x, y) => y.hours - x.hours);
          // c6-04 fix: hours the team manager planned for this person on a
          // project built in Ripple, a standing weekly figure while the
          // project runs (M.plannedHours), so a second project's hours are
          // attributed to the person and count against their week.
          /*
           * Stage 3 (D02): when the app runs against the backend, the hours
           * per project are the server's own (M.personWeek), and the
           * deliverable rows are the breakdown beneath them; hours with no
           * deliverable breakdown (a plan that names the person but no
           * deliverable) show as the project's planned hours.
           */
          const serverHours = M.LIVE ? M.personWeek(person.id, dates).byProject[pr.id] || 0 : null;
          const planned = M.LIVE
            ? Math.max(0, Math.round(serverHours - mine.reduce((sum, r) => sum + r.hours, 0)))
            : pr.start <= dates[6] && pr.target >= dates[0] ? M.plannedHours(pr, person) : 0;
          return {
            project: pr,
            rows: mine,
            planned,
            hours: M.LIVE ? Math.round(serverHours) : mine.reduce((sum, r) => sum + r.hours, 0) + planned,
            teamHours: teamId ? Number(state?.allocations?.[pr.id + ":" + teamId] || 0) : 0,
          };
        })
        .filter((g) => g.rows.length || g.planned || g.teamHours || g.project.id === p.id)
        .sort((a, b) => b.hours - a.hours || (b.project.isBaseline ? 1 : 0) - (a.project.isBaseline ? 1 : 0)),
      placed = new Set(projects.flatMap((g) => g.rows.map((r) => r.id))),
      // An assignment whose deliverable is in no project the sheet knows:
      // kept visible as "Unassigned work" rather than silently dropped.
      stray = assignments
        .filter((a) => !placed.has(a.assignment_id))
        .map((a) => ({
          id: a.assignment_id,
          c: null,
          team: null,
          hours: Math.round(M.assignmentHours(a, person, dates)),
          level: null,
          projectId: null,
        }))
        .filter((r) => r.hours > 0),
      rows = [...projects.flatMap((g) => g.rows), ...stray],
      assigned = M.LIVE
        ? Math.round(M.personWeek(person.id, dates).hours)
        : rows.reduce((sum, r) => sum + r.hours, 0) + projects.reduce((sum, g) => sum + g.planned, 0),
      away = person.availability?.find((a) => a.from <= dates[6] && a.to >= dates[0]) || null,
      // c6-04: one rates table for every surface (model.js RATES).
      rate = M.RATES[person.seniority] || M.RATES.MID;
    return {
      dates, capacity, rows, assigned, projects, stray, teamId,
      free: Math.max(0, capacity - assigned),
      load: capacity ? Math.round((assigned / capacity) * 100) : 0,
      away, rate,
      // c6-08: the three-state word and the split behind it.
      stateWord: M.personState({
        assigned,
        capacity,
        away: away && away.fraction === 0 ? away : null,
        // ERD v2, step 2 (25 Sep 2026): the projects behind the hours come
        // from the allocation rows (M.personProjects), the same list the
        // Workload grid reads, so both surfaces say the same word.
        projects: M.personProjects(state, person, dates).length,
      }),
    };
  }, [person, week, p.data, state?.projects, state?.allocations, state?.plans]);
  if (!person || !view) return null;
  const canSeeCost = M.can(me, "see_cost"),
    canAct = M.can(me, "act"),
    offer = (kind) =>
      // Stage 3: the offer or cover request reaches the program manager as a
      // server notification with the week's computed figures (cross-project
      // allocation is the program manager's decision, D06).
      M.LIVE
        ? act(
            () => post(`/people/${person.id}/offer`, { kind, from_date: view.dates[0], to_date: view.dates[6] }),
            kind === "hours" ? "Hours offered to the program manager" : "Cover request sent to the program manager",
          )
        : update((s) => {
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
            {/*
              c6-08 (slice 6, 19 Sep 2026): the fact reads as one of the
              three states the engineering-manager sponsor described on 18
              Sep (34:39-35:09): Assigned with the split behind it,
              Unassigned with the free hours, or the availability record's
              word (PTO, Leave, Training ...) with its dates. The record
              itself is unchanged and still explained in the note below.
            */}
            <div>
              <span>State</span>
              <strong className={view.stateWord.kind === "away" ? "amber" : ""}>
                {view.stateWord.word}
              </strong>
              <em className="fact-detail">{view.stateWord.detail}</em>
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
          <AvailabilityForm person={person} me={me} />
          <Head
            title="Where the hours go"
            subtitle={
              view.assigned > 0
                ? "By project first, then the deliverables inside each, counted day by day for this week"
                : "No hours fall in this week"
            }
          />
          {(view.rows.length > 0 || view.projects.some((g) => g.teamHours || g.planned)) && (
            <div className="person-table">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project · deliverable</TableHead>
                    <TableHead className="right">Hours</TableHead>
                    {canSeeCost && <TableHead className="right">Cost</TableHead>}
                    <TableHead>Share</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {view.projects.map((g) => (
                    <Fragment key={g.project.id}>
                      {/* c6-07: the project row, the unit the sponsors model. */}
                      <TableRow className="person-project">
                        <TableCell>
                          <div className="person-item">
                            <strong>{g.project.name}</strong>
                            <small>
                              {g.rows.length
                                ? `${g.rows.length} deliverable${g.rows.length === 1 ? "" : "s"} this week`
                                : g.planned
                                  ? `${g.planned}h / week planned by ${
                                      M.team(view.teamId)?.manager || "the team manager"
                                    } · not yet tied to a deliverable`
                                  : g.teamHours
                                    ? `Team-level plan: ${g.teamHours}h / week for ${
                                        M.team(view.teamId)?.name || "the team"
                                      } · not yet assigned to people`
                                    : "No hours this week"}
                            </small>
                          </div>
                        </TableCell>
                        <TableCell className="right">
                          <strong>{g.hours}h</strong>
                        </TableCell>
                        {canSeeCost && (
                          <TableCell className="right muted">
                            {g.hours ? M.money(g.hours * view.rate) : "—"}
                          </TableCell>
                        )}
                        <TableCell className="person-share">
                          <Progress
                            value={Math.min(100, (g.hours / Math.max(1, view.capacity)) * 100)}
                          />
                        </TableCell>
                      </TableRow>
                      {g.rows.map((r) => {
                        // A deliverable opens only inside the project on
                        // screen; the sheet for another project's
                        // deliverable is one project switch away.
                        const canOpen = r.projectId === p.id;
                        return (
                          <TableRow
                            key={r.id}
                            className={"person-detail" + (canOpen ? " clickable" : "")}
                            onClick={() => canOpen && openCommit(r.c.id)}
                          >
                            <TableCell>
                              <div className="person-item">
                                <strong>{`${r.c.label} ${r.c.name}`}</strong>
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
                        );
                      })}
                    </Fragment>
                  ))}
                  {view.stray.map((r) => (
                    <TableRow key={r.id} className="person-detail">
                      <TableCell>
                        <div className="person-item">
                          <strong>Unassigned work</strong>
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
