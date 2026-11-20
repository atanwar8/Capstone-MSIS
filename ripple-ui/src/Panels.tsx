import React, { useState, useEffect, useRef, useMemo } from "react";
import { goLiveIndex, rippleWaves } from "./ripple.js";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Icon, Person, Status, Head } from "./App";
import * as M from "./model";
import { act } from "./api/live";
import { currentState } from "./timeoff";
import { AddPersonForm } from "./Intake";
import { del, get, post } from "./api/client";
export function TeamPanel({
  id,
  onClose,
  state,
  me,
  p,
  update,
  openPerson,
}: any) {
  const t = M.team(id),
    [allocation, setAllocation] = useState(0);
  useEffect(
    () => setAllocation(state.allocations[p.id + ":" + id] || 0),
    [id, p.id, state.allocations],
  );
  if (!t) return null;
  const cap = M.capacity(id, state),
    /*
     * P13: the proposed figure against the hours this team has free. c6-06
     * follow-up (19 Sep 2026): the check reads the figure in the box against
     * the team's capacity without this project's own allocation, so a saved
     * overrun keeps its warning on the card as the team's standing state
     * instead of vanishing the moment it is saved (18 Sep, 21:04: flag it).
     */
    check = M.capacityCheck(
      id,
      { ...state, allocations: { ...state.allocations, [p.id + ":" + id]: 0 } },
      Math.max(0, Number(allocation)),
    ),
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
          <OrgChart key={t.id} t={t} openPerson={openPerson} />
          <AddPersonForm t={t} me={me} />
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
              <div key={e.id} className="panel-deliverable owes-row">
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
              </div>
            );
          })}
          {owes.map((e) => {
            const ours = byId[e.from],
              theirs = byId[e.to];
            return (
              <div key={e.id} className="panel-deliverable owes-row">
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
              </div>
            );
          })}
          <Head title="Current projects" />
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
            subtitle={
              M.LIVE
                ? `Named people and their weekly hours on ${p.name}`
                : "Additional weekly hours reserved for this initiative"
            }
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
            {M.LIVE ? (
              <LiveAllocationForm t={t} p={p} me={me} />
            ) : M.can(me, "edit_plan", id) ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  /*
                   * c6-06 (slice 6, 19 Sep 2026): an overrun saves. The
                   * engineering-manager sponsor, 18 Sep, 21:04: "I wouldn't
                   * think it would refuse it. I think it would flag it and
                   * let me choose what to do. My staff engineer can take on
                   * reasonably more projects than my senior, even if it
                   * looks like he's over capacity." The warning below stays
                   * on the card as the team's standing state and the
                   * activity line carries the overrun, so the flag and the
                   * choice are both on record. Only a negative figure is
                   * refused, because that is a typing error, not a choice.
                   */
                  if (allocation < 0) {
                    toast.error("Enter zero or more hours.");
                    return;
                  }
                  update(
                    (s) => {
                      s.allocations[p.id + ":" + id] = Number(allocation);
                      // ERD v2 follow-up (25 Sep 2026): an overrun also
                      // reaches the program manager's Inbox, not only the
                      // activity line, so the flag lands where decisions
                      // are made (18 Sep, 21:04: flag it, let me choose).
                      if (check.exceeds) {
                        s.notifications = s.notifications || [];
                        s.notifications.unshift({
                          id: `${Date.now()}-cap`,
                          projectId: p.id,
                          kind: "capacity",
                          teamIds: [id],
                          pm: true,
                          leadership: false,
                          by: me.name,
                          at: new Date().toISOString(),
                          title: `${t.name} planned ${check.over}h over its free capacity`,
                          detail: `${Number(allocation)}h / week requested · ${cap.free}h free of ${cap.available}h`,
                          rule: "the program manager and the team because a team's hours exceed what it has free; kept as entered, flagged for a decision",
                        });
                      }
                    },
                    `${t.name} allocation updated${
                      check.exceeds ? ` · ${check.over}h over free capacity` : ""
                    }`,
                  );
                }}
              >
                <label htmlFor="allocation">Additional hours / week</label>
                <div className="inline-form">
                  <Input
                    id="allocation"
                    type="number"
                    min="0"
                    value={allocation}
                    onChange={(e) => setAllocation(Number(e.target.value))}
                  />
                  <Button type="submit">Save allocation</Button>
                </div>
                {/*
                  P13 (wireframe build, 18 Sep 2026): the sponsors' "siren".
                  The figure is checked against the hours the team actually
                  has (M.capacityCheck over capacity(), which already reads
                  the bundle's assignments and availability) and says by how
                  much it would overrun before anything is saved. The max
                  attribute was removed so the warning can be seen. Since
                  c6-06 the form saves an overrun as well (18 Sep, 21:04) and
                  the warning names the levers the sponsor listed (33:58).
                  No cross-team suggestion is offered, because the fourteen
                  functional teams are a frontend split of ten source teams
                  (review R-04) and "the team next door has hours" would point
                  at an artefact.
                */}
                {check.exceeds && (
                  <div className="capacity-warning">
                    <Icon name="OctagonAlert" size={15} />
                    <span>
                      <strong>
                        {check.over}h over what {t.name} has free
                      </strong>
                      <small>
                        {check.free}h free of {check.available}h · this request would
                        take the team to {check.loadAfter}% allocated. You can still save
                        it. Your call: reduce the hours, cut a person to half in their
                        sheet, move the work in What-if, or ask the program manager.
                      </small>
                    </span>
                  </div>
                )}
              </form>
            ) : (
              <div className="permission-note">
                <Icon name="LockKeyhole" size={15} />
                Switch to {t.manager} to update this team’s allocation.
              </div>
            )}
          </Card>
          <Head title="Team deliverables" subtitle={p.name} />
          {/* 7 Oct 2026: rows only; the deliverable sheet they opened is removed. */}
          {items.map((c) => (
            <div key={c.id} className="panel-deliverable">
              <span>
                <strong>{c.name}</strong>
                <small>
                  {M.fmt(c.latest_update?.forecast || c.planned_end)} ·{" "}
                  {M.pct(c)}% complete
                </small>
              </span>
              <Status value={M.status(c, p.data).level} />
            </div>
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
// Availability, free hours and skill for one org-chart node (P16).
// Exported for the role views' reporting structure (h74, round 10), which is
// built in this org chart's construction and shows the same line under a person.
export function OrgProps({ r }: any) {
  const skill = r.skills?.[0],
    away = r.availability?.find((a) => a.to >= M.SNAPSHOT),
    // ERD v2: baseline rows only (no app state here); every project built in
    // Ripple starts after the snapshot day, so the figure is the same either way.
    day = M.resourceDay(r, M.SNAPSHOT),
    free = Math.max(0, Math.round((day.capacity - day.hours) * 5));
  /*
   * Aneesh's pick (17 Sep, from the property rows and two in-place
   * alternatives): only the availability is a label pill, amber when a
   * record exists, so it is the one thing that stands out on the card; free
   * hours and skill level follow as a plain muted line.
   */
  return (
    <div className="org-lines">
      {away ? (
        <span className="chip amber">
          <i />
          {M.availabilityWord(away)} · {M.fmt(away.from)}–{M.fmt(away.to)}
        </span>
      ) : (
        <span className="chip">
          <i />
          Full week available
        </span>
      )}
      <span>
        {free}h free · {skill ? `${M.stateWord(skill.level)} in ${skill.skill}` : "Shared service"}
      </span>
    </div>
  );
}
function OrgChart({ t, openPerson }: any) {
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
                  {/*
                    P17 (wireframe build, 18 Sep 2026): the node opens the
                    person sheet (the same sheet a Workload row opens, P15),
                    on the snapshot week.
                  */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`Open ${r.name}`}
                    onClick={() => openPerson?.(r, M.SNAPSHOT)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openPerson?.(r, M.SNAPSHOT);
                      }
                    }}
                    className={
                      "org-node" +
                      (openPerson ? " clickable" : "") +
                      (matches(r.name, r.title, r.skills?.[0]?.skill)
                        ? ""
                        : " dim")
                    }
                  >
                    <Person name={r.name} title={r.title} />
                    {/*
                      P16 (wireframe build, 17 Sep 2026): under each direct
                      report, the availability record as an amber label pill
                      (the next record on or after the snapshot; "Full week
                      available" otherwise), then free hours this week (capacity
                      minus assigned hours at the snapshot, M.resourceDay) and
                      the skill level (resource_skills, EXPERT … AWARE). A team
                      manager opens a person card to ask "can I move this
                      person?" (03_… §2; sponsors 11 Sep): availability answers
                      it first, then load, then skill. Hidden under 800 px where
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
/*
 * Stage 3 (golden rules D02, D03, D06): a team's hours on a project are named
 * people for dated weeks, saved into the team's resource plan for that project.
 * Only the team's own manager enters them; an accepted plan opens a new
 * revision that the program manager accepts, and the old one is kept. The
 * check before saving is the server's, over the same dates: it flags an
 * overrun and never refuses it (18 Sep, 21:04). The rows below are the team's
 * current allocations on this project, from the server.
 */
function LiveAllocationForm({ t, p, me }: any) {
  const plan = (p.plans || []).find((x) => x.team === t.id && x.active),
    own = M.can(me, "edit_plan", t.id),
    members = t.members || [],
    [person, setPerson] = useState(members[0]?.id || ""),
    [hours, setHours] = useState(20),
    [from, setFrom] = useState(p.start > M.SNAPSHOT ? p.start : M.addDays(M.weekStart(M.SNAPSHOT), 7)),
    [to, setTo] = useState(p.target),
    [check, setCheck] = useState<any>(null),
    [options, setOptions] = useState<any[] | null>(null),
    // h43: a smaller weekly figure that keeps the person within capacity, once
    // the server has confirmed it; 0 when the tightest week has no room.
    [fit, setFit] = useState<number | null>(null);
  useEffect(() => {
    if (!own || !person || !(Number(hours) > 0) || !from || !to || to < from) {
      setCheck(null);
      setOptions(null);
      setFit(null);
      return;
    }
    const timer = setTimeout(() => {
      post("/allocations/check", { person_id: person, hours_per_week: Number(hours), from_date: from, to_date: to })
        .then((c) => {
          setCheck(c);
          /*
           * h34 (A/B round 6): when the check flags an overrun, ask the server
           * for the options over the same dates, counting the hours being
           * typed (services/suggestions.py for_overload, add_hours_per_week).
           * The engineering-manager sponsor's own example (25 Sep, 12:11):
           * "this dude is at 140 util … you've got someone who's at 40 util,
           * would this work for you?", and 18 Sep, 33:58: "it can propose and
           * then I can choose". Nothing is applied; the manager picks or keeps.
           */
          if (!c?.after?.over_capacity) {
            setFit(null);
            return setOptions(null);
          }
          get(`/suggestions/overload?person_id=${person}&from=${from}&to=${to}&add_hours_per_week=${Number(hours)}`)
            .then((s) => setOptions(s.options || []))
            .catch(() => setOptions(null));
          /*
           * h43: the most the person has free in their tightest whole week
           * (M.freeRange, h35), offered only after the same server check says
           * it clears the flag, so the button never promises what the check
           * would contradict.
           */
          const f = M.freeRange(person, from, to)?.min;
          if (f != null && f > 0 && f < Number(hours))
            post("/allocations/check", { person_id: person, hours_per_week: f, from_date: from, to_date: to })
              .then((c2) => setFit(c2?.after?.over_capacity ? null : f))
              .catch(() => setFit(null));
          else setFit(f != null && f <= 0 ? 0 : null);
        })
        .catch(() => setCheck(null));
    }, 250);
    return () => clearTimeout(timer);
  }, [own, person, hours, from, to]);
  const who = members.find((m) => m.id === person);
  if (!plan)
    return (
      <p className="permission-note">
        <Icon name="Info" size={15} />
        {t.name} has no resource plan on {p.name} yet; the program manager requests it.
      </p>
    );
  const save = (e) => {
    e.preventDefault();
    if (!(Number(hours) >= 0) || to < from) {
      toast.error("Enter zero or more hours and an end on or after the start.");
      return;
    }
    act(
      () =>
        post(`/plans/${plan.plan_id}/allocations`, {
          person_id: person,
          hours_per_week: Number(hours),
          from_date: from,
          to_date: to,
        }),
      (out) =>
        `${t.name} plan updated` +
        (out?.flag ? ` · ${who?.name} over capacity, flagged` : "") +
        (out?.plan_id !== plan.plan_id ? " · the new revision awaits the program manager" : ""),
    );
  };
  return (
    <>
      {plan.allocations.length > 0 && (
        <div className="plan-rows">
          {plan.allocations.map((a) => (
            <div className="plan-row" key={a.allocation_id}>
              <span>
                <strong>{a.person_name || "Unnamed request"}</strong>
                <small>
                  {a.hours_per_week}h / week · {M.fmt(a.from)}–{M.fmt(a.to)}
                  {a.flag ? " · over capacity" : ""}
                </small>
              </span>
              {own && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => act(() => del(`/allocations/${a.allocation_id}`), `${a.person_name || "Request"} removed from the plan`)}
                >
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="muted">
        Plan {plan.state === "IN" ? "in, awaiting acceptance" : plan.state.toLowerCase()} · revision {plan.revision}
      </p>
      {own ? (
        <form onSubmit={save}>
          <div className="form-grid">
            <label>
              Person
              <Select value={person} onValueChange={setPerson}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {/* h35 (R6): each person's room over the dates chosen below. */}
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                      {M.freeRange(m.id, from, to) != null && (
                        <span className={M.freeRange(m.id, from, to).min > 0 ? "free-hours" : "free-hours amber"}>
                          {" "}· {M.freeWords(M.freeRange(m.id, from, to))}
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label>
              Hours / week
              <Input type="number" min="0" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
            </label>
            <label>
              From
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              To
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          <Button type="submit">Save allocation</Button>
          {check?.after?.over_capacity && (
            <div className="capacity-warning">
              <Icon name="OctagonAlert" size={15} />
              <span>
                <strong>
                  {who?.name} would be {check.after.over_by_hours}h over capacity, {M.fmt(from)} – {M.fmt(to)}
                </strong>
                <small>
                  {check.after.demand_hours}h across projects, these included, against {check.after.capacity_hours}h
                  available{check.conflict_days?.length ? `, over on ${check.conflict_days.length} working days` : ""}.
                  You can still save it
                  {options
                    ? ", or:"
                    : ". Your call: reduce the hours, cut a person to half in their sheet, move the work in What-if, or ask the program manager."}
                </small>
                {/*
                  h43 (intuitiveness pass, 29 Sep 2026): every line either does
                  what it says or states a fact. The server's options
                  (suggestions.for_overload) are kept as data, but "Keep it"
                  repeated the heading and "You can still save it", "Try the
                  change in What-if" could not be acted on from here, and "Move
                  30 h to Aisha" sat beside a button that books Aisha for the
                  whole weekly hours. Colleagues are described in the words the
                  person list uses (M.freeWords, h35); "fewer hours" offers only
                  an amount the server confirms keeps the person within capacity,
                  or says the tightest week has no room. Every button changes the form only;
                  nothing is saved until Save allocation.
                */}
                {options && (
                  <ul className="overload-options">
                    {options
                      .filter((o) => o.kind === "move_to_person")
                      .map((o) => {
                        const r = M.freeRange(o.person_id, from, to);
                        return (
                          <li key={o.person_id}>
                            <span>
                              {o.inputs?.name} ({(o.inputs?.level || "pool").toLowerCase()}) ·{" "}
                              {r ? M.freeWords(r) : `${o.inputs?.free_hours}h free over these dates`}
                            </span>
                            <Button type="button" size="sm" variant="outline" onClick={() => setPerson(o.person_id)}>
                              Switch to {o.inputs?.name?.split(" ")[0] || "them"}
                            </Button>
                          </li>
                        );
                      })}
                    {fit != null &&
                      (fit > 0 ? (
                        <li>
                          <span>
                            Fewer hours: {fit}h / week keeps {who?.name} within capacity
                          </span>
                          <Button type="button" size="sm" variant="outline" onClick={() => setHours(fit)}>
                            Book {fit}h / week
                          </Button>
                        </li>
                      ) : (
                        <li>
                          <span>Fewer hours will not clear it: {who?.name} is fully booked in some weeks of these dates</span>
                        </li>
                      ))}
                    {options
                      .filter((o) => o.kind === "reduce_competing_work")
                      .map((o) => (
                        <li key="competing">
                          <span>{o.text}</span>
                        </li>
                      ))}
                  </ul>
                )}
              </span>
            </div>
          )}
        </form>
      ) : (
        <p className="permission-note">
          <Icon name="LockKeyhole" size={15} />
          Only {t.manager} enters {t.name}'s hours.
        </p>
      )}
    </>
  );
}
/*
 * 7 Oct 2026: the deliverable sheet (CommitmentPanel: progress, acceptance
 * criteria, forecast and resource-change check-in) is removed; deliverables
 * are shown in lists and tables only, and nothing opens them.
 */
/*
 * Launch guardrail (wireframe proposal P4, review R-08; built 17 Sep 2026 in
 * the construction Aneesh picked in design-lab round 2, F04 C: status-board
 * day bars). One bar per day from two weeks before the communicated target
 * to a week after the internal limit: green up to the target, amber inside
 * the schedule buffer, red beyond it up to the limit, grey outside; the
 * scenario's launch forecast is the white bar. The buffer is the package's
 * BUFFER_POLICY (10 % of the plan, visibility ALL); the internal limit is the
 * HARD_STOP constraint, PRIVILEGED (I-09): it is passed in only for P1 and
 * P3, so a team manager sees target and buffer but no limit and no red zone.
 * It lives only inside the What-if sheet (Aneesh, 16 Sep) and is recomputed
 * from the scenario on every render (I-13).
 */
function Guardrail({ p, result, hardStop, bufferPolicy }: any) {
  // ERD v2, step 5: the buffer is drawn only when the caller passed the
  // policy, which it does for the personas allowed to see it (P1, P3).
  // Without it the bars show target and forecast, nothing in between.
  const target = p.target,
    forecast = result.launchAfter,
    showBuffer = !!bufferPolicy,
    pct = bufferPolicy?.numeric_value ?? 0,
    bufferDays = showBuffer ? Math.max(1, Math.round((M.days(p.start, target) * pct) / 100)) : 0,
    bufferEnd = showBuffer ? M.addDays(target, bufferDays) : target,
    limit = hardStop ? hardStop.date_value : null,
    used = Math.max(0, M.days(target, forecast)),
    left = Math.max(0, bufferDays - used),
    over = forecast > target,
    beyondBuffer = forecast > bufferEnd,
    toLimit = limit ? M.days(forecast, limit) : null,
    t0 = M.addDays(target, -14),
    t1 = M.addDays(limit || bufferEnd, 7),
    days = Array.from({ length: M.days(t0, t1) + 1 }, (_, i) => M.addDays(t0, i));
  return (
    <div className="guardrail">
      <div className="guardrail-head">
        <strong>Launch guardrail</strong>
        <span className={beyondBuffer ? "amber" : ""}>
          {showBuffer
            ? over
              ? `${used} of ${bufferDays} buffer days used`
              : "On target · buffer intact"
            : over
              ? `${used} day${used === 1 ? "" : "s"} past the target`
              : "On target"}
        </span>
      </div>
      <div
        className="guardrail-bars"
        role="img"
        aria-label={`Forecast ${M.fmt(forecast)}; target ${M.fmt(target)}${showBuffer ? `; buffer to ${M.fmt(bufferEnd)}` : ""}${limit ? `; internal limit ${M.fmt(limit)}` : ""}`}
      >
        {days.map((d) => {
          const fc = d === forecast,
            cls = fc
              ? "fc"
              : d <= target
                ? "ok"
                : d <= bufferEnd
                  ? "buffer"
                  : limit && d <= limit
                    ? "over"
                    : "none";
          return (
            <i
              key={d}
              className={cls}
              title={M.fmt(d)}
              style={{ opacity: fc || d <= forecast ? 1 : 0.55 }}
            />
          );
        })}
      </div>
      <div className="guardrail-dates">
        <span>{M.fmt(t0)}</span>
        <span>Target {M.fmt(target)}</span>
        {showBuffer && <span>Buffer {M.fmt(bufferEnd)}</span>}
        {limit && <span>Limit {M.fmt(limit)}</span>}
      </div>
      <div className="guardrail-legend">
        <span>
          <i className="fc" />
          Forecast {M.fmt(forecast)}
        </span>
        <span>
          <i className="ok" />
          On target
        </span>
        {showBuffer && (
          <span>
            <i className="buffer" />
            Buffer {pct}% · {bufferDays} days{over ? ` · ${left} left` : ""}
          </span>
        )}
        {limit && (
          <span className={beyondBuffer ? "amber" : ""}>
            <i className="over" />
            {toLimit >= 0
              ? `${toLimit} day${toLimit === 1 ? "" : "s"} to the internal limit`
              : `${-toLimit} day${toLimit === -1 ? "" : "s"} past the internal limit`}
          </span>
        )}
      </div>
    </div>
  );
}
export function ScenarioPanel({ open, onClose, p, me, update }: any) {
  const [id, setId] = useState(""),
    [date, setDate] = useState(""),
    [hours, setHours] = useState(40),
    [rate, setRate] = useState(90),
    [weeks, setWeeks] = useState(2),
    [result, setResult] = useState<any>(null),
    // P4: confirmation before applying a forecast that lands past the
    // internal limit (a confirmation, not a block: relief is leadership's
    // decision, 03_… §5.3).
    [confirm, setConfirm] = useState(false),
    // Stage 3 (D07): the reason the program manager records when applying past
    // the internal limit; the server keeps it with the applied scenario.
    [reason, setReason] = useState(""),
    /*
     * 19 Nov 2026 (Aryan: "if someone is to take off, it's future tense"): the same
     * preview for a person away. The service runs the rule a recorded absence follows
     * (backend services/absence.py: their planned hours on the days away wait for
     * their return, less any cover found) and the ripple below reads as for a date.
     * Connected only; nothing is stored, and it is never applied: the person's own
     * manager records time away, and the forecast then moves by itself.
     */
    [mode, setMode] = useState<"date" | "away" | "move">("date"),
    [awayId, setAwayId] = useState(""),
    [awayFrom, setAwayFrom] = useState(""),
    [awayTo, setAwayTo] = useState(""),
    [cover, setCover] = useState(0),
    /*
     * 20 Nov 2026 (Aryan: "I move people from the Search refresh to the launch; that
     * causes a ripple in the refresh"): the same preview for moving someone's hours
     * from one project to the other for some weeks. The service splits their rows
     * exactly as the team manager's Move does (plans.move_person, scenarios.evaluate):
     * the work they leave waits for them. Preview only; their team manager moves them.
     */
    [moveId, setMoveId] = useState(""),
    [moveFromP, setMoveFromP] = useState(""),
    [moveToP, setMoveToP] = useState(""),
    [moveStart, setMoveStart] = useState(""),
    [moveEnd, setMoveEnd] = useState(""),
    [moveHours, setMoveHours] = useState("");
  // Everyone with open assigned work on this project (the workspace's assignments).
  const awayPeople = useMemo(() => {
    const open = new Set(p.data.commitments.filter((c: any) => !M.done(c) && c.state !== "CANCELLED").map((c: any) => c.id)),
      names: Record<string, string> = Object.fromEntries(
        M.teams.flatMap((t: any) => (t.members || []).filter((m: any) => !m.is_unit).map((m: any) => [m.id, m.name])),
      ),
      ids = [...new Set(((M.ASSIGNMENTS as any[]) || []).filter((a) => open.has(a.commitment_id)).map((a) => a.resource_id))];
    return ids.filter((x) => names[x]).map((x) => ({ id: x, name: names[x] })).sort((a, b) => a.name.localeCompare(b.name));
  }, [p.id, p.data.commitments]);
  // Everyone with hours ahead on any project (the workspace's allocation rows), for Move.
  const projectsAll: any[] = M.LIVE ? (currentState().projects as any[]) : [],
    projectName = (id: string) => projectsAll.find((x) => x.id === id)?.name || id,
    hoursAhead = (pid: string) =>
      ((M.ALLOCATIONS as any[]) || []).filter((a) => a.person_id === pid && a.to > M.SNAPSHOT && a.hours_per_week > 0),
    movePeople = useMemo(() => {
      const names: Record<string, string> = Object.fromEntries(
        M.teams.flatMap((t: any) => (t.members || []).filter((m: any) => !m.is_unit).map((m: any) => [m.id, m.name])),
      ),
        ids = [...new Set(((M.ALLOCATIONS as any[]) || [])
          .filter((a) => a.person_id && a.to > M.SNAPSHOT && a.hours_per_week > 0 && (a.project_id === p.id))
          .map((a) => a.person_id))];
      return ids.filter((x) => names[x]).map((x) => ({ id: x, name: names[x] })).sort((a, b) => a.name.localeCompare(b.name));
    }, [p.id, open]),
    pickMover = (pid: string) => {
      // Defaults: from this project, to the other one, from next Monday to the end of their hours here.
      const mine = hoursAhead(pid).filter((a) => a.project_id === p.id),
        monday = M.addDays(M.weekStart(M.SNAPSHOT), 7);
      setMoveId(pid);
      setMoveFromP(p.id);
      setMoveToP(projectsAll.find((x) => x.id !== p.id)?.id || "");
      setMoveStart(monday);
      setMoveEnd(mine.map((a) => a.to).sort().reverse()[0] || M.addDays(monday, 25));
      // 20 Nov 2026: their full weekly hours here, so the default moves all of them, visibly.
      setMoveHours(mine.length ? String(Math.max(...mine.map((a) => a.hours_per_week))) : "");
      setResult(null);
    };
  const awayName = awayPeople.find((x) => x.id === awayId)?.name || "Someone",
    moveName = movePeople.find((x) => x.id === moveId)?.name || "Someone",
    isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= "2000",
    awayReady = mode === "away" && !!awayId && isDay(awayFrom) && isDay(awayTo) && awayFrom <= awayTo,
    moveReady = mode === "move" && !!moveId && !!moveFromP && !!moveToP && moveFromP !== moveToP && isDay(moveStart) &&
      isDay(moveEnd) && moveStart <= moveEnd && moveStart > M.SNAPSHOT;
  const nameOf = (cid) => {
    const c = p.data.commitments.find((x) => x.id === cid);
    return c ? `${c.label} ${c.name}` : cid;
  };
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
      // Someone away: from next Monday for four weeks, nobody chosen yet.
      const monday = M.addDays(M.weekStart(M.SNAPSHOT), 7);
      setMode("date");
      setAwayId("");
      setAwayFrom(monday);
      setAwayTo(M.addDays(monday, 25));
      setCover(0);
      setMoveId("");
      setMoveFromP("");
      setMoveToP("");
      setMoveHours("");
    }
  }, [open, p.id, me.id]);
  /*
   * c6-03 (slice 6, 19 Sep 2026): a team manager states hours and weeks and
   * never sees a rate or a cost. On the 18 Sep sync the engineer sponsor said
   * budgeting means nothing to the teams (30:04-30:30) and the
   * engineering-manager sponsor said the inputs are the manager's hours, the
   * output is derived (17:37). The request still raises a decision that
   * carries a cost, priced at the owning team's blended demo rate
   * (M.teamRate, c6-04), so the program manager and leadership see a figure
   * on the Inbox row; the team manager's own row shows the hours instead.
   * Same test as the person sheet's canSeeCost. Nothing stored but the
   * request itself (I-13).
   */
  /*
   * h38 (A/B round 6; decision B, 29 Sep 2026): "why these dates move", in
   * words, before any language model (golden rule D12: deterministic
   * explanations first; W5 minutes: a what-if that can be explained through
   * the Ripple assistant). Every sentence is assembled from values the server
   * computed in the preview: each moved deliverable's driving dependency
   * (schedule.affected[].via), the new ends (schedule.after_ends), the gates and
   * the launch; the workspace supplies names, dependencies and which gates each
   * deliverable feeds. No date or rule is recomputed here.
   */
  /*
   * h41 (intuitiveness pass, 29 Sep 2026): the reasons sit where the program
   * manager already reads the dates. h38 put them in a second list that named
   * the same deliverables again and repeated the scheduling rule in every
   * line; now each moved deliverable's row says what it waits for, the
   * checkpoints that move get a short list of their own (they appeared
   * nowhere else in the sheet), and the rule is said once, in the note under
   * the lists. Same server values as h38; nothing is recomputed here.
   */
  const why = useMemo(() => {
    const srv = result?.server;
    if (!M.LIVE || !srv) return null;
    const s = srv.schedule,
      byId = Object.fromEntries(p.data.commitments.map((c) => [c.id, c])),
      // h81 (round 13): which moved deliverable drives each one, so the sheet
      // can lay the moves out as a chain (the ripple trace below). The
      // "waits for …" sentences are no longer shown (19 Nov text pass).
      driver: Record<string, string> = {};
    for (const a of s.affected) {
      const dep = p.data.dependencies.find((d) => d.id === a.via),
        pred = dep && byId[dep.predecessor];
      if (pred) driver[a.id] = pred.id;
    }
    // schedule.sources is keyed by deliverable id (services/schedule.py), so
    // the moved set is its keys plus every affected deliverable.
    const gates = s.gates
      .filter((g) => g.before !== g.after)
      .map((g) => ({ id: g.id, title: `${g.label} ${g.name}`, before: g.before, after: g.after }));
    // The server moved no launch date, so every moved deliverable either has
    // no path to go-live or still ends in time for it (AM-32 gave the cutover
    // chain a path, so "no path" alone would not be true).
    const launchStays =
      (s.affected.length || gates.length) && s.launch_before === s.launch_after ? s.launch_after : null;
    return { gates, launchStays, driver, launchId: s.launch_milestone };
  }, [result, p.data]);
  /*
   * h81 (A/B round 13, 19 Nov 2026): the ripple trace.
   *
   * WHY: the sheet listed the moved deliverables in the server's order (C-26
   * Cutover first, C-32 Security review fourth), so the program manager had to
   * rebuild the chain from the "waits for …" lines to see how one late
   * deliverable reaches go-live. Ripple's whole claim is that chain (P1,
   * 03_… §1: "who is affected, and through what?").
   *
   * HOW: each moved deliverable sits in the wave of its driver plus one: wave 1
   * waits directly on the changed deliverable, wave 2 waits on wave 1, and so
   * on (the driver is the server's driving dependency, schedule.affected[].via,
   * read in `why` above). The trace ends at go-live. Offline, where the preview
   * gives no driver, every move is wave 1. Same server values; nothing is
   * recomputed or stored (I-13).
   */
  const trace = useMemo(
    () => (result ? (rippleWaves(result.affected, why?.driver || {}) as any[][]) : []),
    [result, why],
  );
  // The one-sentence answer above the numbers: what moves, how far, and go-live.
  const headline = useMemo(() => {
    if (!result) return null;
    const src = p.data.commitments.find((c) => c.id === result.source),
      n = result.affected.length,
      teams = new Set(result.affected.map((a) => a.teamId)).size,
      shift = M.days(result.launchBefore, result.launchAfter),
      // 19 Nov 2026: checkpoints are chained (services/schedule.py
      // milestone_forecast, impact.js gateDates), so a deliverable can delay
      // go-live through a checkpoint with no other deliverable moving: C-25
      // "Test exit achieved" feeds only G4 Release readiness. Name the first
      // checkpoint it holds up instead of saying the slip is absorbed.
      movedGates: { title: string }[] = why
        ? why.gates
        : (result.gates || [])
            .filter((g: any) => g.before !== g.after)
            .map((g: any) => ({ title: g.name })),
      held = movedGates.find((g) => !/live|launch/i.test(g.title));
    if (result.move) {
      const mv = result.move,
        other = (result.server?.schedule?.elsewhere || [])[0],
        otherShift = other ? M.days(other.launch_before, other.launch_after) : 0,
        here = p.name,
        hoursWords = mv.hours ? `${mv.hours} h a week` : "all their hours";
      return {
        lead: `If ${mv.name} moves ${hoursWords} from ${projectName(mv.fromP)} to ${projectName(mv.toP)}, ${M.fmt(mv.from)} – ${M.fmt(mv.to)}, on ${here}`,
        moves: n
          ? `${n} deliverable${n === 1 ? " moves" : "s move"} across ${teams} team${teams === 1 ? "" : "s"}`
          : held
            ? `${held.title} moves`
            : "nothing moves",
        launch:
          shift > 0
            ? `go-live slips ${shift} day${shift === 1 ? "" : "s"}, to ${M.fmt(result.launchAfter)}`
            : `go-live holds at ${M.fmt(result.launchAfter)}`,
        late: shift > 0,
        also: other
          ? `On ${projectName(other.project_id)}, go-live ${otherShift > 0 ? `slips ${otherShift} day${otherShift === 1 ? "" : "s"}, to ${M.fmt(other.launch_after)}` : `holds at ${M.fmt(other.launch_after)}`}.`
          : `${projectName(mv.fromP === p.id ? mv.toP : mv.fromP)} does not change.`,
      };
    }
    if (result.away) {
      const a = result.away;
      return {
        lead: `If ${a.name} is away ${M.fmt(a.from)} – ${M.fmt(a.to)} ${a.cover > 0 ? `with ${a.cover} h covered` : "with no cover"},`,
        moves: n
          ? `${n} deliverable${n === 1 ? " moves" : "s move"} across ${teams} team${teams === 1 ? "" : "s"}`
          : held
            ? `${held.title} moves`
            : "nothing downstream moves",
        launch:
          shift > 0
            ? `go-live slips ${shift} day${shift === 1 ? "" : "s"}, to ${M.fmt(result.launchAfter)}`
            : `go-live holds at ${M.fmt(result.launchAfter)}`,
        late: shift > 0,
      };
    }
    return {
      lead: `Moving ${src?.label || "this deliverable"} to ${M.fmt(result.newForecast)}`,
      moves: n
        ? `moves ${n} more deliverable${n === 1 ? "" : "s"} across ${teams} team${teams === 1 ? "" : "s"}`
        : held
          ? `holds up ${held.title}`
          : shift !== 0
            ? "moves no other deliverable"
            : "is absorbed by slack: nothing downstream moves",
      launch:
        shift > 0
          ? `go-live slips ${shift} day${shift === 1 ? "" : "s"}, to ${M.fmt(result.launchAfter)}`
          : shift < 0
            ? `go-live comes ${-shift} day${shift === -1 ? "" : "s"} earlier, to ${M.fmt(result.launchAfter)}`
            : `go-live holds at ${M.fmt(result.launchAfter)}`,
      late: shift > 0,
    };
  }, [result, p.data, why]);
  const canSeeCost = M.can(me, "see_cost"),
    ownerTeam = p.data.commitments.find((c) => c.id === id)?.owner_team_id,
    effectiveRate = canSeeCost ? rate : M.teamRate(ownerTeam),
    // Stage 3 (D03): against the backend the added cost is the server's, priced
    // from the rate card for an unnamed request on the owning team (privileged
    // roles only; a team manager's preview carries no cost at all).
    cost = M.LIVE ? (result?.server?.cost?.added ?? 0) : hours * effectiveRate * weeks;
  /*
   * Stage 3 (D01, D07): the what-if as the server's typed changes. The date
   * change moves the chosen deliverable's forecast; the resource option is an
   * unnamed request on the owning team for the stated hours and weeks, from
   * the next working week. The preview, the decision request and the apply all
   * send the same list, so what is approved is what was previewed.
   */
  const supportFrom = M.addDays(M.weekStart(M.SNAPSHOT), 7),
    liveChanges = (withSupport: boolean) => mode === "move" ? [
      {
        target_type: "person",
        target_id: moveId,
        field: "move",
        value: {
          from_project: moveFromP,
          to_project: moveToP,
          from: moveStart,
          to: moveEnd,
          hours_per_week: moveHours.trim() ? Number(moveHours) : null,
        },
      },
    ] : mode === "away" ? [
      {
        target_type: "person",
        target_id: awayId,
        field: "away",
        value: { from: awayFrom, to: awayTo, fraction: 0, cover_hours: Math.max(0, Number(cover) || 0) },
      },
    ] : [
      { target_type: "deliverable", target_id: id, field: "forecast_end", value: date },
      ...(withSupport && Number(hours) > 0 && Number(weeks) > 0
        ? [
            {
              target_type: "staffing",
              target_id: M.team(ownerTeam)?.sourceId || ownerTeam,
              field: "add",
              value: {
                person_id: null,
                hours_per_week: Number(hours),
                from: supportFrom,
                to: M.addDays(supportFrom, Number(weeks) * 7 - 3),
              },
            },
          ]
        : []),
    ],
    toResult = (r: any) => ({
      source: mode === "date" ? id : null,
      away: mode === "away" ? { id: awayId, name: awayName, from: awayFrom, to: awayTo, cover: Math.max(0, Number(cover) || 0) } : null,
      move: mode === "move"
        ? { id: moveId, name: moveName, fromP: moveFromP, toP: moveToP, from: moveStart, to: moveEnd, hours: moveHours.trim() ? Number(moveHours) : null }
        : null,
      // h37 (A/B round 6): the date the server will use. A weekend or company
      // holiday rolls to the owner's next working day (D01; 25 Sep, 7:21-8:00:
      // "it's always the next business day"), so the sheet shows that date,
      // not the one typed, and says why below the field.
      newForecast: mode !== "date" ? null : r.schedule.after_ends?.[id] || date,
      typedForecast: mode !== "date" ? null : date,
      affected: r.schedule.affected.map((a: any) => ({
        id: a.id,
        label: a.label,
        name: a.name,
        teamId: M.LIVE_DATA.slugOf[a.team_id] || a.team_id,
        before: a.before,
        after: a.after,
        days: a.calendar_days,
        workingDays: a.working_days,
      })),
      gates: r.schedule.gates,
      launchBefore: r.schedule.launch_before,
      launchAfter: r.schedule.launch_after,
      server: r,
    }),
    /*
     * Demo hardening (19 Nov 2026): only the newest preview may set the result.
     * The preview runs 300 ms after each input (h09), and a date typed digit by
     * digit passes through complete-looking years (0002, 0020, 0202, 2027), so
     * several requests can be in flight; one answered late could overwrite the
     * newest, and the sheet would show another scenario's go-live. (On 19 Nov,
     * switching the deliverable and the date quickly once showed "Apr 26" for
     * C-21 to Apr 2, where the server answers Apr 30; the cause was not pinned
     * down, so this guard closes the race either way.) Each request takes a
     * number; an answer that is not the latest one asked for is dropped.
     */
    livePreview = (report: boolean) => {
      const ticket = ++previewSeq.current;
      return post(`/projects/${p.id}/scenarios/preview`, { changes: liveChanges(true) })
        .then((r) => ticket === previewSeq.current && setResult(toResult(r)))
        .catch((e) => ticket === previewSeq.current && report && toast.error(e.message));
    };
  const previewSeq = useRef(0);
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
      M.can(me, "see_hard_stop")
        ? p.data.constraints?.find((c) => c.kind === "HARD_STOP")
        : null,
    /*
     * ERD v2, step 5 (25 Sep 2026): the buffer policy follows the same rule
     * as the hard stop. The engineer sponsor, 18 Sep, 29:45: "individual
     * teams shouldn't be able to see the buffer periods ... because that's
     * what teams will then do." The constraint is PRIVILEGED in the data
     * (CN-0003), so a team manager (P2) gets target and forecast only; the
     * program manager and leadership see the buffer zone as before. A
     * constraint still marked ALL stays visible to everyone.
     */
    bufferPolicy = (() => {
      const c = p.data.constraints?.find((x) => x.kind === "BUFFER_POLICY");
      return c && (c.visibility === "ALL" || M.can(me, "see_buffer")) ? c : null;
    })(),
    limitBreach =
      result && hardStop ? M.days(hardStop.date_value, result.launchAfter) : 0;
  function preview() {
    if (M.LIVE) return livePreview(true);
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
    // A year still being typed (0202-04-02) is not a date to preview.
    if (!open) return;
    if (mode === "move" ? !moveReady : mode === "away" ? !awayReady : !id || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < "2000") return;
    const timer = setTimeout(() => {
      if (M.LIVE) return livePreview(false);
      try {
        setResult((window as any).RippleImpact.simulate(p.data, id, date));
      } catch {
        /* invalid input: keep the last result, the button reports errors */
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [open, id, date, p.data, hours, weeks, mode, awayId, awayFrom, awayTo, cover, moveId, moveFromP, moveToP, moveStart, moveEnd, moveHours]);
  function apply() {
    if (M.LIVE) {
      // D07: the program manager applies a reviewed scenario; the server writes
      // every moved forecast as a check-in naming the scenario and tells each
      // owner, in one transaction. A retried click cannot apply it twice.
      const question = `What if ${nameOf(id)} moves to ${M.fmt(date)}?`;
      act(
        async () => {
          const created = await post(`/projects/${p.id}/scenarios`, { changes: liveChanges(false), question });
          return post(`/scenarios/${created.scenario_id}/apply`, { confirmation_reason: reason || null });
        },
        (out) => `Scenario applied · ${out?.moved?.length || 0} forecast${out?.moved?.length === 1 ? "" : "s"} moved`,
      ).then((out) => {
        if (out) {
          setConfirm(false);
          setReason("");
          onClose();
        }
      });
      return;
    }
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
      /*
       * c6-11 (slice 6, 19 Sep 2026): every owner whose forecast the scenario
       * moved is told what moved and by how much, with Acknowledge / Dispute
       * in the Inbox as for any other notification. The engineering-manager
       * sponsor, 18 Sep, 21:48: the differential analysis is what the other
       * side needs to see; the cybersecurity sponsor, 26:55 and 27:15: the
       * problem with access is one manager changing another team's data
       * without them knowing. The ripple write itself is kept, because
       * applying a reviewed scenario is the program manager's decision right
       * (03_… §2); the notification is how the owning teams hear of it. The
       * program manager is not a recipient of their own decision; the
       * activity log records it. Recipients are the owning team of each
       * moved deliverable, including the scenario's own starting point.
       */
      const src = p.data.commitments.find((c) => c.id === result.source),
        label = (id) => {
          const c = p.data.commitments.find((x) => x.id === id);
          return c ? `${c.label} ${c.name}` : id;
        },
        moved = [
          ...(src
            ? [
                {
                  id: src.id,
                  teamId: src.owner_team_id,
                  before: result.before[src.id].end,
                  after: result.after[src.id].end,
                  days: M.days(result.before[src.id].end, result.after[src.id].end),
                },
              ]
            : []),
          ...result.affected,
        ],
        at = new Date().toISOString(),
        signed = (n) => `${n > 0 ? "+" : ""}${n} day${Math.abs(n) === 1 ? "" : "s"}`;
      s.notifications = s.notifications || [];
      moved.forEach((m, i) => {
        if (!m.days) return;
        s.notifications.unshift({
          id: `${Date.now()}-${i}`,
          projectId: p.id,
          kind: "forecast",
          commitId: m.id,
          teamIds: [m.teamId],
          pm: false,
          leadership: false,
          by: me.name,
          at,
          title: `${label(m.id)} moved by the program manager's scenario`,
          detail:
            `${M.fmt(m.before)} → ${M.fmt(m.after)} (${signed(m.days)})` +
            (m.id === result.source
              ? ""
              : ` · follows ${label(result.source)} moving to ${M.fmt(result.newForecast)}`),
          rule: "the owning team because their forecast moved with the reviewed scenario",
        });
      });
    }, "Scenario applied to project forecasts");
    onClose();
  }
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="detail-sheet">
        <SheetHeader>
          <div className="sheet-eyebrow">
            <Icon name="GitBranch" />
            <span>WHAT-IF SCENARIO</span>
          </div>
          <SheetTitle>{mode === "move" ? "Move someone" : mode === "away" ? "Someone is away" : "Move a delivery date"}</SheetTitle>
          <SheetDescription>
            {mode === "move"
              ? "Preview what happens to both projects when someone's hours move from one to the other."
              : mode === "away"
              ? "Preview how connected work moves while someone is away."
              : "Adjust a delivery date and preview how it changes connected work."}
          </SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          {M.LIVE && (awayPeople.length > 0 || (movePeople.length > 0 && projectsAll.length > 1)) && (
            <ToggleGroup
              type="single"
              variant="outline"
              className="whatif-mode"
              value={mode}
              onValueChange={(v) => {
                if (!v) return;
                setMode(v as "date" | "away" | "move");
                setResult(null);
              }}
              aria-label="What to change"
            >
              <ToggleGroupItem value="date">Move a date</ToggleGroupItem>
              {awayPeople.length > 0 && <ToggleGroupItem value="away">Someone is away</ToggleGroupItem>}
              {movePeople.length > 0 && projectsAll.length > 1 && <ToggleGroupItem value="move">Move someone</ToggleGroupItem>}
            </ToggleGroup>
          )}
          {mode === "move" ? (
            <>
              <label>
                Who moves
                <Select value={moveId} onValueChange={pickMover}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a person" />
                  </SelectTrigger>
                  <SelectContent>
                    {movePeople.map((x) => (
                      <SelectItem key={x.id} value={x.id}>
                        {x.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <div className="form-grid">
                <label>
                  From project
                  <Select value={moveFromP} onValueChange={(v) => { setMoveFromP(v); setMoveToP(projectsAll.find((x) => x.id !== v)?.id || ""); setResult(null); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projectsAll.map((x) => (
                        <SelectItem key={x.id} value={x.id}>
                          {x.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label>
                  To project
                  <Select value={moveToP} onValueChange={(v) => { setMoveToP(v); setResult(null); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projectsAll.map((x) => (
                        <SelectItem key={x.id} value={x.id} disabled={x.id === moveFromP}>
                          {x.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              </div>
              <div className="form-grid three">
                <label>
                  First day
                  <Input type="date" value={moveStart} onChange={(e) => { setMoveStart(e.target.value); setResult(null); }} />
                </label>
                <label>
                  Last day
                  <Input type="date" value={moveEnd} onChange={(e) => { setMoveEnd(e.target.value); setResult(null); }} />
                </label>
                <label>
                  Hours a week
                  <Input type="number" min="1" placeholder="All of them" value={moveHours} onChange={(e) => { setMoveHours(e.target.value); setResult(null); }} />
                </label>
              </div>
              <Button onClick={preview} disabled={!moveReady} className="wide">
                Preview impact
                <Icon name="ArrowRight" />
              </Button>
            </>
          ) : mode === "away" ? (
            <>
              <label>
                Who is away
                <Select
                  value={awayId}
                  onValueChange={(v) => {
                    setAwayId(v);
                    setResult(null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a person" />
                  </SelectTrigger>
                  <SelectContent>
                    {awayPeople.map((x) => (
                      <SelectItem key={x.id} value={x.id}>
                        {x.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <div className="form-grid three">
                <label>
                  First day away
                  <Input type="date" value={awayFrom} onChange={(e) => { setAwayFrom(e.target.value); setResult(null); }} />
                </label>
                <label>
                  Last day away
                  <Input type="date" value={awayTo} onChange={(e) => { setAwayTo(e.target.value); setResult(null); }} />
                </label>
                <label>
                  Cover found (hours)
                  <Input type="number" min="0" value={cover} onChange={(e) => { setCover(Math.max(0, +e.target.value)); setResult(null); }} />
                </label>
              </div>
              <Button onClick={preview} disabled={!awayReady} className="wide">
                Preview impact
                <Icon name="ArrowRight" />
              </Button>
            </>
          ) : (
          <>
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
                {/*
                  29 Sep 2026: the open deliverables in code order (C-05, C-08,
                  C-14 …), the natural sort the Timeline already uses
                  (TimelineBoard.tsx), so a code is found by scanning; the code
                  sits before each name, as in the Deliverables list.
                */}
                {p.data.commitments
                  .filter((c) => !M.done(c) && c.state !== "CANCELLED")
                  .slice()
                  .sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true }))
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="item-code">{c.label}</span>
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
            {/* h37 (R6): the typed date is not a working day for the owning team. */}
            {M.LIVE && result?.typedForecast && result.newForecast !== result.typedForecast && (
              <span className="permission-note tight">
                <Icon name="Info" size={15} />
                <span>
                  {M.fmt(result.typedForecast)} is not a working day for {M.team(ownerTeam)?.name || "this team"}; the
                  forecast is {M.fmt(result.newForecast)}, the next working day.
                </span>
              </span>
            )}
          </label>
          <Button onClick={preview} disabled={!id || !date} className="wide">
            Preview impact
            <Icon name="ArrowRight" />
          </Button>
          </>
          )}
          {/* 19 Nov 2026 (product owner): the scheduling-rule note is removed; the sheet shows results, not rules. */}
          {result && (
            <>
              {/* h81 (round 13): the answer in one sentence, before the numbers. */}
              {headline && (
                <p className="scenario-headline" aria-live="polite">
                  {headline.lead} {headline.moves}, and{" "}
                  <b className={headline.late ? "late" : ""}>{headline.launch}</b>.
                  {(headline as any).also ? ` ${(headline as any).also}` : ""}
                </p>
              )}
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
                    h11 (round 2) put the internal limit here as one line; P4
                    replaces it with the guardrail below, which shows the same
                    limit as a position among the buffer days (P1/P3 only).
                  */}
                </Card>
              </div>
              <Guardrail p={p} result={result} hardStop={hardStop} bufferPolicy={bufferPolicy} />
              {/*
                h81 (round 13): the ripple trace replaces the flat "Downstream
                impact" list. The changed deliverable first, then each wave of
                work that waits on the wave above, then go-live. The rows are the
                same rows, with the same "waits for …" reason (h41).
              */}
              {/* 19 Nov 2026 (product owner): no subtitle; the headline above says what moves. */}
              <Head title="The ripple" />
              {(() => {
                const src = p.data.commitments.find((c) => c.id === result.source),
                  srv = result.server?.schedule?.sources?.[result.source],
                  srcBefore = srv?.before || result.before?.[result.source]?.end,
                  shift = M.days(result.launchBefore, result.launchAfter),
                  launchGate = result.gates?.find?.((g) => g.id === why?.launchId),
                  // Go-live sits after the last wave with work ending by the
                  // launch; later waves (post-launch reviews) follow it.
                  liveAt = goLiveIndex(trace, result.launchAfter),
                  // 19 Nov 2026 (product owner): a row is the deliverable, its team
                  // and its dates; the "waits for …" line and the day counts are
                  // removed (the wave a row sits in already says what it waits on).
                  row = (c) => (
                    <div className="impact-row" key={c.id}>
                      <div>
                        <strong>{c.label ? `${c.label} ${c.name}` : c.name}</strong>
                        <small>{M.team(c.teamId)?.name}</small>
                      </div>
                      <span>
                        {M.fmt(c.before)} → {M.fmt(c.after)}
                      </span>
                    </div>
                  ),
                  // One wave of the trace: its number, what it waits on, its rows.
                  wave = (group: any[], i: number, order: number, afterLive = false) => (
                    <li className="ripple-step" key={i} style={{ ["--wave" as any]: order }}>
                      <span className="ripple-dot" aria-hidden="true">
                        {i + 1}
                      </span>
                      <div className="ripple-step-body">
                        <small className="ripple-eyebrow">
                          Ripple {i + 1} · waits on {i === 0 ? src?.label || (result.away || result.move)?.name.split(" ")[0] || "the change" : `ripple ${i}`}
                          {afterLive ? " · after go-live" : ""}
                        </small>
                        {group.map((c) => row(c))}
                      </div>
                    </li>
                  );
                return (
                  <ol className="ripple-trace">
                    <li className="ripple-step source" style={{ ["--wave" as any]: 0 }}>
                      <span className="ripple-dot" aria-hidden="true">
                        <Icon name="GitBranch" size={12} />
                      </span>
                      <div className="ripple-step-body">
                        <small className="ripple-eyebrow">The change</small>
                        {result.move && (
                          <div className="impact-row">
                            <div>
                              <strong>{result.move.name} moves to {projectName(result.move.toP)}</strong>
                              <small>{result.move.hours ? `${result.move.hours} h a week` : "All their hours"} from {projectName(result.move.fromP)}</small>
                            </div>
                            <span>
                              {M.fmt(result.move.from)} – {M.fmt(result.move.to)}
                            </span>
                          </div>
                        )}
                        {result.away && (
                          <div className="impact-row">
                            <div>
                              <strong>{result.away.name} away</strong>
                              <small>{result.away.cover > 0 ? `${result.away.cover} h covered` : "No cover"}</small>
                            </div>
                            <span>
                              {M.fmt(result.away.from)} – {M.fmt(result.away.to)}
                            </span>
                          </div>
                        )}
                        {src &&
                          row({
                            id: src.id,
                            label: src.label,
                            name: src.name,
                            teamId: src.owner_team_id,
                            before: srcBefore,
                            after: result.newForecast,
                          })}
                      </div>
                    </li>
                    {trace.slice(0, liveAt).map((group, i) => wave(group, i, i + 1))}
                    <li
                      className={"ripple-step end" + (shift > 0 ? " late" : "")}
                      style={{ ["--wave" as any]: liveAt + 1 }}
                    >
                      <span className="ripple-dot" aria-hidden="true">
                        <Icon name="Flag" size={12} />
                      </span>
                      <div className="ripple-step-body">
                        <small className="ripple-eyebrow">Go-live</small>
                        <div className="impact-row">
                          <div>
                            <strong>{launchGate ? `${launchGate.label} ${launchGate.name}` : "Launch"}</strong>
                          </div>
                          <span>
                            {shift ? (
                              <>
                                {M.fmt(result.launchBefore)} → {M.fmt(result.launchAfter)}
                              </>
                            ) : (
                              <>Holds {M.fmt(result.launchAfter)}</>
                            )}
                          </span>
                        </div>
                      </div>
                    </li>
                    {trace.slice(liveAt).map((group, j) => wave(group, liveAt + j, liveAt + j + 2, true))}
                  </ol>
                );
              })()}
              {why && why.gates.some((g) => g.id !== why.launchId) && (
                <>
                  {/* 19 Nov 2026 (product owner): name and dates only, like the trace. */}
                  <Head title="Checkpoints" />
                  {why.gates.filter((g) => g.id !== why.launchId).map((g) => (
                    <div className="impact-row" key={g.id}>
                      <div>
                        <strong>{g.title}</strong>
                      </div>
                      <span>
                        {M.fmt(g.before)} → {M.fmt(g.after)}
                      </span>
                    </div>
                  ))}
                  {/* h81: "Launch stays" is now the go-live step at the end of the ripple trace. */}
                </>
              )}
              {!result.away && !result.move && (
              <>
              <Head
                title="Resource option"
                subtitle="Add hours to the deliverable and estimate what they cost"
              />
              <div className={"form-grid" + (canSeeCost && !M.LIVE ? " three" : "")}>
                <label>
                  Hours / week
                  <Input
                    type="number"
                    min="0"
                    value={hours}
                    onChange={(e) => setHours(Math.max(0, +e.target.value))}
                  />
                </label>
                {canSeeCost && !M.LIVE && (
                  <label>
                    Hourly rate ($)
                    <Input
                      type="number"
                      min="0"
                      value={rate}
                      onChange={(e) => setRate(Math.max(0, +e.target.value))}
                    />
                  </label>
                )}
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
                <span>{canSeeCost ? "Estimated additional cost" : "Additional support"}</span>
                <strong>
                  {canSeeCost
                    ? M.money(cost)
                    : `${hours * weeks}h over ${weeks} week${weeks === 1 ? "" : "s"}`}
                </strong>
              </div>
              {/*
                7 Oct 2026: "Request decision" (a support request for leadership
                to approve) is removed with the decision requests; budget
                changes go through the project's Budget revision tab.
              */}
              <div className="scenario-actions">
                {M.can(me, "apply_forecast") && (
                  <Button onClick={() => (limitBreach > 0 ? setConfirm(true) : apply())}>
                    Apply forecast
                    <Icon name="Check" />
                  </Button>
                )}
              </div>
              {!M.can(me, "apply_forecast") && (
                <p className="permission-note">
                  Program managers can apply forecast changes.
                </p>
              )}
              </>
              )}
              <Dialog open={confirm} onOpenChange={setConfirm}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Apply a forecast past the internal limit?</DialogTitle>
                    <DialogDescription>
                      This scenario lands on {M.fmt(result.launchAfter)},{" "}
                      {limitBreach} day{limitBreach === 1 ? "" : "s"} after the internal limit of{" "}
                      {hardStop ? M.fmt(hardStop.date_value) : "—"}. Relief from the limit is
                      leadership's decision; applying records the forecast, it does not grant
                      relief.
                    </DialogDescription>
                  </DialogHeader>
                  {M.LIVE && (
                    <label className="confirm-reason">
                      Reason, kept with the applied scenario
                      <Textarea
                        value={reason}
                        placeholder="Why apply past the internal limit?"
                        onChange={(e) => setReason(e.target.value)}
                      />
                    </label>
                  )}
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setConfirm(false)}>
                      Cancel
                    </Button>
                    <Button
                      disabled={M.LIVE && !reason.trim()}
                      onClick={() => {
                        if (!M.LIVE) setConfirm(false);
                        apply();
                      }}
                    >
                      Apply anyway
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
