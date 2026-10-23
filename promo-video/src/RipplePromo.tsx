// Ripple promo, 60 s: the problem, the idea, the product, the assistant.
// Scenes stay adjacent in a TransitionSeries; each fade overlaps its two
// neighbours, so the total is the sum of the scenes minus the fades (1800).
import React from "react";
import { interpolate, staticFile, useCurrentFrame } from "remotion";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Audio } from "@remotion/media";
import { AssistantScene } from "./scenes/AssistantScene";
import { Product } from "./scenes/Product";
import { Intro, Outro, Pivot, Problem } from "./scenes/Titles";

// Background music: the instrumental opening (first 8 bars, 0-27.45 s, before
// any singing at ~29.5 s) of "Nothing Burns Like the Cold", looped twice with
// short crossfades on the bar line (public/music/intro-loop.wav).
const Music: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Audio
      name="Music: intro loop"
      src={staticFile("music/intro-loop.wav")}
      volume={interpolate(frame, [0, 10, 1655, 1685, 1735, 1800], [0, 0.3, 0.3, 0.38, 0.38, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })}
    />
  );
};

export const RipplePromo: React.FC = () => (
  <>
    <Music />
    <TransitionSeries>
      <TransitionSeries.Sequence name="Intro" durationInFrames={110}>
        <Intro />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Problem" durationInFrames={240}>
        <Problem />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Pivot" durationInFrames={100}>
        <Pivot />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Product" durationInFrames={920}>
        <Product />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 20 })} />
      <TransitionSeries.Sequence name="Assistant" durationInFrames={370}>
        <AssistantScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 20 })} />
      <TransitionSeries.Sequence name="Outro" durationInFrames={145}>
        <Outro />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    {/* Soft whooshes on the scene changes (scene starts: 95, 320, 405, 1305, 1655). */}
    <Audio name="Whoosh to problem" src="https://remotion.media/whoosh.wav" from={90} durationInFrames={40} volume={0.3} />
    <Audio name="Whoosh to product" src="https://remotion.media/whoosh.wav" from={400} durationInFrames={40} volume={0.3} />
    <Audio name="Whoosh to assistant" src="https://remotion.media/whoosh.wav" from={1300} durationInFrames={40} volume={0.3} />
    <Audio name="Whoosh to outro" src="https://remotion.media/whoosh.wav" from={1650} durationInFrames={40} volume={0.3} />
  </>
);
