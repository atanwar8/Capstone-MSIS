/*
 * session.ts — who is signed in, and which of the three views they get.
 *
 * 7 Oct 2026: two exclusive views. The program manager signs in to the full
 * workspace (App.tsx); an employee (a member of one of the functional teams)
 * signs in to their own page (EmployeeView.tsx): their current projects and
 * the dependencies, with no budget, cost or workload. The leadership view
 * is cut. 9 Oct 2026: a team manager (a department head) signs in to their
 * team's page (TeamManagerView.tsx): their people, capacity, projects and
 * schedules, and the time-off and staffing requests sent to them.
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

/*
 * 9 Oct 2026: every team's manager can sign in (a staffing request goes to
 * the manager of the person asked for, on any team). A manager of two
 * teams (Search and Merchandising share one) has one account per team.
 */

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
  // Search is listed first: the demo's sample time-off requests are for
  // Search, so the default account has something waiting.
  if (role === "team") {
    // 20 Nov 2026 (Aryan: "there are two Rahul Menons"): one row per manager, not per
    // team. Four managers run two sibling teams each (AM-26, D05), and a row per team
    // listed each of them twice. The row names both teams; the account signs in to the
    // first, and the team page switches between them ("Your teams", h83). The account
    // id keeps its person@team form, so earlier sessions still resolve.
    const byManager = new Map<string, { mgr: any; teams: any[] }>();
    for (const t of [...M.teams].sort((a: any, b: any) => (b.id === "search" ? 1 : 0) - (a.id === "search" ? 1 : 0))) {
      const mgr: any = M.people.find((p: any) => p.roles.some((r: any) => r.role === "TEAM_MANAGER" && r.teams.includes(t.id)));
      if (!mgr) continue;
      const entry = byManager.get(mgr.id) || { mgr, teams: [] };
      entry.teams.push(t);
      byManager.set(mgr.id, entry);
    }
    return [...byManager.values()].map(({ mgr, teams }) => ({
      id: `${mgr.id}@${teams[0].id}`,
      userId: mgr.id,
      name: mgr.name,
      title: mgr.title,
      teamId: teams[0].id,
      teamName: teams.map((t: any) => t.name).join(" and "),
    }));
  }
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
      userId: person.userId || person.id,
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
