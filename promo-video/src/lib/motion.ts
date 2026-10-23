import { Easing, interpolate } from "remotion";

export const smooth = Easing.bezier(0.65, 0, 0.35, 1);
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type Key = [frame: number, value: number];

/** Eased keyframes: equal neighbouring values hold, different ones move. */
export const keys = (f: number, ks: Key[], easing = smooth) =>
  ks.length === 1
    ? ks[0][1]
    : interpolate(
        f,
        ks.map((k) => k[0]),
        ks.map((k) => k[1]),
        { ...clamp, easing },
      );

/** 0 → 1 over [from, from + dur], then 1 → 0 over [to - dur, to]. */
export const window01 = (f: number, from: number, to: number, dur = 12) =>
  Math.min(
    interpolate(f, [from, from + dur], [0, 1], { ...clamp, easing: outExpo }),
    interpolate(f, [to - dur, to], [1, 0], { ...clamp, easing: smooth }),
  );

/** Entrance: 0 → 1 from `from` over `dur` frames. */
export const enter = (f: number, from: number, dur = 18) =>
  interpolate(f, [from, from + dur], [0, 1], { ...clamp, easing: outExpo });
