# Wireframe build · slice 5 — P8, P15, P17, P12, P13

**Date:** 18 Sep 2026 · **Branch:** `Annesh-proposed-changes-development` · **Judge:** Aneesh.
This slice closes the build: **18 of 20 proposals are now built**, P3 is deferred and P5 waits on the language layer.

| Proposal | Commit | Where | Construction | Pictures |
|---|---|---|---|---|
| P8 gate sign-offs | `p8:` | Timeline · Shared checkpoints | Property rows in each checkpoint card (design-lab pick F03 A): required signer, their team and name, state word and date. Signers are the `GATE_APPROVER` role assignments PKG-0002 records against the gate; a signer's state is their own `GATE_OUTCOME` outcome, or pending. A contract changed without the receiver re-agreeing shows as a separate "Blocked by" line, because a handoff is not an approval. | `p8-gate-signoffs.png` |
| P15 person sheet (Workload) | `p15, p17:` | Workload row → person sheet | The F08 B table: deliverable, hours, share bar, Free row. A team manager sees hours; the program manager and leadership also see indicative cost at the demo role rate. | `p15-person-sheet-P1-with-cost.png`, `p15-person-sheet-P2-hours-only.png` |
| P17 person card (org chart) | `p15, p17:` | Team sheet · org node → the same sheet | One sheet, two entry points, as the 17 Sep evaluation recommended. | `p17-person-sheet-from-org-node.png` |
| P12 log a resource change | `p12, p13:` | Deliverable sheet · update form | Reason "capacity lost" opens who is away, who covers and the dates, defaulting to that person's availability record. The re-forecast is a **suggestion** with its rule in plain words and an Assumption tag; the owning manager applies or edits it. | `p12-log-resource-change.png` |
| P13 over-capacity warning | `p12, p13:` | Team sheet · allocation form | The proposed weekly figure against the hours the team has free, with the load it would reach. No cross-team suggestion, because the fourteen functional teams are a frontend split of ten source teams (review R-04). | `p13-over-capacity-warning.png` |

All: build, 11 tests and tsc green; nothing pushed to `main`.

## A real bug this slice found and fixed

The first version of the person sheet counted **a full week of hours for every assignment that touched the week**, whichever days it actually covered. On Xenia Popov, who has one assignment ending 5 Mar and PTO from 8 Mar, that read **40h against 8h of capacity — "500% load"**. Hours are now counted day by day (`M.assignmentHours`): an assignment covering two days of the week contributes two days of hours, and a day the person is away carries none. Capacity comes from `M.personCapacity`. Both rules, and the working-week rule (Reliability works Sunday to Thursday), are now shared with the Workload grid so the two surfaces cannot drift apart. The same person now reads **8h of 8h, 100%**.

## What P12's rule says, so it can be argued with

A junior covering a senior adds 50 % of the covered working days; a mid covering a senior, 25 %; a senior covering a mid, nothing. The sponsors' own case — a senior away 8–19 Mar with a junior covering — suggests **+5 days**, and the block says so in words. The rule is an assumption, not a record: it belongs in the data package's assumption register before anyone treats it as fact.
