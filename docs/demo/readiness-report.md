# Demo readiness report — PHP security patch

> **Retired on 19 Nov 2026** (Aryan: the team now builds its own scenario). The calendar has since moved to autumn 2026 (AM-35), so the dates below are the old ones; the counts in section 4 are current.

**Date:** 19 November 2026 · **Branch:** `codex/ui-polish` (production then: `codex/cloud-launch`; `main` since 20 Nov) · **Verdict: ready.** Every check below passes; nothing is open that the demo depends on.

The demo steps are in [`php-patch-demo.md`](php-patch-demo.md). This report says what was tested so the demo does not break, whatever variation the presenters run.

## 1. What failed in the 18 November client run, and what changed

| Failure reported | Cause found | Fixed by |
|---|---|---|
| A request never arrived | A manager of two teams (Grace Kim: Experience and Platform) saw only the requests of the team row chosen at sign-in | The team manager view lists requests from every team the person runs (h83) |
| Sign-in went to the wrong page | Typing a name in **Filter** and pressing Enter signed in as the hidden first person ("Bruno" → Aisha Rahman, "Platform" → Rahul Menon) | The Filter selects the person it leaves, team or name before job title |
| Numbers did not match | Live data still held an earlier run's project ("PHP Target Team"); What-if answers could arrive out of order | The demo is reset by hand on the database before each run (`/reset-supabase`), and each browser then drops its old requests by itself; only the newest What-if answer is shown |
| Too many steps, presenters lost | A long single-page view per role; Attention items opened on the last project built | Sidebars for the team manager and employee; Attention items has a project switch; 35 short steps in total |

## 2. Combinations tested

### The project builder: 71 combinations, in the browser's connected mode and against the real API

Each combination is built by the app's own builder code (`model.js` `createProject`, `projectPayload`), booted from the API's own workspace, then posted to the service.

| Combination | Count |
|---|---|
| The PHP patch as scripted (Security → Platform, Experience → Q&A) | 1 |
| The patch with a fifth team added after Platform (every other delivery team) | 9 |
| The patch with a later target (2 weeks, 8 weeks, 6 months) | 3 |
| Every pair of delivery teams, one handoff | 55 |
| All thirteen teams in one chain; a star from Security; the gate teams first | 3 |

For every combination: work is planned after the work it waits for, inside the project's dates, never on a company holiday; the payload is well formed; **the service creates it and forecasts it on its target**; every team is asked for its resource plan; a What-if on it answers.

The builder's refusals are tested too: no name, one team, no handoffs, a team left unconnected, a target under four weeks, a handoff loop.

### The demo itself, end to end through the API

| Variation | Result |
|---|---|
| As scripted | 10 clash days; plain-words alert; go-live 30 Apr with the slip, 23 Apr with cover; 3 forecasts moved |
| Run twice with the manual reset between | Identical numbers and IDs both times |
| Zoe at half a week instead of fully away | Same decision outcome |
| Bruno on the patch instead of Zoe | Recorded without error |
| A fifth team on the patch (4 variants) | Same outcome: 30 Apr / 23 Apr / 3 moved |
| Without the staffing step | Same outcome |
| Time off that overlaps an absence | Refused with the reason (409), nothing broken |
| Bad dates, shares, reasons, unknown person | Refused with a reason (422 / 404) |
| A weekend day off | Recorded, no false alarm |

### Rights, every team

| Check | Count |
|---|---|
| Each team's manager records time away for their own people | 14 teams |
| Another team's manager cannot | 14 teams |
| Only the program manager builds a project | 3 other roles refused |
| Nobody can reset from the live site (no button, no endpoint) | 7 accounts, the program manager included, and no sign-in: refused; nothing changes |

### What-if on every open deliverable of the launch

25 deliverables, each moved two weeks: the answer is the same twice, a later date never brings go-live earlier, and **a preview writes nothing**.

### The manual reset

The live site has no reset (19 Nov 2026, Aryan's decision: "this reset button should be manual"). `python -m app.cli reset-demo --cloud`, run by Claude Code when asked (`/reset-supabase`), restores every table exactly after a busy demo (three extra projects, time off, staffing, an applied scenario); twice is the same as once; the next project gets the same ID again; the screens come back (2 projects, 12 notifications, go-live 23 Apr). The workspace then reports a new `meta.seeded_at`, and each browser clears its own requests and layout on its next load (7 checks in `npm test`, and in the browser rehearsal below). **On Supabase Postgres:** 2 projects, 3,640 rows, row-level security still on all 47 tables.

### In a real browser, all three personas

`docs/ui-review/tools/rehearse-demo.mjs` clicks every step of the script, then resets the local database by hand and reloads: the browser forgot Bruno's request and the staffing card by itself (1+1 → 0+0) and the screens are back at the start. **15 of 15 checks, twice in a row.**

## 3. Found by these tests and fixed

| Found | Fix |
|---|---|
| A patch with its target on **31 May 2027 (Memorial Day)** opened "1d late": the builder planned the last work on the holiday and the service moved it | The builder plans only on working days, skipping the company holidays the service uses |
| Reset reused rows the database session had loaded before emptying the tables (a warning on every row) | The session forgets them before reseeding |

## 4. The whole suite

| Suite | Result |
|---|---|
| Backend (`python -m pytest -q`) | **352 passed, 1 skipped** on SQLite (353 tests: 129 rule, API, assistant, deployment and documentation tests + 186 demo tests + 16 absence tests + 22 staffing tests; the skipped one checks Row Level Security, Postgres only) |
| Backend on Supabase Postgres | The reset paths pass on the Supabase server itself, in throwaway databases (5 of 5: workspace and seed marker, manual reset with Row Level Security kept, same IDs after a reset, browsers told to forget, no reset endpoint) |
| Frontend (`npm test`) | **516 checks**: 110 earlier + 406 demo, reset and What-if checks |
| Type check, production build | clean |
| Data package verification | 66 PASS / 0 FAIL / 0 WARN / 3 INFO and 67 / 0 / 2 / 1, as expected |

No Docker is needed: the suite runs on the Supabase server in its own `ripple_test_*` databases and never writes the app's database (`docs/deployment.md`, Checks before a deploy). Each query crosses the internet from a laptop, so a full run takes a few hours.

## 5. Before every demo

1. Open `/api/health`: `"ok": true`, `"projects": 2`.
2. Aryan: ask Claude Code to **reset the demo** (`/reset-supabase`), say yes, wait for `"ok": true`, then reload the site.
3. One browser window, full screen, zoom 100%.
