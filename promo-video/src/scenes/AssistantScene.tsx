// The highlight: Maya asks the assistant who can cover Umar's week. The app
// window lifts into two floating panels cut from full-page screenshots of the
// Assistant tab — the chat (its header, the new question and answer, the
// input) and the "Over 1 FTE" cover list — so every pixel is the real app.
// The reply was written from the facts the app sends the model (who is over
// 1 FTE and the cover it computes); the assistant suggests, a person clicks.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { AppWindow, Shots } from "../components/AppWindow";
import { Captions, type CaptionKey } from "../components/Caption";
import { Cursor, type CursorKey } from "../components/Cursor";
import { Paper } from "../components/Rings";
import { camAt, type CamKey } from "../lib/camera";
import { C } from "../theme";
import { clamp, outExpo, smooth } from "../lib/motion";

// Full-page screenshots are 1440 x 1802 CSS px.
const PAGE_H = 1802;
const K = 1.42; // panel scale, screen px per CSS px
const TOP = 232;
// The chat keeps its header row (title, "Connected · your key"), the new
// question and answer, and the input; the long empty middle is left out.
const CHAT = { x: 276, w: 686, head: [318, 421], mid: [566, 868], input: [1576, 1713] };
const COVER = { x: 982, w: 428, y: [318, 748] };
const GAP = 36;

const CAM: CamKey[] = [
  [0, 720, 450, 1.0],
  [26, 720, 450, 1.0],
  [64, 619, 560, 1.4],
];

const midHeight = (f: number) =>
  f < 184
    ? interpolate(f, [150, 160], [0, 66], { ...clamp, easing: smooth })
    : interpolate(f, [184, 250], [66, CHAT.mid[1] - CHAT.mid[0]], clamp);

// Chat panel x: centred alone, then making room for the cover list.
const chatX = (f: number) =>
  interpolate(f, [262, 292], [960 - (CHAT.w * K) / 2, 960 - ((CHAT.w + GAP + COVER.w) * K) / 2], { ...clamp, easing: smooth });

const CURSOR: CursorKey[] = [
  [60, 760, 760],
  [80, 900, 469], // the question box
  [88, 900, 469],
  [140, 1250, 500],
  [146, 1363, 514], // Send
  [156, 1363, 514],
  [200, 1300, 700],
  [290, 1400, 650],
  [312, 1652, 539], // Request person, next to Rahul Menon
  [330, 1652, 539],
  [370, 1600, 580],
];
const CLICKS = [83, 150, 318];

const CAPTIONS: CaptionKey[] = [
  [0, 124, "ASSISTANT · BRING YOUR OWN AI KEY", "Ask the plan a question."],
  [130, 264, "ANSWERS FROM THE PLAN'S OWN FACTS", "It knows who can cover."],
  [270, 372, "YOU STAY IN CHARGE", "One click sends the request."],
];

/** A slice of a full-page screenshot, [y0, y1) of the page, scaled by K. */
const Slice: React.FC<{ shot: string; x: number; w: number; y0: number; h: number; style?: React.CSSProperties }> = ({ shot, x, w, y0, h, style }) => (
  <div style={{ position: "relative", width: w * K, height: Math.max(0, h) * K, overflow: "hidden", ...style }}>
    <Img src={staticFile(`shots/${shot}.png`)} style={{ position: "absolute", left: -x * K, top: -y0 * K, width: 1440 * K, height: PAGE_H * K }} />
  </div>
);

