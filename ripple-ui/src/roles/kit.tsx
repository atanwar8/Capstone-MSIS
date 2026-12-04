/*
 * kit.tsx — small pieces shared by the signed-in views: the role top bar,
 * the profile card in the account menu, and a segmented toggle.
 *
 * The React Bits Pro blocks the product owner pointed at (card-9, pricing-2)
 * are licence-gated (`npx shadcn add @reactbits-pro/…` returns 401 without a
 * key), so their construction is rebuilt here from the shadcn primitives
 * already in src/components/ui. Colours are the frozen palette (index.css
 * :root). 7 Oct 2026: the helpers only the cut team manager and leadership
 * views used (count-up numbers, sparklines, delta chips, pills, section
 * heads) are removed.
 */
import React from "react";
import { Check, LogOut } from "lucide-react";
import AccountMenu from "./AccountMenu";
import { ThemeToggle } from "../theme";
import { Icon } from "../App";
import * as M from "../model";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ROLE_META, RoleKey, Session, accountsFor, signInAs } from "./session";

function Monogram({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span
      className="rv-mono"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden="true"
    >
      {M.initials(name || "?")}
    </span>
  );
}

/** Framed stat strip (card-9). */
function StatStrip({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <div className="rv-statstrip" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((s) => (
        <div key={s.label}>
          <strong>{s.value}</strong>
          <small>{s.label}</small>
        </div>
      ))}
    </div>
  );
}

/*
 * The top bar every role view shares: brand, breadcrumb, the synthetic-data
 * marker (visible at every width, CLAUDE.md hard constraint) and the signed-in
 * person at the top right. `profile` is the popover body.
 */
export function RoleTopBar({
  crumbs,
  me,
  profile,
  switchable = false,
}: {
  crumbs: string[];
  me: { name: string; title: string };
  profile: React.ReactNode;
  /** The account menu also switches person (up/down chevron, ProfileCard switcher). */
  switchable?: boolean;
}) {
  return (
    <header className="rv-topbar">
      <div className="rv-brand">
        <span className="rv-brand-mark">
          <Icon name="Waves" size={25} />
        </span>
        <span className="rv-brand-name">Ripple<small>Synthetic workspace</small></span>
      </div>
      <nav className="rv-crumbs" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <span key={c + i} className={i === crumbs.length - 1 ? "current" : ""}>
            {i > 0 && <Icon name="ChevronRight" size={13} />}
            {c}
          </span>
        ))}
      </nav>
      <div className="rv-topbar-right">
        <ThemeToggle />
        {/*
          19 Nov 2026: the "Synthetic demo data" label is removed from the top
          bar (product owner; AGENTS.md amended). The brand's "Synthetic
          workspace" and the sign-in page's note still say the data is made up.
        */}
        <AccountMenu me={me} switchable={switchable}>{profile}</AccountMenu>
      </div>
    </header>
  );
}

/*
 * h84 (A/B round 13, 19 Nov 2026; requested by the product owner; a layout
 * change only, no D-ID: D06 rights are unchanged, each view shows what it did): a sidebar
 * for the team manager's and the employee's views.
 *
 * WHY: both views stacked every section on one long page (requests, people,
 * timeline, dependencies, time off), so the person scrolled to find the part
 * they came for, and in a live demo the presenter lost their place. The
 * product owner, 19 Nov: "make sidebars for it so that they can see the
 * timeline and everything … scrolling keeps scrolling down on a page, it is
 * hard, so a sidebar might look clean."
 *
 * HOW: the same construction as the program manager's sidebar (index.css
 * .nav-item, .count, .sidebar-label), so the three views read as one product.
 * One section shows at a time; a count beside a section is what waits there.
 * Optional groups below (the projects an employee is on, the teams a manager
 * runs) choose what the sections show. On a phone the sidebar becomes a row
 * that scrolls sideways under the top bar.
 */
