/*
 * session.ts — who is signed in, and which of the three views they get.
 *
 * WHY: until this branch every persona shared one screen and switched with
 * the "Preview as" menu. The three role views (program manager, team
 * manager, leadership) each open behind their own sign-in, so a team
 * manager lands on their own department and nothing else.
 *
 * HOW: a demo credential rule, stated by the product owner on 29 Sep 2026:
 * the password is the capital first letter of what the person signs in to.
 * A team manager picks a department and types its letter (Merchandising →
 * "M"); the program manager types "P"; leadership types "L". This is a
 * frontend demonstration, NOT access control: the rule is written here in
 * plain sight and the session lives in localStorage. When the backend lands,
 * `signIn` becomes a POST to the auth endpoint (see ./api.ts) and the rest of
 * the app keeps reading the same Session shape.
 *
 * The people come from the data (model.js `people`, built from the
 * package's users and role assignments), never from a list typed here.
 */
import * as M from "../model";

export type RoleKey = "program" | "team" | "leadership";

export interface Session {
  role: RoleKey;
  /** USR-… id from the package's users table. */
  userId: string;
  /** Functional team id (model.js teams) for a team manager. */
  teamId?: string;
  name: string;
  title: string;
  signedInAt: string;
}

const KEY = "ripple.session.v1";

export const ROLE_META: Record<
  RoleKey,
  { label: string; blurb: string; password: string; icon: string }
> = {
  program: {
    label: "Program manager",
    blurb: "Run the launch: plan, deliverables, dependencies and decisions.",
    password: "P",
    icon: "Workflow",
  },
  team: {
    label: "Team manager",
    blurb: "Your department only: people, hours, time off and who is free.",
    password: "",
    icon: "UsersRound",
  },
  leadership: {
    label: "Leadership",
    blurb: "Budgets, launch dates and the timeline, read-only.",
    password: "L",
    icon: "ChartNoAxesCombined",
  },
};

/** The capital first letter of a department name: "Merchandising" → "M". */
export const departmentPassword = (teamName: string) =>
  (teamName || "").trim().charAt(0).toUpperCase();

/** The accounts a role may sign in as, from the data's people. */
export function accountsFor(role: RoleKey) {
  if (role === "program") return M.people.filter((p: any) => p.view === "P1");
  if (role === "leadership") return M.people.filter((p: any) => p.view === "P3");
  return [];
}

/**
 * The team manager of a functional team. The fourteen functional teams split
 * ten source teams, so a split pair (Search / Merchandising) shares one
 * manager, exactly as the People & capacity page already shows.
 */
export function managerOf(teamId: string) {
  return (
    M.people.find((p: any) =>
      p.roles.some((r: any) => r.role === "TEAM_MANAGER" && r.teams.includes(teamId)),
    ) || null
  );
}

export function checkCredentials(
  role: RoleKey,
  account: string,
  password: string,
): { ok: true; session: Session } | { ok: false; error: string } {
  const typed = (password || "").trim();
  if (!typed) return { ok: false, error: "Enter your password." };
  if (role === "team") {
    const team: any = M.team(account);
    if (!team) return { ok: false, error: "Choose your department." };
    if (typed !== departmentPassword(team.name))
      return { ok: false, error: `That is not the ${team.name} password.` };
    const mgr = managerOf(team.id);
    return {
      ok: true,
      session: {
        role,
        userId: mgr?.id || "team:" + team.id,
        teamId: team.id,
        name: mgr?.name || team.manager,
        title: mgr?.title || team.title,
        signedInAt: new Date().toISOString(),
      },
    };
  }
  const person = accountsFor(role).find((p: any) => p.id === account);
  if (!person) return { ok: false, error: "Choose your account." };
  if (typed !== ROLE_META[role].password)
    return { ok: false, error: "Incorrect password." };
  return {
    ok: true,
    session: {
      role,
      userId: person.id,
      name: person.name,
      title: person.title,
      signedInAt: new Date().toISOString(),
    },
  };
}

export function readSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    return s && s.role && s.userId ? s : null;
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

/** "#/team" → "team". Anything else → null (the sign-in page). */
export function routeRole(hash = window.location.hash): RoleKey | null {
  const m = hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return m === "program" || m === "team" || m === "leadership" ? m : null;
}
