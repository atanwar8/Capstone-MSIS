# 6. Project record

Ripple was built between September and December 2026 by a student team for the
IU Kelley MSIS Capstone, in weekly syncs with the industry sponsor. The
repository holds 363 commits and 24 pull requests; every decision is recorded
in Git next to the change it shaped. This guide is the map of that history.

## Timeline

| Date (2026) | Milestone |
|---|---|
| 4 Sep | First sponsor sync: the problem framed as cross-team launch decisions at the level of team commitments |
| 9–11 Sep | Data model v1 (ERD of 9 Sep); the first synthetic data package (PKG-0001, ten teams), then PKG-0002 |
| 14 Sep | First commit: the React frontend on bundled data, and data foundation v0.2 |
| 15 Sep | Design-language review of the build: 29 known defects (R-01 to R-29) and the direction decisions D1–D4 |
| 16–17 Sep | A/B rounds 1–5 (hypotheses h01–h33); wireframe review; pull requests #1–#5 |
| 18 and 25 Sep | Sponsor syncs W4 and W5: requirements for capacity, rates, gates and handoffs; ERD v2 |
| 28 Sep | The twelve **golden rules D01–D12** approved; data package PKG-0003 with fourteen teams; the FastAPI backend and the connected UI (#8–#9) |
| 29–30 Sep | Round 6 (W4–W5 gaps, a design pass, an intuitiveness pass) and round 7; amendments AM-33 and AM-34; the handoff documentation (#10–#13) |
| 1–2 Oct | Role views for the team manager, employee and leadership, connected to the service; UI rounds 8–12 |
| 7 Oct | The program manager's workspace hub, the Budget revision tab and the Assistant tab; the views narrowed to three roles |
| 15–16 Oct | Cloud launch: Postgres support, Vercel for the app and API, Supabase for the database, the bring-your-own-key Assistant, analytics. The product owner takes over UI decisions (16 Oct) and adds a light theme |
| 23 Oct | Midpoint business review |
| 13 Nov | New projects built on the canvas forecast correctly; a daily job keeps the free database awake |
| 18–19 Nov | A client demo exposed rough edges; round 13 made the screens clearer, added the ripple trace and map, moved the synthetic calendar to autumn 2026 (AM-35) so "today" is 20 Nov and go-live is 8 Jan 2027, made the demo reset manual, and let a recorded absence move the forecast by itself (#15) |
| 20 Nov | One rule for every people change; two projects that share people, so moving someone ripples across both; production follows `main` (#16–#19) |
| 1–4 Dec | After the W13 sponsor review, which asked for one story told one person at a time. Round 14: a planning-tool-style Dependencies report, timeline cards that grow to their forecast; time-off and staffing requests stored on the service so they reach the right manager on any computer; the one-story demo; switching to anyone from the account menu (#20–#24) |
| 7 Dec | Final presentation |

## Pull requests

All merged into `main` by the reviewer except #14, which was closed. Since
20 November, merging into `main` publishes to the live site.

| # | Merged | Change |
|---|---|---|
| 1 | 16 Sep | Documentation organised; tools for the UI review |
| 2 | 16 Sep | Round 1 picks, round 2 line-up |
| 3 | 16 Sep | A preview branch holding every round |
| 4 | 17 Sep | Deliverable filtering and the action queue |
| 5 | 17 Sep | UI improvements from rounds 1–5 |
| 6 | 21 Sep | Correction pass after the W4 sync (c6-01 to c6-12) |
| 7 | 25 Sep | UI changes after the W5 sync |
| 8 | 28 Sep | Golden rules, the data owner's branch |
| 9 | 28 Sep | A/B round records (screenshots and READMEs) |
| 10 | 29 Sep | W4–W5: fourteen-team data package, FastAPI backend, connected UI, round 6 |
| 11 | 29 Sep | Backend updates |
| 12 | 30 Sep | Open items closed: AM-33 and AM-34, file import, two UI fixes |
| 13 | 30 Sep | Handoff documentation: AGENTS.md, architecture, development guide, glossary, API reference |
| 14 | — | UI changes (closed without merging) |
| 15 | 19 Nov | October and November in one: role views, the workspace hub, the cloud launch, round 13, manual reset, the autumn calendar, absences that move the forecast |
| 16 | 20 Nov | One rule for every people change, and every scenario with its test |
| 17 | 20 Nov | Documentation: production follows `main` |
| 18 | 20 Nov | Two projects that share people: move someone, watch the ripple |
| 19 | 20 Nov | Every Mermaid diagram renders on GitHub |
| 20 | 1 Dec | Round 14 and the W13 demo: the Dependencies report, growing timeline cards, time-off requests on the service |
| 21 | 1 Dec | Staffing requests on the service |
| 22 | 2 Dec | The employee's Dependencies is the same report as everyone else's |
| 23 | 2 Dec | Switch team manager or employee from the account menu |
| 24 | 4 Dec | Switch to anyone in any role from the account menu |
| — | — | This closeout set (guides, diagrams, screens) |

## How design decisions were made

UI work ran as **A/B rounds**: each idea for improvement became a hypothesis
written for one persona (h01, h02 …), built as its own branch (variant B) beside
the unchanged work branch (variant A), and judged live, clicked through by the
decision owner, never from a mock-up. Picks are recorded with their reasons in
[`docs/ui-review/DECISIONS.md`](../ui-review/DECISIONS.md), and each round's
screenshots and README are in [`docs/ui-review/rounds/`](../ui-review/rounds/).

| Rounds | Dates | Focus |
|---|---|---|
| 1–5 | 16–17 Sep | Hierarchy, density, labels and navigation on the first build (h01–h33) |
| 6–7 | 29–30 Sep | Gaps from the W4–W5 syncs, a design pass, an intuitiveness pass (h34–h53) |
| 8–12 | 1–2 Oct | The role views in Ripple's design language: the team manager's questions, the board, leadership, sign-in |
| Polish | 16 Oct | A neutral light theme beside the original dark one |
| 13 | 19 Nov | Clearer screens after the client demo; the ripple trace and map |
| 14 | 1 Dec | The Dependencies report, growing timeline cards (h86–h89; h88 rejected) |

Data, backend and process decisions are recorded in
[`docs/backend-w4-w5/decisions.md`](../backend-w4-w5/decisions.md); the
requirements behind them, with sync timestamps, in
[`requirements.md`](../backend-w4-w5/requirements.md).

## The golden rules

| Rule | Decides |
|---|---|
| D01 | Calendars and holidays: dates are counted in each team's working days |
| D02 | Capacity and multi-project allocation: hours a week per person per project |
| D03 | Rates, forecast cost and budget |
| D04 | Ramp-up for new people instead of a seniority multiplier |
| D05 | People and fourteen teams |
| D06 | Permissions are enforced on the server |
| D07 | Scenarios are previewed, reviewed, then applied |
| D08 | Gates and handoffs |
| D09 | Lifecycle and health are derived, never stored |
| D10 | Lossless migration of the data package |
| D11 | Structured entry (forms, file imports) and integration |
| D12 | Assumptions, notifications and the assistant's boundary |

## Presentations

In the handoff package, `2 Presentations/`, in order:

| # | Deck | Date |
|---|---|---|
| 01 | Sponsor sync | 4 Sep 2026 |
| 02 | Sponsor sync | 11 Sep 2026 |
| 03 | Data model handoff | 11 Sep 2026 |
| 04 | Data model status update | 11 Sep 2026 |
| 05 | Frontend direction review | 15 Sep 2026 |
| 06 | Wireframe review | 16 Sep 2026 |
| 07 | Sponsor sync | 25 Sep 2026 |
| 08 | Sponsor sync | 2 Oct 2026 |
| 09 | Cloud update | 16 Oct 2026 |
| 10 | Midpoint business review | 23 Oct 2026 |
| 11 | Features by view | 6 Nov 2026 |
| 12 | Demo roadmap | 12 Nov 2026 |
| — | Final presentation, and its recording | 7 Dec 2026 |

The 60-second intro video and the recording of the final presentation are in
`1 Videos/`.