export type RoleNavItem = { id: string; label: string; icon: string; count?: number };
export type RoleNavGroup = {
  label: string;
  items: { id: string; label: string; lead?: React.ReactNode; count?: number; active: boolean; onClick: () => void }[];
};
export function RoleNav({
  items,
  value,
  onChange,
  groups = [],
}: {
  items: RoleNavItem[];
  value: string;
  onChange: (id: string) => void;
  groups?: RoleNavGroup[];
}) {
  return (
    <nav className="rv-nav" aria-label="Sections">
      <div className="nav-group">
        {items.map((i) => (
          <button
            key={i.id}
            className={"nav-item" + (value === i.id ? " active" : "")}
            aria-current={value === i.id ? "page" : undefined}
            onClick={() => onChange(i.id)}
          >
            <Icon name={i.icon} />
            <span>{i.label}</span>
            {i.count ? <span className="count">{i.count}</span> : null}
          </button>
        ))}
      </div>
      {groups
        .filter((g) => g.items.length)
        .map((g) => (
          <div className="rv-nav-group" key={g.label}>
            <div className="sidebar-label">{g.label.toUpperCase()}</div>
            <div className="nav-group">
              {g.items.map((it) => (
                <button
                  key={it.id}
                  className={"nav-item" + (it.active ? " active" : "")}
                  aria-pressed={it.active}
                  onClick={it.onClick}
                >
                  {it.lead}
                  <span>{it.label}</span>
                  {it.count ? <span className="count">{it.count}</span> : null}
                </button>
              ))}
            </div>
          </div>
        ))}
    </nav>
  );
}

/*
 * The signed-in person's card (card-9: identity, tags, framed stat strip,
 * sign out). Used in every role's account menu: the program manager's
 * (App.tsx), the team manager's and the employee's.
 *
 * 2 Dec 2026 (requested by a team member in the demo rehearsal, decided by
 * Aryan): `switcher` listed the other people of the same role, Board UI's
 * team-menu pattern rebuilt from the shadcn Command list.
 *
 * 4 Dec 2026 (Aryan, before the W13 presentation: "I don't want to show the
 * sign-in/sign-out … tabs for team manager, program manager and the employees
 * … make that a centralized thing"): one switcher for every role, replacing
 * the per-role lists. Three tabs (the sign-in page's roles, session.ts
 * ROLE_META, in its order) over one search list; the tab opens on the role
 * signed in now, so the old one-click switch inside a role is unchanged.
 * Picking a row signs that person in at once through the same path as the
 * sign-in page (session.ts signInAs, then Gateway signIn): their workspace
 * loads from the service, which still enforces what each role may see and do
 * (D06), and the page opens on their view. Nothing about permissions changes;
 * the switch only saves the presenter the sign-out and sign-in steps (the
 * demo sign-in accepts any password and is not authentication, D11).
 */
export interface Switcher {
  /** The person signed in now (Gateway's session). */
  session: Session;
  /** Gateway signIn: loads the chosen person's workspace and opens their view. */
  onSwitch: (s: Session) => void;
}

const SWITCH_ROLES = Object.keys(ROLE_META) as RoleKey[],
  SWITCH_FIND: Record<RoleKey, string> = {
    program: "Find a program manager",
    team: "Find a team manager",
    employee: "Find a person or a team",
  };

/** The switcher row of a session: a team manager's row is person@team (session.ts accountsFor), the others the person's id. */
function accountIdOf(s: Session) {
  if (s.role !== "team") return s.userId;
  return (accountsFor("team").find((a: any) => a.userId === s.userId) || { id: "" }).id;
}

