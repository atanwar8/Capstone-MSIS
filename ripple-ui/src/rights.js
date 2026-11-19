/*
 * rights.js (ERD v2 personas, 25 Sep 2026)
 *
 * One place that answers "what may this person do", from the roles they
 * hold, so no screen has to ask `me.role === ...` on its own. The team's
 * own model of 11 Sep, accepted by the sponsors: a persona is what someone
 * sees on the screen (the three views P1 program manager, P2 team manager,
 * P3 leadership); a role is what they are allowed to do, and one person can
 * hold several. The rules below are the sponsors' words:
 *
 *  - Users are managers and above; anyone may see everything, only the
 *    owner edits (engineering-manager sponsor, 18 Sep, 31:09 and 31:29;
 *    cybersecurity sponsor, 26:55 and 27:15).
 *  - The team manager owns capacity and the resource plan; the program
 *    manager owns the aggregate plan, budget and dates, and cannot change a
 *    team's headcount plan (11 Sep, 24:21 and 24:44).
 *  - Leadership views and signs off on the budget (11 Sep, 24:44).
 *  - Budget, buffers and the hard stop are for the program manager, the
 *    portfolio manager and leadership only (engineer sponsor, 18 Sep,
 *    28:44 to 30:24); the hard stop is invariant I-09.
 *  - Deploying gates need the QA and Security managers' sign-off (11 Sep,
 *    22:44): a GATE_APPROVER role scoped to the gate signs it.
 *  - Leadership is read-only (foundation 02, section 5).
 *
 * A person object carries `roles: [{ role, teams, milestone_id, launch_id }]`
 * where `teams` are the functional team ids the role is scoped to (empty
 * for an unscoped role) and `view` is the derived persona view. Pure: no
 * imports, so tests/rights.test.mjs can run it in Node.
 */

// The view each base role gives. Add-on roles (gate approver, scope owner,
// cutover lead, reviewer) do not change the view; they add rights.
export const VIEW_OF = {
  PROGRAM_MANAGER: "P1",
  TEAM_MANAGER: "P2",
  PROJECT_MANAGER: "P2",
  LEADERSHIP: "P3",
  PORTFOLIO_MANAGER: "P3",
};

// The ERD's eight roles and how the data codes them (LAUNCH_SCOPE_OWNER is
// the ERD's product manager; LEADERSHIP is its senior leader).
export const ROLE_LABEL = {
  PROGRAM_MANAGER: "Program manager",
  PROJECT_MANAGER: "Project manager",
  PORTFOLIO_MANAGER: "Portfolio manager",
  TEAM_MANAGER: "Team manager",
  LAUNCH_SCOPE_OWNER: "Product manager (launch scope owner)",
  CUTOVER_LEAD: "Cutover lead",
  GATE_APPROVER: "Gate approver",
  LEADERSHIP: "Senior leader",
  REVIEWER: "Reviewer",
};

// P1 if the person runs the programme, else P2 if they manage a team, else
// P3 if they lead or oversee a portfolio; a person with only add-on roles
// gets P2 when they have a team, P3 otherwise.
export function viewOf(roles) {
  const has = (r) => roles.some((x) => x.role === r);
  if (has("PROGRAM_MANAGER")) return "P1";
  if (has("TEAM_MANAGER") || has("PROJECT_MANAGER")) return "P2";
  if (has("LEADERSHIP") || has("PORTFOLIO_MANAGER")) return "P3";
  return roles.some((x) => (x.teams || []).length) ? "P2" : "P3";
}

// Functional team ids a person is responsible for: the teams they manage,
// project-manage or oversee as portfolio manager.
export function teamsOf(roles) {
  return [
    ...new Set(
      roles
        .filter((r) => ["TEAM_MANAGER", "PROJECT_MANAGER", "PORTFOLIO_MANAGER"].includes(r.role))
        .flatMap((r) => r.teams || []),
    ),
  ];
}

export function hasRole(me, role) {
  return (me?.roles || []).some((r) => r.role === role);
}

