/*
 * Login.tsx — the sign-in page for the program manager view (auth-1
 * construction: the form on the left, a moving panel on the right).
 *
 * The left side asks for the account and the password. (7 Oct 2026: the
 * team manager and leadership views, and the role choice that led to them,
 * are cut.) The right side is a slow marquee of the
 * launch's own live signals (computed from the data, not testimonials), so
 * the page says what is inside before anyone signs in.
 *
 * Credentials: session.ts (demo rule, not access control).
 */
import React, { useMemo, useState } from "react";
import { Eye, EyeOff, ArrowRight, Check } from "lucide-react";
import { Icon, Person } from "../App";
import * as M from "../model";
import {
  ROLE_META,
  RoleKey,
  Session,
  accountsFor,
  checkCredentials,
} from "./session";
import { launchProject } from "./api";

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
  signedInAs,
  onSignIn,
}: {
  signedInAs?: Session | null;
  onSignIn: (s: Session) => void;
}) {
  // 7 Oct 2026: the program manager is the only role, so there is no role
  // choice and no department picker; the page asks for account and password.
  const role: RoleKey = "program";
  const [account, setAccount] = useState<string>(() => accountsFor(role)[0]?.id || ""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false),
    [error, setError] = useState(""),
    feed = useMemo(signals, []),
    launch = useMemo(launchProject, []);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = checkCredentials(role, account, password);
    if (res.ok === false) {
      setError(res.error);
      return;
    }
    onSignIn(res.session);
  };
  const hint = `${ROLE_META[role].password} for ${ROLE_META[role].label.toLowerCase()}.`;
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
        </div>
        <form onSubmit={submit} className="rv-auth-card" noValidate>
          <h1>Welcome back</h1>
          <p className="rv-auth-sub">Sign in as a program manager.</p>
          {signedInAs && (
            <div className="rv-auth-note">
              You are signed in as <strong>{signedInAs.name}</strong>.
              Signing in here switches your account.
            </div>
          )}
          <div className="rv-field">
            <span className="rv-label">Account</span>
            <div className="rv-accounts" role="radiogroup" aria-label="Account">
              {accountsFor(role).map((p: any) => (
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
                  <Person name={p.name} title={M.roleLine(p.roles) ? `${p.title} · ${M.roleLine(p.roles)}` : p.title} small />
                  {account === p.id && <Check size={15} />}
                </button>
              ))}
            </div>
          </div>

          <label className="rv-field">
            <span className="rv-label">Password</span>
            <span className={"rv-input" + (error ? " invalid" : "")}>
              <input
                type={show ? "text" : "password"}
                autoComplete="off"
                placeholder="Enter your password"
                value={password}
                aria-invalid={!!error}
                aria-describedby="pw-hint"
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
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
            {error ? (
              <span className="rv-error" role="alert">
                {error}
              </span>
            ) : (
              <span className="rv-hint" id="pw-hint">
                Demo password: {hint}
              </span>
            )}
          </label>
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
          <h2>One launch, one plan.</h2>
          <p>The launch data the program manager plans and steers with.</p>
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
