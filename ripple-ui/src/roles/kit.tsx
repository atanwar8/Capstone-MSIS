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
import { LogOut } from "lucide-react";
import AccountMenu from "./AccountMenu";
import { ThemeToggle } from "../theme";
import { Icon } from "../App";
import * as M from "../model";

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
}: {
  crumbs: string[];
  me: { name: string; title: string };
  profile: React.ReactNode;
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
          The synthetic-data marker, visible at every width (AGENTS.md). On a
          phone it shortens to "Synthetic data", the workspace's own rule
          (R-01, index.css .snapshot-label .long / .short), so the account menu
          still fits beside it.
        */}
        <span className="rv-synthetic" title="Every name, date and figure here is synthetic demo data">
          <i />
          <span className="long">Synthetic demo data</span>
          <span className="short">Synthetic data</span>
        </span>
        <AccountMenu me={me}>{profile}</AccountMenu>
      </div>
    </header>
  );
}

/*
 * The signed-in person's card (card-9: identity, tags, framed stat strip,
 * sign out). Used in the program manager's and the employee's account menus.
 */
export function ProfileCard({
  name,
  title,
  place,
  about,
  tags,
  stats,
  onSignOut,
}: {
  name: string;
  title: string;
  place?: string;
  about?: string;
  tags: string[];
  stats: { label: string; value: React.ReactNode }[];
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
}: {
  value: T;
  options: [T, string][];
  // Loose on purpose: callers pass a useState setter of a string union.
  onChange: (v: any) => void;
  label: string;
}) {
  return (
    <div className="rv-seg" role="radiogroup" aria-label={label}>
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
