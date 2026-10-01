# Slice 6 · option pictures for Aneesh's picks (21 Sep 2026)

Each alternative was built in place on the branch, captured from a real build, and reverted; nothing here is a mock-up. Option **a** is what is on the branch today. The picks go into `DECISIONS.md` under the slice-6 entry; a pick of b or c becomes one `c6-NN fix:` commit.

| Question | Option | Picture | What it is |
|---|---|---|---|
| Q1 · what a team manager sees in the Overview card slot (c6-01) | a | `q1a-p2-overview-team-hours-card.png` | "Team hours" card: the team's assigned hours of available and the free hours, next to the pace chart |
| | b | `q1b-p2-overview-chart-full-row.png` | No card for a team manager; the pace chart takes the full row |
| Q2 · how a team-level plan is priced for the roll-up leadership sees (c6-04) | a | `q2a-rollup-blended-plain-mean.png` | Each team at the plain mean of its members' seniority rates (four teams, 140 h stated: $189,697) |
| | b | `q2b-rollup-flat-mid-rate.png` | Every team at the flat mid rate of 90, as before slice 6 ($160,200) |
| | c | `q2c-rollup-hours-weighted-mean.png` | Each team at its members' rates weighted by their assigned hours ($195,800) |
| Q3 · where the cover-delay factor can be changed (c6-05) | a | `q3a-cover-factor-at-point-of-use.png` | The percentage is a field inside the rule sentence of the resource-change block; the change lives in that update only |
| | b | `q3b-assumptions-card-on-activity-tab.png` | A persisted Assumptions card on the Activity tab (cover share, demo rates, buffer, weekly capacity), editable by the program manager; the resource-change block would then show the value read-only |
| Q4 · what "Apply forecast" does to other teams' deliverables (c6-11) | a | `q4a-apply-moves-and-notifies-owner.png` | The scenario writes every moved forecast; each owner is told what moved and can acknowledge or dispute |
| | b | `q4b-apply-proposes-owner-accepts.png` | The scenario writes only its own starting deliverable; each downstream owner receives a proposed date and accepts it or keeps their own; their status does not change until they accept |
| Q5 · the state word under every person on the Workload grid (c6-09) | a | `q5a-workload-state-line.png` | "Assigned · 40h of 40h" or "Unassigned · Nh free" under every person; a record line where one applies |
| | b | `q5b-workload-record-only.png` | Only the availability record line, as before slice 6 |
| Q6 · when the program manager is told of a forecast slip (c6-10) | a | `q6a-pm-told-of-every-slip.png` | Every slip (the live C-19 slip of 7 days and the recorded C-05 slip of 2 days both reach the program manager: 12 items) |
| | b | `q6b-pm-told-of-gate-feeding-slips-only.png` | Only slips on deliverables that feed a gate. In this fixture 39 of 40 deliverables feed a gate, so the picture is identical to a |
| | c | `q6c-pm-told-of-slips-of-3-days-or-more.png` | Only slips of three days or more (the 2-day C-05 slip drops out: 11 items) |

Capture: `shot-s6-options.mjs` and `s6-variants.py` in the session scratchpad; run from `ripple-ui` after `npm run build`.
