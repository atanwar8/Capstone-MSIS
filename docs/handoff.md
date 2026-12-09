# Handoff: where Ripple stands and how to pick it up

For a teammate (and their AI agent) taking over development. Written 30 Sep
2026 at the head of `codex/handoff-docs`, updated 1 Oct for the role views and 15 Oct for the cloud deployment.
Facts here are checked against the
code, `git log` and the pull requests; when you change something this file
describes, update it in the same pull request.

## 1. What Ripple is, in one paragraph

A proof of concept for cross-team launch decision support: a program manager,
team managers and leadership see one synthetic product launch (fourteen teams,
40 deliverables of which one is cancelled, 11 gates) and a second project that shares its people, and
use it to plan staffing, track weekly check-ins, see how a slip ripples through
dependencies to the launch, try what-if scenarios and decide budgets. Three
parts: a verified synthetic data package, a FastAPI backend that holds every
rule (golden rules D01–D12) and a React app. All data is synthetic; nothing is
sponsor-approved. [`architecture.md`](architecture.md) explains how the parts
fit.

## 2. Your first day

1. Set up and run it: [`development.md`](development.md) sections 1–2 (about
   15 minutes). Open http://127.0.0.1:5174.
2. Sign in as each role (any password; until 7 Oct the rule was `P`, `L`,
   or a department's capital first letter, and the team manager and
   leadership views existed — see the 7 Oct row in section 4): Maya (program manager) on the Overview,
   the What-if (move C-27 to 23 Apr and read why the launch moves), the budget
   card and the Deliverables board; Rahul (team manager, Merchandising) on his
   team page, a person's calendar and Log time off; Daniel (leadership) on the
   Budget and Complete answers and the decisions. Switch the project between
   the launch and the Search refresh.
3. Run every check: [`development.md`](development.md) section 3. Everything
   should pass as stated there.
4. Read, in order: [`../AGENTS.md`](../AGENTS.md) (rules and conventions),
   [`architecture.md`](architecture.md), `backend-w4-w5/decisions.md` (the
   golden rules and every decision since), `ui-review/DECISIONS.md` (every UI
   pick), then [`README.md`](README.md) for the rest.
5. Point your agent at `AGENTS.md` (Claude Code reads it through `CLAUDE.md`).

## 3. State on 8 Dec 2026

| Area | State |
|---|---|
| `main` | Commit `850f3a0`, pull request #24 (4 Dec). Every piece of work is merged; since 20 Nov `main` is what the live site runs. The closeout set ([`closeout/`](closeout/README.md)) arrives in its own pull request |
| Backend | 56 endpoints (1 Dec: GET and POST /api/time-off, POST /api/time-off/{id}/decide, the same three for /api/staffing-requests; 20 Nov: POST /api/people/{id}/move; the reset endpoint added and removed on 19 Nov: the demo is reset manually), 367 tests (129 + 186 demo + 16 absence + 22 staffing + 8 time-off + 6 staffing request tests): 366 passed and 1 Postgres-only skipped on SQLite; the reset tests also pass on Supabase Postgres |
| Frontend | 516 checks passing (406 for the demo, 19 Nov), type check clean, build clean; connected mode is the default |
| Data package | PKG-0003 through AM-36 (19–20 Nov: the calendar moved to autumn 2026, snapshot 20 Nov 2026, go-live 8 Jan 2027; dates written in words moved too); verifiers 66 PASS / 0 FAIL and 67 PASS / 0 FAIL / 2 WARN |
| Cloud | Live at <https://msis-capstone.vercel.app> since 15 Oct: Vercel project `msis-capstone` (app and API, production from `main`), Supabase project MSIS Capstone (Postgres 17, row-level security on all 49 tables), a daily keep-alive job, Vercel Analytics. The live data is put back to the baseline by hand only ([`runbooks/reset-supabase.md`](runbooks/reset-supabase.md)) |
| Automated checks on GitHub | None configured; every check runs locally before a pull request; Vercel only builds and deploys each push |

## 4. History

