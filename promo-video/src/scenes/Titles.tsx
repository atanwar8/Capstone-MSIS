// The title scenes, in the client deck's language: warm paper, near-black
// Public Sans, a red eyebrow and a single red accent.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../components/Logo";
import { Paper, Rings } from "../components/Rings";
import { C, MUSIC_CREDIT, SANS, SYNTHETIC_NOTE } from "../theme";
import { clamp, enter, outExpo } from "../lib/motion";

const rise = (f: number, from: number, px = 36, dur = 22) => ({
  opacity: enter(f, from, dur),
  translate: `0 ${interpolate(f, [from, from + dur], [px, 0], { ...clamp, easing: outExpo })}px`,
});

const Eyebrow: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ color: C.red, fontSize: 28, fontWeight: 700, letterSpacing: "0.2em", ...style }}>{children}</div>
);

export const Intro: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Paper />
      <Rings start={6} count={6} every={12} grow={11} max={1100} cy={470} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <Eyebrow style={rise(f, 4, 20)}>INTRODUCING</Eyebrow>
        <div style={{ display: "flex", alignItems: "center", gap: 44, marginTop: 26, ...rise(f, 12, 40, 26) }}>
          <Logo size={170} />
          <div style={{ color: C.ink, fontSize: 230, fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 1 }}>Ripple</div>
        </div>
        <div style={{ color: C.grey, fontSize: 60, fontWeight: 500, marginTop: 44, letterSpacing: "-0.01em", ...rise(f, 40, 24) }}>
          Plan product launches that span many teams.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const STATS: [number, string][] = [
  [14, "teams"],
  [40, "deliverables"],
  [11, "approval gates"],
  [15, "weeks"],
];
const QUESTIONS: [string, string][] = [
  ["Who is working on what?", "Hours live in each team's own sheet."],
  ["Who is available?", "Time off is approved somewhere else."],
  ["What does a change affect?", "Slips are worked out by hand, late."],
];

export const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const statsOut = interpolate(f, [100, 116], [1, 0], clamp);
  const marker = interpolate(f, [196, 222], [0, 1], { ...clamp, easing: outExpo });
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Paper />
      <div style={{ position: "absolute", left: 160, top: 150, right: 160 }}>
        <Eyebrow style={rise(f, 2, 16)}>THE PROBLEM</Eyebrow>
        <div style={{ color: C.ink, fontSize: 112, fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.05, marginTop: 18, ...rise(f, 6) }}>
          A launch runs on many teams.
        </div>
      </div>

      {/* The sample launch in numbers. */}
      <div style={{ position: "absolute", left: 160, right: 160, top: 470, display: "flex", justifyContent: "space-between", opacity: statsOut, translate: `0 ${(1 - statsOut) * -30}px` }}>
        {STATS.map(([n, label], i) => {
          const from = 34 + i * 8;
          const shown = Math.round(interpolate(f, [from, from + 26], [0, n], { ...clamp, easing: outExpo }));
          return (
            <div key={label} style={{ width: 340, ...rise(f, from, 30) }}>
              <div style={{ width: 70, height: 6, background: C.red, marginBottom: 26 }} />
              <div style={{ color: C.ink, fontSize: 150, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>{shown}</div>
              <div style={{ color: C.grey, fontSize: 44, fontWeight: 500, marginTop: 10 }}>{label}</div>
            </div>
          );
        })}
      </div>

      {/* The three questions nobody can answer in one place. */}
      <div style={{ position: "absolute", left: 160, right: 160, top: 450, display: "flex", gap: 48 }}>
        {QUESTIONS.map(([q, sub], i) => {
          const from = 112 + i * 10;
          if (f < from) return null;
          return (
            <div
              key={q}
              style={{
                flex: 1,
                background: C.card,
                borderTop: `7px solid ${C.red}`,
                boxShadow: "0 18px 50px rgba(31,29,28,0.10)",
                padding: "40px 40px 46px",
                ...rise(f, from, 50, 24),
              }}
            >
              <div style={{ color: C.ink, fontSize: 52, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{q}</div>
              <div style={{ color: C.grey, fontSize: 32, fontWeight: 500, marginTop: 20, lineHeight: 1.3 }}>{sub}</div>
            </div>
          );
        })}
      </div>

      <div style={{ position: "absolute", left: 160, right: 160, top: 850, color: C.ink, fontSize: 60, fontWeight: 700, letterSpacing: "-0.02em", ...rise(f, 180, 26) }}>
        Today, the answers travel by{" "}
        <span style={{ position: "relative", whiteSpace: "nowrap" }}>
          <span style={{ position: "absolute", left: -6, right: -6, bottom: 4, height: 22, background: "rgba(200,16,46,0.22)", transformOrigin: "0 50%", scale: `${marker} 1` }} />
          <span style={{ position: "relative", color: C.red }}>email and memory.</span>
        </span>
      </div>
    </AbsoluteFill>
  );
};

const LINES: { w: string; red?: boolean }[][] = [
  [{ w: "What" }, { w: "if" }, { w: "the" }, { w: "plan" }, { w: "knew" }],
  [{ w: "the", red: true }, { w: "moment", red: true }, { w: "something" }, { w: "changed?" }],
];

export const Pivot: React.FC = () => {
  const f = useCurrentFrame();
  let i = 0;
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Paper />
      <Rings start={40} count={4} every={14} grow={12} max={1100} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        {LINES.map((line, li) => (
          <div key={li} style={{ display: "flex", gap: 30, fontSize: 124, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.12 }}>
            {line.map(({ w, red }) => {
              const from = 4 + i++ * 4;
              return (
                <span key={w + li} style={{ color: red ? C.red : C.ink, ...rise(f, from, 40, 20) }}>
                  {w}
                </span>
              );
            })}
          </div>
        ))}
        <div style={{ color: C.grey, fontSize: 56, fontWeight: 500, marginTop: 44, ...rise(f, 50, 24) }}>That is Ripple.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Outro: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <Paper />
      <Rings start={4} count={7} every={12} grow={10} max={1100} cy={440} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", paddingBottom: 60 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40, ...rise(f, 4, 40, 26) }}>
          <Logo size={150} />
          <div style={{ color: C.ink, fontSize: 200, fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 1 }}>Ripple</div>
        </div>
        <div style={{ color: C.ink, fontSize: 72, fontWeight: 700, letterSpacing: "-0.025em", marginTop: 52, ...rise(f, 24) }}>
          Know the day the plan changes.
        </div>
        <div style={{ color: C.grey, fontSize: 56, fontWeight: 500, marginTop: 14, ...rise(f, 34) }}>Not the week it's due.</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 60, textAlign: "center", color: C.grey, fontSize: 26, fontWeight: 500, lineHeight: 1.6, ...rise(f, 50, 16) }}>
        IU Kelley MSIS Capstone · Fall 2026 · msis-capstone.vercel.app
        <br />
        {SYNTHETIC_NOTE}
        <br />
        {MUSIC_CREDIT}
      </div>
    </AbsoluteFill>
  );
};
