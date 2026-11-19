/*
 * Login.tsx — the sign-in page for the program manager view (auth-1
 * construction: the form on the left, a moving panel on the right).
 *
 * The left side asks three things in order: who you are (program manager or
 * employee), which account, and the password. 7 Oct 2026: the team manager
 * and leadership views are cut and the employee view is added; an employee
 * finds their name in a filterable list of the functional teams' members.
 * The right side is a slow marquee of the
 * launch's own live signals (computed from the data, not testimonials), so
 * the page says what is inside before anyone signs in.
 *
 * Credentials: session.ts (demo rule, not access control).
 */
import React, { useMemo, useState } from "react";
import { Eye, EyeOff, ArrowRight, Search as SearchIcon, Check } from "lucide-react";
import { Icon, Person } from "../App";
import { ThemeToggle } from "../theme";
import * as M from "../model";
import {
  ROLE_META,
  RoleKey,
  Session,
  accountsFor,
  signInAs,
} from "./session";

/*
 * The launch itself, for the sign-in page, which renders before any app state
 * exists: the service's baseline project when connected, else the offline
 * bundle's. Its subtitle and dates come from the data, not from text written
 * into the screen.
 */
const launchProject = () =>
  M.LIVE
    ? (M as any).LIVE_DATA.projects.find((p: any) => p.isBaseline) || (M as any).LIVE_DATA.projects[0]
    : M.baseline();

// The launch's live signals: the service's workspace when connected, else the
// offline bundle (api.ts launchProject).
function signals() {
  const p = launchProject(),
    data = p.data,
    out: { kind: string; tone: string; title: string; meta: string }[] = [];
  for (const c of data.commitments) {
    const s = M.status(c, data);
    if (s.level === "blocked" || s.level === "at_risk")
      out.push({
        kind: c.label,
        tone: s.level === "blocked" ? "red" : "amber",
        title: c.name,
        meta: `${M.team(c.owner_team_id)?.name} · ${s.level === "blocked" ? "Blocked" : "At risk"}`,
      });
  }
  for (const g of data.milestones)
    out.push({
      kind: g.label,
      tone: g.state === "PASSED" ? "green" : "neutral",
      title: g.name,
      meta: `${g.state === "PASSED" ? "Passed" : "Planned"} · ${M.fmt(g.planned_date)}`,
    });
  return out;
}

