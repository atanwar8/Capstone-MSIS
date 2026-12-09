# 3. Architecture

Ripple has three parts, each in its own folder of the repository:

| Part | Folder | Built with | Job |
|---|---|---|---|
| Web app | `ripple-ui/` | React 19, TypeScript, Vite 8, Tailwind CSS 4, shadcn/ui on Radix, Lucide icons, React Flow, Recharts | The screens for each role. It shows what the service computes and never recomputes a date, a cost or a right |
| Service (API) | `backend/` | Python 3.12, FastAPI, SQLAlchemy 2, Alembic, pydantic 2 | Every rule, every right and every write. 56 endpoints under `/api` |
| Data package | `ripple-data-foundation-v0.3/` | Python standard library only | The synthetic launch (PKG-0003), the scripts that build it, the checks that verify it, and the foundation documents (personas, decision rights, the logical model) |

The database is SQLite on a developer's machine and Supabase Postgres in the
cloud, with the same schema and the same rows.

![System context](diagrams/1-system-context.png)

## Components

![Components](diagrams/2-components.png)

**Frontend.** `roles/Login.tsx` and `roles/Gateway.tsx` choose who acts and route
to the right view. The program manager's workspace (`App.tsx`, `Workspace.tsx`)
holds the project hub, Overview, Workload, Timeline, Dependencies, Budget
revision, Assistant and Attention items; `Panels.tsx` holds the What-if and
`Builder.tsx` the new-project canvas. `roles/TeamManagerView.tsx` and
`roles/EmployeeView.tsx` are the other two roles. The data layer
(`api/live.ts`, `api/client.ts`, `api/adapter.js`, `model.js`) loads one
workspace document from the service, sends every action back, and attaches the
acting person to each request. `rights.js` mirrors the server's rights only to
decide which controls to show.

**Backend.** `api/routes.py` declares the endpoints; `api/deps.py` resolves the
acting person and wraps every write in one transaction. The rules live in
`app/services/`, one module per golden rule:

| Golden rule | Module(s) |
|---|---|
| D01 calendars, holidays, working-day scheduling | `calendar.py`, `schedule.py` |
| D02 capacity, availability, multi-project allocation | `capacity.py`, `plans.py`, `absence.py` |
| D03 rates, forecast cost, budget | `cost.py`, `admin.py`, `approvals.py` |
| D04 ramp-up instead of a seniority multiplier | `ramp.py`, `effort.py`, `checkins.py` |
| D05 people and fourteen teams | `seed.py`, `intake.py` |
| D06 rights enforced on the server | `rights.py`, `workspace.py` |
| D07 scenario review and application | `scenarios.py`, `schedule.py` |
| D08 gates and handoffs | `gates.py`, `workflow.py` |
| D09 lifecycle and derived health | `health.py` |
| D10 lossless migration | `seed.py`, `audit.py` |
| D11 structured entry and integration | `intake.py`, `timeoff.py`, `staffing_requests.py`, `workspace.py` |
| D12 assumptions, notifications, the assistant's boundary | `admin.py`, `notifications.py`, `suggestions.py`, `assistant.py`, `events.py` |

The twelve golden rules were approved by the data owner on 28 September 2026 and
are recorded, with every detail answered since, in
[`docs/backend-w4-w5/decisions.md`](../backend-w4-w5/decisions.md).

## How a request flows

![Request lifecycle](diagrams/3-request-lifecycle.png)

**Reading.** Every screen reads one document, `GET /api/workspace`. The service
loads the whole database once into an in-memory snapshot, computes every
forecast, status, capacity figure, cost and alert from it, removes what the
acting person may not see, and returns the result. The browser turns it into
the screens' model.

**Writing.** Every change is a `POST` (or `PUT`, `DELETE`) to its own endpoint.
The service opens one transaction, checks the acting person's right, validates
the change, applies it, records it in the change log, and commits, or rolls back
everything on any error (403 not allowed, 404 not found, 409 conflict, 422
invalid). The browser then reloads the workspace.

**Identity.** The browser sends the acting person's ID in the `X-Ripple-Actor`
header. This is a persona switcher for the proof of concept, not authentication:
the server enforces what each person may do, but it trusts who they say they
are.

## Rules that hold everywhere

- **Status is computed, never stored** (invariant I-13). On plan, at risk, late
  and blocked are derived on every read from the dates, hours and dependencies,
  so they cannot go stale or be edited by hand.
- **Restricted values reach privileged roles only** (I-09, D06). Budget, cost,
  rates, buffers and the hard-stop date are removed from responses to team
  managers and employees, including from the change log and from error messages.
- **Every write is one transaction with an audit row.** Nothing is half-applied,
  and every change says who made it, in which role, and when.
- **A preview saves nothing** (D07). The What-if computes a scenario in memory;
  only applying it (program manager) writes.
- **The assistant cannot act or invent** (D12). Recommendations come from the
  same capacity and schedule calculations as the screens; a language model, if
  configured, may only phrase them.
- **The synthetic data is never presented as real**, and no real names are
  allowed: a hashed list of prohibited terms is checked by the data scripts and
  by a backend test.

## Design choices and why

| Choice | Why | Trade-off |
|---|---|---|
| One workspace document per read | Every screen agrees, and the rules run in one place | Reads the whole database each time: fine for thousands of rows, not for production data |
| Rules only on the server | One source of truth; the UI cannot drift from the rules | The offline design build only approximates dates |
| SQLite locally, Postgres in the cloud | Zero setup for development; a managed database for the live site | Two dialects to test (the suite runs on both) |
| Manual reset of the live data | Nobody on the site can wipe a demonstration in progress | Someone with the database address must run it |
| Bring-your-own-key assistant | No API key to pay for or leak on a public demo | Each visitor needs a key for the chat part |
| Persona switcher instead of sign-in | Lets a reviewer play every role in one session | No real identity; see guide 7 |

## Releases

![Release flow](diagrams/7-release-flow.png)

Work happens on a branch named `codex/<topic>`; Vercel deploys every pushed
branch to its own preview URL; a pull request into `main` is reviewed and merged
by the owner; merging deploys to production. There are no automated checks on
GitHub: the tests run on the developer's machine before the pull request. More
detail: [`docs/architecture.md`](../architecture.md),
[`docs/development.md`](../development.md) and
[`docs/deployment.md`](../deployment.md).
