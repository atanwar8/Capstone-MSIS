/*
 * ripple.js — the pure rules behind round 13's screens (19 Nov 2026), in one
 * module with no React and no data imports, so the screens and the tests run
 * exactly the same code (tests/demo.test.mjs).
 *
 *  - rippleWaves / goLiveIndex: the What-if's ripple trace (h81, Panels.tsx).
 *  - downstreamReach: the map's ripple on hover (h82, TeamMap.tsx).
 *  - pickAccount: which person the sign-in Filter selects (Login.tsx).
 *
 * Nothing here decides a date or a status; the dates come from the service's
 * scenario preview and the links from the map's own layout. Nothing is stored
 * (invariant I-13).
 */

/**
 * Lays the moved deliverables of a What-if out in waves. `affected` is the
 * preview's list (each with an `id` and an `after` date); `driver[id]` is the
 * moved deliverable it waits for (from the server's driving dependency). Wave 1
 * waits directly on the changed deliverable, wave 2 on wave 1, and so on; a
 * driver outside the moved set starts a chain. Each wave is sorted by its new
 * end date. Loops cannot hang it (depth guard).
 */
export function rippleWaves(affected, driver = {}) {
  const moved = new Set(affected.map((a) => a.id)),
    memo = {},
    wave = (id, depth = 0) => {
      if (memo[id]) return memo[id];
      const d = driver[id];
      return (memo[id] = !d || !moved.has(d) || depth > 50 ? 1 : wave(d, depth + 1) + 1);
    },
    waves = [];
  for (const a of affected) (waves[wave(a.id) - 1] ||= []).push(a);
  return waves.filter(Boolean).map((g) => g.slice().sort((x, y) => String(x.after).localeCompare(String(y.after))));
}

/**
 * Where go-live sits in the trace: after the last wave that holds work ending
 * by the launch date. Later waves (post-launch reviews) follow it. 0 means
 * straight after the change.
 */
export function goLiveIndex(waves, launchAfter) {
  return waves.reduce((at, g, i) => (g.some((c) => String(c.after) <= String(launchAfter)) ? i + 1 : at), 0);
}

/**
 * Who feels it if `focus` slips: breadth first over the map's forward links
 * ([from, to] pairs, the acyclic subset the layout uses). Returns each reached
 * team's handoff distance (focus = 0), the teams by distance, how many were
 * reached and the deepest distance.
 */
export function downstreamReach(forward, focus) {
  const reach = { [focus]: 0 },
    queue = [focus];
  while (queue.length) {
    const at = queue.shift();
    for (const [from, to] of forward)
      if (from === at && reach[to] === undefined) {
        reach[to] = reach[at] + 1;
        queue.push(to);
      }
  }
  const byStep = {};
  for (const [id, s] of Object.entries(reach)) if (s > 0) (byStep[s] ||= []).push(id);
  return { reach, byStep, count: Object.keys(reach).length - 1, deepest: Math.max(0, ...Object.values(reach)) };
}

/**
 * The account the sign-in Filter selects. `accounts` are the role's accounts
 * ({ id, name, title, teamName }), `needle` what was typed, `current` the
 * selected account. With text typed, a match on the team wins, then on the
 * name, then anything that matches (the title); with the box cleared, the
 * current account stays if it is listed. Null when nothing matches.
 */
export function pickAccount(accounts, needle, current) {
  const q = String(needle || "").trim().toLowerCase(),
    left = accounts.filter((p) => [p.name, p.title, p.teamName].join(" ").toLowerCase().includes(q));
  if (!left.length) return null;
  if (!q) return left.some((p) => p.id === current) ? current : left[0].id;
  return (
    left.find((p) => String(p.teamName || "").toLowerCase().includes(q)) ||
    left.find((p) => String(p.name).toLowerCase().includes(q)) ||
    left[0]
  ).id;
}
