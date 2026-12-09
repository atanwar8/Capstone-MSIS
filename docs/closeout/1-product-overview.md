# 1. Product overview

## The problem

A product launch depends on many teams. Each team plans its own work in its own
tool, and the launch date is the sum of all of them. When one team's plan
changes (someone takes two weeks off, someone moves to another project, a piece
of work runs long), the change travels through the hand-offs between teams to
the launch. Usually nobody sees that until a status meeting weeks later, and by
then nobody can say which change caused the slip.

Ripple works one level above tasks and tickets: at the level of **team
commitments** (what each team has promised to deliver, by when, to whom). It
computes the launch forecast live from the people, their hours, their calendars
and the dependencies between commitments, so a change in one team shows up at
the launch at once, with its reason.

## What Ripple does

- **Forecasts every date from the facts.** Each commitment's finish is worked out
  from the hours of the people assigned to it, their working calendar and
  holidays, their time off, and the commitments it waits for. Status (on plan, at
  risk, late, blocked) is computed on every read and never stored, so it cannot
  go stale.
- **Shows the ripple and its cause.** When a date moves, every commitment
  downstream moves with it, and the program manager is told what changed and why
  ("Anika Rao is away: go-live moves to Jan 18").
- **Previews a fix before anyone commits to it.** The What-if previews someone
  being away, someone moving between projects, or a new date, and shows the
  effect on the launch. A preview saves nothing.
- **Recommends who could help.** The Assistant finds people with free hours in
  the right team and offers to request them. Its suggestions come from the same
  calculations as the screens; an optional language model may phrase them but
  cannot invent people, hours or dates.
- **Routes each decision to the person who owns it.** Time off and staffing
  requests reach the right team manager on any computer; the program manager
  sees the result.

## The roles

| Role | Core question | Typical actions |
|---|---|---|
| **Program manager** (persona P1) | Will the launch land on its date, and if not, why and what do I do? | Reads the forecast, finds the cause, previews fixes, requests people, accepts plans, changes dates |
| **Team manager** (P2) | Is my team's work on track, and who of mine is needed where? | Approves time off, moves people's hours between projects, approves requests for their people, enters check-ins |
| **Employee** | What am I working on, who is waiting for it, and can I take time off? | Sees their own work and dependencies, asks for time off |
| **Leadership** (P3) | Is the portfolio healthy and is the budget right? | Read-only in the rules, approves budgets through the API; there is no leadership sign-in in the app yet |

Budget, cost, rates, buffers and the hard-stop date are visible to the program
manager and leadership only; the server removes them from every response to
anyone else. The full matrix is [diagram 6](diagrams/6-roles-and-rights.svg).

## The screens

Signing in picks a role and a person (any password: this is a proof of concept,
not real authentication). The account menu switches to anyone in any role
without signing out.

| View | What it is for | Screen |
|---|---|---|
| All projects | Every project as a tile: its forecast against its target | <img src="screens/every-screen/02-program-manager-all-projects.png" width="300" alt=""> |
| Project overview | The forecast, the reason for any slip, the alerts | <img src="screens/every-screen/03-program-manager-product-launch-overview.png" width="300" alt=""> |
| Timeline | Each phase as a card that grows to its forecast and says when it won't fit | <img src="screens/every-screen/05-program-manager-timeline.png" width="300" alt=""> |
| Dependencies | One line per link: what each commitment is needed by, its state and its delay | <img src="screens/every-screen/06-program-manager-dependencies-report.png" width="300" alt=""> |
| What-if | Preview someone away, someone moved, or a new date | <img src="screens/every-screen/10-program-manager-what-if-scenario.png" width="300" alt=""> |
| Assistant | Who could cover a gap, with a one-click request | <img src="screens/every-screen/09-program-manager-assistant.png" width="300" alt=""> |
| Team manager: Requests | Time off and staffing requests waiting for a decision | <img src="screens/every-screen/17-team-manager-requests.png" width="300" alt=""> |
| Employee: Time off | Ask for time off and see its status | <img src="screens/every-screen/24-employee-time-off.png" width="300" alt=""> |

Every screen as of 8 December 2026 is in [`screens/every-screen/`](screens/every-screen/):
also Workload, the dependency map, Budget revision, Attention items, People and
capacity, Build new project, the team manager's People, Timeline and
Dependencies, the employee's projects, Timeline and Dependencies, and the light
theme.

## The synthetic launch

The data describes one fictional company launching a product with **fourteen
teams**, plus a smaller second project (Search refresh) that shares some of the
same people. The snapshot date ("today" in the data) is **Friday 20 November
2026** and the launch goes live on **Friday 8 January 2027**. There are 55
people, 50 commitments, 61 dependencies and 15 gates and milestones. The data
package that generates it, and how it is checked, is described in
[guide 4](4-data-model.md).

## What Ripple is not

- **Not connected to any planning tool.** It reads its own database. The
  Dependencies view reads like a planning tool's report, but it is not linked
  to one, or to any other system.
- **Not secured for real use.** Sign-in is a role picker and any password works;
  anyone with the link can act as anyone. Rights are enforced on the server, but
  the identity is not verified.
- **Not built for production scale.** Each request reads the whole database once,
  which is right for a few thousand rows and wrong for a company's real data.
- **Not real data, and not sponsor-approved.** Everything is synthetic, and no
  screen, document or number implies the sponsor's endorsement.

The full list of limits and the recommended next steps are in
[guide 7](7-status-and-next-steps.md).