export const AssistantScene: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camAt(f, CAM);
  const winOpacity = interpolate(f, [40, 62], [1, 0], clamp);
  const panelIn = interpolate(f, [46, 68], [0, 1], { ...clamp, easing: outExpo });
  const mid = midHeight(f);
  const cx = chatX(f);

  // Typing the question into the input slice (page coords → slice coords).
  const typeT = interpolate(f, [90, 138], [0, 1], clamp);
  const typing = f >= 90 && f < 150;
  const edge = 34 + (316 + 3) * typeT;

  const coverIn = interpolate(f, [266, 292], [0, 1], { ...clamp, easing: outExpo });
  const requested = interpolate(f, [321, 327], [0, 1], clamp);
  const ringIn = interpolate(f, [252, 266, 360, 372], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill>
      <Paper />
      {winOpacity > 0 && (
        <AppWindow cam={cam} opacity={winOpacity}>
          <Shots shots={[["12a-assistant-top", 0]]} />
        </AppWindow>
      )}

      {/* The chat panel. */}
      <div
        style={{
          position: "absolute",
          left: cx,
          top: TOP,
          opacity: panelIn,
          scale: String(interpolate(panelIn, [0, 1], [0.96, 1])),
          transformOrigin: "50% 0%",
          borderRadius: 18,
          background: "#171717", // the card's own colour, behind the streaming edge
          boxShadow: "0 50px 120px rgba(31,29,28,0.30), 0 12px 36px rgba(31,29,28,0.22)",
        }}
      >
        <Slice shot="12-assistant" x={CHAT.x} w={CHAT.w} y0={CHAT.head[0]} h={CHAT.head[1] - CHAT.head[0]} style={{ borderRadius: "18px 18px 0 0" }} />
        <div style={{ position: "relative" }}>
          <Slice
            shot="13-assistant-answer"
            x={CHAT.x}
            w={CHAT.w}
            y0={CHAT.mid[0]}
            h={mid}
            style={f > 184 && f < 252 ? { maskImage: "linear-gradient(to bottom, black calc(100% - 46px), transparent)" } : undefined}
          />
          {/* Rahul's line in the answer: page y 724–742, x 330–757. */}
          <div
            style={{
              position: "absolute",
              left: (318 - CHAT.x) * K,
              top: (716 - CHAT.mid[0]) * K,
              width: 456 * K,
              height: 34 * K,
              borderRadius: 10,
              border: `3px solid ${C.red}`,
              boxShadow: "0 0 0 7px rgba(200,16,46,0.16)",
              opacity: ringIn,
            }}
          />
        </div>
        <div style={{ position: "relative" }}>
          <Slice shot="12-assistant" x={CHAT.x} w={CHAT.w} y0={CHAT.input[0]} h={CHAT.input[1] - CHAT.input[0]} style={{ borderRadius: "0 0 18px 18px" }} />
          {typing && (
            <>
              <div style={{ position: "absolute", left: 30 * K, top: 20 * K, width: 336 * K, height: 26 * K, background: C.field }} />
              <div style={{ position: "absolute", inset: 0, clipPath: `inset(${20 * K}px ${(CHAT.w - edge) * K}px ${(137 - 46) * K}px ${30 * K}px)` }}>
                <Slice shot="12b-assistant-typed" x={CHAT.x} w={CHAT.w} y0={CHAT.input[0]} h={CHAT.input[1] - CHAT.input[0]} />
              </div>
              {(f < 138 || Math.floor((f - 138) / 8) % 2 === 0) && (
                <div style={{ position: "absolute", left: (edge + 1) * K, top: 24 * K, width: 2, height: 18 * K, background: "#e8e8e8" }} />
              )}
            </>
          )}
        </div>
      </div>

      {/* The cover list, before and after "Request person". */}
      <div
        style={{
          position: "absolute",
          left: cx + (CHAT.w + GAP) * K + (1 - coverIn) * 120,
          top: TOP,
          opacity: coverIn,
          borderRadius: 18,
          boxShadow: "0 50px 120px rgba(31,29,28,0.28), 0 12px 36px rgba(31,29,28,0.2)",
          border: "1px solid rgba(255,255,255,0.08)",
          overflow: "hidden",
        }}
      >
        <Slice shot="13-assistant-answer" x={COVER.x} w={COVER.w} y0={COVER.y[0]} h={COVER.y[1] - COVER.y[0]} />
        <div style={{ position: "absolute", inset: 0, opacity: requested }}>
          <Slice shot="14-assistant-requested" x={COVER.x} w={COVER.w} y0={COVER.y[0]} h={COVER.y[1] - COVER.y[0]} />
        </div>
      </div>

      <Captions items={CAPTIONS} />
      <Cursor path={CURSOR} clicks={CLICKS} show={[[58, 0], [66, 1]]} map={(p) => p} />
      {CLICKS.map((c) => (
        <Audio key={c} name="Click" src="https://remotion.media/mouse-click.wav" from={c} durationInFrames={20} volume={0.8} />
      ))}
    </AbsoluteFill>
  );
};
