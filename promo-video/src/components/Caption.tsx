// The line above the window: a red eyebrow (who or where, in the deck's
// style) and one short sentence. Over the paper it is plain text; when the
// camera has zoomed in and the dark app fills the frame, it sits on a frosted
// paper pill so it stays readable.
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, SANS } from "../theme";
import { clamp, outExpo, window01 } from "../lib/motion";

export type CaptionKey = [from: number, to: number, eyebrow: string, text: string];

export const Captions: React.FC<{ items: CaptionKey[]; pill?: (f: number) => number }> = ({ items, pill = () => 0 }) => {
  const f = useCurrentFrame();
  const bg = pill(f);
  return (
    <>
      {items.map(([from, to, eyebrow, text]) => {
        if (f < from - 1 || f > to + 1) return null;
        const k = window01(f, from, to, 14);
        const rise = interpolate(f, [from, from + 18], [18, 0], { ...clamp, easing: outExpo });
        return (
          <div key={from} style={{ position: "absolute", left: 0, right: 0, top: 56, display: "flex", justifyContent: "center", opacity: k }}>
            <div
              style={{
                translate: `0 ${rise}px`,
                padding: "18px 44px 22px",
                borderRadius: 30,
                background: `rgba(247,246,244,${0.9 * bg})`,
                backdropFilter: bg > 0.01 ? "blur(18px)" : undefined,
                boxShadow: bg > 0.01 ? `0 16px 50px rgba(0,0,0,${0.35 * bg})` : undefined,
                textAlign: "center",
                fontFamily: SANS,
              }}
            >
              <div style={{ color: C.red, fontSize: 24, fontWeight: 700, letterSpacing: "0.2em" }}>{eyebrow}</div>
              <div style={{ color: C.ink, fontSize: 66, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.12, marginTop: 6 }}>{text}</div>
            </div>
          </div>
        );
      })}
    </>
  );
};
