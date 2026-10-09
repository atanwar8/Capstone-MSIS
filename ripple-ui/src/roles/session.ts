/*
 * session.ts — who is signed in, and which of the three views they get.
 *
 * 7 Oct 2026: two exclusive views. The program manager signs in to the full
 * workspace (App.tsx); an employee (a member of one of the functional teams)
 * signs in to their own page (EmployeeView.tsx): their current projects and
 * the dependencies, with no budget, cost or workload. The leadership view
 * is cut. 9 Oct 2026: a team manager (a department head) signs in to their
 * team's page (TeamManagerView.tsx): their people, capacity, projects and
 * schedules, and the time-off requests sent to them. One team for now
 * (TEAM_MANAGER_TEAMS).
 *
 * HOW: a proof-of-concept sign-in, NOT access control. The person chooses a
 * role and an account; any password is accepted (7 Oct 2026, replacing the
 * earlier "capital first letter" rule), and the session lives in
 * localStorage. When the backend lands,
 * `signIn` becomes a POST to the auth endpoint (see ./api.ts) and the rest of
 * the app keeps reading the same Session shape.
 *
 * The people come from the data (model.js `people`, built from the
 * package's users and role assignments), never from a list typed here.
 */
import * as M from "../model";

// The program manager, the employee and the team manager, each with their own view.
export type RoleKey = "program" | "employee" | "team";

/** The teams whose manager can sign in (9 Oct 2026: Search only, for now). */
export const TEAM_MANAGER_TEAMS = ["search"];

export interface Session {
  role: RoleKey;
  /** USR-… id from the package's users table. */
  userId: string;
  /** An employee's or a team manager's functional team (model.js teams). */
  teamId?: string;
  name: string;
  title: string;
  signedInAt: string;
}

const KEY = "ripple.session.v1";

export const ROLE_META: Record<
  RoleKey,
  { label: string; blurb: string; icon: string }
> = {
  program: {
    label: "Program manager",
    blurb: "All projects, their plans and budgets",
    icon: "Workflow",
  },
  team: {
    label: "Team manager",
    blurb: "Your people, their time off and capacity",
    icon: "UsersRound",
  },
  employee: {
    label: "Employee",
    blurb: "Your projects and their dependencies",
    icon: "UserRound",
  },
};

/**
 * The accounts a role may sign in as, from the data. Program managers are the
 * P1 people (model.js people). Employees are the members of the functional
 * teams (model.js teams[].members, the package's resources), each carrying
 * the team they belong to; shared units (is_unit) are not people and cannot
 * sign in.
 */
export function accountsFor(role: RoleKey) {
  // A team manager is the TEAM_MANAGER of one of the enabled teams (model.js
  // people, from the package's role assignments), with that team.
  if (role === "team")
    return TEAM_MANAGER_TEAMS.flatMap((teamId) => {
      const t: any = M.team(teamId),
        mgr: any = M.people.find((p: any) =>
          p.roles.some((r: any) => r.role === "TEAM_MANAGER" && r.teams.includes(teamId)),
        );
      return t && mgr ? [{ id: mgr.id, name: mgr.name, title: mgr.title, teamId, teamName: t.name }] : [];
    });
  if (role === "employee")
    return M.teams.flatMap((t: any) =>
      t.members
        .filter((m: any) => !m.is_unit)
        .map((m: any) => ({ id: m.id, name: m.name, title: m.title, teamId: t.id, teamName: t.name })),
    );
  return M.people.filter((p: any) => p.view === "P1");
}

/** Signs the chosen account in. Any password is accepted, so the only check is that an account is chosen. */
export function signInAs(
  role: RoleKey,
  account: string,
): { ok: true; session: Session } | { ok: false; error: string } {
  const person: any = accountsFor(role).find((p: any) => p.id === account);
  if (!person) return { ok: false, error: "Choose your account." };
  return {
    ok: true,
    session: {
      role,
      userId: person.id,
      ...(person.teamId ? { teamId: person.teamId } : {}),
      name: person.name,
      title: person.title,
      signedInAt: new Date().toISOString(),
    },
  };
}

export function readSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    return s && ["program", "employee", "team"].includes(s.role) && s.userId ? s : null;
  } catch {
    return null;
  }
}

export function writeSession(s: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

/** "#/program", "#/employee", "#/team" → that role. Anything else → null (the sign-in page). */
export function routeRole(hash = window.location.hash): RoleKey | null {
  const m = hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return m === "program" || m === "employee" || m === "team" ? m : null;
}
