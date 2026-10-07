/*
 * EmployeeView.tsx — what an employee sees after signing in (#/employee).
 *
 * 7 Oct 2026: employees get their own, exclusive view:
 * their current projects, each project's timeline and its dependencies,
 * nothing else. No budget, cost,
 * rates, workload or decisions appear here, and none of the program
 * manager's workspace (App.tsx) is reachable from it (Gateway.tsx routes each
 * role to its own view only). Everything is read-only.
 *
 * Data flow:
 *  - The employee is a member of one functional team (session.teamId, set at
 *    sign-in from model.js teams[].members).
 *  - Their current projects are the projects that team takes part in
 *    (p.teamIds), the same rule the workspace tiles use for "people staffed",
 *    so the program manager's count and the employee's list agree.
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
import { ProfileCard, RoleTopBar, Segmented } from "./kit";
import { Session } from "./session";

export default function EmployeeView({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  // The projects as the workspace holds them: the service's when connected,
  // else the bundled launch plus projects built in this browser (M.initial).
  const state = useMemo(() => M.initial(), []),
    team: any = M.team(session.teamId || ""),
    projects = state.projects.filter((p: any) => team && p.teamIds.includes(team.id));
  const [projectId, setProjectId] = useState<string | null>(projects[0]?.id || null),
    [scope, setScope] = useState<"mine" | "all">("mine");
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

  return (
    <div className="rv-page">
      <RoleTopBar crumbs={["My projects", ...(p ? [p.name] : [])]} me={session} profile={profile} />
      <main className="rv-main">
        <header className="rv-pagehead">
          <div>
            <div className="rv-eyebrow">{team ? team.name : "Employee"}</div>
            <h1>My projects</h1>
            <p>The projects your team works on, their timelines, and what each one depends on.</p>
          </div>
        </header>

        {!projects.length ? (
          <Card className="empty-state">
            <Icon name="Layers" size={30} />
            <h3>No current projects</h3>
            <p>Your team is not part of any project right now.</p>
          </Card>
        ) : (
          <>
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
                  footer={
                    p?.id === pr.id
                      ? { label: "Showing timeline and dependencies below", icon: "ArrowDownRight" }
                      : { label: "Show timeline and dependencies", icon: "ArrowRight" }
                  }
                  selected={p?.id === pr.id}
                  onClick={() => setProjectId(pr.id)}
                />
              ))}
            </div>
            {p && (
              <>
                <Card className="timeline-card employee-timeline">
                  <Head title="Timeline" subtitle={`${p.name} · planned phases and dates; click a phase to see its teams`} />
                  <TimelineBoard key={p.id} p={p} state={state} update={() => {}} readOnly />
                </Card>
                <Dependencies p={p} team={team} scope={scope} setScope={setScope} />
              </>
            )}
          </>
        )}
      </main>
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
      <span className="employee-dep-end">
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
