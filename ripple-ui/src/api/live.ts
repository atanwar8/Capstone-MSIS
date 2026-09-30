/*
 * Running against the backend (Stage 3, golden rules D06, D10, D11).
 *
 * LIVE_MODE is on unless the build sets VITE_RIPPLE_API=off, which keeps the
 * old offline build (static JSON in src/data) for design work and screenshots.
 * In LIVE mode:
 * - the workspace for the acting persona is loaded before the app renders, and
 *   again after every change and every persona switch, because what a person
 *   may see differs by role (D06: a team manager's copy has no cost in it);
 * - a failed load shows an error with a retry, never the bundled data, and a
 *   failed save shows the server's reason, never a success (implementation plan);
 * - browser storage keeps per-viewer conveniences only (the chosen persona and
 *   project, the timeline layout, the builder canvas) under its own key. The
 *   earlier key "ripple.react.v4" is left untouched (D10: no silent reset).
 */
import * as M from "../model";
import { adapt } from "./adapter";
import { get, setActor } from "./client";

export const LIVE_MODE = (import.meta as any).env?.VITE_RIPPLE_API !== "off";
const PREFS_KEY = "ripple.api.v1";

export type Prefs = {
  personaId?: string;
  current?: string;
  timeline?: Record<string, any>;
  draft?: any;
  planNote?: string;
};

export function loadPrefs(): Prefs {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

export function savePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* storage unavailable: the preferences simply do not persist */
  }
}

/** Load (or reload) the workspace for a persona and hydrate the model with it. */
export async function loadWorkspace(personaId: string) {
  setActor(personaId);
  const ws = await get("/workspace");
  const adapted = adapt(ws);
  M.hydrate(adapted);
  return adapted;
}

/** First load: the saved persona if the server still knows it, else the program manager. */
export async function boot() {
  const prefs = loadPrefs();
  const personas = await get("/personas");
  const known = personas.some((p: any) => p.user_id === prefs.personaId);
  const id = known ? prefs.personaId! : personas[0]?.user_id || "USR-001";
  return loadWorkspace(id);
}

/*
 * One way to change anything: call the API, reload the acting person's
 * workspace, then confirm with the message, or show the server's reason when it
 * refused (403, 404, 409, 422). The App registers the function that reloads; a
 * component imports `act` and never writes to local state for server facts.
 */
type Act = (call: () => Promise<any>, message?: string | ((out: any) => string)) => Promise<any>;
let actImpl: Act | null = null;
export const registerAct = (fn: Act) => {
  actImpl = fn;
};
export const act: Act = (call, message) =>
  actImpl ? actImpl(call, message) : Promise.reject(new Error("The app is not connected to the Ripple service"));
