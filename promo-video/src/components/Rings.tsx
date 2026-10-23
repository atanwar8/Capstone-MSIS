// Concentric rings spreading from a point: one change, rippling outwards.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { clamp } from "../lib/motion";

export const Rings: React.FC<{ cx?: number; cy?: number; start?: number; count?: number; every?: number; grow?: number; max?: number }> = ({
  cx = 960,
  cy = 540,
  start = 0,
  count = 5,
  every = 14,
  grow = 9,
  max = 900,
}) => {
  const f = useCurrentFrame();
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: count }, (_, i) => {
        const age = f - start - i * every;
        if (age < 0) return null;
        const r = 40 + age * grow;
        if (r > max) return null;
        const o = interpolate(r, [40, 120, max], [0, 1, 0], clamp);
        return <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={i % 2 ? C.ink : C.red} strokeOpacity={(i % 2 ? 0.07 : 0.22) * o} strokeWidth={2} />;
      })}
    </svg>
  );
};

/** The deck's paper background with a soft light from the top. */
export const Paper: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: `radial-gradient(120% 90% at 50% 0%, #FBFAF8 0%, ${C.paper} 55%, ${C.paperDeep} 100%)`,
    }}
  />
);
