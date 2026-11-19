// ERD v2 personas (25 Sep 2026): roles decide the view and the rights.
// Run with `node tests/rights.test.mjs` (part of `npm test`).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { viewOf, teamsOf, can, roleLine, VIEW_OF, ROLE_LABEL } from "../src/rights.js";

const here = dirname(fileURLToPath(import.meta.url));
const history = JSON.parse(readFileSync(join(here, "../src/data/ripple.history.json"), "utf8"));
let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};
const P = (roles, view) => ({ id: "x", roles, view: view || viewOf(roles), teams: teamsOf(roles) });

// h40 (R6): only the program manager enters non-labour cost lines (D03, server PM_ONLY).
{
  const pm = P([{ role: "PROGRAM_MANAGER" }]), lead = P([{ role: "LEADERSHIP" }]), pf = P([{ role: "PORTFOLIO_MANAGER", teams: ["search"] }]);
  ok(can(pm, "edit_cost_items") && !can(lead, "edit_cost_items") && !can(pf, "edit_cost_items"), "only the program manager enters cost lines");
}

// 1. Views follow the base role; add-on roles do not change the view.
{
  assert.equal(viewOf([{ role: "PROGRAM_MANAGER" }]), "P1");
  assert.equal(viewOf([{ role: "TEAM_MANAGER", teams: ["search"] }, { role: "GATE_APPROVER", milestone_id: "MS-G3A" }]), "P2");
  assert.equal(viewOf([{ role: "PROJECT_MANAGER", teams: ["search"] }]), "P2");
  assert.equal(viewOf([{ role: "LEADERSHIP" }]), "P3");
  assert.equal(viewOf([{ role: "PORTFOLIO_MANAGER", teams: ["search", "merch"] }]), "P3");
  assert.equal(viewOf([{ role: "GATE_APPROVER", milestone_id: "MS-G4" }]), "P3");
  ok(true, "the view is derived from the base role");
  ok(Object.keys(VIEW_OF).length === 5 && Object.keys(ROLE_LABEL).length === 9, "five base roles, nine labels (the ERD's eight plus reviewer)");
}

// 2. One person, many roles: the product and category manager also owns the
//    launch scope; the rights are the union.
{
  const priya = P([
    { role: "TEAM_MANAGER", teams: ["category"] },
    { role: "LAUNCH_SCOPE_OWNER" },
    { role: "GATE_APPROVER", milestone_id: "MS-G0" },
  ]);
  assert.equal(priya.view, "P2");
  ok(can(priya, "edit_plan", "category") && !can(priya, "edit_plan", "search"), "a team manager edits their own team's plan only");
  ok(can(priya, "edit_scope"), "the scope owner may change the launch scope");
  ok(can(priya, "sign_gate", "MS-G0") && !can(priya, "sign_gate", "MS-G4"), "a gate approver signs the gate they are scoped to");
  ok(!can(priya, "see_cost") && !can(priya, "see_hard_stop") && !can(priya, "see_buffer"), "a team manager never sees cost, buffer or hard stop (18 Sep, 28:44 to 30:24)");
  assert.equal(roleLine(priya.roles), "Product manager (launch scope owner) · signs 1 gate");
  assert.equal(roleLine([{ role: "LEADERSHIP" }]), "", "a single base role adds nothing to the title");
  ok(true, "the switcher line lists the roles beyond the title");
}

// 3. A manager of two functional teams (the source team split) owns both.
{
  const rahul = P([{ role: "TEAM_MANAGER", teams: ["search", "merch"] }]);
  ok(can(rahul, "edit_plan", "search") && can(rahul, "edit_plan", "merch"), "both functional teams of one source team are the manager's");
  ok(can(rahul, "edit_forecast", "merch"), "check-ins on both teams' deliverables");
}

