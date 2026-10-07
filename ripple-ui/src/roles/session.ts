/*
 * session.ts — who is signed in, and which of the two views they get.
 *
 * 7 Oct 2026: two exclusive views. The program manager signs in to the full
 * workspace (App.tsx); an employee (a member of one of the functional teams)
 * signs in to their own page (EmployeeView.tsx): their current projects and
 * the dependencies, with no budget, cost or workload. The team manager and
 * leadership views are cut.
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

// 7 Oct 2026: the program manager and the employee, each with their own view.
export type RoleKey = "program" | "employee";

export interface Session {
  role: RoleKey;
  /** USR-… id from the package's users table. */
  userId: string;
  /** An employee's functional team (model.js teams), whose projects they see. */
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
    return s && (s.role === "program" || s.role === "employee") && s.userId ? s : null;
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

/** "#/program" → "program", "#/employee" → "employee". Anything else → null (the sign-in page). */
export function routeRole(hash = window.location.hash): RoleKey | null {
  const m = hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return m === "program" || m === "employee" ? m : null;
}