export default function Login({
  initialRole,
  signedInAs,
  onSignIn,
}: {
  initialRole: RoleKey;
  signedInAs?: Session | null;
  onSignIn: (s: Session) => void;
}) {
  const [role, setRole] = useState<RoleKey>(initialRole),
    [account, setAccount] = useState<string>(() => accountsFor(initialRole)[0]?.id || ""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false),
    [error, setError] = useState(""),
    [q, setQ] = useState(""),
    feed = useMemo(signals, []),
    launch = useMemo(launchProject, []);
  const choose = (r: RoleKey) => {
    setRole(r);
    setAccount(accountsFor(r)[0]?.id || "");
    setPassword("");
    setError("");
    setQ("");
    window.history.replaceState(null, "", "#/" + r);
  };
  // An employee finds their name by name, title or team (43 people).
  const accounts = accountsFor(role).filter((p: any) =>
    [p.name, p.title, p.teamName].join(" ").toLowerCase().includes(q.trim().toLowerCase()),
  );
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Proof of concept: any password is accepted (session.ts signInAs).
    const res = signInAs(role, account);
    if (res.ok === false) {
      setError(res.error);
      return;
    }
    onSignIn(res.session);
  };
  return (
    <div className="rv-auth">
      <section className="rv-auth-form">
        <div className="rv-auth-brand">
          <span className="rv-brand-mark">
            <Icon name="Waves" size={25} />
          </span>
          <span>
            Ripple<small>Synthetic workspace</small>
          </span>
          <ThemeToggle className="push" />
        </div>
        <form onSubmit={submit} className="rv-auth-card" noValidate>
          <h1>Sign in</h1>
          <p className="rv-auth-sub">Choose your role and account.</p>
          {signedInAs && (
            <div className="rv-auth-note">
              You are signed in as <strong>{signedInAs.name}</strong> ({ROLE_META[signedInAs.role].label.toLowerCase()}).
              Signing in here switches your view.
            </div>
          )}
          <fieldset className="rv-roles">
            <legend>I am a</legend>
            {(Object.keys(ROLE_META) as RoleKey[]).map((r) => (
              <label key={r} className={"rv-role" + (role === r ? " on" : "")}>
                <input type="radio" name="role" value={r} checked={role === r} onChange={() => choose(r)} />
                <span className="rv-role-icon">
                  <Icon name={ROLE_META[r].icon} size={17} />
                </span>
                <strong>{ROLE_META[r].label}</strong>
                <small>{ROLE_META[r].blurb}</small>
              </label>
            ))}
          </fieldset>

          <div className="rv-field">
            <div className="rv-field-row">
              <span className="rv-label" id="account-label">
                {role === "employee" ? "Your name" : role === "team" ? "Your team" : "Account"}
              </span>
              {role !== "program" && (
                <span className="rv-search-mini">
                  <SearchIcon size={13} />
                  {/*
                    Demo hardening (19 Nov 2026): typing a filter selects the
                    first person it leaves, when the chosen one is filtered out.
                    Before, the selection stayed on the role's first account
                    (hidden by the filter), so "Bruno" then Enter signed in as
                    someone else, and the presenter landed on the wrong page.
                  */}
                  <input
                    aria-label="Filter people"
                    placeholder="Filter"
                    value={q}
                    onChange={(e) => {
                      const v = e.target.value,
                        needle = v.trim().toLowerCase(),
                        left = accountsFor(role).filter((p: any) =>
                          [p.name, p.title, p.teamName].join(" ").toLowerCase().includes(needle),
                        ),
                        // A team or a name that matches beats a job title that
                        // does: "Platform" picks Grace Kim · Platform, not the
                        // Experience row whose title also says "Platform".
                        best =
                          left.find((p: any) => String(p.teamName || "").toLowerCase().includes(needle)) ||
                          left.find((p: any) => String(p.name).toLowerCase().includes(needle)) ||
                          left[0];
                      setQ(v);
                      if (best && (needle ? true : !left.some((p: any) => p.id === account))) setAccount(best.id);
                    }}
                  />
                </span>
              )}
            </div>
            <div
              className={"rv-accounts" + (role !== "program" ? " scroll" : "")}
              role="radiogroup"
              aria-labelledby="account-label"
            >
              {accounts.map((p: any) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={account === p.id}
                  key={p.id}
                  className={"rv-account" + (account === p.id ? " on" : "")}
                  onClick={() => {
                    setAccount(p.id);
                    setError("");
                  }}
                >
                  {/*
                    h73 (round 12): the person as the workspace's "Preview
                    as" menu shows them (App.tsx Person, with M.roleLine):
                    the title and the roles held beyond it, so "one person,
                    many roles" reads the same at the door as inside.
                  */}
                  {/* An employee's line is their title and team. */}
                  <Person
                    name={p.name}
                    title={
                      p.teamName
                        ? `${p.title} · ${p.teamName}`
                        : M.roleLine(p.roles)
                          ? `${p.title} · ${M.roleLine(p.roles)}`
                          : p.title
                    }
                    small
                  />
                  {account === p.id && <Check size={15} />}
                </button>
              ))}
              {!accounts.length && <div className="rv-empty-mini">No one matches “{q}”.</div>}
            </div>
          </div>

          <label className="rv-field">
            <span className="rv-label">Password</span>
            <span className="rv-input">
              <input
                type={show ? "text" : "password"}
                autoComplete="off"
                placeholder="Enter your password"
                value={password}
                aria-describedby="pw-hint"
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="rv-eye"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow((v) => !v)}
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
            <span className="rv-hint" id="pw-hint">
              Demo: any password works.
            </span>
          </label>
          {error && (
            <span className="rv-error" role="alert">
              {error}
            </span>
          )}
          <button type="submit" className="rv-btn primary wide">
            Sign in
            <ArrowRight size={16} />
          </button>
          <p className="rv-auth-foot">
            Demo sign-in. All data is synthetic.
          </p>
        </form>
      </section>
      <aside className="rv-auth-side" aria-label="What is happening in the launch">
        <div className="rv-auth-side-copy">
          <span className="rv-chip">
            {launch.subtitle} · snapshot {M.fmt(M.SNAPSHOT)}, {M.SNAPSHOT.slice(0, 4)}
          </span>
          <h2>Open risks and gates</h2>
        </div>
        <div className="rv-marquee">
          {[0, 1].map((col) => (
            <div key={col} className={"rv-marquee-col" + (col ? " reverse" : "")}>
              {[...feed.filter((_, i) => i % 2 === col), ...feed.filter((_, i) => i % 2 === col)].map((s, i) => (
                <div className="rv-signal" key={i} aria-hidden={i >= feed.length / 2}>
                  <span className={"rv-signal-dot is-" + s.tone} />
                  <small>{s.kind}</small>
                  <strong>{s.title}</strong>
                  <span>{s.meta}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
