/*
 * layout.js — the planned windows of a project built on the canvas.
 *
 * WHY (13 Nov 2026): a project created in the builder opened as "53d late"
 * the moment it existed. createProject (model.js) gave every deliverable the
 * whole of its phase as its planned window, and then chained the deliverables
 * finish-to-start through the handoffs drawn on the canvas. The service
 * schedules exactly what it is given (services/schedule.py, golden rule D01):
 * a deliverable keeps its own length in working days and starts the working
 * day after the work it waits for ends. Six deliverables in a row that each
 * claim the same two-week window therefore run to twelve weeks, and the
 * forecast lands far past the target the program manager just typed.
 *
 * HOW: the windows follow the handoffs instead. Every deliverable gets a
 * level, the length of the longest chain of work that must finish before it
 * starts. The weekdays between the project's start and its target are shared
 * out evenly across the levels, in order, so work that waits on other work is
 * planned after it and the last level ends on the target. Deliverables on the
 * same level run in parallel. The plan a program manager (P1) sees on the new
 * project's Overview and Timeline is then one the service forecasts as on
 * target, which is what a plan nobody has touched yet should say.
 *
 * Weekdays are Monday to Friday, less the company holidays the caller passes
 * (`isOff`). 19 Nov 2026: holidays used to be left to the service on the
 * belief that they only shorten a window; the demo's permutation tests
 * (tests/demo.test.mjs, backend/tests/test_demo.py) found the opposite at the
 * end of a plan. A target on Memorial Day (Mon 31 May 2027) put the last work
 * on the holiday, the service moved it to the next working day, and the new
 * project opened "1d late". Planning only on working days keeps the last level
 * on or before the target. A team's own week (Reliability works Sunday to
 * Thursday) is still the service's to apply. If the canvas holds more levels
 * than the window has working days, the plan cannot fit and the forecast will
 * say so, which is true.
 *
 * Pure functions, no imports, so `node tests/layout.test.mjs` can check them.
 */

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const noon = (d) => new Date(d.slice(0, 10) + "T12:00:00Z").getTime();

/**
 * Every Monday-to-Friday date from `start` to `target`, both included, less any
 * date `isOff` says is not worked (the company holidays).
 */
export function weekdaysBetween(start, target, isOff = () => false) {
  const out = [];
  for (let t = noon(start); t <= noon(target); t += DAY) {
    const wd = new Date(t).getUTCDay();
    if (wd !== 0 && wd !== 6 && !isOff(iso(t))) out.push(iso(t));
  }
  return out;
}

/**
 * The level of every deliverable: 0 when it waits on nothing, otherwise one
 * more than the deepest deliverable it waits on. `dependencies` are
 * `{ predecessor, successor }` pairs of deliverable ids. A cycle cannot reach
 * here (the canvas refuses one), and the guard keeps a bad input from looping.
 */
export function dependencyLevels(ids, dependencies) {
  const preds = {};
  for (const e of dependencies) (preds[e.successor] = preds[e.successor] || []).push(e.predecessor);
  const level = {};
  const visit = (id, path) => {
    if (id in level) return level[id];
    if (path.has(id)) return 0;
    path.add(id);
    const deepest = (preds[id] || []).filter((p) => ids.includes(p)).map((p) => visit(p, path));
    path.delete(id);
    return (level[id] = deepest.length ? Math.max(...deepest) + 1 : 0);
  };
  ids.forEach((id) => visit(id, new Set()));
  return level;
}

/**
 * Planned start and end for every deliverable, by level, inside the window.
 * Returns `{ [id]: { start, end, level } }`. Level k of L takes the weekdays
 * from position floor(k·n/L) to floor((k+1)·n/L) − 1, so the levels follow
 * one another without sharing a day and the last one ends on the last weekday.
 */
export function layOutByDependency(ids, dependencies, start, target, isOff = () => false) {
  const daysList = weekdaysBetween(start, target, isOff);
  const n = daysList.length;
  const level = dependencyLevels(ids, dependencies);
  const levels = Math.max(0, ...Object.values(level)) + 1;
  const out = {};
  for (const id of ids) {
    const k = level[id] || 0;
    const a = Math.min(n - 1, Math.floor((k * n) / levels));
    const b = Math.max(a, Math.min(n - 1, Math.floor(((k + 1) * n) / levels) - 1));
    out[id] = { start: daysList[a] || start, end: daysList[b] || target, level: k };
  }
  return out;
}
