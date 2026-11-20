/*
 * TeamManagerView.tsx — what a team manager (a department head) sees after
 * signing in (#/team, 9 Oct 2026). Exclusive: no projects to build, no
 * dependencies, no budget; only their own team.
 *
 *  - Time-off requests: what the team's people asked for on the employee
 *    view (timeoff.ts). Approving records the time off as an availability
 *    period; denying only closes the request.
 *  - People: each person's booked hours against their available hours for a
 *    week (M.resourceDay, the figures the Workload tab shows, with time off
 *    applied), the projects they are on and in which phase (M.projectStaff),
 *    their upcoming time off, and "Edit schedule" to add time away or a
 *    reduced week.
 *
 * Every schedule change is the same availability record the program
 * manager's Workload, person sheet and People & capacity read, so it shows
 * there too. Connected, the service records it as this manager (only the
 * person's own manager may) and notifies the projects whose hours now clash.
 */
import React, { useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Head, Icon, Person, TeamIcon } from "../App";
import TimelineBoard from "../TimelineBoard";
import * as M from "../model";
import { ProfileCard, RoleNav, RoleTopBar, Segmented } from "./kit";
import { Session } from "./session";
import {
  TimeOffRequest,
  currentState,
  periodsOf,
  recordAvailability,
  removeAvailability,
  setRequestState,
  useRequests,
  useScheduleVersion,
} from "../timeoff";
import { approveStaffing, coverSpan, denyStaffing, requestWeeks, useStaffing } from "../staffing";

// The reasons a manager can record (the service's AVAILABILITY.reason).
const REASONS: [string, string][] = [
  ["PTO", "PTO"],
  ["LEAVE", "Leave"],
  ["TRAINING", "Training"],
  ["ONBOARDING", "Onboarding"],
  ["PARTIAL_ALLOCATION", "Part-time"],
  ["OTHER", "Other"],
];
const word = (r: string) => M.AVAILABILITY_WORDS[r] || r;
const range = (a: string, b: string) => (a === b ? M.fmt(a) : `${M.fmt(a)} – ${M.fmt(b)}`);

