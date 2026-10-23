// A camera over the app window. Shots are 1440x900 CSS px screenshots (taken
// at 2.5x, so zooms stay sharp); every coordinate in a scene script is in
// those CSS px. At zoom 1 the whole window sits below the caption.
import { interpolate } from "remotion";
import { clamp, keys, smooth } from "./motion";

export type CamKey = [frame: number, cx: number, cy: number, z: number];
export type Cam = { cx: number; cy: number; z: number };

export const CONTENT_W = 1440;
export const CONTENT_H = 900;
export const BAR = 40; // window title bar, content px
export const R = 0.84; // content scale at zoom 1
const WIN_TOP = 250; // screen y of the window's top edge at zoom 1

// Where the camera's focus point lands on screen: the content's centre at
// zoom 1, drifting up to the frame's centre as the camera zooms in.
const restY = WIN_TOP + BAR * R + (CONTENT_H / 2) * R;
export const anchor = (z: number) => ({
  x: 960,
  y: interpolate(z, [1, 1.5], [restY, 560], clamp),
});

export const camAt = (f: number, ks: CamKey[]): Cam => ({
  cx: keys(f, ks.map((k) => [k[0], k[1]])),
  cy: keys(f, ks.map((k) => [k[0], k[2]])),
  // Zoom moves in log space so a 1x → 2x push feels as even as 2x → 4x.
  z: Math.exp(keys(f, ks.map((k) => [k[0], Math.log(k[3])]), smooth)),
});

export const toScreen = (p: { x: number; y: number }, cam: Cam) => {
  const o = anchor(cam.z);
  const s = R * cam.z;
  return { x: o.x + (p.x - cam.cx) * s, y: o.y + (p.y - cam.cy) * s };
};
