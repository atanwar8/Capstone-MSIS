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
 *
 * 16 Oct 2026 (product owner: "this map should actually be movable … the
 * arrows also move around it"): rebuilt on React Flow (@xyflow/react, pinned
 * 12.11.6). The layered layout above is now only the starting arrangement.
 * The canvas pans by dragging the background, zooms with a pinch, ⌘/Ctrl +
 * scroll or the + / − buttons, and Fit brings every team back into view; a
 * minimap shows where you are. Teams can be dragged and their arrows follow.
 * A moved layout is a per-browser convenience (localStorage, one key per
 * project); "Reset layout" returns to the computed arrangement. Plain scroll
 * still scrolls the page, so the map never traps it. A click on a team (not
 * a drag) still filters the table to that team.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  ControlButton,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { RotateCcw } from "lucide-react";
import { teamOwns } from "./deps";
import * as M from "./model";
import { useTheme } from "./theme";
import { TeamIcon } from "./App";
import { downstreamReach } from "./ripple.js";

const HEALTH_COLOUR: Record<string, string> = { blocked: "#fa4758", at_risk: "#efa520", done: "#c9c9c9", on_plan: "#737373" };
const storeKey = (projectId: string) => `ripple.map.v1.${projectId}`;
function readLayout(projectId: string): Record<string, { x: number; y: number }> {
  try {
    return JSON.parse(localStorage.getItem(storeKey(projectId)) || "{}") || {};
  } catch {
    return {};
  }
}
function writeLayout(projectId: string, layout: Record<string, { x: number; y: number }> | null) {
  try {
    if (layout) localStorage.setItem(storeKey(projectId), JSON.stringify(layout));
    else localStorage.removeItem(storeKey(projectId));
  } catch {
    /* private windows can refuse storage; the layout then lasts until reload */
  }
}

type TeamData = { id: string; name: string; health: string; hub: boolean; links: number; owns: string };
// One team on the canvas: its health colours the border and the dot (the
// sidebar's roll-up, M.teamHealth); a hub (most cross-team links) is bolder.
function TeamNode({ data }: NodeProps<Node<TeamData>>) {
  return (
    // 20 Nov 2026 (Aryan: "C-15 is handled by these people"): hovering a team lists
    // what it is responsible for and who works on each (deps.ts teamOwns).
    <div className={"flow-team " + data.health + (data.hub ? " hub" : "")} title={data.owns}>
      <Handle type="target" position={Position.Top} className="flow-handle" isConnectable={false} />
      <TeamIcon id={data.id} size={13} />
      <span>{data.name}</span>
      <i style={{ background: HEALTH_COLOUR[data.health] || HEALTH_COLOUR.on_plan }} />
      <small>{data.links}</small>
      <Handle type="source" position={Position.Bottom} className="flow-handle" isConnectable={false} />
    </div>
  );
}
const nodeTypes = { team: TeamNode };

export function TeamMap(props: any) {
  return (
    <ReactFlowProvider>
      <TeamFlow {...props} />
    </ReactFlowProvider>
  );
}

