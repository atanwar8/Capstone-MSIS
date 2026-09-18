import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Icon, Person, Status, Head } from "./App";
import * as M from "./model";
export function TeamPanel({
  id,
  onClose,
  state,
  me,
  p,
  update,
  openCommit,
}: any) {
  const t = M.team(id),
    [allocation, setAllocation] = useState(0);
  useEffect(
    () => setAllocation(state.allocations[p.id + ":" + id] || 0),
    [id, p.id, state.allocations],
  );
  if (!t) return null;
  const cap = M.capacity(id, state),
    items = p.data.commitments.filter((c) => c.owner_team_id === id);
  /*
   * h33 (A/B round 2; structural item S-5, approved by Aneesh 16 Sep 2026):
   * what this team waits on and what it owes. RippleLogic.connectTeams splits
   * every dependency in the project into edges inside the selected team set and
   * "boundary" edges with exactly one end in it; the boundary edges are the
   * team's cross-team obligations. direction "waiting_on" = the successor is
   * ours and the predecessor belongs to another team; "owes_to" = the
   * predecessor is ours and another team's deliverable waits on it. Nothing is
   * stored (invariant I-13): the list is recomputed from the bundle's
   * dependencies, handoffs and commitment states on every render.
   */
  const byId = Object.fromEntries(p.data.commitments.map((c) => [c.id, c])),
    boundary = (window as any).RippleLogic.connectTeams(p.data, [id])
      .boundaryDeps as any[],
    waits = boundary.filter((e) => e.direction === "waiting_on" && byId[e.from]),
    owes = boundary.filter((e) => e.direction === "owes_to" && byId[e.to]);
  return (
    <Sheet open={!!id} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="detail-sheet team-sheet">
        <SheetHeader>
          <div className="sheet-eyebrow">
            <Icon name={t.icon} />
            <span>TEAM DIRECTORY</span>
          </div>
          <SheetTitle>{t.name}</SheetTitle>
          <SheetDescription>{t.purpose}</SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          <div className="team-facts">
            <div>
              <span>People & units</span>
              <strong>{t.members.length}</strong>
            </div>
            <div>
              <span>Weekly capacity</span>
              <strong>{cap.available}h</strong>
            </div>
            <div>
              <span>Allocation</span>
              <strong>{cap.load}%</strong>
            </div>
          </div>
          <Head
            title="Team structure"
            subtitle="Leadership and direct reports"
          />
          <OrgChart key={t.id} t={t} />
          {/*
            h33 (A/B round 2, S-5): "Owes and is owed" sits after the org chart,
            which stays first (round-1 pick on h05: "likes to see the team
            first"). "Waits on" rows name the other team's deliverable and carry
            that deliverable's computed status, so the manager can see whether
            what the team needs has slipped; "Owes" rows name this team's own
            deliverable and the team waiting on it, with our status. A handoff
            whose contract changed without re-agreement shows "Review required",
            as the Dependencies tab does. Each row opens the deliverable it names.
            This is P2's core question, "what do I owe, what am I owed"
            (03_decision_rights_and_information_flows.md §1), answered inside the
            sheet the persona already opens instead of the 41-row Dependencies
            table. The same information is already visible to every persona on
            the Dependencies tab, so no new visibility is granted (Q5 unchanged).
          */}
          <Head
            title="Owes and is owed"
            subtitle={`Waits on ${waits.length} · owes ${owes.length} · ${p.name}`}
          />
          {!waits.length && !owes.length && (
            <div className="empty-inline">
              No cross-team dependencies for this team.
            </div>
          )}
          {waits.map((e) => {
            const theirs = byId[e.from],
              ours = byId[e.to];
            return (
              <button
                key={e.id}
                className="panel-deliverable owes-row"
                onClick={() => openCommit(theirs.id)}
              >
                <Icon name="ArrowDownRight" size={15} />
                <span>
                  <strong>{theirs.name}</strong>
                  <small>
                    Waits on {M.team(e.outside_team)?.name} · for {ours.name}
                    {e.schedule_bearing === false ? " · informational" : ""}
                  </small>
                </span>
                {e.handoffs?.some((h) => h.unagreed) && (
                  <span className="amber">Review required</span>
                )}
                <Status value={M.status(theirs, p.data).level} />
                <Icon name="ChevronRight" size={15} />
              </button>
            );
          })}
          {owes.map((e) => {
            const ours = byId[e.from],
              theirs = byId[e.to];
            return (
              <button
                key={e.id}
                className="panel-deliverable owes-row"
                onClick={() => openCommit(ours.id)}
              >
                <Icon name="ArrowUpRight" size={15} />
                <span>
                  <strong>{ours.name}</strong>
                  <small>
                    Owes {M.team(e.outside_team)?.name} · for {theirs.name}
                    {e.schedule_bearing === false ? " · informational" : ""}
                  </small>
                </span>
                {e.handoffs?.some((h) => h.unagreed) && (
                  <span className="amber">Review required</span>
                )}
                <Status value={M.status(ours, p.data).level} />
                <Icon name="ChevronRight" size={15} />
              </button>
            );
          })}
          <Head
            title="Current projects"
            subtitle="Shared work across the workspace"
          />
          {state.projects
            .filter((pr) => pr.teamIds.includes(id))
            .map((pr) => (
              <Card className="team-project" key={pr.id}>
                <div>
                  <Icon name="Layers" />
                  <strong>{pr.name}</strong>
                  <Status value={M.teamHealth(id, pr.data)} />
                </div>
                <p>
                  {
                    pr.data.commitments.filter((c) => c.owner_team_id === id)
                      .length
                  }{" "}
                  deliverables · Target {M.fmt(pr.target)}
                </p>
              </Card>
            ))}
          <Head
            title="Capacity & allocation"
            subtitle="Additional weekly hours reserved for this initiative"
          />
          <Card className="allocation-card">
            <div className="progress-label">
              <span>Available capacity</span>
              <strong>{cap.free}h / week</strong>
            </div>
            <Progress value={Math.min(100, cap.load)} />
            <p>
              {Number(cap.assigned.toFixed(1))}h allocated across current work
            </p>
            {me.role === "P2" && me.name === t.manager ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const old = state.allocations[p.id + ":" + id] || 0;
                  if (allocation < 0 || allocation > cap.free + old) {
                    toast.error(
                      `Choose between 0 and ${cap.free + old} hours.`,
                    );
                    return;
                  }
                  update(
                    (s) =>
                      (s.allocations[p.id + ":" + id] = Number(allocation)),
                    `${t.name} allocation updated`,
                  );
                }}
              >
                <label htmlFor="allocation">Additional hours / week</label>
                <div className="inline-form">
                  <Input
                    id="allocation"
                    type="number"
                    min="0"
                    max={cap.free + (state.allocations[p.id + ":" + id] || 0)}
                    value={allocation}
                    onChange={(e) => setAllocation(Number(e.target.value))}
                  />
                  <Button type="submit">Save allocation</Button>
                </div>
              </form>
            ) : (
              <div className="permission-note">
                <Icon name="LockKeyhole" size={15} />
                Switch to {t.manager} to update this team’s allocation.
              </div>
            )}
          </Card>
          <Head title="Team deliverables" subtitle={p.name} />
          {items.map((c) => (
            <button
              key={c.id}
              className="panel-deliverable"
              onClick={() => openCommit(c.id)}
            >
              <span>
                <strong>{c.name}</strong>
                <small>
                  {M.fmt(c.latest_update?.forecast || c.planned_end)} ·{" "}
                  {M.pct(c)}% complete
                </small>
              </span>
              <Status value={M.status(c, p.data).level} />
              <Icon name="ChevronRight" size={15} />
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
export function ZoomControls({ zoom, setZoom, onFit }: any) {
  const step = (d) =>
    setZoom((z) => Math.min(1.5, Math.max(0.4, Math.round((z + d) * 10) / 10)));
  return (
    <div className="zoom-controls" role="group" aria-label="Zoom">
      <button type="button" onClick={onFit}>
        Fit to screen
      </button>
      <button type="button" aria-label="Zoom out" onClick={() => step(-0.1)}>
        <Icon name="Minus" size={15} />
      </button>
      <output aria-live="polite">{Math.round(zoom * 100)}%</output>
      <button type="button" aria-label="Zoom in" onClick={() => step(0.1)}>
        <Icon name="Plus" size={15} />
      </button>
    </div>
  );
}
// Skill, availability and free hours for one org-chart node (P16).
function OrgProps({ r }: any) {
  const skill = r.skills?.[0],
    away = r.availability?.find((a) => a.to >= M.SNAPSHOT),
    day = M.resourceDay(r, M.SNAPSHOT),
    free = Math.max(0, Math.round((day.capacity - day.hours) * 5));
  const v16 = M.labVariant("p16"),
    awayWord = away
      ? `${M.availabilityWord(away)} · ${M.fmt(away.from)}–${M.fmt(away.to)}`
      : null;
  if (v16 === "b")
    return (
      <div className="org-pills">
        {skill && (
          <>
            <span className="chip">
              <i className="violet" />
              {skill.skill}
            </span>
            <span className="chip">{M.stateWord(skill.level)}</span>
          </>
        )}
        {awayWord && (
          <span className="chip amber">
            <i />
            {awayWord}
          </span>
        )}
        <span className="chip">
          <i className={free ? "green" : ""} />
          {free}h free
        </span>
      </div>
    );
  if (v16 === "c")
    return (
      <div className="org-lines">
        <span className={awayWord ? "amber" : ""}>{awayWord || "Full week available"}</span>
        <span>
          {free}h free · {skill ? `${M.stateWord(skill.level)} in ${skill.skill}` : "Shared service"}
        </span>
      </div>
    );
  return (
    <div className="org-props">
      <div>
        <span>Skill</span>
        <span>
          {skill ? `${skill.skill} · ${M.stateWord(skill.level)}` : "Shared service"}
        </span>
      </div>
      <div>
        <span>Availability</span>
        <span className={away ? "amber" : ""}>
          {away
            ? `${M.availabilityWord(away)} · ${M.fmt(away.from)}–${M.fmt(away.to)}`
            : "Full week"}
        </span>
      </div>
      <div>
        <span>Free</span>
        <span>{free}h this week</span>
      </div>
    </div>
  );
}
function OrgChart({ t }: any) {
  const [zoom, setZoom] = useState(1),
    [query, setQuery] = useState(""),
    scroll = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase(),
    matches = (...text) => !q || text.join(" ").toLowerCase().includes(q),
    width = Math.max(560, t.members.length * 150 + 40),
    found =
      t.members.filter((r) => matches(r.name, r.title, r.skills?.[0]?.skill))
        .length + (matches(t.manager, t.title) ? 1 : 0);
  return (
    <div className="org-chart">
      <div className="org-chart-head">
        <div>
          <strong>ORG CHART</strong>
          <span>
            {q
              ? `${found} of ${t.members.length + 1} people match`
              : `1 manager · ${t.members.length} direct reports`}
          </span>
        </div>
        <div className="org-search">
          <Icon name="Search" size={15} />
          <input
            type="search"
            placeholder="Search people…"
            aria-label={`Search people in ${t.name}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div className="org-canvas">
        <div className="org-scroll" ref={scroll}>
          <div className="org-tree" style={{ minWidth: width, zoom }}>
            <div
              className={
                "org-root" + (matches(t.manager, t.title) ? "" : " dim")
              }
            >
              <Person name={t.manager} title={t.title} />
              <div className="org-root-foot">
                <span>{t.members.length} direct reports</span>
                <Badge variant="secondary">Team manager</Badge>
              </div>
            </div>
            <div
              className="org-reports"
              style={{
                gridTemplateColumns: `repeat(${t.members.length},minmax(0,1fr))`,
              }}
            >
              {t.members.map((r) => (
                <div className="org-branch" key={r.id}>
                  <div
                    className={
                      "org-node" +
                      (matches(r.name, r.title, r.skills?.[0]?.skill)
                        ? ""
                        : " dim")
                    }
                  >
                    <Person name={r.name} title={r.title} />
                    {/*
                      P16 (wireframe build, 17 Sep 2026): three property rows
                      under each direct report, in the Linear side-panel
                      construction Aneesh picked in design-lab round 1 (F02 C):
                      Skill · level (resource_skills, EXPERT … AWARE), Availability
                      (the next availability record on or after the snapshot,
                      amber when it exists) and Free hours this week (capacity
                      minus assigned hours at the snapshot, M.resourceDay). A
                      team manager opens a person card to ask "can I move this
                      person?" (03_… §2; sponsors 11 Sep): availability answers
                      it first, then skill, then load. Hidden under 800 px where
                      the org chart is already cramped.
                    */}
                    <OrgProps r={r} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <ZoomControls
          zoom={zoom}
          setZoom={setZoom}
          onFit={() =>
            setZoom(
              Math.min(
                1,
                Math.max(0.4, ((scroll.current?.clientWidth || width) - 2) / width),
              ),
            )
          }
        />
      </div>
    </div>
  );
}
// h19 (A/B round 5): display labels for the commitment lifecycle states. The
// stored values stay the bundle's enums (PROPOSED … CANCELLED, 07_… lifecycle);
// only what the owner reads in the Delivery state control changes, from
// "IN PROGRESS" to "In progress", matching every other status word in the
// product (Nielsen #4). Extends the label dictionary review R-12 asks for on
// handoff states; those are untouched here.
const STATE_LABELS = {
  PROPOSED: "Proposed",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In progress",
  DELIVERED: "Delivered",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};
export function CommitmentPanel({ id, onClose, p, me, update }: any) {
  const c = p.data.commitments.find((c) => c.id === id),
    [form, setForm] = useState<any>({});
  useEffect(() => {
    if (c)
      setForm({
        ...c.latest_update,
        state: c.state,
        criteria: M.clone(c.acceptance_criteria || []),
      });
  }, [id]);
  if (!c) return null;
  const can = M.editable(c, me),
    health = M.status(c, p.data);
  function save(e) {
    e.preventDefault();
    if (
      Number(form.done) > Number(form.total) ||
      Number(form.done) < 0 ||
      !form.forecast
    ) {
      toast.error("Enter a valid forecast and progress within the total.");
      return;
    }
    if (
      ["DELIVERED", "CLOSED"].includes(form.state) &&
      (Number(form.done) < Number(form.total) ||
        form.criteria.some((x) => x.state !== "MET"))
    ) {
      toast.error(
        "Complete the work and satisfy its acceptance criteria before closing.",
      );
      return;
    }
    update((s) => {
      const item = s.projects
        .find((x) => x.id === p.id)
        .data.commitments.find((x) => x.id === id);
      item.state = form.state;
      item.latest_update = {
        ...item.latest_update,
        done: Number(form.done),
        total: Number(form.total),
        forecast: form.forecast,
        narrative: form.narrative,
        reason: form.reason || "ON_PLAN",
        as_of: p.data.meta.snapshot_at,
      };
      item.acceptance_criteria = form.criteria;
    }, "Deliverable update saved");
    onClose();
  }
  return (
    <Sheet open={!!id} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="detail-sheet">
        <SheetHeader>
          <div className="sheet-eyebrow">
            <span>{c.label} / DELIVERABLE</span>
            <Status value={health.level} />
          </div>
          <SheetTitle>{c.name}</SheetTitle>
          <SheetDescription>{c.outcome}</SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          <Person
            name={M.team(c.owner_team_id)?.manager}
            title={M.team(c.owner_team_id)?.name}
          />
          <div className="team-facts">
            <div>
              <span>Planned start</span>
              <strong>{M.fmt(c.planned_start)}</strong>
            </div>
            <div>
              <span>Planned finish</span>
              <strong>{M.fmt(c.planned_end)}</strong>
            </div>
            <div>
              <span>Progress</span>
              <strong>{M.pct(c)}%</strong>
            </div>
          </div>
          <div className="signal-note">
            <Icon name="Info" size={17} />
            <p>{health.reason}</p>
          </div>
          <form onSubmit={save}>
            <Head
              title="Progress update"
              subtitle="The owning team’s latest delivery forecast"
            />
            <fieldset disabled={!can}>
              <div className="form-grid">
                <label>
                  Completed units
                  <Input
                    type="number"
                    min="0"
                    max={form.total}
                    value={form.done ?? 0}
                    onChange={(e) => setForm({ ...form, done: e.target.value })}
                  />
                </label>
                <label>
                  Total units
                  <Input
                    type="number"
                    min="1"
                    value={form.total ?? 1}
                    onChange={(e) =>
                      setForm({ ...form, total: e.target.value })
                    }
                  />
                </label>
                <label>
                  Forecast date
                  <Input
                    type="date"
                    value={form.forecast || ""}
                    onChange={(e) =>
                      setForm({ ...form, forecast: e.target.value })
                    }
                  />
                </label>
                <label>
                  Delivery state
                  <Select
                    value={form.state || c.state}
                    onValueChange={(state) => setForm({ ...form, state })}
                    disabled={!can}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        "PROPOSED",
                        "ACCEPTED",
                        "IN_PROGRESS",
                        "DELIVERED",
                        "CLOSED",
                        "CANCELLED",
                      ].map((v) => (
                        <SelectItem key={v} value={v}>
                          {STATE_LABELS[v] || v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              </div>
              <label>
                Team update
                <Textarea
                  value={form.narrative || ""}
                  placeholder="Share progress, a risk, or a decision needed…"
                  onChange={(e) =>
                    setForm({ ...form, narrative: e.target.value })
                  }
                />
              </label>
              <Head title="Acceptance criteria" />
              {form.criteria?.map((ac, i) => (
                <label className="criterion" key={ac.id}>
                  <input
                    type="checkbox"
                    checked={ac.state === "MET"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        criteria: form.criteria.map((x, j) =>
                          j === i
                            ? {
                                ...x,
                                state: e.target.checked ? "MET" : "NOT_MET",
                              }
                            : x,
                        ),
                      })
                    }
                  />
                  <span>{ac.text}</span>
                </label>
              ))}
            </fieldset>
            {can ? (
              <Button className="save-button" type="submit">
                Save update
                <Icon name="Check" />
              </Button>
            ) : (
              <div className="permission-note">
                <Icon name="LockKeyhole" size={15} />
                Only {M.team(c.owner_team_id)?.manager} can edit this team’s
                update. Choose their profile to try it.
              </div>
            )}
          </form>
          <Head
            title="Connected work"
            subtitle="Schedule dependencies for this deliverable"
          />
          {p.data.dependencies
            .filter((d) => d.predecessor === id || d.successor === id)
            .map((d) => {
              const upstream = d.successor === id,
                other = p.data.commitments.find(
                  (c) => c.id === (upstream ? d.predecessor : d.successor),
                ),
                h = M.latestHandoff(p.data, d.id);
              return (
                <div className="connection-row" key={d.id}>
                  <Icon name={upstream ? "ArrowDownRight" : "ArrowUpRight"} />
                  <div>
                    <small>{upstream ? "Depends on" : "Enables"}</small>
                    {/*
                      h04 (A/B round 1): the linked deliverable's computed
                      status next to its name, so the owner of this deliverable
                      can see whether what they depend on has slipped without
                      closing this sheet and opening the other one (02_… §4.4).
                      Same Status component and colours as everywhere else;
                      level only, the reason stays on the other sheet.
                    */}
                    <span className="connection-title">
                      <strong>{other?.name}</strong>
                      {other && (
                        <Status value={M.status(other, p.data).level} />
                      )}
                    </span>
                    {h && (
                      <p>
                        {h.terms_summary}{" "}
                        <Badge variant="secondary">{h.state}</Badge>
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
export function ScenarioPanel({ open, onClose, p, me, update }: any) {
  const [id, setId] = useState(""),
    [date, setDate] = useState(""),
    [hours, setHours] = useState(40),
    [rate, setRate] = useState(90),
    [weeks, setWeeks] = useState(2),
    [result, setResult] = useState<any>(null);
  useEffect(() => {
    if (open) {
      /*
       * h08 (A/B round 2): the sheet opens on the persona's own first open
       * deliverable when a P2 team manager is previewing, so the first preview
       * answers "whom do I hurt if I slip?" (02_… §4.4) instead of another
       * team's question. M.editable is the same ownership test the deliverable
       * sheet uses: a P2 whose team owns the commitment. Measured on
       * Aneesh-branch as Priya Nair (Product Category): the default was C-05,
       * a Product Data deliverable, and reaching her own took three more
       * clicks through a 25-item list. P1 and P3 keep the launch-wide default
       * (first open deliverable in bundle order). The option list, the +7-day
       * default date and everything below are unchanged.
       */
      const candidates = p.data.commitments.filter(
          (c) => !M.done(c) && c.state !== "CANCELLED",
        ),
        c = candidates.find((c) => M.editable(c, me)) || candidates[0];
      setId(c?.id || "");
      setDate(
        c ? M.addDays(c.latest_update?.forecast || c.planned_end, 7) : "",
      );
      setResult(null);
    }
  }, [open, p.id, me.id]);
  const cost = hours * rate * weeks;
  /*
   * h11 (A/B round 2, re-specified by Aneesh 16 Sep 2026): the internal hard
   * stop read against the scenario's launch forecast. The constraint record is
   * PRIVILEGED (invariant I-09), so it is only read for P1 and P3; P2 team
   * managers get nothing, not even the label. limitBreach > 0 means the
   * scenario lands after the limit, in calendar days. It lives only in this
   * sheet and never on the Launch target card: sponsor evidence describes the
   * hard stop as kept "in the back pocket", and that card is the first thing
   * on screen in any demo. Computed on every render, never stored (I-13).
   */
  const hardStop =
      me.role !== "P2"
        ? p.data.constraints?.find((c) => c.kind === "HARD_STOP")
        : null,
    limitBreach =
      result && hardStop ? M.days(hardStop.date_value, result.launchAfter) : 0;
  function preview() {
    try {
      setResult((window as any).RippleImpact.simulate(p.data, id, date));
    } catch (e) {
      toast.error(e.message);
    }
  }
  /*
   * h09 (A/B round 3): the preview runs on its own whenever a deliverable and a
   * complete date are set, 300 ms after the last input, so the ripple appears
   * as the inputs change and immediately on open (with the default the sheet
   * chooses) instead of after a further click. Doherty: feedback within 400 ms
   * of the last input. Measured on Aneesh-branch: every scenario cost four
   * clicks, one of them "Preview impact"; this removes that one. Partial or
   * invalid dates are ignored silently, and the button stays for a manual
   * re-run and for keyboard users; only the button reports errors. Same
   * RippleImpact.simulate call, same result, nothing stored (I-13).
   */
  useEffect(() => {
    if (!open || !id || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const timer = setTimeout(() => {
      try {
        setResult((window as any).RippleImpact.simulate(p.data, id, date));
      } catch {
        /* invalid input: keep the last result, the button reports errors */
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [open, id, date, p.data]);
  function apply() {
    update((s) => {
      const data = s.projects.find((pr) => pr.id === p.id).data;
      for (const c of data.commitments)
        if (
          c.id === result.source ||
          result.affected.some((a) => a.id === c.id)
        )
          c.latest_update = {
            ...c.latest_update,
            forecast: result.after[c.id].end,
            narrative: "Forecast updated from reviewed scenario.",
          };
    }, "Scenario applied to project forecasts");
    onClose();
  }
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="detail-sheet">
        <SheetHeader>
          <div className="sheet-eyebrow">
            <Icon name="GitBranch" />
            <span>SCENARIO PLANNING</span>
          </div>
          <SheetTitle>See the ripple effect</SheetTitle>
          <SheetDescription>
            Adjust a delivery date and preview how it changes connected work.
          </SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          <label>
            Starting deliverable
            <Select
              value={id}
              onValueChange={(v) => {
                setId(v);
                setResult(null);
                const c = p.data.commitments.find((c) => c.id === v);
                setDate(
                  M.addDays(c.latest_update?.forecast || c.planned_end, 7),
                );
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose deliverable" />
              </SelectTrigger>
              <SelectContent>
                {p.data.commitments
                  .filter((c) => !M.done(c) && c.state !== "CANCELLED")
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </label>
          <label>
            Proposed forecast
            <Input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setResult(null);
              }}
            />
          </label>
          <Button onClick={preview} disabled={!id || !date} className="wide">
            Preview impact
            <Icon name="ArrowRight" />
          </Button>
          <div className="permission-note">
            <Icon name="Info" size={16} />
            Uses calendar-day dependencies and available schedule slack.
            Resource optimization is not included.
          </div>
          {result && (
            <>
              <div className="scenario-stats">
                <Card>
                  <small>Connected changes</small>
                  <strong>{result.affected.length}</strong>
                </Card>
                <Card>
                  <small>Launch forecast</small>
                  <strong>{M.fmt(result.launchAfter)}</strong>
                  <small>Previously {M.fmt(result.launchBefore)}</small>
                  {/*
                    h11: the limit sits in the card where the forecast is read,
                    turns amber and says by how many days when the scenario
                    lands after it. Replaces the muted "Internal planning limit"
                    note that sat below the impact list. R-08's threatened-gates
                    list remains a separate defect fix.
                  */}
                  {hardStop && (
                    <small
                      className={
                        "limit-line" + (limitBreach > 0 ? " amber" : "")
                      }
                    >
                      Internal limit {M.fmt(hardStop.date_value)}
                      {limitBreach > 0
                        ? ` · exceeded by ${limitBreach} day${limitBreach === 1 ? "" : "s"}`
                        : ""}
                    </small>
                  )}
                </Card>
              </div>
              <Head
                title="Downstream impact"
                subtitle={
                  result.affected.length
                    ? "Changes after available slack is used"
                    : "The change is absorbed without downstream date changes"
                }
              />
              {result.affected.map((c) => (
                <div className="impact-row" key={c.id}>
                  <div>
                    <strong>{c.name}</strong>
                    <small>{M.team(c.teamId)?.name}</small>
                  </div>
                  <span>
                    {M.fmt(c.before)} → {M.fmt(c.after)}
                    <small className="amber">
                      {c.days > 0 ? "+" : ""}
                      {c.days} days
                    </small>
                  </span>
                </div>
              ))}
              <Head
                title="Resource option"
                subtitle="Estimate additional support for a decision request"
              />
              <div className="form-grid three">
                <label>
                  Hours / week
                  <Input
                    type="number"
                    min="0"
                    value={hours}
                    onChange={(e) => setHours(Math.max(0, +e.target.value))}
                  />
                </label>
                <label>
                  Hourly rate ($)
                  <Input
                    type="number"
                    min="0"
                    value={rate}
                    onChange={(e) => setRate(Math.max(0, +e.target.value))}
                  />
                </label>
                <label>
                  Weeks
                  <Input
                    type="number"
                    min="1"
                    value={weeks}
                    onChange={(e) => setWeeks(Math.max(1, +e.target.value))}
                  />
                </label>
              </div>
              <div className="cost-total">
                <span>Estimated additional cost</span>
                <strong>{M.money(cost)}</strong>
              </div>
              <p className="muted">
                This cost option does not automatically shorten the schedule.
              </p>
              <div className="scenario-actions">
                <Button
                  variant="outline"
                  onClick={() => {
                    update(
                      (s) =>
                        s.decisions.unshift({
                          id: Date.now(),
                          projectId: p.id,
                          name: `Support for ${p.data.commitments.find((c) => c.id === id)?.name}`,
                          person: me.name,
                          cost,
                          state: "Pending",
                          scenario: result,
                        }),
                      "Decision request added to inbox",
                    );
                    onClose();
                  }}
                >
                  Request decision
                </Button>
                {me.role === "P1" && (
                  <Button onClick={apply}>
                    Apply forecast
                    <Icon name="Check" />
                  </Button>
                )}
              </div>
              {me.role !== "P1" && (
                <p className="permission-note">
                  Program managers can apply forecast changes.
                </p>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