export default function TeamManagerView({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  useScheduleVersion(); // re-read the schedules after any change in this browser
  const state = currentState();
  if (!M.LIVE) M.applyEntered(state);
  /*
   * h83 (A/B round 13, 19 Nov 2026; D06, a team manager decides for their
   * own people, enforced again on the server at approval): every request
   * reaches the manager.
   *
   * WHY: a manager of two teams (Grace Kim runs Experience and Platform) has
   * one sign-in row per team (session.ts accountsFor), and this page showed
   * only the requests of the row chosen at sign-in, so Bruno Almeida's
   * (Platform) request was invisible to Grace signed in on the Experience row
   * (one way a request "never arrived" in the 18 Nov client demo). A request is
   * addressed to a person, not to a sign-in row (02_… §4: the team manager
   * decides for their own people).
   *
   * HOW: the page lists the time-off and staffing requests of every team this
   * person manages (their TEAM_MANAGER role assignments, M.people), each
   * labelled with its team when there is more than one, and a switch in the
   * header moves the People table between those teams, starting on the team
   * of the row chosen at sign-in. Approving is unchanged: the service checks
   * the actor manages the person. Nothing new is stored.
   */
  const me: any = M.people.find((x: any) => x.id === session.userId),
    myTeamIds: string[] = M.teams
      .filter((t: any) => me?.roles?.some((r: any) => r.role === "TEAM_MANAGER" && r.teams.includes(t.id)))
      .map((t: any) => t.id),
    teamIds = myTeamIds.length ? myTeamIds : [session.teamId || ""],
    [teamId, setTeamId] = useState(session.teamId || teamIds[0]),
    many = teamIds.length > 1,
    teamName = (id: string): string => String(M.team(id)?.name || id);
  const team: any = M.team(teamId),
    people = (team?.members || []).filter((m: any) => !m.is_unit),
    requests = useRequests().filter((r) => teamIds.includes(r.teamId)),
    pending = requests.filter((r) => r.state === "PENDING"),
    decided = requests.filter((r) => r.state !== "PENDING"),
    // Staffing requests from the program manager's Assistant tab for this
    // manager's people (staffing.ts).
    staffing = useStaffing().filter((r) => teamIds.includes(r.teamId)),
    staffingOpen = staffing.filter((r) => r.state === "PENDING"),
    staffingDone = staffing.filter((r) => r.state !== "PENDING"),
    [week, setWeek] = useState(M.weekStart(M.SNAPSHOT)),
    [editing, setEditing] = useState<any>(null),
    // h84: the section the sidebar shows (requests first: what waits on them).
    [section, setSection] = useState<"requests" | "people" | "timeline">("requests"),
    [timelineId, setTimelineId] = useState<string>(""),
    // "Platform · " before a request when this manager runs more than one team.
    teamTag = (id: string) => (many ? `${teamName(id)} · ` : "");

  const approve = async (r: TimeOffRequest) => {
    const person = (M.team(r.teamId)?.members || []).find((m: any) => m.id === r.personId) || {
      id: r.personId,
      name: r.personName,
    };
    try {
      await recordAvailability(person, r, session.userId);
      setRequestState(r.id, "APPROVED", session.name);
      toast.success(`Approved: ${r.personName}, ${word(r.reason)} ${range(r.from, r.to)}`);
    } catch (e: any) {
      toast.error(e?.message || "The time off could not be recorded");
    }
  };
  const deny = (r: TimeOffRequest) => {
    setRequestState(r.id, "DENIED", session.name);
    toast.success(`Denied: ${r.personName}, ${word(r.reason)} ${range(r.from, r.to)}`);
  };

  const profile = (
    <ProfileCard
      name={session.name}
      title={session.title}
      place={team ? `${teamIds.map(teamName).join(" & ")} · team manager` : "Team manager"}
      tags={["Team manager"]}
      stats={[
        { label: "People", value: people.length },
        { label: "Requests", value: pending.length },
      ]}
      onSignOut={onSignOut}
    />
  );

  // h84 (round 13): the sections in the sidebar, and what waits in each.
  const waitingIn = (id: string) =>
      pending.filter((r) => r.teamId === id).length + staffingOpen.filter((r) => r.teamId === id).length,
    teamProjects = state.projects.filter((pr: any) => pr.teamIds.includes(teamId)),
    sectionTitle = { requests: "Requests", people: "People", timeline: "Timeline" }[section];

  return (
    <div className="rv-page">
      <RoleTopBar crumbs={["Team", team?.name || "—", sectionTitle]} me={session} profile={profile} />
      <div className="rv-body">
        <RoleNav
          value={section}
          onChange={(v) => setSection(v as any)}
          items={[
            { id: "requests", label: "Requests", icon: "Inbox", count: pending.length + staffingOpen.length },
            { id: "people", label: "People", icon: "UsersRound" },
            { id: "timeline", label: "Timeline", icon: "CalendarDays" },
          ]}
          groups={
            many
              ? [
                  {
                    // h83: a manager of more than one team moves between them here.
                    label: "Your teams",
                    items: teamIds.map((id) => ({
                      id,
                      label: teamName(id),
                      lead: <TeamIcon id={id} size={12} />,
                      count: waitingIn(id),
                      active: teamId === id,
                      onClick: () => setTeamId(id),
                    })),
                  },
                ]
              : []
          }
        />
      <main className="rv-main">
        <header className="rv-pagehead">
          <div>
            <h1>{team?.name || "Team"} team</h1>
            <p>
              {people.length} {people.length === 1 ? "person" : "people"} · managed by {session.name}
            </p>
          </div>
        </header>

        {section === "requests" && (
        <div className="rv-section">
        <Card className="tm-card">
          <Head
            title="Time-off requests"
            subtitle={pending.length ? `${pending.length} waiting for your decision` : "Nothing waiting"}
          />
          {pending.map((r) => (
            <div className="tm-request" key={r.id}>
              <Person
                name={r.personName}
                title={`${teamTag(r.teamId)}${word(r.reason)} · ${range(r.from, r.to)}${r.share ? ` · ${r.share}% available` : ""}`}
                small
              />
              <p className="tm-request-note">{r.note || "No note."}</p>
              <div className="tm-request-actions">
                <Button variant="outline" size="sm" onClick={() => deny(r)}>
                  Deny
                </Button>
                <Button size="sm" onClick={() => approve(r)}>
                  Approve
                </Button>
              </div>
            </div>
          ))}
          {decided.length > 0 && (
            <div className="tm-decided">
              <h4>Decided</h4>
              {decided.slice(0, 8).map((r) => (
                <div key={r.id}>
                  <span>
                    {teamTag(r.teamId)}
                    {r.personName} · {word(r.reason)} {range(r.from, r.to)}
                  </span>
                  <Badge variant="secondary">{r.state === "APPROVED" ? "Approved" : "Denied"}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/*
          Staffing requests: the program manager asks for one of this team's
          people to take hours from someone above 1 FTE (Assistant tab,
          staffing.ts). Approving checks the person still stays within 1 FTE
          that week, then puts them on the project for that week.
        */}
        <Card className="tm-card">
          <Head
            title="Staffing requests"
            subtitle={staffingOpen.length ? `${staffingOpen.length} waiting for your decision` : "Nothing waiting"}
          />
          {staffingOpen.map((r) => (
            <div className="tm-request" key={r.id}>
              <Person
                name={r.personName}
                title={`${teamTag(r.teamId)}${r.projectName} · ${r.hours}h ${coverSpan(r)}`}
                small
              />
              <p className="tm-request-note">
                {/* 19 Nov 2026: cover is asked for someone away (absence.py) as well as someone over-booked; say which. */}
                Covering {r.forName}, who is{" "}
                {periodsOf(r.forId).some((a: any) => a.from <= r.to && a.to >= r.from && a.fraction < 1)
                  ? "away"
                  : "above 1 FTE"}{" "}
                {requestWeeks(r).length > 1 ? "those weeks" : "that week"}. Requested by {r.requestedBy}.
              </p>
              <div className="tm-request-actions">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    denyStaffing(r.id, session.name);
                    toast.success(`Denied: ${r.personName} for ${r.projectName}`);
                  }}
                >
                  Deny
                </Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      await approveStaffing(r, session.name, session.userId);
                      toast.success(`Approved: ${r.personName} joins ${r.projectName} ${coverSpan(r)}`);
                    } catch (e: any) {
                      toast.error(e?.message || "The request could not be approved");
                    }
                  }}
                >
                  Approve
                </Button>
              </div>
            </div>
          ))}
          {!staffing.length && (
            <p className="tm-empty">
              When the program manager asks for one of your people to take extra hours on a project, the request
              appears here to approve or deny.
            </p>
          )}
          {staffingDone.length > 0 && (
            <div className="tm-decided">
              <h4>Decided</h4>
              {staffingDone.slice(0, 8).map((r) => (
                <div key={r.id}>
                  <span>
                    {r.personName} · {r.projectName} · {r.hours}h {coverSpan(r)}
                  </span>
                  <Badge variant="secondary">{r.state === "APPROVED" ? "Approved" : "Denied"}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
        </div>
        )}

        {section === "people" && (
        <div className="rv-section">
        <Card className="tm-card">
          <Head title="People" subtitle="Booked hours against available hours, projects and time off">
            <div className="week-picker">
              <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => setWeek(M.addDays(week, -7))}>
                <Icon name="ChevronLeft" />
              </Button>
              <span>
                {M.fmt(week)} – {M.fmt(M.addDays(week, 6))}
              </span>
              <Button variant="outline" size="icon" aria-label="Next week" onClick={() => setWeek(M.addDays(week, 7))}>
                <Icon name="ChevronRight" />
              </Button>
            </div>
          </Head>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Person</TableHead>
                <TableHead className="tm-capacity">This week</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead>Time off</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {people.map((m: any) => {
                const days = Array.from({ length: 7 }, (_, i) => M.addDays(week, i)).filter((d) => M.isWorkday(team.id, d)),
                  sums = days.reduce(
                    (acc, d) => {
                      const x = M.resourceDay(m, d, state);
                      return { cap: acc.cap + x.capacity, hrs: acc.hrs + x.hours };
                    },
                    { cap: 0, hrs: 0 },
                  ),
                  // Away all week with hours still booked is a clash, shown as such.
                  away0 = !sums.cap,
                  load = sums.cap ? Math.round((sums.hrs / sums.cap) * 100) : 0,
                  projects = state.projects.flatMap((p: any) => {
                    const s = (M.projectStaff(p)[team.id] || []).find((x: any) => x.person.id === m.id);
                    return s ? [{ name: p.name, phase: s.phase?.label, when: s.when }] : [];
                  }),
                  away = periodsOf(m.id).filter((a: any) => a.to >= M.SNAPSHOT);
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <Person name={m.name} title={m.title} small />
                    </TableCell>
                    <TableCell>
                      <div className="progress-label">
                        <strong>
                          {Math.round(sums.hrs)}h of {Math.round(sums.cap)}h
                        </strong>
                        <small className={load > 100 || (away0 && sums.hrs) ? "amber" : ""}>
                          {away0 ? (sums.hrs ? `Away · ${Math.round(sums.hrs)}h booked` : "Away") : `${load}%`}
                        </small>
                      </div>
                      <Progress value={away0 ? (sums.hrs ? 100 : 0) : Math.min(100, load)} className={load > 100 || (away0 && sums.hrs) ? "warn-progress" : ""} />
                    </TableCell>
                    <TableCell>
                      {projects.length ? (
                        <span className="tm-list">
                          {projects.map((x) => (
                            <span key={x.name}>
                              {x.name}
                              {x.phase ? ` · ${x.phase}` : ""}
                              {x.when === "done" ? " · finished" : x.when === "next" ? " · upcoming" : ""}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="muted">None</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {away.length ? (
                        <span className="tm-list">
                          {away.map((a: any, i: number) => (
                            <span key={a.id || i}>
                              {word(a.reason)} · {range(a.from, a.to)}
                              {a.fraction ? ` · ${Math.round(a.fraction * 100)}% available` : ""}
                              {!M.LIVE && a.entered && a.id && (
                                <button className="tm-remove" aria-label="Remove this period" title="Remove" onClick={() => removeAvailability(a.id)}>
                                  <Icon name="X" size={12} />
                                </button>
                              )}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="muted">None planned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => setEditing(m)}>
                        Edit schedule
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
        </div>
        )}

        {/*
          h84: the timeline of a project this team works on, read-only, as the
          employee view shows it (TimelineBoard with readOnly): the phases and
          dates, and a phase's team lanes on click. Nothing moves from here.
        */}
        {section === "timeline" && (
          <div className="rv-section">
            {teamProjects.length ? (
              <Card className="timeline-card employee-timeline">
                <Head title="Timeline">
                  {teamProjects.length > 1 && (
                    <Segmented
                      value={(teamProjects.find((pr: any) => pr.id === timelineId) || teamProjects[0]).id}
                      onChange={setTimelineId}
                      label="Project"
                      options={teamProjects.map((pr: any) => [pr.id, pr.name])}
                    />
                  )}
                </Head>
                {(() => {
                  const pr = teamProjects.find((x: any) => x.id === timelineId) || teamProjects[0];
                  return <TimelineBoard key={pr.id} p={pr} state={state} update={() => {}} readOnly />;
                })()}
              </Card>
            ) : (
              <Card className="empty-state">
                <Icon name="Layers" size={30} />
                <h3>No current projects</h3>
                <p>{team?.name || "This team"} is not part of any project right now.</p>
              </Card>
            )}
          </div>
        )}
      </main>
      </div>
      <ScheduleDialog person={editing} actorId={session.userId} onClose={() => setEditing(null)} />
    </div>
  );
}

function ScheduleDialog({ person, actorId, onClose }: any) {
  const [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [reason, setReason] = useState("PTO"),
    [share, setShare] = useState(0),
    [saving, setSaving] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await recordAvailability(person, { from, to, reason, share }, actorId);
      toast.success(`${word(reason)} recorded for ${person.name}, ${range(from, to)}`);
      setFrom("");
      setTo("");
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "The period could not be recorded");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog open={!!person} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tm-dialog">
        <DialogHeader>
          <DialogTitle>Edit schedule{person ? `: ${person.name}` : ""}</DialogTitle>
          <DialogDescription>Add time away or a reduced week. Booked hours that clash stay visible as a conflict.</DialogDescription>
        </DialogHeader>
        <form className="sheet-body tm-form" onSubmit={save}>
          <div className="form-grid">
            <label>
              From
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              To
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
            <label>
              Reason
              <Select
                value={reason}
                onValueChange={(v) => {
                  setReason(v);
                  setShare(v === "PARTIAL_ALLOCATION" || v === "ONBOARDING" ? 50 : 0);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REASONS.map(([v, l]) => (
                    <SelectItem key={v} value={v}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label>
              Share of the week available (%)
              <Input type="number" min="0" max="100" step="5" value={share} onChange={(e) => setShare(Number(e.target.value))} />
            </label>
          </div>
          <Button type="submit" disabled={saving}>
            Save
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