function TeamFlow({ p, onTeam }: any) {
  const theme = useTheme(),
    { fitView } = useReactFlow();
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
      // h82: the forward links (the acyclic subset the rows are built from).
      forward: acyclic as [string, string][],
    };
  }, [p.data, p.teamIds]);
  // The computed arrangement: the layered rows above, spread for a canvas.
  const computed = useMemo(
    () =>
      Object.fromEntries(
        view.ids.map((id) => {
          const [x, y] = view.pos[id] || [0, 0];
          return [id, { x: x * 1.35 - 70, y: y * 1.55 }];
        }),
      ),
    [view],
  );
  const build = useCallback(
    (layout: Record<string, { x: number; y: number }>) =>
      view.ids.map(
        (id): Node<TeamData> => ({
          id,
          type: "team",
          position: layout[id] || computed[id],
          data: {
            id,
            name: String(M.team(id)?.name || id),
            health: view.health[id] || "on_plan",
            hub: view.hubs.includes(id),
            links: view.degree[id] || 0,
            owns: (() => {
              const list = teamOwns(p, id);
              return list.length
                ? `${M.team(id)?.name} is responsible for:\n` +
                    list.map((o) => `${o.code} ${o.name}${o.people.length ? ` (${o.people.join(", ")})` : ""}`).join("\n")
                : "";
            })(),
          },
          ariaLabel: `${M.team(id)?.name}, ${view.degree[id] || 0} cross-team dependencies. Click to filter the table to this team; drag to move.`,
        }),
      ),
    [view, computed],
  );
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<TeamData>>(build(readLayout(p.id)));
  const [moved, setMoved] = useState(() => Object.keys(readLayout(p.id)).length > 0);
  useEffect(() => {
    setNodes(build(readLayout(p.id)));
    setMoved(Object.keys(readLayout(p.id)).length > 0);
  }, [p.id, build, setNodes]);
  const edges = useMemo(
    () =>
      view.links.map(
        (l): Edge => ({
          id: l.from + ">" + l.to,
          source: l.from,
          target: l.to,
          type: "default",
          className: "flow-edge" + (l.unagreed ? " unagreed" : ""),
          style: { strokeWidth: Math.min(4, 0.8 + l.n) },
          markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: l.unagreed ? "#efa520" : "var(--muted-foreground)" },
          ariaLabel: `${M.team(l.from)?.name} to ${M.team(l.to)?.name}: ${l.n} dependenc${l.n === 1 ? "y" : "ies"}${l.unagreed ? ", contract not re-agreed" : ""}`,
        }),
      ),
    [view],
  );
  /*
   * h82 (A/B round 13, 19 Nov 2026): the ripple on the map.
   *
   * WHY: the map shows who hands work to whom, but the question a program
   * manager brings to it is "if this team slips, who feels it?" (P1, 03_… §1;
   * the product owner on 19 Nov: "if something changes … how does everything
   * move?"). Answering it meant following arrows by eye across the canvas.
   *
   * HOW: pointing at a team (or tabbing to it) walks the map's forward links
   * downstream, breadth first, so every team it reaches gets its handoff
   * distance (1 = receives directly from it). Forward means the acyclic subset
   * the rows are laid out from: the full set has post-launch links back to the
   * first teams (review input to Product Category), and following them would
   * say every team feels every slip. Those teams and the arrows
   * between them stay lit and the arrows run (React Flow's animated edges;
   * they stand still under reduced motion); everything else dims. A caption says it in
   * words. The links are the ones drawn (RippleLogic.connectTeams); nothing
   * new is computed about the project, and nothing is stored (I-13).
   */
  const [focus, setFocus] = useState<string | null>(null);
  const ripple = useMemo(() => (focus ? downstreamReach(view.forward, focus) : null), [focus, view.forward]);
  const shownNodes = useMemo(
    () =>
      ripple
        ? nodes.map((n) => ({
            ...n,
            className: n.id === focus ? "ripple-source" : ripple.reach[n.id] !== undefined ? "ripple-hit" : "ripple-dim",
          }))
        : nodes,
    [nodes, ripple, focus],
  );
  const shownEdges = useMemo(
    () =>
      ripple
        ? edges.map((e) => {
            const a = ripple.reach[e.source],
              b = ripple.reach[e.target],
              on =
                a !== undefined &&
                b !== undefined &&
                b > a &&
                view.forward.some(([f, t]) => f === e.source && t === e.target);
            return { ...e, animated: on, className: e.className + (on ? " ripple-on" : " ripple-dim") };
          })
        : edges,
    [edges, ripple, view.forward],
  );
  // A drag must not count as a click (which filters the table).
  const dragged = useRef(false);
  const resetLayout = () => {
    writeLayout(p.id, null);
    setNodes(build({}));
    setMoved(false);
    requestAnimationFrame(() => fitView({ padding: 0.15, duration: 300 }));
  };
  return (
    <>
      <div
        className="team-flow"
        // h82: keyboard users get the same ripple as the pointer when a team has focus.
        onFocusCapture={(e) => {
          const id = (e.target as HTMLElement).closest?.(".react-flow__node")?.getAttribute("data-id");
          if (id) setFocus(id);
        }}
        // Only a team losing focus clears it (not the zoom buttons or minimap).
        onBlurCapture={(e) => {
          if ((e.target as HTMLElement).closest?.(".react-flow__node")) setFocus(null);
        }}
      >
        <ReactFlow
          nodes={shownNodes}
          edges={shownEdges}
          onNodeMouseEnter={(_, node) => setFocus(node.id)}
          onNodeMouseLeave={() => setFocus(null)}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          colorMode={theme}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.3}
          maxZoom={2.5}
          zoomOnScroll={false}
          zoomOnPinch
          panOnDrag
          nodesConnectable={false}
          elementsSelectable
          proOptions={{ hideAttribution: true }}
          onNodeDragStart={() => {
            dragged.current = true;
          }}
          onNodeDragStop={(_, node) => {
            const layout = { ...readLayout(p.id), [node.id]: node.position };
            writeLayout(p.id, layout);
            setMoved(true);
            setTimeout(() => (dragged.current = false), 0);
          }}
          onNodeClick={(_, node) => {
            if (!dragged.current) onTeam(node.id);
          }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} className="flow-bg" />
          <Controls showInteractive={false} position="bottom-left" className="flow-controls">
            <ControlButton onClick={resetLayout} title="Reset layout" aria-label="Reset layout" disabled={!moved}>
              <RotateCcw size={14} />
            </ControlButton>
          </Controls>
          <MiniMap
            pannable
            zoomable
            className="flow-minimap"
            nodeColor={(n: any) => HEALTH_COLOUR[n.data?.health] || HEALTH_COLOUR.on_plan}
            nodeBorderRadius={6}
            ariaLabel="Map overview"
          />
          <Panel position="top-right" className="flow-hint">
            Drag to move · pinch or ⌘ + scroll to zoom · drag a team to rearrange
          </Panel>
          {/* h82: the ripple in words while a team is pointed at or focused. */}
          <Panel position="top-left" className="flow-ripple" aria-live="polite">
            {ripple ? (
              ripple.count ? (
                <>
                  <strong>If {M.team(focus)?.name} slips,</strong>{" "}
                  {ripple.count} team{ripple.count === 1 ? "" : "s"} feel{ripple.count === 1 ? "s" : ""} it
                  {ripple.deepest > 1 ? `, up to ${ripple.deepest} handoffs away` : ""}:
                  {Object.entries(ripple.byStep as Record<string, string[]>).map(([step, ids]) => (
                    <span key={step} className="flow-ripple-step">
                      <b>{step}</b>
                      {ids.map((id) => M.team(id)?.name).join(", ")}
                    </span>
                  ))}
                </>
              ) : (
                <>
                  <strong>{M.team(focus)?.name}</strong> hands no work to another team on this project.
                </>
              )
            ) : (
              <>Point at a team to see who feels it if it slips</>
            )}
          </Panel>
        </ReactFlow>
      </div>
      <div className="map-legend">
        <span>Start: rows by how deep a team sits in the handoff chain</span>
        <span>
          <i className="thick" />
          more dependencies
        </span>
        <span>
          <i className="unagreed" />
          contract not re-agreed
        </span>
        <span>Dot: computed team health · number: cross-team links · click a team to filter the table</span>
      </div>
    </>
  );
}