/** The people of one role, searchable; keyed by role so each tab opens with an empty search. */
function SwitchList({ role, session, onSwitch }: Switcher & { role: RoleKey }) {
  // Program managers show their title, team managers and employees their team(s).
  const accounts = React.useMemo(
      () =>
        accountsFor(role).map((a: any) => ({
          id: a.id,
          name: a.name,
          detail: role === "program" ? a.title || "Program manager" : a.teamName,
        })),
      [role],
    ),
    current = role === session.role ? accountIdOf(session) : "",
    rowValue = (a: { id: string; name: string; detail: string }) => `${a.name} ${a.detail} ${a.id}`,
    // The keyboard highlight starts on the person signed in (in their own role's
    // tab), else on the first row, so only one row reads as chosen.
    first = accounts.find((a) => a.id === current) || accounts[0],
    [highlight, setHighlight] = React.useState(first ? rowValue(first) : "");
  const pick = (id: string) => {
    const r = signInAs(role, id);
    if (r.ok) onSwitch(r.session);
  };
  return (
    <Command className="rv-switcher-cmd" loop value={highlight} onValueChange={setHighlight}>
      <CommandInput placeholder={SWITCH_FIND[role]} aria-label={SWITCH_FIND[role]} />
      <CommandList>
        <CommandEmpty>No one by that name.</CommandEmpty>
        {accounts.map((a) => {
          const on = a.id === current;
          return (
            <CommandItem
              key={a.id}
              value={rowValue(a)}
              className={"rv-switcher-row" + (on ? " on" : "")}
              aria-current={on ? "true" : undefined}
              onSelect={() => !on && pick(a.id)}
            >
              <Monogram name={a.name} size={26} />
              <span className="rv-switcher-name">
                <strong>{a.name}</strong>
                <small>{a.detail}</small>
              </span>
              {on && <Check size={15} className="rv-switcher-check" />}
            </CommandItem>
          );
        })}
      </CommandList>
    </Command>
  );
}

function PersonSwitcher({ session, onSwitch }: Switcher) {
  const [role, setRole] = React.useState<RoleKey>(session.role);
  return (
    <div className="rv-switcher">
      <span className="rv-switcher-label">Switch to</span>
      <Segmented
        value={role}
        options={SWITCH_ROLES.map((r) => [r, ROLE_META[r].label] as [RoleKey, string])}
        onChange={setRole}
        label="Role to switch to"
        className="rv-switcher-roles"
      />
      <SwitchList key={role} role={role} session={session} onSwitch={onSwitch} />
    </div>
  );
}

export function ProfileCard({
  name,
  title,
  place,
  about,
  tags,
  stats,
  switcher,
  onSignOut,
}: {
  name: string;
  title: string;
  place?: string;
  about?: string;
  tags: string[];
  stats: { label: string; value: React.ReactNode }[];
  switcher?: Switcher;
  onSignOut: () => void;
}) {
  return (
    <div className="rv-profilecard">
      <div className="rv-profilecard-top">
        <div className="rv-profilecard-id">
          <Monogram name={name} size={46} />
          <div>
            <strong>{name}</strong>
            <span>{title}</span>
            {place && (
              <small>
                <Icon name="Layers" size={12} />
                {place}
              </small>
            )}
          </div>
        </div>
        {about && <p>{about}</p>}
        <div className="rv-tags">
          {tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
      <StatStrip items={stats} />
      {switcher && <PersonSwitcher session={switcher.session} onSwitch={switcher.onSwitch} />}
      <div className="rv-profilecard-actions">
        <button className="rv-btn ghost" onClick={onSignOut}>
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </div>
  );
}

/** Two-option segmented toggle (pricing-2's Yearly / Monthly). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className = "",
}: {
  value: T;
  options: [T, string][];
  // Loose on purpose: callers pass a useState setter of a string union.
  onChange: (v: any) => void;
  label: string;
  /** Extra class, e.g. the account menu's full-width role tabs (rv-switcher-roles). */
  className?: string;
}) {
  return (
    <div className={"rv-seg" + (className ? " " + className : "")} role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button
          key={v}
          role="radio"
          aria-checked={value === v}
          className={value === v ? "on" : ""}
          onClick={() => onChange(v)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