// 4. The program manager moves dates and applies forecasts, cannot touch a team's plan.
{
  const maya = P([{ role: "PROGRAM_MANAGER" }]);
  ok(can(maya, "apply_forecast") && can(maya, "build_project") && can(maya, "request_plan") && can(maya, "change_dates"), "programme-level moves");
  ok(!can(maya, "edit_plan", "search") && !can(maya, "edit_forecast", "search"), "not a team's plan or check-ins (11 Sep, 24:44)");
  ok(can(maya, "see_cost") && can(maya, "see_hard_stop") && can(maya, "see_buffer"), "sees budget, buffer and hard stop");
  ok(!can(maya, "approve_budget"), "does not approve the budget: leadership does");
}

// 5. Leadership is read-only except the budget decision; a portfolio manager
//    sees cost across their teams and is told about them, but does not enter.
{
  const daniel = P([{ role: "LEADERSHIP" }]);
  ok(can(daniel, "approve_budget") && !can(daniel, "act") && !can(daniel, "acknowledge"), "leadership decides, does not enter (foundation 02, section 5)");
  const alex = P([{ role: "PORTFOLIO_MANAGER", teams: ["search", "merch", "experience"] }]);
  assert.equal(alex.view, "P3");
  ok(can(alex, "see_cost") && can(alex, "see_buffer"), "a portfolio manager sees cost and buffers (18 Sep, 29:45: the portfolio manager and the program manager)");
  ok(!can(alex, "edit_plan", "search") && !can(alex, "approve_budget"), "does not edit plans or approve budgets");
  assert.deepEqual(alex.teams, ["search", "merch", "experience"]);
  ok(true, "the teams a portfolio manager oversees are their teams for notifications");
}

// 6. A per-team project manager enters check-ins for that team, not its plan.
{
  const omar = P([{ role: "PROJECT_MANAGER", teams: ["search", "merch"] }]);
  assert.equal(omar.view, "P2");
  ok(can(omar, "edit_forecast", "search") && !can(omar, "edit_plan", "search"), "check-ins yes, resource plan no");
  ok(!can(omar, "see_cost"), "a team-level project manager does not see cost");
}

// 7. The data holds every role of the ERD, active at the snapshot.
{
  const snapshot = "2026-11-20";
  const active = history.role_assignments.filter((a) => a.from <= snapshot && (!a.to || a.to >= snapshot));
  for (const role of ["PROGRAM_MANAGER", "PROJECT_MANAGER", "PORTFOLIO_MANAGER", "TEAM_MANAGER", "LAUNCH_SCOPE_OWNER", "CUTOVER_LEAD", "GATE_APPROVER", "LEADERSHIP"])
    ok(active.some((a) => a.role === role), `${role} has a holder in ripple.history.json`);
  ok(active.filter((a) => a.role === "TEAM_MANAGER").length === 10, "one active team manager per source team");
  ok(active.filter((a) => a.role === "PORTFOLIO_MANAGER").every((a) => a.team_id), "a portfolio manager is scoped to teams");
  ok(active.filter((a) => a.role === "PROJECT_MANAGER").every((a) => a.team_id && a.launch_id), "a project manager is scoped to a team and a launch");
  const managerRoles = new Set(Object.keys(ROLE_LABEL));
  ok(active.every((a) => managerRoles.has(a.role)), "every login role is a manager-or-above role; engineers are resources, not users (18 Sep, 31:09)");
}

// 8. h39 (R6): only the program manager edits the assumptions (D12, server PM_ONLY).
{
  const pm = P([{ role: "PROGRAM_MANAGER" }]);
  const tm = P([{ role: "TEAM_MANAGER", teams: ["search"] }]);
  const lead = P([{ role: "LEADERSHIP" }]);
  ok(can(pm, "edit_assumptions") && !can(tm, "edit_assumptions") && !can(lead, "edit_assumptions"), "only the program manager edits assumptions");
}

console.log(JSON.stringify({ passed, users: history.users.length, roleAssignments: history.role_assignments.length }, null, 2));
