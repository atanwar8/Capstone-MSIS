// The on-screen pointer: eased moves along a slight arc (as a hand moves a
// mouse), a short red trail so the eye can follow it, and a red ripple on
// every click — Ripple's own motif.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { clamp, keys, smooth } from "../lib/motion";

export type CursorKey = [frame: number, x: number, y: number];
type Pt = { x: number; y: number };

export const cursorAt = (f: number, ks: CursorKey[]): Pt => {
  if (f <= ks[0][0]) return { x: ks[0][1], y: ks[0][2] };
  for (let i = 0; i < ks.length - 1; i++) {
    const [f0, x0, y0] = ks[i];
    const [f1, x1, y1] = ks[i + 1];
    if (f < f1) {
      const t = smooth(Math.min(1, Math.max(0, (f - f0) / (f1 - f0))));
      const dx = x1 - x0;
      const dy = y1 - y0;
      const dist = Math.hypot(dx, dy);
      const bow = dist ? (Math.sin(Math.PI * t) * Math.min(40, dist * 0.08) * (i % 2 ? 1 : -1)) / dist : 0;
      return { x: x0 + dx * t - dy * bow, y: y0 + dy * t + dx * bow };
    }
  }
  const last = ks[ks.length - 1];
  return { x: last[1], y: last[2] };
};

const ARROW = "M0 0 L0 23 L6.2 17.2 L10.4 26.4 L14.2 24.8 L10.1 15.8 L18 15.8 Z";

export const Cursor: React.FC<{
  path: CursorKey[];
  clicks: number[];
  show: [number, number][]; // opacity keyframes
  map: (p: Pt, f: number) => Pt; // scene coords → screen px, using the current camera
  size?: number;
}> = ({ path, clicks, show, map, size = 1.5 }) => {
  const f = useCurrentFrame();
  const opacity = keys(f, show);
  if (opacity <= 0.001) return null;
  const at = (g: number) => map(cursorAt(g, path), f);
  const p = at(f);

  // Trail: the last ten positions, fading out; drawn only while moving.
  const trail = Array.from({ length: 10 }, (_, i) => at(f - (i + 1) * 1.4));
  const moving = Math.hypot(trail[2].x - p.x, trail[2].y - p.y) > 3;

  const press = clicks.reduce((acc, c) => {
    const d = f - c;
    return d >= 0 && d < 10 ? Math.min(acc, interpolate(d, [0, 3, 10], [1, 0.8, 1], clamp)) : acc;
  }, 1);

  return (
    <div style={{ position: "absolute", inset: 0, opacity, pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {moving &&
          trail.map((q, i) => {
            const prev = i === 0 ? p : trail[i - 1];
            return (
              <line
                key={i}
                x1={prev.x}
                y1={prev.y}
                x2={q.x}
                y2={q.y}
                stroke={C.red}
                strokeOpacity={0.5 * (1 - i / 10)}
                strokeWidth={7 - i * 0.6}
                strokeLinecap="round"
              />
            );
          })}
        {clicks.map((c) => {
          const d = f - c;
          if (d < 0 || d > 22) return null;
          const q = at(c);
          return (
            <g key={c}>
              <circle cx={q.x} cy={q.y} r={interpolate(d, [0, 22], [8, 62], clamp)} fill="none" stroke={C.red} strokeWidth={3.5} opacity={interpolate(d, [0, 22], [0.95, 0], clamp)} />
              <circle cx={q.x} cy={q.y} r={interpolate(d, [5, 22], [6, 38], clamp)} fill="none" stroke="#fff" strokeWidth={2.5} opacity={interpolate(d, [5, 22], [0.8, 0], clamp)} />
              <circle cx={q.x} cy={q.y} r={18} fill="#fff" opacity={interpolate(d, [0, 8], [0.35, 0], clamp)} />
            </g>
          );
        })}
      </svg>
      <svg
        width={22 * size}
        height={30 * size}
        viewBox="-2 -2 22 30"
        style={{ position: "absolute", left: p.x - 2 * size, top: p.y - 2 * size, scale: String(press), transformOrigin: "0 0", filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.45))" }}
      >
        <path d={ARROW} fill="#111" stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </div>
  );
};
