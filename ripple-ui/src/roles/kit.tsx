/*
 * kit.tsx — small pieces shared by the three role views.
 *
 * The React Bits Pro blocks the product owner pointed at (bento-2/6/9,
 * dashboard-12, pricing-2, card-9, profile-5/6, auth-1) are licence-gated
 * (`npx shadcn add @reactbits-pro/…` returns 401 without a key), so their
 * construction is rebuilt here from the shadcn primitives already in
 * src/components/ui: counting values, drawing sparklines, delta chips, a
 * framed stat strip, and the top bar with the profile at the top right.
 * Colours are the frozen palette (index.css :root) plus the status colours;
 * green is the timeline's existing tone #4fcb96, used only for "free".
 */
import React, { useEffect, useRef, useState } from "react";
import { LogOut, Network } from "lucide-react";
import AccountMenu from "./AccountMenu";
import { Icon } from "../App";
import * as M from "../model";

export const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** A number that counts from its previous value to the new one. */
export function useCountUp(value: number, ms = 900) {
  const [shown, setShown] = useState(reducedMotion() ? value : 0),
    from = useRef(shown);
  useEffect(() => {
    if (reducedMotion()) {
      setShown(value);
      return;
    }
    const start = performance.now(),
      a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms),
        e = 1 - Math.pow(1 - k, 3);
      setShown(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value, ms]);
  return shown;
}

export function CountUp({
  value,
  format = (n: number) => Math.round(n).toLocaleString("en-US"),
  ms,
}: {
  value: number;
  format?: (n: number) => string;
  ms?: number;
}) {
  const n = useCountUp(value, ms);
  return <span className="rv-num">{format(n)}</span>;
}

export const money = (n: number) => M.money(n);
export const moneyK = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `$${(n / 1_000_000).toFixed(2)}M`
    : Math.abs(n) >= 1000
      ? `$${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k`
      : `$${Math.round(n)}`;

/** A sparkline that draws itself; `tone` is a CSS colour. */
export function Sparkline({
  points,
  width = 160,
  height = 44,
  tone = "#ededed",
  fill = true,
  marker,
}: {
  points: number[];
  width?: number;
  height?: number;
  tone?: string;
  fill?: boolean;
  marker?: number; // index to mark (e.g. today)
}) {
  const id = useRef("sp" + Math.random().toString(36).slice(2)).current;
  if (!points.length) return null;
  const lo = Math.min(...points),
    hi = Math.max(...points),
    span = hi - lo || 1,
    step = points.length > 1 ? width / (points.length - 1) : width,
    xy = points.map((v, i) => [i * step, height - 4 - ((v - lo) / span) * (height - 10)]),
    // A smooth path through the points (Catmull-Rom to Bézier).
    d = xy
      .map(([x, y], i) => {
        if (i === 0) return `M${x},${y}`;
        const [x0, y0] = xy[i - 1],
          [xp, yp] = xy[i - 2] || xy[i - 1],
          [xn, yn] = xy[i + 1] || [x, y],
          c1 = [x0 + (x - xp) / 6, y0 + (y - yp) / 6],
          c2 = [x - (xn - x0) / 6, y - (yn - y0) / 6];
        return `C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${x},${y}`;
      })
      .join(" ");
  return (
    <svg
      className="rv-spark"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={tone} stopOpacity="0.22" />
          <stop offset="100%" stopColor={tone} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={`${d} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} className="rv-spark-fill" />}
      <path d={d} fill="none" stroke={tone} strokeWidth="1.6" pathLength={1} className="rv-spark-line" />
      {marker != null && xy[marker] && (
        <circle cx={xy[marker][0]} cy={xy[marker][1]} r="3" fill={tone} className="rv-spark-dot" />
      )}
    </svg>
  );
}

/** "+12%" / "−3 days" chip. `good` decides green or red; null is neutral. */
export function Delta({ children, good }: { children: React.ReactNode; good?: boolean | null }) {
  return (
    <span className={"rv-delta " + (good == null ? "neutral" : good ? "good" : "bad")}>{children}</span>
  );
}

export function Monogram({ name, size = 36, tone }: { name: string; size?: number; tone?: string }) {
  return (
    <span
      className="rv-mono"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), ...(tone ? { "--mono": tone } : {}) } as any}
      aria-hidden="true"
    >
      {M.initials(name || "?")}
    </span>
  );
}

/** Framed stat strip (card-9). */
export function StatStrip({ items }: { items: { label: string; value: React.ReactNode; hint?: string }[] }) {
  return (
    <div className="rv-statstrip" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((s) => (
        <div key={s.label} title={s.hint}>
          <strong>{s.value}</strong>
          <small>{s.label}</small>
        </div>
      ))}
    </div>
  );
}

/** The dot + word used for availability; tones: green, amber, red, neutral. */
export function Pill({ tone, children, glow }: { tone: string; children: React.ReactNode; glow?: boolean }) {
  return (
    <span className={`rv-pill is-${tone}${glow ? " glow" : ""}`}>
      <i />
      {children}
    </span>
  );
}

/*
 * The top bar every role view shares: brand, breadcrumb, the synthetic-data
 * marker (visible at every width, CLAUDE.md hard constraint) and the signed-in
 * person at the top right. `profile` is the popover body.
 */
export function RoleTopBar({
  crumbs,
  children,
  me,
  profile,
}: {
  crumbs: string[];
  children?: React.ReactNode;
  me: { name: string; title: string };
  profile: React.ReactNode;
}) {
  return (
    // "has-picker": the top bar carries a control of its own (the leadership
    // page's project picker), so on a phone the brand mark stands alone.
    <header className={"rv-topbar" + (children ? " has-picker" : "")}>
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
        {children}
        {/*
          The synthetic-data marker, visible at every width (AGENTS.md). On a
          phone it shortens to "Synthetic data", the workspace's own rule
          (R-01, index.css .snapshot-label .long / .short), so the account menu
          and a project picker still fit beside it.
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
 * two actions). Used in the team and leadership top bars.
 */
export function ProfileCard({
  name,
  title,
  place,
  about,
  tags,
  stats,
  onReporting,
  onSignOut,
}: {
  name: string;
  title: string;
  place?: string;
  about?: string;
  tags: string[];
  stats: { label: string; value: React.ReactNode }[];
  onReporting?: () => void;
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
        {onReporting && (
          <button className="rv-btn ghost" onClick={onReporting}>
            <Network size={15} />
            Reporting structure
          </button>
        )}
        <button className="rv-btn ghost" onClick={onSignOut}>
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </div>
  );
}

/** Section heading inside a role view. */
export function SectionHead({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rv-section-head">
      <div>
        {eyebrow && <div className="rv-eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="rv-section-actions">{children}</div>}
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
