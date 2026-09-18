/*
 * TeamMap.tsx — the team map on the Dependencies tab (wireframe proposal P9;
 * built 17 Sep 2026).
 *
 * WHY: the sponsors praised the "orb with arrows" picture of who depends on
 * whom, and P3 asked for one view that shows the shape of the launch. The
 * grouped table (h12) answers "who waits on whom, and is it late?" but never
 * shows the shape: which teams are the hubs, and how deep the chain runs.
 *
 * HOW: the layered flow Aneesh picked in design-lab round 3 (F06 A), which is
 * the layout the project builder already uses, so the two pictures of the
 * same launch agree. Teams sit in rows by handoff depth, computed from the
 * acyclic subset of the cross-team links (the builder's own rule); the arrow
 * weight is the number of dependencies between the pair; a dashed amber edge
 * is a handoff whose contract changed without the receiver re-agreeing. The
 * node border carries the team's computed health, the same roll-up the
 * sidebar dot uses. Clicking a node hands the team back to the Dependencies
 * table, which filters to it — the map is a way in, not a working surface
 * (17 Sep evaluation, screen 6). Everything is computed at render (I-13).
 */
import React, { useMemo } from "react";
import * as M from "./model";

export function TeamMap({ p, onTeam }: any) {
  const view = useMemo(() => {
    const ct = (window as any).RippleLogic.connectTeams(p.data, p.teamIds),
      pairs: Record<string, any> = {};
    for (const e of ct.betweenDeps) {
      const k = e.from_team + ">" + e.to_team;
      pairs[k] = pairs[k] || { from: e.from_team, to: e.to_team, n: 0, unagreed: false };
      pairs[k].n++;
      if (e.handoffs?.some((h) => h.unagreed)) pairs[k].unagreed = true;
    }
    const links = Object.values(pairs) as any[],
      ids = p.teamIds.filter((id) => M.team(id));
    // Depth from the acyclic subset, heaviest links first, so the rows read
    // as the order the work actually flows in.
    const acyclic: any[] = [];
    for (const l of [...links].sort((a, b) => b.n - a.n))
      if (!M.createsCycle(acyclic, l.from, l.to)) acyclic.push([l.from, l.to]);
    const depth = Object.fromEntries(ids.map((id) => [id, 0]));
    for (let i = 0; i < ids.length; i++)
      for (const [a, b] of acyclic) depth[b] = Math.max(depth[b], depth[a] + 1);
    const last = Math.max(0, ...(Object.values(depth) as number[])),
      rows = Array.from({ length: last + 1 }, (_, d) => ids.filter((id) => depth[id] === d)),
      W = 900,
      pos: Record<string, [number, number]> = {};
    rows.forEach((row, d) =>
      row.forEach((id, i) => {
        pos[id] = [((i + 1) / (row.length + 1)) * W, 34 + d * 74];
      }),
    );
    const degree: Record<string, number> = {};
    for (const l of links) {
      degree[l.from] = (degree[l.from] || 0) + l.n;
      degree[l.to] = (degree[l.to] || 0) + l.n;
    }
    return {
      links,
      ids,
      pos,
      W,
      H: 74 * (last + 1) + 24,
      hubs: [...ids].sort((a, b) => (degree[b] || 0) - (degree[a] || 0)).slice(0, 2),
      health: Object.fromEntries(ids.map((id) => [id, M.teamHealth(id, p.data)])),
      degree,
    };
  }, [p.data, p.teamIds]);
  const nw = (id) => Math.max(76, String(M.team(id)?.name || "").length * 6.2 + 18);
  return (
    <>
      <div className="team-map">
        <svg viewBox={`0 0 ${view.W} ${view.H}`} role="img" aria-label="Teams by handoff depth">
          <defs>
            <marker
              id="map-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M1,1 L7,4 L1,7" fill="none" stroke="#8f8f8f" strokeWidth="1.2" />
            </marker>
          </defs>
          {view.links.map((l) => {
            const [x1, y1] = view.pos[l.from] || [],
              [x2, y2] = view.pos[l.to] || [];
            if (x1 == null || x2 == null) return null;
            const down = y2 > y1;
            return (
              <path
                key={l.from + l.to}
                className={"map-edge" + (l.unagreed ? " unagreed" : "")}
                d={`M${x1},${y1 + (down ? 13 : -13)} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2 + (down ? -13 : 13)}`}
                strokeWidth={Math.min(4, 0.8 + l.n)}
                markerEnd="url(#map-arrow)"
              >
                <title>
                  {M.team(l.from)?.name} → {M.team(l.to)?.name} · {l.n} dependenc
                  {l.n === 1 ? "y" : "ies"}
                  {l.unagreed ? " · contract not re-agreed" : ""}
                </title>
              </path>
            );
          })}
          {view.ids.map((id) => {
            const [x, y] = view.pos[id] || [];
            if (x == null) return null;
            const w = nw(id);
            return (
              <g
                key={id}
                className="map-node"
                transform={`translate(${x - w / 2},${y - 13})`}
                onClick={() => onTeam(id)}
                role="button"
                tabIndex={0}
                aria-label={`${M.team(id)?.name}, ${view.degree[id] || 0} cross-team dependencies. Filter the table to this team.`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onTeam(id);
                  }
                }}
              >
                <rect
                  width={w}
                  height="26"
                  rx="7"
                  className={
                    "map-box " + (view.hubs.includes(id) ? "hub " : "") + view.health[id]
                  }
                />
                <text x={w / 2} y="17" textAnchor="middle">
                  {M.team(id)?.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="map-legend">
        <span>Rows: how deep a team sits in the handoff chain</span>
        <span>
          <i className="thick" />
          more dependencies
        </span>
        <span>
          <i className="unagreed" />
          contract not re-agreed
        </span>
        <span>Node border: computed team health · click a team to filter the table</span>
      </div>
    </>
  );
}
