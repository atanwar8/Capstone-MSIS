/*
 * Workspace adapter (Stage 3, golden rules D05, D06, D11).
 *
 * The backend returns one workspace per person (GET /api/workspace), already
 * redacted for that person: a team manager's copy has no budget, cost, rates,
 * buffer or hard stop in it at all (D06). This module turns it into the shapes
 * the screens were built on (the bundle, the history, the assignments and the
 * allocations that ripple-ui/src/data used to hold), so the components keep
 * their data access and the design does not change (D11).
 *
 * What changes underneath, and why:
 * - Teams are the fourteen teams of the data itself (D05 as amended). Each
 *   keeps its short id ("search", "qa") from the server's `slug`, and its
 *   record id (TM-06, TM-08) as `sourceId`. The earlier split of ten source
 *   teams by array position is gone.
 * - Every value a screen must not compute on its own arrives computed:
 *   deliverable health with its reason, gate outcomes and signers, attention
 *   items, the forecast schedule in working days (D01), capacity and demand
 *   per person per day (D02) and, for privileged roles only, cost (D03).
 * Nothing here calculates a business rule.
 */

export function adapt(ws) {
  const slugOf = Object.fromEntries(ws.teams.map((t) => [t.id, t.slug]));
  const slug = (id) => (id && slugOf[id]) || id;
  const personaByPerson = Object.fromEntries(ws.personas.map((p) => [p.person_id, p]));
  const userOfPerson = Object.fromEntries(
    (ws.history.users || []).filter((u) => u.person_id).map((u) => [u.person_id, u.id]),
  );

  // Teams, in the sidebar's order, with their members (engineers and the pool).
  const teams = ws.teams.map((t) => ({
    id: t.slug,
    name: t.name,
    sourceId: t.id,
    icon: t.icon,
    manager: t.manager,
    title: t.manager_title,
    managers: t.managers,
    purpose: t.capability,
    team_type: t.team_type,
    calendar_id: t.calendar_id,
    working_weekdays: t.working_weekdays,
    members: t.members.map((m) => ({
      ...m,
      on_leave: (m.availability || []).some((a) => a.from <= ws.meta.as_of && a.to >= ws.meta.as_of),
    })),
  }));

  // The bundle's team shape (source.teams), which the history helpers read.
  const sourceTeams = ws.teams.map((t) => ({
    id: t.id,
    label: t.label,
    name: t.name,
    capability: t.capability,
    manager: t.manager,
    manager_title: t.manager_title,
    org: { manager: { name: t.manager, title: t.manager_title, team_id: t.id }, members: t.members },
  }));

  // The people who can be chosen in the persona switcher, with their roles.
  const personas = ws.personas.map((p) => ({
    id: p.user_id,
    person_id: p.person_id,
    name: p.name,
    title: p.title || "",
    roles: p.roles.map((r) => ({
      id: r.id,
      role: r.role,
      team_id: r.team_id,
      teams: r.team_id ? [slug(r.team_id)] : [],
      milestone_id: r.milestone_id,
      launch_id: r.project_id,
    })),
    view: p.view,
    role: p.view,
    teams: (p.teams || []).map(slug),
    privileged: p.privileged,
    has_login: true,
  }));

  const snapshotAt = ws.meta.as_of + "T18:00:00Z";
  const projects = ws.projects.map((pr) => {
    const d = ws.project_data[pr.id];
    const commitments = d.commitments.map((c) => ({
      ...c,
      source_team_id: c.owner_team_id,
      owner_team_id: slug(c.owner_team_id),
    }));
    // The owner is who created the project; the seeded launch was created by the
    // fixture author, so it is shown with the program manager who runs it.
    const creator =
      (ws.history.users || []).find((u) => u.id === pr.created_by) ||
      ws.personas.find((x) => x.roles.some((r) => r.role === "PROGRAM_MANAGER"));
    return {
      id: pr.id,
      name: pr.short_name || pr.name,
      fullName: pr.name,
      subtitle: pr.subtitle || pr.kind?.replaceAll("_", " ").toLowerCase(),
      kind: pr.kind, // h49: the page eyebrow names the project's kind
      description: pr.description,
      owner: creator?.name || "",
      start: pr.start,
      target: pr.target,
      teamIds: pr.team_ids.map(slug),
      isBaseline: !!pr.is_baseline,
      state: pr.state,
      revision: pr.revision,
      approvedBudget: pr.approved_budget,
      plans: (ws.plans || []).filter((pl) => pl.project_id === pr.id).map((pl) => ({ ...pl, team: slug(pl.team_id) })),
      data: {
        meta: { snapshot_at: snapshotAt, synthetic: true, project_id: pr.id },
        reference: { readiness_domains: [] },
        phases: d.phases,
        // D08: a gate counts as passed when its sign-offs roll up to PASSED on the
        // server, not because a state was typed; `state` carries that, so every
        // screen that asks "has this gate passed?" agrees with the server. The
        // package's own recorded state stays in `recorded_state`.
        milestones: d.milestones.map((ms) => ({
          ...ms,
          recorded_state: ms.state,
          state: ms.kind === "GATE" ? (ms.outcome === "PASSED" ? "PASSED" : ms.state === "PASSED" ? "OPEN" : ms.state) : ms.state,
        })),
        teams,
        commitments,
        dependencies: d.dependencies,
        handoffs: d.handoffs,
        approvals: d.approvals,
        impediments: d.impediments,
        constraints: d.constraints,
        readiness_requirements: d.readiness_requirements,
        attention: d.attention,
        status: d.status,
        schedule: d.schedule,
        cost: d.cost || null,
        pending_decisions: d.pending_decisions || [],
        team_health: Object.fromEntries(Object.entries(d.team_health || {}).map(([k, v]) => [slug(k), v])),
      },
    };
  });

  // The history collections, in the frontend's ripple.history.json shape.
  const history = {
    users: ws.history.users,
    role_assignments: ws.history.role_assignments,
    status_history: ws.history.status_history,
    consumers: ws.history.consumers,
    progress_updates: ws.history.progress_updates,
    approvals: projects.flatMap((p) => p.data.approvals),
  };

  // Leadership decisions, in the Inbox row shape (amounts only when the
  // workspace carries them, that is for privileged roles).
  const nameOfUser = (id) => (ws.history.users || []).find((u) => u.id === id)?.name || "";
  const decisions = [];
  for (const p of projects) {
    const approvals = p.data.approvals.filter((a) => a.kind === "BUDGET_APPROVAL");
    const decidedBy = Object.fromEntries(approvals.filter((a) => a.corrects).map((a) => [a.corrects, a]));
    for (const req of approvals.filter((a) => a.outcome === "PENDING")) {
      const dec = decidedBy[req.id];
      decisions.push({
        id: req.id,
        projectId: p.id,
        kind: req.target_type === "PROJECT" ? "plan" : "support",
        name:
          req.target_type === "PROJECT"
            ? `Resource plan for ${p.name}`
            : req.rationale || `Support request on ${p.name}`,
        person: nameOfUser(req.requested_by),
        cost: req.amount ?? null,
        note: req.rationale,
        state: dec ? (dec.outcome === "APPROVED" ? "Approved" : "Declined") : "Pending",
        decided_by: dec?.approver_person_id || null,
        decided_at: dec?.as_of || null,
        // Q10: leadership's optional note, kept with the decision record.
        decisionNote: dec?.rationale || null,
        target_type: req.target_type,
        target_id: req.target_id,
      });
    }
  }

  // The notifications routed to this person, in the feed's item shape.
  const notifications = (ws.notifications || []).map((n) => ({
    id: n.id,
    source: "server",
    projectId: n.project_id,
    at: n.at,
    kind: n.kind,
    title: n.title,
    detail: n.detail,
    byName: n.by_name,
    teamIds: (n.team_ids || []).map(slug),
    // Who else the event reached: the server writes the routing rule itself
    // (services/notifications.py route), so these flags read it back.
    pm: (n.audience || "").includes("PM") || (n.rule || "").includes("the program manager"),
    leadership: (n.audience || "").includes("LEADERSHIP") || (n.rule || "").includes("leadership because"),
    rule: n.rule,
    commitId: n.deliverable_id,
    severity: n.severity,
    ack: n.ack_state === "UNREAD" ? null : { state: n.ack_state, by: n.ack_by_name, at: n.ack_at, note: n.ack_note },
  }));

  return {
    asOf: ws.meta.as_of,
    snapshotAt,
    teams,
    sourceTeams,
    personas,
    projects,
    history,
    assignments: ws.assignments,
    allocations: ws.allocations.map((a) => ({ ...a, team_slug: slug(a.team_id) })),
    decisions,
    notifications,
    unread: ws.unread,
    assumptions: ws.assumptions,
    calendars: ws.calendars,
    capacity: ws.capacity,
    rates: ws.rates || null,
    actor: ws.actor ? personas.find((p) => p.person_id === ws.actor.person_id) : null,
    userOfPerson,
    personaByPerson,
    slugOf,
  };
}