| Date (2026) | What happened | Where it is recorded |
|---|---|---|
| 14 Sep | First commit: the React frontend (offline, bundled data) and data foundation v0.2 (Aryan) | `ripple-ui/README.md`, `ripple-data-foundation-v0.2/` |
| 15 Sep | Design-language review of the build (defects R-01…R-29); direction decisions D1–D4 and round scope S1–S4 | `docs/ui-review/21_…`, `DECISIONS.md` |
| 16–17 Sep | A/B rounds 1–5 (h01–h33); PRs #1–#5 | `docs/ui-review/rounds/r1`–`r5`, `DECISIONS.md` |
| 17 Sep | Evaluation of the 20 wireframe proposals; wireframe build slices s1–s5 and the design lab | `docs/ui-review/22_…`, `build/`, `lab/` |
| 18 Sep | Sponsor sync W4 | `docs/backend-w4-w5/requirements.md` |
| 19–21 Sep | Slice 6: correction pass after W4 (c6-01…c6-12); PR #6 | `docs/ui-review/build/s6/` |
| 25 Sep | Sponsor sync W5; ERD v2; PR #7 | `docs/erd-v2/`, `requirements.md` |
| 28 Sep | W4/W5 requirements review; golden rules D01–D12 approved; data package PKG-0003 (fourteen teams); Stage 2 backend; Stage 3 connected UI; PRs #8–#9 | `docs/backend-w4-w5/` |
| 29 Sep | Search by code; W4–W5 follow-ups A–G; round 6 (h34–h50: follow-ups, design pass, intuitiveness pass); sponsor names out of backend docs | `DECISIONS.md` (round 6), `decisions.md` (W4–W5 follow-up) |
| 30 Sep | PRs #10 and #11 merged; open items closed (AM-33, AM-34, round 7 h51–h53, charter v3.2 and RAID log 3 written outside Git); PR #12 opened; this handoff documentation (PR #13) | `decisions.md` (open items closed), `DECISIONS.md` (round 7), [`ui-review/rounds/r6`](ui-review/rounds/r6/README.md), [`r7`](ui-review/rounds/r7/README.md) |
| 1 Oct | Aryan's role views (29 Sep) merged with `main` and connected to the service; their UI review begins: round 8 (Ripple's language on Aryan's screens) and round 9 (the team manager's questions) built and picked | [`role-views/README.md`](role-views/README.md), [`ui-review/rounds/r8`](ui-review/rounds/r8/README.md), [`r9`](ui-review/rounds/r9/README.md) |
| 2 Oct | Round 10 of the role views (the reporting structure, the person profile and the forms) proposed from marked pictures, picked (RV11–RV14) and built; rounds 11 (the board) and 12 (leadership, sign-in) built with the recommended picks on Aneesh's delegation | `DECISIONS.md`, [`ui-review/rounds/r10`](ui-review/rounds/r10/README.md), [`r11`](ui-review/rounds/r11/README.md), [`r12`](ui-review/rounds/r12/README.md) |
| 7 Oct | Branch `Sergey`: two exclusive views. Program manager: a workspace hub of project tiles, the Budget revision tab (email preview, nothing sent yet) and an empty Assistant tab; Deliverables tab, Action queue and Activity tab removed; Inbox renamed Attention items. Employee: their team's projects and dependencies only. Team manager and leadership views removed; any password accepted. Not yet approved (structure changes need the UI decision owner's yes, AGENTS.md) | [`ripple-ui/README.md`](../ripple-ui/README.md) |

