/*
 * session.ts — who is signed in to the program manager view.
 *
 * 7 Oct 2026: only the program manager view remains; the team manager and
 * leadership views are cut.
 *
 * HOW: a demo credential rule, stated by the product owner on 29 Sep 2026:
 * the password is the capital first letter of what the person signs in to,
 * so the program manager types "P". This is a
 * frontend demonstration, NOT access control: the rule is written here in
 * plain sight and the session lives in localStorage. When the backend lands,
 * `signIn` becomes a POST to the auth endpoint (see ./api.ts) and the rest of
 * the app keeps reading the same Session shape.
 *
 * The people come from the data (model.js `people`, built from the
 * package's users and role assignments), never from a list typed here.
 */
import * as M from "../model";

// 7 Oct 2026: the program manager is the only view; the team manager and
// leadership roles are cut.
export type RoleKey = "program";

export interface Session {
  role: RoleKey;
  /** USR-… id from the package's users table. */
  userId: string;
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
    blurb: "Plan, deliverables and decisions",
    password: "P",
    icon: "Workflow",
  },
};

/** The program manager accounts, from the data's people. */
export function accountsFor(_role: RoleKey = "program") {
  return M.people.filter((p: any) => p.view === "P1");
}

export function checkCredentials(
  role: RoleKey,
  account: string,
  password: string,
): { ok: true; session: Session } | { ok: false; error: string } {
  const typed = (password || "").trim();
  if (!typed) return { ok: false, error: "Enter your password." };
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
    return s && s.role === "program" && s.userId ? s : null;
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

/** "#/program" → "program". Anything else → null (the sign-in page). */
export function routeRole(hash = window.location.hash): RoleKey | null {
  const m = hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return m === "program" ? m : null;
}
