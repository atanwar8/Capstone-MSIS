// The product walk-through, one continuous take in the app window: the three
// roles, Maya's projects, dependencies and a new project, then the time-off
// story — Umar asks, Rahul approves, Maya's plan flags it and tells her.
// Coordinates are the app's CSS px, measured by the capture script.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { AppWindow, Ring, Shots, TypeReveal, type ShotKey } from "../components/AppWindow";
import { Captions, type CaptionKey } from "../components/Caption";
import { Cursor, type CursorKey } from "../components/Cursor";
import { Paper } from "../components/Rings";
import { camAt, toScreen, type CamKey } from "../lib/camera";
import { clamp } from "../lib/motion";

const CAM: CamKey[] = [
  [0, 720, 450, 1.0],
  [30, 720, 450, 1.0],
  [70, 300, 378, 1.9], // the three role cards
  [92, 300, 378, 1.9],
  [115, 720, 450, 1.0],
  [140, 720, 450, 1.0],
  [170, 458, 307, 1.5], // Product launch tile
  [178, 458, 307, 1.5],
  [198, 720, 450, 1.0],
  [248, 720, 450, 1.0],
  [278, 843, 560, 1.5], // dependency map
  [312, 843, 555, 1.56],
  [332, 720, 450, 1.0],
  [378, 720, 450, 1.0],
  [402, 760, 500, 1.3], // template canvas and name
  [448, 760, 520, 1.36],
  [468, 720, 450, 1.0],
  [488, 720, 450, 1.0],
  [515, 720, 530, 1.6], // Umar's time-off form
  [580, 720, 535, 1.62],
  [598, 820, 560, 1.15], // the toast and his waiting request
  [604, 820, 560, 1.15],
  [622, 720, 450, 1.0],
  [632, 720, 450, 1.0],
  [660, 760, 292, 1.5], // the request row and Approve
  [672, 760, 292, 1.5],
  [700, 1000, 520, 1.25],
  [706, 1000, 520, 1.25],
  [722, 720, 450, 1.0],
  [732, 720, 450, 1.0],
  [762, 860, 496, 1.75], // Umar's week in Workload
  [800, 880, 496, 1.82],
  [816, 720, 450, 1.0],
  [826, 720, 450, 1.0],
  [856, 790, 320, 1.85], // the attention item
  [920, 800, 322, 1.9],
];

const SHOTS: ShotKey[] = [
  ["00-roles", 0],
  ["01-hub", 95],
  ["02-overview", 165],
  ["03-deps-table", 212],
  ["03-deps-map", 245],
  ["04-builder", 342],
  ["04b-builder-template", 378],
  ["04c-builder-named", 430],
  ["05-umar-empty", 470],
  ["06-umar-filled", 574],
  ["07-umar-sent", 583],
  ["08-rahul-waiting", 616],
  ["09-rahul-approved", 668],
  ["10-workload", 718],
  ["11-attention", 814],
];

const CURSOR: CursorKey[] = [
  [0, 760, 640],
  [22, 760, 640],
  [72, 150, 392], // Program manager
  [95, 150, 392],
  [150, 470, 330], // Product launch
  [165, 470, 330],
  [205, 539, 288], // Dependencies tab
  [214, 539, 288],
  [238, 1354, 377], // Map
  [250, 1354, 377],
  [292, 835, 690],
  [318, 835, 690],
  [336, 122, 208], // Build new project
  [346, 122, 208],
  [370, 1324, 123], // Use launch template
  [382, 1324, 123],
  [398, 420, 242], // project name
  [440, 470, 250],
  [476, 470, 250],
  [500, 300, 666], // From
  [506, 300, 666],
  [522, 900, 666], // To
  [528, 900, 666],
  [543, 900, 747], // Note
  [562, 900, 747],
  [576, 180, 803], // Request time off
  [590, 180, 803],
  [658, 1290, 293], // Approve
  [672, 1290, 293],
  [700, 1200, 400],
  [740, 1200, 420],
  [770, 1350, 497], // "30h · over capacity"
  [812, 1350, 497],
  [858, 520, 302], // the notification
  [920, 540, 306],
];

const CLICKS = [80, 156, 209, 242, 340, 374, 400, 503, 525, 545, 579, 663];

const CAPTIONS: CaptionKey[] = [
  [0, 88, "ONE PLAN, THREE VIEWS", "A view for each role."],
  [100, 176, "PROGRAM MANAGER · MAYA THOMPSON", "Every project at a glance."],
  [182, 318, "DEPENDENCIES", "See how every team connects."],
  [325, 456, "BUILD NEW PROJECT", "Start a launch from a template."],
  [462, 600, "EMPLOYEE · UMAR SHEIKH", "Umar asks for a week off."],
  [606, 702, "TEAM MANAGER · RAHUL MENON", "Rahul approves it in one click."],
  [708, 806, "PROGRAM MANAGER · MAYA THOMPSON", "Her plan flags it instantly."],
  [812, 920, "ATTENTION ITEMS", "She knows the same day."],
];

export const Product: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camAt(f, CAM);
  return (
    <AbsoluteFill>
      <Paper />
      <AppWindow cam={cam}>
        <Shots shots={SHOTS} />
        {/* Maya names the new project after loading the template. */}
        <TypeReveal shot="04c-builder-named" box={[300, 225, 726, 33]} text={[310, 447]} from={404} dur={22} until={438} />
        {/* Umar's dates and note. */}
        <TypeReveal shot="06-umar-filled" box={[117, 649, 560, 33]} text={[127, 200]} from={507} dur={8} until={582} caret={false} />
        <TypeReveal shot="06-umar-filled" box={[731, 649, 560, 33]} text={[741, 814]} from={529} dur={8} until={582} caret={false} />
        <TypeReveal shot="06-umar-filled" box={[731, 730, 592, 33]} text={[740, 914]} from={547} dur={22} until={582} />
        <Ring box={[277, 450, 1132, 92]} from={765} to={812} />
        <Ring box={[282, 270, 1124, 102]} from={860} to={922} />
      </AppWindow>
      <Captions items={CAPTIONS} pill={(g) => interpolate(camAt(g, CAM).z, [1.04, 1.2], [0, 1], clamp)} />
      <Cursor path={CURSOR} clicks={CLICKS} show={[[16, 0], [26, 1]]} map={(p, g) => toScreen(p, camAt(g, CAM))} />
      {CLICKS.map((c) => (
        <Audio key={c} name="Click" src="https://remotion.media/mouse-click.wav" from={c} durationInFrames={20} volume={0.8} />
      ))}
    </AbsoluteFill>
  );
};