| 15 Oct | Branch `codex/cloud-launch` (from `Sergey`): runs on Supabase Postgres as well as SQLite, deploys to Vercel (app + API), Vercel Analytics, the Assistant takes a visitor's own API key, Agentation in development; README and docs reorganised. Proposed for Aneesh in a pull request | [`deployment.md`](deployment.md), `backend-w4-w5/decisions.md` (Cloud deployment) |
| 13 Nov | A project built on the canvas opened as “53d late”: every deliverable took its whole phase as its window while the handoffs ran them in series. Planned windows now follow the handoffs (`ripple-ui/src/layout.js`, six checks), so a new project is forecast on its target. The cloud database had been paused for inactivity; restored, and a daily job in `vercel.json` now keeps it active | [`deployment.md`](deployment.md) (When the database is paused), `ripple-ui/src/layout.js` |
| 19 Nov | After the 18 Nov client demo broke: round 13 (clearer screens, sidebars for the team manager and employee views, the ripple trace and map) accepted by Aryan and made production; the reset is manual only (no button or endpoint; `/reset-supabase`, browsers clear their own requests); checkpoints are kept in order (go-live never before release readiness); AM-35 moves every synthetic date back 15 weeks (snapshot 20 Nov 2026, go-live 8 Jan 2027); a recorded absence moves the forecast by itself and approved cover brings it back by its hours (D07 amended); the What-if previews someone being away; the Assistant offers every week someone is away, earliest first, in one request; the PHP demo is retired for [`demo/someone-away-demo.md`](demo/someone-away-demo.md) (rehearsal 17 of 17) | `decisions.md` (the demo calendar and absences), `DECISIONS.md` (round 13, someone is away), `ripple-data-foundation-v0.3/CHANGELOG.md` |
| 20 Nov | One rule for every people change (Aryan's answers): someone moved off a project leaves work that waits for them; someone booked above their hours makes both projects share the slip; extra hours that do not overlap move nothing. Plan edits alert the program manager with the new go-live; What-if staffing previews also report the other projects the person works on. Every scenario, with the test that runs it, in [`scenarios.md`](scenarios.md); 10 new staffing tests. Vercel's production branch moved from `codex/cloud-launch` to `main` (Aryan): a merged pull request now goes live. Later that day: the two projects share people and moving someone between them ripples (team page Move, What-if Move someone, Assistant "Work left by a move"); the Search refresh is under way with its work breakdown; a new project gets one when its plans are accepted; the Dependencies tab is a needed-by report with filters; AM-36 moves dates written in words; the demo in [`demo/ripple-demo.md`](demo/ripple-demo.md), rehearsed by `rehearse-ripple.mjs` (26 checks) | `backend-w4-w5/decisions.md` (The demo calendar and absences), `ui-review/DECISIONS.md` (Someone is away), [`scenarios.md`](scenarios.md), [`deployment.md`](deployment.md) |
| 1 Dec | After the W13 sponsor review: round 14 (`ui-review/rounds/r14/`): Dependencies reads like a planning tool's report (one line per link, To do / In progress / Done, red +Nd, an alert naming the cause), timeline cards grow to their forecast and say they won't fit, the team manager has Dependencies; the text cleanup (h88) was rejected. Time-off requests move to the service (table `time_off_requests`, migration 0002, `services/timeoff.py`; 8 tests), with Anika Rao's PTO waiting after every reset; then staffing requests (`staffing_requests`, migration 0003, `services/staffing_requests.py`; 6 tests), so every request reaches its manager on any computer. The demo is one story told one person at a time ([`demo/ripple-demo.md`](demo/ripple-demo.md), `rehearse-w13.mjs`, 20 checks). The live site needs `reset-cloud` once for each new table | `backend-w4-w5/decisions.md` (Time-off requests on the service), `ui-review/DECISIONS.md` (Round 14) |
| 2–8 Dec | The employee's Dependencies is the same report as everyone else's (#22); anyone can switch to any person in any role from the account menu, without signing out (#23, #24). Final presentation on 7 Dec. The closeout set of 8 Dec: eight guides, eight architecture diagrams, every screen, and the tools that build the sponsor's handoff package | [`closeout/README.md`](closeout/README.md) |
| 9 Dec | Before the repository went public, the three sponsor staff members' names were replaced with Sponsor A, B and C in every current file, the v0.2 package included, and v0.2's plain-text list of prohibited names was removed. The sponsor company's name stays. Older commits still hold the staff names | this file |

## 5. Open items and known limits

**Open**

- The role views: proposing a deliverable, approving or sending back a
  delivery, signing a budget amount and removing time off are disabled in the
  connected app, each with its reason on screen, until decided
  (`role-views/README.md`). The UI review of the views: rounds 8 to 10 are
  done (`ui-review/rounds/r8/` to `r12/`; rounds 11 and 12 on Aneesh's
  delegation of 2 Oct, each pick reversible from its pair). Open from round
  12: a pending resource-plan request counts its whole total as "pending" on
  the leadership Budget card and the Overview.
- The charter v3.2 and RAID log 3 (in Aneesh's Downloads, outside Git) still
  have: the charter footer "Version 3.0", no v3.1 row in its revision history,
  and the RAID log's "Last Reviewed" 9/25/2026. Left for Aneesh.
- `docs/archive/planning-notes-sep-2026/`: one of those notes asked for the
  folder to stay out of the repository; decide whether to untrack it.
- The data package's foundation documents (carried from v0.2) still name the
  client in their disclaimers; the data and backend no longer do.

**Known limits (by design for the proof of concept)**

- A people change moves a forecast only through **assigned work** (who does how much of which deliverable). The launch and the Search refresh have it; a project built in the app gets it when the program manager accepts a team's plan (`plans.derive_work`); until then its time away and double-booking show as capacity clashes and Assistant suggestions only ([`scenarios.md`](scenarios.md)).
- No authentication: the `X-Ripple-Actor` header is a persona switcher (D11).
  The public deployment (15 Oct) is therefore a demonstration on synthetic
  data: anyone with the link can act as any persona. Reset it by reseeding
  (`deployment.md`).
- SQLite locally (Postgres in the cloud) and one whole-database snapshot per
  request: right for hundreds of rows, not for production.
- The offline design build computes schedules with calendar-day
  approximations (`public/ripple.logic.js`); the connected app uses the
  backend's working-day rules. Numbers can differ between the two.
- File import reads CSV only (people for a team manager, teams for the program
  manager); no spreadsheet formats.
- The design review's defect list R-01…R-29 was not re-audited in this pass;
  its status lives in the review and `DECISIONS.md`.

## 6. Branches

| Branch | Where | State |
|---|---|---|
| `main` | GitHub | The pull-request target; everything merged |
| `codex/role-views-polish` | GitHub | Aryan's role views, merged with `main` on 1 Oct; not yet in a pull request |
| `Sergey` | GitHub | From `codex/role-views-polish` (7–9 Oct): program manager, team manager and employee views, the Assistant (section 4, 7 Oct) |
| `codex/cloud-launch` | GitHub | From `Sergey` (15 Oct): the cloud deployment and bring-your-own-key assistant; Vercel's production branch until 20 Nov 2026, when production moved to `main` (history) |
| `codex/ui-polish` | GitHub | Aryan's UI polish (16 Oct onward); merged into `main` through pull requests #15 and #16, and `main` is what the live site runs |
| `codex/ripple-clarity` | Local (19 Nov) | Round 13 from `codex/ui-polish`: the ripple made visible (h79–h85), sidebars for the team manager and employee views, and the demo fixes; picks awaiting Aryan (`ui-review/rounds/r13/README.md`) |
| `codex/open-items-30sep`, `codex/handoff-docs`, `codex/w4-w5-data-foundation`, `Aneesh-branch`, `ui-improvements`, `Annesh-proposed-changes-development`, `docs/ab-round-records`, `ab/r2-h06` | GitHub | Merged; kept as history |
| `ab/r1-*` … `ab/r7-*`, `ab/r6-design`, `docs/round-r1` … `docs/round-r5` | Aneesh's machine only | A/B variants and round records; the accepted content is in `main` and every pick is in `DECISIONS.md` |
| `codex/three-view-previews`, `erd-v2/allocations`, `preview/all-rounds` | GitHub only | Not reviewed in this handoff |

The convention for new work is in `AGENTS.md` (Conventions) and
[`development.md`](development.md) section 4.

## 7. Where to find things

| Question | Look in |
|---|---|
| What must never change, and what may | `AGENTS.md` |
| Why a rule is the way it is | `docs/backend-w4-w5/decisions.md` (D01–D12 and answered details), `requirements.md` (transcript timestamps) |
| Why a screen looks the way it does | `docs/ui-review/DECISIONS.md`, the round READMEs in `docs/ui-review/rounds/` |
| What an endpoint does | [`api-reference.md`](api-reference.md), `backend/README.md` |
| What a table or column means | `docs/backend-w4-w5/data-dictionary.md` |
| What the synthetic launch contains | `ripple-data-foundation-v0.3/README.md`, `CLAUDE_CONTEXT.md`, `docs/handoff/baseline_launch_overview.md` |
| An unfamiliar ID or word | [`glossary.md`](glossary.md) |
| Every document | [`README.md`](README.md) |
