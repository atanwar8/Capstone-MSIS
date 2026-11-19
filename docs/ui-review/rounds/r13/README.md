# Round 13 — the ripple made visible, and a demo that cannot trip (19 Nov 2026)

**Asked by:** Aryan (product owner), 19 Nov 2026: make Ripple easier to
interpret and closer to a "ripple effect" (if something changes, how does
everything move?) without changing colours, logic or the look; A/B test it;
and make the PHP security patch demo flawless after the client run of 18 Nov
broke (a request never arrived, numbers did not match, sign-in or a page
stuck, too many steps).

**Variant A:** `codex/ui-polish` at `eb4e453` (the live site).
**Variant B:** `codex/ripple-clarity` (this round), one commit per item.

**References studied:** the Atrium and Reeve dashboard case studies (a
one-sentence briefing above the numbers; every decision carries its reason;
an answer with its working shown), TailAdmin's React admin components, ReUI's
component catalogue (accordion, timeline, trace), and the Apple HIG skill
(principles Purpose and Simplicity; accessibility, layout, motion). Rebuilt in
Ripple's own tokens and components; no new colour, no new dependency.

## How it was tested

Both variants ran side by side on throwaway databases reset to the baseline
(A on :5174 → API :8000, B on :5176 → API :8001). The same script,
[`../../tools/rehearse-demo.mjs`](../../tools/rehearse-demo.mjs), performed the
whole simplified demo ([`../../../demo/php-patch-demo.md`](../../../demo/php-patch-demo.md))
on each, checked what every step should show, and saved the screenshots in
`A/` and `B/`. Its raw output is `A/results.json` and `B/results.json`.

| Check (same clicks on both) | A | B |
|---|---|---|
| Filter "Bruno" + Enter signs in as Bruno | **FAIL**: signed in as Aisha Rahman | PASS |
| Filter "Platform" + Enter signs in as Grace Kim · Platform | **FAIL**: signed in as Rahul Menon | PASS |
| Grace on her first (Experience) row sees Bruno's Platform request | **FAIL**: "Nothing waiting" | PASS, tagged "Platform" |
| Attention items after signing back in shows Zoe's clash | No: the page shows the new project, empty, with no hint | One click: "Product launch 10" in the switch |
| Workarounds needed to finish the demo | 4 | 0 |
| What-if C-21 → Apr 2 / Mar 26 (go-live Apr 30 / Apr 23), Apply moves 3 | PASS | PASS (same numbers) |

The three FAIL rows are the failure modes reported from the client demo.

## Items

| Item | Change (B) | Persona | Evidence | Commit |
|---|---|---|---|---|
| h79 | A Blocked / At-risk team says why under its status (strongest computed reason: blocker, late forecast, risk, overdue checkpoint) | P1 | `03-team-progress.png`: A shows 6 bare pills; B shows e.g. "C-05 · Forecast Mar 10, 12 days after plan" | `2ad4219` |
| h80 | ~~The Overview opens on one sentence~~ — **rejected by Aryan (19 Nov) and reverted** | P1 | `02-overview.png` (B shows it; no longer in the branch) | `3308f39`, revert `3350cb9` |
| h81 | The What-if shows the ripple as a trace: the change → ripple 1 → ripple 2 → go-live → after go-live, with a one-sentence answer above the numbers | P1 | `13-whatif-apr2-impact.png`: A lists C-26 Cutover first and C-32 fourth; B shows C-21 → C-32, C-25.5 → C-26 → go-live | `1de14ea` |
| fix | Only the newest What-if preview may set the result (out-of-order answers could show another scenario's go-live) | P1 | Seen once on 19 Nov: "Apr 26" where the server answers Apr 30 | `f5a89d6` |
| h82 | Pointing at a team on the map lights up who feels it downstream (forward links only), arrows running, the rest dimmed, with a caption | P1, P3 | `04-map-hover-platform.png`: "If Platform slips, 3 teams feel it: Reliability, Experience, Security" | `74a547b` |
| h83 | A manager of two teams sees every request addressed to them, tagged by team | P2 | `08-tm-experience-row.png` | `9475055` |
| fix | The sign-in Filter selects the person it leaves (team or name match before job title) | all | Table above | `553ccd5`, `cbaf990` |
| h84 | Team manager and employee views get a sidebar, one section at a time (product owner's request, 19 Nov) | P2, employee | `07-employee-timeoff.png`, `08-tm-experience-row.png` | `16889bd` |
| h85 | Attention items says which project it shows and switches in place, with each project's count | P1 | `10-attention-after-signin.png` | `c06e206` |
| backend | The away-with-hours notification reads "Away Mar 8 – Mar 19: 10 working days still have hours planned on this project" instead of "other 2027-03-08 to 2027-03-19 …" (D12) | P1, P2 | `A/results.json` vs `B/results.json`, "Clash detail" | `e4549a1` |

## After Aryan's review (19 Nov, same day)

- His Agentation notes removed 24 explanatory lines (stacked text read as
  generated): the What-if's rule notes, subtitles, "waits for …" lines and day
  counts (the B screenshots above still show them), and subtitles or notes on
  the hub, builder, person sheet, Needs attention and timelines. The team
  manager and employee content now fills the page (`17eabea`).
- The top-bar "Synthetic demo data" label is removed at his choice; AGENTS.md
  amended (`6ccaa47`).
- A code review fixed the Attention items counts (only notifications naming the
  project), dropped the unused "waits for" computation, and kept the map ripple
  when the zoom buttons take focus.
- Re-verified: backend 126 tests on both branches, frontend 109 checks, type
  check, builds, data checks 66/0/0/3 and 67/0/2/1, and the demo script 13 of 13
  on the dev server and on B's production build.

## Checks run on B

`npm test` 109 passed · `npx tsc --noEmit` clean · `vite build` ok ·
`python -m pytest -q` 126 passed · the rehearsal script 13 of 13.

## Picks

Aryan, 19 Nov 2026: h80 rejected (reverted); everything else accepted ("make
these new screens my original") and deployed to production. See
`../../DECISIONS.md`, Round 13.
