import React, { useState, useEffect, useRef, useMemo } from "react";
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
import { Icon, Person, Status, Head } from "./App";
import * as M from "./model";
import { act } from "./api/live";
import { AddPersonForm } from "./Intake";
import { del, get, post } from "./api/client";
export function TeamPanel({
  id,
  onClose,
  state,
  me,
  p,
  update,
  openCommit,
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
// Availability, free hours and skill for one org-chart node (P16).
function OrgProps({ r }: any) {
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
/*
 * P12: who is away, who covers, and the re-forecast that follows — offered,
 * never applied on its own. The people are the owning team's members; the
 * dates default to the away person's own availability record when there is
 * one, so the common case needs no typing.
 */
/*
 * Q11 (Aneesh, 28 Sep 2026; golden rules D04 and D12): the manager may change
 * the ramp-up curve for this resource change only, before the re-forecast
 * runs. form.rampCurve holds the typed percentages for the weeks before full
 * productivity; the final 100 % is fixed, because the server applies the same
 * rule as the program-wide default (ramp.py validate_curve: shares rising week
 * by week, ending at 1). null means the program manager's default applies.
 * The curve used is sent with the preview and stored with the saved check-in.
 */
const rampCurveOf = (form) =>
  form.coverId && form.coverFamiliarity === "NEW_TO_PROJECT" && Array.isArray(form.rampCurve)
    ? [...form.rampCurve.map((v) => Number(v) / 100), 1]
    : null;
/*
 * h42 (intuitiveness pass, 29 Sep 2026): which week of an edited ramp-up breaks
 * the server's rule (ramp.py validate_curve: every week above 0 % and at most
 * 100 %, never below the week before, ending at 100 %), so the team manager is
 * told the week to fix instead of the rule in general. The server still checks.
 */
const curveProblem = (weeks) => {
  for (let i = 0; i < weeks.length; i++) {
    const v = Number(weeks[i]);
    if (weeks[i] === "" || !Number.isFinite(v) || v <= 0 || v > 100)
      return { week: i, text: `Week ${i + 1} needs a share above 0 % and at most 100 %` };
    if (i > 0 && v < Number(weeks[i - 1]))
      return {
        week: i,
        text: `Week ${i + 1} (${v} %) is below week ${i} (${Number(weeks[i - 1])} %); each week is at least the week before`,
      };
  }
  return null;
};
function ResourceChange({ c, form, setForm, disabled }: any) {
  const team = M.team(c.owner_team_id),
    members = team?.members || [],
    away = members.find((m) => m.id === form.awayId) || null,
    cover = members.find((m) => m.id === form.coverId) || null,
    record = away?.availability?.find((a) => a.to >= M.SNAPSHOT) || away?.availability?.[0] || null,
    from = form.awayFrom || record?.from || "",
    to = form.awayTo || record?.to || "",
    /*
     * c6-05 (slice 6, 19 Sep 2026): the share of covered days is shown as a
     * number the owning team manager can change before applying, because the
     * engineering-manager sponsor accepted a stated assumption only on the
     * condition that it can be changed (18 Sep, 19:39; 14:24). The default
     * stays in model.js COVER_FACTOR and in the data package's assumption
     * register; a change lives in this update only and is saved with it
     * (resource_change.factor_pct), so nobody edits a global assumption from
     * a deliverable form. The block says "rule", not "suggested": a figure
     * the system computes is business logic, not a recommendation
     * (engineering-manager sponsor, 42:09).
     */
    factorPct =
      form.coverFactor === "" || form.coverFactor == null ? null : Number(form.coverFactor),
    suggestion = M.LIVE
      ? null
      : M.coverSuggestion(
          c,
          away,
          cover,
          from,
          to,
          factorPct == null ? undefined : factorPct / 100,
        );
  /*
   * Stage 3 (golden rule D04): against the backend the re-forecast comes from
   * the ramp-up rule on the server, not the cover factor above. A familiar
   * cover contributes fully from day one; a cover new to this project ramps
   * 50, 75, 90, 100 % by working week (the assumption the program manager
   * maintains). Blank means familiar, and the block says so. The suggestion
   * is a proposal: nothing moves until the manager saves a forecast.
   */
  const [live, setLive] = useState<any>(null),
    familiarity = form.coverFamiliarity || "FAMILIAR",
    curve = rampCurveOf(form),
    curveKey = curve ? curve.join(",") : "",
    defaultCurve = M.rampDefault(),
    // What the week inputs show: the typed values, or the default without its final 100 %.
    shownCurve = Array.isArray(form.rampCurve)
      ? form.rampCurve
      : defaultCurve.slice(0, -1).map((x) => String(Math.round(x * 100))),
    problem =
      form.coverId && familiarity === "NEW_TO_PROJECT" && Array.isArray(form.rampCurve)
        ? curveProblem(form.rampCurve)
        : null,
    refused = !!problem || (!!live?.error && !!curve);
  useEffect(() => {
    if (!M.LIVE || !form.awayId || !from || !to) {
      setLive(null);
      return;
    }
    const timer = setTimeout(() => {
      post(`/deliverables/${c.id}/resource-change/preview`, {
        away_person_id: form.awayId,
        cover_person_id: form.coverId || null,
        cover_familiarity: form.coverId ? familiarity : "UNSPECIFIED",
        from,
        to,
        ...(curve ? { ramp_curve: curve } : {}),
      })
        .then(setLive)
        .catch((e) => setLive({ error: e.message }));
    }, 250);
    return () => clearTimeout(timer);
  }, [c.id, form.awayId, form.coverId, from, to, familiarity, curveKey]);
  return (
    <div className="resource-change">
      <div className="form-grid">
        <label>
          Who is away
          <Select
            value={form.awayId || ""}
            onValueChange={(v) =>
              setForm({ ...form, awayId: v, awayFrom: "", awayTo: "", coverFactor: "" })
            }
            disabled={disabled}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose a person" />
            </SelectTrigger>
            <SelectContent>
              {members.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name} · {m.seniority.toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label>
          Who covers
          <Select
            value={form.coverId || "none"}
            onValueChange={(v) =>
              setForm({ ...form, coverId: v === "none" ? "" : v, coverFactor: "" })
            }
            disabled={disabled}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No cover</SelectItem>
              {members
                .filter((m) => m.id !== form.awayId)
                .map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} · {m.seniority.toLowerCase()}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </label>
        <label>
          Away from
          <Input
            type="date"
            value={from}
            disabled={disabled}
            onChange={(e) => setForm({ ...form, awayFrom: e.target.value })}
          />
        </label>
        <label>
          Away to
          <Input
            type="date"
            value={to}
            disabled={disabled}
            onChange={(e) => setForm({ ...form, awayTo: e.target.value })}
          />
        </label>
      </div>
      {M.LIVE && live && (live.suggested || refused) ? (
        <div className="cover-suggestion">
          <div className="cover-head">
            <Icon name="Info" size={15} />
            <strong>
              {refused ? (
                "Re-forecast by rule: fix the ramp-up below"
              ) : (
                <>
                  Re-forecast by rule {M.fmt(live.current_forecast)} → {M.fmt(live.suggested)}
                  {live.extra_working_days
                    ? ` · +${live.extra_working_days} working day${live.extra_working_days === 1 ? "" : "s"}`
                    : " · no change"}
                </>
              )}
            </strong>
            <span className="assumption-tag">Assumption · editable</span>
          </div>
          <p>{refused ? <span className="amber">{problem ? problem.text : live.error}.</span> : live.explanation}</p>
          {/*
            h42 (intuitiveness pass, 29 Sep 2026): the sentence explains, the
            controls sit under it as labelled fields, like "Who is away" and
            "Who covers" above. With the familiarity and three week shares all
            inside one sentence (the design pass's reading of c6-05) a team
            manager had to read about sixty words to find four controls; c6-05's
            single inline input stays the pattern for one value in a sentence.
          */}
          {form.coverId ? (
            <div className="form-grid cover-controls">
              <label>
                Familiarity with this project
                <Select
                  value={familiarity}
                  onValueChange={(v) => setForm({ ...form, coverFamiliarity: v })}
                  disabled={disabled}
                >
                  <SelectTrigger aria-label="How familiar the cover is with this project">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FAMILIAR">Familiar with the project</SelectItem>
                    <SelectItem value="NEW_TO_PROJECT">New to this project</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              {familiarity === "NEW_TO_PROJECT" && shownCurve.length > 0 ? (
                <fieldset className="ramp-weeks" disabled={disabled}>
                  <legend>Ramp-up by working week</legend>
                  <div>
                    {shownCurve.map((v, i) => (
                      <label key={i}>
                        <Input
                          type="number"
                          min="5"
                          max="100"
                          step="5"
                          aria-label={`Week ${i + 1}: share of the cover's hours that turns into progress (%)`}
                          aria-invalid={problem?.week === i || undefined}
                          value={v}
                          onChange={(e) => {
                            const next = [...shownCurve];
                            next[i] = e.target.value;
                            setForm({ ...form, rampCurve: next });
                          }}
                        />
                        <small>Week {i + 1}</small>
                      </label>
                    ))}
                    <span className="ramp-last">
                      100 %<small>Week {shownCurve.length + 1} on</small>
                    </span>
                  </div>
                  <small>
                    % of the cover's hours that turns into progress; the program manager's default is{" "}
                    {defaultCurve.map((x) => Math.round(x * 100)).join(", ")} %.
                  </small>
                </fieldset>
              ) : null}
            </div>
          ) : null}
          <p>
            {record && !form.awayFrom ? `Dates from ${away.name}'s availability record. ` : ""}
            The forecast is yours: apply this date, or set your own above.
          </p>
          {!disabled && !refused && live.suggested && live.extra_working_days > 0 && (
            <Button type="button" size="sm" variant="outline" onClick={() => setForm({ ...form, forecast: live.suggested })}>
              Apply this date
            </Button>
          )}
        </div>
      ) : M.LIVE ? (
        <p className="permission-note">
          {live?.error || live?.reason
            ? live.error || live.reason
            : "Choose who is away and the dates to see the re-forecast the rule gives."}
        </p>
      ) : suggestion ? (
        <div className="cover-suggestion">
          <div className="cover-head">
            <Icon name="Info" size={15} />
            <strong>
              Re-forecast by rule {M.fmt(suggestion.from)} → {M.fmt(suggestion.to)}
              {suggestion.addDays ? ` · +${suggestion.addDays} day${suggestion.addDays === 1 ? "" : "s"}` : " · no change"}
            </strong>
            <span className="assumption-tag">Assumption · editable</span>
          </div>
          <p>
            {suggestion.pair}:{" "}
            <Input
              type="number"
              min="0"
              max="100"
              step="5"
              className="cover-factor"
              aria-label="Share of the covered working days added to the forecast, in percent"
              value={factorPct == null ? Math.round(suggestion.ruleFactor * 100) : form.coverFactor}
              disabled={disabled}
              onChange={(e) => setForm({ ...form, coverFactor: e.target.value })}
            />
            % of {suggestion.workingDays} working days
            {suggestion.edited ? ` (the rule says ${Math.round(suggestion.ruleFactor * 100)}%)` : ""}.{" "}
            {record && !form.awayFrom
              ? `Dates from ${away.name}'s availability record. `
              : ""}
            The forecast is yours: apply this, or set your own date above.
          </p>
          {!disabled && suggestion.addDays > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setForm({ ...form, forecast: suggestion.to })}
            >
              Apply this date
            </Button>
          )}
        </div>
      ) : (
        <p className="permission-note">
          Choose who is away and the dates to see the re-forecast the rule gives.
        </p>
      )}
    </div>
  );
}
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
      Number(form.done ?? 0) > Number(form.total ?? 1) ||
      Number(form.done ?? 0) < 0 ||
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
    /*
     * c6-10 (slice 6, 19 Sep 2026): a forecast that moves later raises one
     * notification carrying the differential, so the program manager and the
     * downstream owners hear of it in the Inbox instead of finding it by
     * looking. The engineering-manager sponsor, 18 Sep, 21:48: "it can do the
     * differential analysis on the delivery and it can notify the PM"; the
     * cybersecurity sponsor, 28:17: the big picture for everyone, the smaller
     * details not, so a progress-only update or an earlier forecast raises
     * nothing. The differential comes from RippleImpact.simulate on the data
     * as it stands before the write; nothing is stored but the notification
     * itself, and status stays computed (I-13). Recipients follow the P20
     * rule (M.eventRecipients): the owner and every team downstream, and the
     * program manager because a forecast slipped.
     */
    if (M.LIVE) {
      /*
       * Stage 3: the check-in is saved by the server in one transaction: the
       * update (appended, never overwritten), the delivery state under the
       * package's own transition rules, the criteria, the resource change, and
       * the notification with the differential when the forecast slipped (D12).
       */
      const body: any = {
        // The inputs show 0 of 1 until someone types, so those are the values sent.
        done: Number(form.done ?? 0),
        total: Number(form.total ?? 1),
        forecast_end: form.forecast,
        reason: form.reason || "ON_PLAN",
        note: form.narrative || null,
        lifecycle: form.state,
        criteria: Object.fromEntries((form.criteria || []).map((x) => [x.id, x.state])),
        based_on_update_id: c.latest_update?.update_id || null,
      };
      if (form.reason === "CAPACITY_LOST" && form.awayId) {
        const team = M.team(c.owner_team_id),
          rec = team?.members.find((m) => m.id === form.awayId)?.availability?.find((a) => a.to >= M.SNAPSHOT);
        body.resource_change = {
          away_person_id: form.awayId,
          cover_person_id: form.coverId || null,
          cover_familiarity: form.coverId ? form.coverFamiliarity || "FAMILIAR" : "UNSPECIFIED",
          // Q11: the curve set for this change, stored with the check-in as evidence.
          ...(rampCurveOf(form) ? { ramp_curve: rampCurveOf(form) } : {}),
          from: form.awayFrom || rec?.from,
          to: form.awayTo || rec?.to,
        };
      }
      act(() => post(`/deliverables/${c.id}/checkins`, body), (out) =>
        out?.notes?.length ? `Deliverable update saved · ${out.notes[0]}` : "Deliverable update saved",
      ).then((out) => out && onClose());
      return;
    }
    const before = c.latest_update?.forecast || c.planned_end,
      slipped = form.forecast > before;
    let sim = null;
    if (slipped)
      try {
        sim = (window as any).RippleImpact.simulate(p.data, c.id, form.forecast);
      } catch {
        sim = null;
      }
    update((s) => {
      const item = s.projects
        .find((x) => x.id === p.id)
        .data.commitments.find((x) => x.id === id);
      item.state = form.state;
      item.latest_update = {
        ...item.latest_update,
        done: Number(form.done ?? 0),
        total: Number(form.total ?? 1),
        forecast: form.forecast,
        narrative: form.narrative,
        reason: form.reason || "ON_PLAN",
        as_of: p.data.meta.snapshot_at,
      };
      item.acceptance_criteria = form.criteria;
      // P12: the resource change is recorded alongside the update that
      // carries it, so the narrative and the reason code are not the only
      // trace of why the date moved.
      if (form.reason === "CAPACITY_LOST" && form.awayId) {
        const team = M.team(item.owner_team_id),
          who = (n) => team?.members.find((m) => m.id === n)?.name || null;
        item.latest_update.resource_change = {
          away: who(form.awayId),
          cover: who(form.coverId) || null,
          from: form.awayFrom || null,
          to: form.awayTo || null,
          // c6-05: the share of covered days the manager used, when they
          // changed it from the rule's default; null means the default.
          factor_pct:
            form.coverFactor === "" || form.coverFactor == null
              ? null
              : Number(form.coverFactor),
        };
      }
      if (slipped) {
        const delta = M.days(before, form.forecast),
          r = M.eventRecipients({ kind: "forecast", commitment_id: c.id, delta }, p.data),
          downstream = sim ? sim.affected.length : 0;
        s.notifications = s.notifications || [];
        s.notifications.unshift({
          id: Date.now(),
          projectId: p.id,
          kind: "forecast",
          commitId: c.id,
          teamIds: r.teamIds,
          pm: r.pm,
          leadership: false,
          by: me.name,
          at: new Date().toISOString(),
          title: `${c.label} ${c.name} forecast moved`,
          detail:
            `Forecast ${M.fmt(before)} → ${M.fmt(form.forecast)} (+${delta} day${delta === 1 ? "" : "s"})` +
            ` · ${downstream} downstream deliverable${downstream === 1 ? "" : "s"}` +
            (sim && sim.launchAfter !== sim.launchBefore
              ? ` · launch ${M.fmt(sim.launchBefore)} → ${M.fmt(sim.launchAfter)}`
              : " · launch forecast unchanged"),
          rule: r.rule,
        });
      }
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
              {/*
                P12 (wireframe build, 18 Sep 2026): log a resource change.
                The sponsors' own worked example (28 Aug) is a senior going on
                leave with a junior covering, and the deliverable taking
                longer. Choosing a reason of "capacity lost" opens this block:
                who is away, who covers, and the dates. The re-forecast is
                offered as a suggestion with its rule in plain words, because
                the size of a delay is an assumption, not a record, and the
                forecast belongs to the owning team manager (03_… §4.3) —
                nothing moves until they apply it, and they can edit the date
                afterwards. The availability record and seniority come from
                the bundle; M.coverSuggestion holds the rule.
              */}
              <label>
                Reason
                <Select
                  value={form.reason || "ON_PLAN"}
                  onValueChange={(reason) => setForm({ ...form, reason })}
                  disabled={!can}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(M.REASON_WORDS).map(([v, label]) => (
                      <SelectItem key={v} value={v}>
                        {label as string}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              {form.reason === "CAPACITY_LOST" && (
                <ResourceChange
                  c={c}
                  form={form}
                  setForm={setForm}
                  disabled={!can}
                />
              )}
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
    [reason, setReason] = useState("");
  /*
   * ERD v2, step 4 (25 Sep 2026): a what-if is a scenario record. Its id is
   * the question itself (project, deliverable, proposed date), so a decision
   * raised for a scenario and a forecast applied for the same scenario, even
   * days apart, land on one record. The engineering-manager sponsor, 18 Sep,
   * 33:58: "What happens if I put someone else on it? What happens if I cut
   * them to half? ... it can propose and then I can choose"; 21:48: the
   * differential analysis is what is proposed and the program manager is
   * told. The impact itself stays computed (I-13); the record carries the
   * question, the proposed changes and the decision.
   */
  const scenarioId = useMemo(
    () => (result ? `SCN:${p.id}:${result.source}:${result.newForecast}` : ""),
    [result, p.id],
  );
  const nameOf = (cid) => {
    const c = p.data.commitments.find((x) => x.id === cid);
    return c ? `${c.label} ${c.name}` : cid;
  };
  const scenarioChanges = () =>
    result
      ? [
          {
            target_type: "deliverable",
            target_id: result.source,
            field: "forecast",
            proposed_value: result.newForecast || result.after?.[result.source]?.end || date,
          },
          {
            target_type: "allocation",
            target_id: p.data.commitments.find((c) => c.id === result.source)?.owner_team_id || null,
            field: "hours_per_week",
            proposed_value: Number(hours) || 0,
            weeks: Number(weeks) || 0,
          },
        ]
      : [];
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
      ends = s.after_ends || {},
      endOf = (cid) => ends[cid] || byId[cid]?.forecast?.end || byId[cid]?.planned_end,
      waitsFor = (cid, lag = 0) =>
        `waits for ${byId[cid].label}, now ends ${M.fmt(endOf(cid))}${lag ? `, then a ${lag}-working-day lag` : ""}`,
      byDeliverable = {};
    for (const a of s.affected) {
      const dep = p.data.dependencies.find((d) => d.id === a.via),
        pred = dep && byId[dep.predecessor];
      if (pred) byDeliverable[a.id] = waitsFor(pred.id, dep.lag_days);
    }
    // schedule.sources is keyed by deliverable id (services/schedule.py), so
    // the moved set is its keys plus every affected deliverable.
    const moved = [...Object.keys(s.sources || {}), ...s.affected.map((a) => a.id)];
    const gates = s.gates
      .filter((g) => g.before !== g.after)
      .map((g) => {
        // A checkpoint waits for the last of the work that feeds it; the
        // latest-ending moved deliverable among its feeders is the one to name.
        const driver = moved
          .filter((cid) => (byId[cid]?.feeds_milestones || []).includes(g.id))
          .sort((x, y) => String(endOf(y)).localeCompare(String(endOf(x))))[0];
        return {
          id: g.id,
          title: `${g.label} ${g.name}`,
          before: g.before,
          after: g.after,
          days: g.calendar_days,
          workingDays: g.working_days,
          reason: driver ? waitsFor(driver) : "",
        };
      });
    // The server moved no launch date, so every moved deliverable either has
    // no path to go-live or still ends in time for it (AM-32 gave the cutover
    // chain a path, so "no path" alone would not be true).
    const launchStays =
      (s.affected.length || gates.length) && s.launch_before === s.launch_after ? s.launch_after : null;
    return { byDeliverable, gates, launchStays };
  }, [result, p.data]);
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
    liveChanges = (withSupport: boolean) => [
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
      source: id,
      // h37 (A/B round 6): the date the server will use. A weekend or company
      // holiday rolls to the owner's next working day (D01; 25 Sep, 7:21-8:00:
      // "it's always the next business day"), so the sheet shows that date,
      // not the one typed, and says why below the field.
      newForecast: r.schedule.after_ends?.[id] || date,
      typedForecast: date,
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
    livePreview = (report: boolean) =>
      post(`/projects/${p.id}/scenarios/preview`, { changes: liveChanges(true) })
        .then((r) => setResult(toResult(r)))
        .catch((e) => report && toast.error(e.message));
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
    if (!open || !id || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const timer = setTimeout(() => {
      if (M.LIVE) return livePreview(false);
      try {
        setResult((window as any).RippleImpact.simulate(p.data, id, date));
      } catch {
        /* invalid input: keep the last result, the button reports errors */
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [open, id, date, p.data, hours, weeks]);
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
      /*
       * ERD v2, step 4: the decision raised for this scenario, if there is
       * one, records that the program manager applied it (state Applied,
       * applied_by, applied_at). The forecast writes above and the c6-11
       * notifications are unchanged; this is the record of the choice.
       */
      const d = (s.decisions || []).find((x) => x.scenario_id && x.scenario_id === scenarioId);
      if (d) {
        d.state = "Applied";
        d.applied_by = me.id;
        d.applied_at = at;
      }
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
          <div className="permission-note">
            <Icon name="Info" size={16} />
            {M.LIVE
              ? "Uses working-day dependencies (weekends and the six company holidays are skipped) and available schedule slack. Resource optimization is not included."
              : "Uses calendar-day dependencies and available schedule slack. Resource optimization is not included."}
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
                    h11 (round 2) put the internal limit here as one line; P4
                    replaces it with the guardrail below, which shows the same
                    limit as a position among the buffer days (P1/P3 only).
                  */}
                </Card>
              </div>
              <Guardrail p={p} result={result} hardStop={hardStop} bufferPolicy={bufferPolicy} />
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
                    <strong>{c.label ? `${c.label} ${c.name}` : c.name}</strong>
                    <small>{M.team(c.teamId)?.name}</small>
                    {why?.byDeliverable[c.id] && <small className="reason">{why.byDeliverable[c.id]}</small>}
                  </div>
                  <span>
                    {M.fmt(c.before)} → {M.fmt(c.after)}
                    <small className="amber">
                      {c.days > 0 ? "+" : ""}
                      {c.days} days
                      {c.workingDays != null ? ` · ${c.workingDays > 0 ? "+" : ""}${c.workingDays} working` : ""}
                    </small>
                  </span>
                </div>
              ))}
              {why && (why.gates.length > 0 || why.launchStays) && (
                <>
                  <Head title="Checkpoints" subtitle="Each checkpoint waits for the last of its work to finish" />
                  {why.gates.map((g) => (
                    <div className="impact-row" key={g.id}>
                      <div>
                        <strong>{g.title}</strong>
                        {g.reason && <small className="reason">{g.reason}</small>}
                      </div>
                      <span>
                        {M.fmt(g.before)} → {M.fmt(g.after)}
                        <small className="amber">
                          {g.days > 0 ? "+" : ""}
                          {g.days} days · {g.workingDays > 0 ? "+" : ""}
                          {g.workingDays} working
                        </small>
                      </span>
                    </div>
                  ))}
                  {why.launchStays && (
                    <div className="impact-row">
                      <div>
                        <strong>Launch</strong>
                        <small className="reason">
                          The moved work either does not lead to go-live or still ends in time for it
                        </small>
                      </div>
                      <span>Stays {M.fmt(why.launchStays)}</span>
                    </div>
                  )}
                </>
              )}
              {why && (result.affected.length > 0 || why.gates.length > 0) && (
                <div className="permission-note tight">
                  <Icon name="Info" size={15} />
                  <span>
                    Rules used: working days only, with weekends and the six company holidays skipped; a deliverable
                    starts the working day after the work it waits for ends and keeps its own working days; slack is
                    used before any date moves.
                  </span>
                </div>
              )}
              <Head
                title="Resource option"
                subtitle="Estimate additional support for a decision request"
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
              <p className="muted">
                This {canSeeCost ? "cost" : "support"} option does not automatically shorten
                the schedule.
              </p>
              <div className="scenario-actions">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (M.LIVE) {
                      act(
                        () =>
                          post(`/projects/${p.id}/scenarios`, {
                            changes: liveChanges(true),
                            question: `Support for ${nameOf(id)}: ${hours}h a week for ${weeks} week${weeks === 1 ? "" : "s"}`,
                          }),
                        // D07: only a scenario that adds cost goes to leadership; the
                        // server opens that decision and says so in budget_approval.
                        (out) =>
                          out?.budget_approval
                            ? "Decision request added to leadership's inbox"
                            : "Scenario proposed · it adds no cost, so no leadership decision is needed",
                      ).then((out) => out && onClose());
                      return;
                    }
                    update(
                      (s) =>
                        s.decisions.unshift({
                          id: Date.now(),
                          projectId: p.id,
                          name: `Support for ${p.data.commitments.find((c) => c.id === id)?.name}`,
                          person: me.name,
                          cost,
                          // c6-03: the hours behind the cost, so a team
                          // manager's Inbox row can read hours, not money.
                          hours,
                          weeks,
                          state: "Pending",
                          scenario: result,
                          // ERD v2, step 4: the scenario record's own fields.
                          kind: "SCENARIO",
                          scenario_id: scenarioId,
                          requested_by: me.id,
                          requested_at: new Date().toISOString(),
                          source: "MANAGER",
                          question: `What if ${nameOf(result.source)} moves to ${M.fmt(result.newForecast || date)}?`,
                          changes: scenarioChanges(),
                        }),
                      "Decision request added to inbox",
                    );
                    onClose();
                  }}
                >
                  Request decision
                </Button>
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
