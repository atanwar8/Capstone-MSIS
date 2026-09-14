import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Icon, Person } from "./App";
import * as M from "./model";
export default function Builder({ me, onCreate }: any) {
  const [draft, setDraft] = useState<any>({
      name: "",
      target: "2027-06-04",
      nodes: [],
      edges: [],
    }),
    [from, setFrom] = useState(null),
    [selected, setSelected] = useState("category");
  const canvas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (draft.nodes.some((n) => n.id === selected))
      setSelected(
        String(
          M.teams.find((t) => !draft.nodes.some((n) => n.id === t.id))?.id ||
            "",
        ),
      );
  }, [draft.nodes, selected]);
  function add(id, x?, y?) {
    if (draft.nodes.some((n) => n.id === id)) {
      toast.info("That team is already on the canvas");
      return;
    }
    setDraft((s) => ({
      ...s,
      nodes: [
        ...s.nodes,
        {
          id,
          x: x ?? 60 + (s.nodes.length % 3) * 255,
          y: y ?? 70 + Math.floor(s.nodes.length / 3) * 160,
        },
      ],
    }));
  }
  function connect(id) {
    if (!from) {
      setFrom(id);
      return;
    }
    if (from === id) {
      setFrom(null);
      return;
    }
    if (M.createsCycle(draft.edges, from, id)) {
      toast.error("This connection would create a circular dependency");
      return;
    }
    if (!draft.edges.some((e) => e[0] === from && e[1] === id))
      setDraft((s) => ({ ...s, edges: [...s.edges, [from, id]] }));
    setFrom(null);
  }
  function move(e, id) {
    if (e.target.closest("button")) return;
    const start = { x: e.clientX, y: e.clientY },
      n = draft.nodes.find((n) => n.id === id);
    e.currentTarget.setPointerCapture(e.pointerId);
    const node = e.currentTarget;
    const fn = (ev) =>
      setDraft((s) => ({
        ...s,
        nodes: s.nodes.map((x) =>
          x.id === id
            ? {
                ...x,
                x: Math.max(12, Math.min(770, n.x + ev.clientX - start.x)),
                y: Math.max(
                  12,
                  Math.min(
                    (canvas.current?.clientHeight || 620) - 127,
                    n.y + ev.clientY - start.y,
                  ),
                ),
              }
            : x,
        ),
      }));
    const stop = () => {
      node.removeEventListener("pointermove", fn);
      node.removeEventListener("pointerup", stop);
    };
    node.addEventListener("pointermove", fn);
    node.addEventListener("pointerup", stop);
  }
  function template() {
    setDraft({
      name: "Product launch",
      target: "2027-06-04",
      nodes: [
        { id: "category", x: 75, y: 75 },
        { id: "pricing", x: 365, y: 75 },
        { id: "inventory", x: 655, y: 75 },
        { id: "platform", x: 365, y: 275 },
      ],
      edges: [
        ["category", "pricing"],
        ["category", "inventory"],
        ["pricing", "platform"],
        ["inventory", "platform"],
      ],
    });
    setFrom(null);
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">CROSS-FUNCTIONAL PLANNING</div>
          <h1>Build something together.</h1>
          <p>
            Bring teams into one initiative, then connect the work between them.
          </p>
        </div>
        <Button variant="outline" onClick={template}>
          <Icon name="LayoutTemplate" />
          Use launch template
        </Button>
      </div>
      <Card className="builder-settings">
        <label>
          Project name
          <Input
            placeholder="e.g. Summer assortment launch"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          Launch target
          <Input
            type="date"
            value={draft.target}
            onChange={(e) => setDraft({ ...draft, target: e.target.value })}
          />
        </label>
        <Button
          onClick={() => {
            try {
              onCreate(M.createProject(draft, me));
            } catch (e) {
              toast.error(e.message);
            }
          }}
        >
          <Icon name="Plus" />
          Create project
        </Button>
      </Card>
      <div className="builder-toolbar">
        <span>
          <Icon name="MousePointer2" size={16} />
          {from
            ? `Choose the team that depends on ${M.team(from).name}`
            : "Drag teams from the sidebar, or add one below."}
        </span>
        <div>
          <select
            aria-label="Team to add"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {M.teams
              .filter((t) => !draft.nodes.some((n) => n.id === t.id))
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            disabled={!selected}
            onClick={() => add(selected)}
          >
            Add team
          </Button>
        </div>
      </div>
      <div className="builder-canvas-scroll">
        <div
          className="builder-canvas"
          ref={canvas}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("team");
            if (!M.team(id)) return;
            const r = canvas.current.getBoundingClientRect();
            add(
              id,
              Math.max(10, Math.min(770, e.clientX - r.left - 105)),
              Math.max(10, e.clientY - r.top - 35),
            );
          }}
        >
          <svg className="connections" width="100%" height="100%">
            <defs>
              <marker
                id="arrow"
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto"
              >
                <path d="M0,0 L7,3.5 L0,7" fill="none" stroke="#777" />
              </marker>
            </defs>
            {draft.edges.map(([a, b]) => {
              const x = draft.nodes.find((n) => n.id === a),
                y = draft.nodes.find((n) => n.id === b);
              return (
                <g key={a + b}>
                  <path
                    d={`M${x.x + 105},${x.y + 115} C${x.x + 105},${x.y + 190} ${y.x + 105},${y.y - 65} ${y.x + 105},${y.y}`}
                    stroke="#777"
                    strokeWidth="1.5"
                    fill="none"
                    markerEnd="url(#arrow)"
                  />
                </g>
              );
            })}
          </svg>
          {!draft.nodes.length && (
            <div className="canvas-empty">
              <div className="canvas-empty-icon">
                <Icon name="Workflow" size={32} />
              </div>
              <h2>Great launches start with the right teams.</h2>
              <p>
                Drag a team here to start your project.
                <br />
                Connect their responsibilities. Make the handoffs clear.
              </p>
              <Button variant="outline" onClick={template}>
                Start with a launch template
                <Icon name="ArrowUpRight" />
              </Button>
            </div>
          )}
          {draft.nodes.map((n) => {
            const t = M.team(n.id);
            return (
              <Card
                className={
                  "builder-node " + (from === n.id ? "connecting" : "")
                }
                key={n.id}
                style={{ left: n.x, top: n.y }}
                onPointerDown={(e) => move(e, n.id)}
              >
                <div>
                  <Icon name={t.icon} />
                  <strong>{t.name}</strong>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove ${t.name}`}
                    onClick={() => {
                      setDraft((s) => ({
                        ...s,
                        nodes: s.nodes.filter((x) => x.id !== n.id),
                        edges: s.edges.filter((e) => !e.includes(n.id)),
                      }));
                      if (from === n.id) setFrom(null);
                    }}
                  >
                    <Icon name="X" size={13} />
                  </Button>
                </div>
                <small>{t.manager}</small>
                <button
                  className="connect-button"
                  onClick={() => connect(n.id)}
                >
                  <Icon name="GitBranch" size={13} />
                  {from === n.id
                    ? "Select downstream team"
                    : from
                      ? "Connect to this team"
                      : "Connect handoff"}
                </button>
              </Card>
            );
          })}
        </div>
      </div>
      <div className="builder-bottom">
        <span>
          {draft.nodes.length} teams · {draft.edges.length} handoffs
        </span>
        <span>
          <Icon name="ShieldCheck" size={15} />
          Q&A, Security, and Release gates are included on creation.
        </span>
      </div>
      {!!draft.edges.length && (
        <div className="edge-list">
          {draft.edges.map(([a, b]) => (
            <Badge variant="secondary" key={a + b}>
              {M.team(a).name}
              <Icon name="ArrowRight" size={12} />
              {M.team(b).name}
              <button
                aria-label={`Remove connection ${M.team(a).name} to ${M.team(b).name}`}
                onClick={() =>
                  setDraft((s) => ({
                    ...s,
                    edges: s.edges.filter((e) => e[0] !== a || e[1] !== b),
                  }))
                }
              >
                <Icon name="X" size={13} />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </>
  );
}