function teamRole(me, role, teamId) {
  return (me?.roles || []).some((r) => r.role === role && (r.teams || []).includes(teamId));
}

/*
 * can(me, right, target): the target is a functional team id for the
 * team-scoped rights, a milestone id for sign_gate, nothing otherwise.
 */
export function can(me, right, target) {
  if (!me) return false;
  switch (right) {
    case "view_all":
      return true;
    // Budget, buffers and the hard stop: program manager, portfolio
    // manager, leadership (18 Sep, 28:44 to 30:24; I-09).
    case "see_cost":
    case "see_buffer":
    case "see_hard_stop":
      return (
        hasRole(me, "PROGRAM_MANAGER") ||
        hasRole(me, "PORTFOLIO_MANAGER") ||
        hasRole(me, "LEADERSHIP")
      );
    // The resource plan and allocations of a team: its manager only
    // (11 Sep, 24:44: "that's got to be the team manager").
    case "edit_plan":
      return teamRole(me, "TEAM_MANAGER", target);
    // Check-ins and forecasts on a team's deliverables: its manager, or the
    // project manager assigned to that team (each IT team has its own,
    // kickoff, 3:59).
    case "edit_forecast":
      return teamRole(me, "TEAM_MANAGER", target) || teamRole(me, "PROJECT_MANAGER", target);
    // Programme-level moves: the program manager (11 Sep, 24:44: can
    // change the deadline; 18 Sep, 23:16: creates the project, staffs teams).
    // h40 (R6): the program manager enters non-labour cost lines (D03; the
    // server's PM_ONLY right of the same name, services/rights.py).
    case "edit_cost_items":
    case "build_project":
    case "request_plan":
    case "apply_forecast":
    case "change_dates":
    case "send_to_leadership":
    // h39 (R6): the program manager maintains the assumptions (D12; the
    // server's PM_ONLY right of the same name, services/rights.py).
    case "edit_assumptions":
    // 19 Nov 2026: Reset demo puts the workspace back to its starting point
    // (the server's PM_ONLY right of the same name, services/demo.py).
    case "reset_demo":
      return hasRole(me, "PROGRAM_MANAGER");
    // Budget and support decisions: leadership signs off (11 Sep, 24:44).
    case "approve_budget":
      return hasRole(me, "LEADERSHIP");
    // A gate: the approvers scoped to it (11 Sep, 22:44).
    case "sign_gate":
      return (me.roles || []).some((r) => r.role === "GATE_APPROVER" && r.milestone_id === target);
    case "edit_scope":
      return hasRole(me, "LAUNCH_SCOPE_OWNER");
    case "run_cutover":
      return hasRole(me, "CUTOVER_LEAD");
    // Acknowledge or dispute a notification, propose cover: anyone who is
    // not read-only. Leadership and a portfolio manager view and decide
    // (approve_budget above), they do not enter (foundation 02, section 5).
    case "acknowledge":
    case "act":
      return me.view !== "P3";
    default:
      return false;
  }
}

// A short line of the person's roles for the persona switcher: the base
// role's title is already shown, so this lists the add-ons and the second
// base roles, gate approver as a count.
export function roleLine(roles) {
  const words = [];
  const seen = new Set();
  // The base role is what the title already says; list only the rest.
  const base = ["PROGRAM_MANAGER", "TEAM_MANAGER", "PROJECT_MANAGER", "LEADERSHIP", "PORTFOLIO_MANAGER"].find((b) =>
    roles.some((r) => r.role === b),
  );
  for (const r of roles) {
    if (r.role === "GATE_APPROVER" || r.role === base || seen.has(r.role)) continue;
    seen.add(r.role);
    words.push(ROLE_LABEL[r.role] || r.role);
  }
  const gates = roles.filter((r) => r.role === "GATE_APPROVER").length;
  if (gates) words.push(`signs ${gates} gate${gates === 1 ? "" : "s"}`);
  return words.join(" · ");
}
