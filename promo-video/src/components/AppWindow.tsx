// A browser window around the app, placed by the camera. Its children are
// laid out in content px (1440x900); everything inside scales with the zoom.
import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BAR, CONTENT_H, CONTENT_W, R, anchor, type Cam } from "../lib/camera";
import { C } from "../theme";
import { clamp, outExpo } from "../lib/motion";

export const AppWindow: React.FC<{ cam: Cam; children: React.ReactNode; opacity?: number }> = ({ cam, children, opacity = 1 }) => {
  const o = anchor(cam.z);
  const s = R * cam.z;
  return (
    <div
      style={{
        position: "absolute",
        left: o.x - cam.cx * s,
        top: o.y - cam.cy * s,
        width: CONTENT_W,
        height: CONTENT_H,
        transformOrigin: "0 0",
        scale: String(s),
        opacity,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -1,
          top: -BAR - 1,
          width: CONTENT_W + 2,
          height: CONTENT_H + BAR + 2,
          borderRadius: 18,
          background: "#141414",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: "0 50px 120px rgba(31,29,28,0.30), 0 12px 36px rgba(31,29,28,0.22)",
        }}
      />
      <TitleBar />
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: "0 0 17px 17px", background: "#0b0b0b" }}>
        {children}
      </div>
    </div>
  );
};

const TitleBar: React.FC = () => (
  <div style={{ position: "absolute", left: 0, top: -BAR, width: CONTENT_W, height: BAR, display: "flex", alignItems: "center" }}>
    {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => (
      <div key={c} style={{ position: "absolute", left: 20 + i * 22, width: 13, height: 13, borderRadius: 7, background: c }} />
    ))}
    <div
      style={{
        margin: "0 auto",
        height: 26,
        padding: "0 18px",
        borderRadius: 8,
        background: "#1f1f1f",
        color: "#9a9a9a",
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 14,
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      <svg width={11} height={13} viewBox="0 0 11 13">
        <rect x={1} y={5.5} width={9} height={7} rx={1.5} fill="#8a8a8a" />
        <path d="M3 5.5 V3.8 a2.5 2.5 0 0 1 5 0 V5.5" stroke="#8a8a8a" strokeWidth={1.4} fill="none" />
      </svg>
      msis-capstone.vercel.app
    </div>
  </div>
);

export type ShotKey = [name: string, from: number];

/** The screenshots in order; each fades in over the one before it. */
export const Shots: React.FC<{ shots: ShotKey[]; fade?: number }> = ({ shots, fade = 8 }) => {
  const f = useCurrentFrame();
  return (
    <>
      {shots.map(([name, from], i) => {
        const next = shots[i + 1]?.[1] ?? Infinity;
        if (f < from - 1 || f > next + fade + 1) return null;
        const opacity = i === 0 ? 1 : interpolate(f, [from, from + fade], [0, 1], { ...clamp, easing: outExpo });
        return <Img key={name} src={staticFile(`shots/${name}.png`)} style={{ position: "absolute", left: 0, top: 0, width: CONTENT_W, height: CONTENT_H, opacity }} />;
      })}
    </>
  );
};

/**
 * "Typing": clears a field to its background, then reveals the same field
 * from the after-screenshot left to right, with a caret at the edge.
 */
export const TypeReveal: React.FC<{
  shot: string;
  box: [number, number, number, number]; // field interior to clear
  text: [number, number]; // x extent of the typed text in the after-shot
  from: number;
  dur: number;
  until: number;
  caret?: boolean;
  imgW?: number;
  imgH?: number;
}> = ({ shot, box, text, from, dur, until, caret = true, imgW = CONTENT_W, imgH = CONTENT_H }) => {
  const f = useCurrentFrame();
  if (f < from || f > until) return null;
  const [x, y, w, h] = box;
  const t = interpolate(f, [from, from + dur], [0, 1], clamp);
  const edge = text[0] + (text[1] - text[0] + 3) * t;
  const blink = f < from + dur || Math.floor((f - from - dur) / 8) % 2 === 0;
  return (
    <>
      <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: C.field }} />
      <Img
        src={staticFile(`shots/${shot}.png`)}
        style={{ position: "absolute", left: 0, top: 0, width: imgW, height: imgH, clipPath: `inset(${y}px ${imgW - edge}px ${imgH - (y + h)}px ${x}px)` }}
      />
      {caret && blink && f < from + dur + 16 && <div style={{ position: "absolute", left: edge + 1, top: y + h / 2 - 9, width: 2, height: 18, background: "#e8e8e8" }} />}
    </>
  );
};

/** A red outline that draws attention to one row, in content px. */
export const Ring: React.FC<{ box: [number, number, number, number]; from: number; to: number }> = ({ box, from, to }) => {
  const f = useCurrentFrame();
  if (f < from - 1 || f > to + 1) return null;
  const k = interpolate(f, [from, from + 10, to - 8, to], [0, 1, 1, 0], clamp);
  const [x, y, w, h] = box;
  return (
    <div
      style={{
        position: "absolute",
        left: x - 6,
        top: y - 6,
        width: w + 12,
        height: h + 12,
        borderRadius: 14,
        border: `3px solid ${C.red}`,
        boxShadow: `0 0 0 8px rgba(200,16,46,0.16), 0 0 40px rgba(200,16,46,0.25)`,
        opacity: k,
        scale: String(interpolate(k, [0, 1], [1.04, 1])),
      }}
    />
  );
};
