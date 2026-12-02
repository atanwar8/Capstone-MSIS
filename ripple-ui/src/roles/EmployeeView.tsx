/*
 * EmployeeView.tsx — what an employee sees after signing in (#/employee).
 *
 * 7 Oct 2026: employees get their own, exclusive view:
 * their current projects, each project's timeline and its dependencies,
 * nothing else. 9 Oct 2026: and a time-off request to their team manager
 * (timeoff.ts), with the state of the requests they sent. No budget, cost,
 * rates, workload or decisions appear here, and none of the program
 * manager's workspace (App.tsx) is reachable from it (Gateway.tsx routes each
 * role to its own view only). Everything is read-only.
 *
 * Data flow:
 *  - The employee is a member of one functional team (session.teamId, set at
 *    sign-in from model.js teams[].members).
 *  - Their current projects are the projects that team takes part in
 *    (p.teamIds).
 *  - The timeline is the program manager's board (TimelineBoard.tsx) shown
 *    read-only: the plan's phases and dates, panning and zoom, a phase's
 *    team lanes on click; nothing moves and no deliverable sheet opens.
 *  - A project's dependencies come from p.data.dependencies (predecessor →
 *    successor deliverables). Each end shows its owning team and its status,
 *    computed live by M.status (RippleLogic, I-13; never stored).
 */
import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Head, Icon, Status } from "../App";
import TimelineBoard from "../TimelineBoard";
import { ProjectTile } from "../Workspace";
import * as M from "../model";
import { ProfileCard, RoleNav, RoleTopBar, Segmented } from "./kit";
import { Session } from "./session";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { REASONS, sendRequest, useRequests } from "../timeoff";

export default function EmployeeView({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  // The projects as the workspace holds them: the service's when connected,
  // else the bundled launch plus projects built in this browser (M.initial).
  const state = useMemo(() => M.initial(), []),
    team: any = M.team(session.teamId || ""),
    projects = state.projects.filter((p: any) => team && p.teamIds.includes(team.id));
  const [projectId, setProjectId] = useState<string | null>(projects[0]?.id || null),
    [scope, setScope] = useState<"mine" | "all">("mine"),
    // h84: the section the sidebar shows.
    [section, setSection] = useState<"projects" | "timeline" | "dependencies" | "timeoff">("projects"),
    requests = useRequests(session.userId);
  const p = projects.find((x: any) => x.id === projectId) || projects[0] || null;

  const profile = (
    <ProfileCard
      name={session.name}
      title={session.title}
      place={team ? `${team.name} · employee` : "Employee"}
      tags={["Employee"]}
      stats={[
        { label: "Projects", value: projects.length },
        { label: "Team", value: team?.members.length ?? "—" },
      ]}
      onSignOut={onSignOut}
    />
  );

  /*
   * h84 (round 13): one section at a time, chosen in the sidebar (kit.tsx
   * RoleNav), instead of tiles, timeline, dependencies and time off stacked on
   * one page. The project the Timeline and Dependencies show is chosen under
   * Projects in the sidebar or on a tile; "Waiting on your team" is counted
   * beside Dependencies, and requests still waiting beside Time off.
   */
  const waitingOnTeam = p
      ? p.data.dependencies.filter((d: any) => {
          const a = p.data.commitments.find((c: any) => c.id === d.predecessor),
            b = p.data.commitments.find((c: any) => c.id === d.successor);
          return a?.owner_team_id === team?.id && b?.owner_team_id !== team?.id;
        }).length
      : 0,
    myWaiting = requests.filter((r) => r.personId === session.userId && r.state === "PENDING").length,
    sectionTitle = { projects: "My projects", timeline: "Timeline", dependencies: "Dependencies", timeoff: "Time off" }[section],
    hasProjects = projects.length > 0;

  return (
    <div className="rv-page">
      <RoleTopBar
        crumbs={["My projects", ...(p && section !== "timeoff" && section !== "projects" ? [p.name] : []), ...(section !== "projects" ? [sectionTitle] : [])]}
        me={session}
        profile={profile}
      />
      <div className="rv-body">
        <RoleNav
          value={section}
          onChange={(v) => setSection(v as any)}
          items={[
            { id: "projects", label: "My projects", icon: "LayoutGrid" },
            ...(hasProjects
              ? [
                  { id: "timeline", label: "Timeline", icon: "CalendarDays" },
                  { id: "dependencies", label: "Dependencies", icon: "Workflow", count: waitingOnTeam },
                ]
              : []),
            ...(team ? [{ id: "timeoff", label: "Time off", icon: "CalendarClock", count: myWaiting }] : []),
          ]}
          groups={[
            {
              label: "Projects",
              items: projects.map((pr: any) => ({
                id: pr.id,
                label: pr.name,
                lead: <Icon name="FolderKanban" size={15} />,
                // Lit only where a project is shown (Timeline, Dependencies).
                active: p?.id === pr.id && (section === "timeline" || section === "dependencies"),
                onClick: () => {
                  setProjectId(pr.id);
                  if (section === "projects" || section === "timeoff") setSection("timeline");
                },
              })),
            },
          ]}
        />
      <main className="rv-main">
        <header className="rv-pagehead">
          <div>
            <div className="rv-eyebrow">{team ? team.name : "Employee"}</div>
            <h1>{section === "projects" || !p || section === "timeoff" ? sectionTitle : `${sectionTitle} · ${p.name}`}</h1>
            {/* Timeline and Dependencies say what they show in their own card head. */}
            {section === "projects" && (
              <p>The projects your team works on. Open one to see its timeline and what it depends on.</p>
            )}
          </div>
        </header>

        {section === "projects" &&
          (!hasProjects ? (
            <Card className="empty-state">
              <Icon name="Layers" size={30} />
              <h3>No current projects</h3>
              <p>Your team is not part of any project right now.</p>
            </Card>
          ) : (
            <div className="project-tiles">
              {projects.map((pr: any) => (
                <ProjectTile
                  key={pr.id}
                  p={pr}
                  count={{
                    icon: "CircleCheck",
                    label: "Your team's deliverables",
                    value: pr.data.commitments.filter(
                      (c: any) => c.owner_team_id === team.id && c.state !== "CANCELLED",
                    ).length,
                  }}
                  footer={{ label: "Open timeline", icon: "ArrowRight" }}
                  selected={p?.id === pr.id}
                  onClick={() => {
                    setProjectId(pr.id);
                    setSection("timeline");
                  }}
                />
              ))}
            </div>
          ))}
        {section === "timeline" && p && (
          <Card className="timeline-card employee-timeline">
            <Head title="Timeline" />
            <TimelineBoard key={p.id} p={p} state={state} update={() => {}} readOnly />
          </Card>
        )}
        {section === "dependencies" && p && <Dependencies p={p} team={team} scope={scope} setScope={setScope} />}
        {section === "timeoff" && team && <TimeOffCard session={session} team={team} />}
      </main>
      </div>
    </div>
  );
}

/*
 * The selected project's dependencies, grouped by what they mean to the
 * employee's team: what the team is waiting on (the team owns the downstream
 * deliverable), and who is waiting on the team (the team owns the upstream
 * one). "All in project" adds the rest of the project's dependencies.
 */
function Dependencies({ p, team, scope, setScope }: any) {
  const cs = p.data.commitments,
    find = (id: string) => cs.find((c: any) => c.id === id),
    rows = p.data.dependencies.map((d: any) => ({ d, a: find(d.predecessor), b: find(d.successor) }));
  const waitingOn = rows.filter((r: any) => r.b?.owner_team_id === team.id),
    waitedOnBy = rows.filter((r: any) => r.a?.owner_team_id === team.id && r.b?.owner_team_id !== team.id),
    others = rows.filter((r: any) => r.a?.owner_team_id !== team.id && r.b?.owner_team_id !== team.id);
  const groups: [string, string, any[]][] = [
    ["waiting", "Your team is waiting on", waitingOn],
    ["owed", "Waiting on your team", waitedOnBy],
    ...(scope === "all" ? ([["other", "Other dependencies in this project", others]] as [string, string, any[]][]) : []),
  ];
  const end = (c: any) =>
    c ? (
      <span className="dep-end">
        {c.name}
        <small className="dep-meta">
          {c.label} · {M.team(c.owner_team_id)?.name}
          <Status value={M.status(c, p.data).level} />
        </small>
      </span>
    ) : (
      "—"
    );
  return (
    <Card className="employee-deps">
      <Head title="Dependencies" subtitle={`${p.name} · upstream deliverables must be ready before the downstream ones start`}>
        <Segmented
          value={scope}
          onChange={setScope}
          label="Which dependencies"
          options={[
            ["mine", "My team"],
            ["all", "All in project"],
          ]}
        />
      </Head>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Upstream deliverable</TableHead>
            <TableHead />
            <TableHead>Downstream deliverable</TableHead>
            <TableHead>Relationship</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.flatMap(([key, title, list]) => [
            <TableRow key={"group-" + key} className="group-row">
              <TableCell colSpan={4}>
                {title} · {list.length}
              </TableCell>
            </TableRow>,
            ...(list.length
              ? list.map(({ d, a, b }: any) => (
                  <TableRow key={d.id}>
                    <TableCell>{end(a)}</TableCell>
                    <TableCell>
                      <Icon name="ArrowRight" size={16} />
                    </TableCell>
                    <TableCell>{end(b)}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{d.schedule_bearing ? "Schedule" : "Informational"}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              : [
                  <TableRow key={"none-" + key}>
                    <TableCell colSpan={4} className="muted">
                      None.
                    </TableCell>
                  </TableRow>,
                ]),
          ])}
        </TableBody>
      </Table>
    </Card>
  );
}

/*
 * 9 Oct 2026: asking for time off. The request goes to the team's manager,
 * who approves or denies it on the team manager view; an approved request
 * becomes time off on the employee's schedule (timeoff.ts).
 */
function TimeOffCard({ session, team }: any) {
  const mine = useRequests(session.userId).filter((r) => r.personId === session.userId),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [reason, setReason] = useState("PTO"),
    [note, setNote] = useState("");
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to || to < from) {
      toast.error("Choose a start and an end on or after it.");
      return;
    }
    // Connected, the request goes to the service (timeoff.ts sendRequest); it can be
    // refused, for example when it overlaps a request still waiting.
    try {
      await sendRequest({ personId: session.userId, personName: session.name, teamId: team.id, from, to, reason, share: 0, note: note.trim() });
    } catch (err: any) {
      toast.error(err?.message || "The request could not be sent");
      return;
    }
    toast.success(`Request sent to ${team.manager}`);
    setFrom("");
    setTo("");
    setNote("");
  };
  const word = (r: string) => M.AVAILABILITY_WORDS[r] || r;
  return (
    <Card className="employee-timeoff">
      <Head title="Time off" subtitle={`Requests go to ${team.manager}, your team manager`} />
      <form className="sheet-body employee-timeoff-form" onSubmit={send}>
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
            <Select value={reason} onValueChange={setReason}>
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
            Note (optional)
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything your manager should know" />
          </label>
        </div>
        <Button type="submit">Request time off</Button>
      </form>
      {mine.length > 0 && (
        <div className="tm-decided">
          <h4>Your requests</h4>
          {mine.map((r) => (
            <div key={r.id}>
              <span>
                {word(r.reason)} · {r.from === r.to ? M.fmt(r.from) : `${M.fmt(r.from)} – ${M.fmt(r.to)}`}
              </span>
              <Badge variant="secondary">
                {r.state === "PENDING" ? "Waiting" : r.state === "APPROVED" ? "Approved" : "Denied"}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
