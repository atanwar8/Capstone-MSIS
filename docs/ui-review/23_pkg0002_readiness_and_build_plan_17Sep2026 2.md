# Ripple — PKG-0002 readiness for the wireframe build, and the build plan

**Subject:** the data foundation package `rippledatafoundationrepo_v2` (PKG-0002, 11 Sep 2026: baseline JSON, SQLite, CSV, schema, validators, defense pack, status and handoff decks) read against the twenty wireframe proposals evaluated on 17 Sep (`22_…`), in particular the three that were parked "until a data decision".
**Author:** Claude Code, for Aneesh (data foundation owner; judge of UI decisions). **Date:** 17 Sep 2026.
**Branch:** every change described here lives on `Annesh-proposed-changes-development` (spelling as requested), created from `ui-improvements` (`main` plus rounds 3–5). Nothing is pushed to `main`.
**Status:** TEAM REVIEW. All data synthetic; no sponsor approval implied; sponsor names stay out of the repository.

---

## 1. Verdict on the three parked proposals

PKG-0002 unblocks all three. None needs to wait.

| # | Proposal | What was missing on 16 Sep | What PKG-0002 carries | Verdict |
|---|---|---|---|---|
| P8 | Sign-offs on each gate | No notion of which roles must sign a gate; approvals had no signer | `role_assignments` with `GATE_APPROVER` scoped to a milestone (14 seats over 11 gates: G4 needs Quality & Release, Reliability, Security; G2C needs Pricing and Inventory; the others one accountable manager or the program manager), and `approvals` of kind `GATE_OUTCOME` that name the approver's role assignment. G2C shows the exact pattern the wireframe drew: Pricing approved, Inventory **qualified** ("go-live stock position still pending"). | **Build.** Required signers = the gate's `GATE_APPROVER` assignments; a signer's state = their latest `GATE_OUTCOME` outcome, else pending. Implemented as `gateSignoffs()` in `model.js`. |
| P11 | Since last check-in | One snapshot, no history | `progress_updates` (36 rows, eight weekly check-ins Jan 15 → Mar 5, 11 commitments with more than one update, so real deltas: C-05's forecast moved Feb 26 → Mar 1 → Mar 8 → Mar 10 with `EXTERNAL_INPUT_LATE`), and `status_history` (458 rows: every commitment, dependency, gate, criterion, handoff, acknowledgement and impediment change with who, when, entered-or-system, and a reason note). | **Build.** "What changed since <check-in>" is now a real query, not a proxy. Implemented as `historyEvents()` and `checkinSummary()`; the date picker uses the eight real check-in dates (`CHECKINS`). |
| P20 / P12 | Impact notifications, resource-change events | No event feed; routing undefined | `status_history` is the event feed (424 entered by a person, 34 raised by a rule). Acknowledgements write to `commitment_consumers.ack_state_code`, which exists. Availability records with reasons exist for P12. | **Build.** The routing rule is a frontend design decision (affected managers always; the program manager when a gate, a contract or a gate-feeding forecast moves, or a dispute or escalation is raised; leadership only for decisions) and is implemented as `eventRecipients()` so every notification can print why it was sent. |

Two data facts to keep in mind while building:

- **PKG-0002 does not put QA and Security on every gate.** Only G4 (Release readiness) carries all three; the readiness gates carry their domain owner. The sponsors' 11 Sep remark ("almost every team will need QA sign-off and security") would be a change to the package, not to the screen. The UI shows what the data says, per gate.
- **The re-forecast rule for a resource change (P12) is an assumption**, not a record. "Junior backfill adds two weeks" should be stated in the package's assumption register before the UI presents it as a suggestion; until then the UI shows the suggestion as "assumption" and the manager confirms or edits.

## 2. How PKG-0002 was joined to the frontend

The frontend reads a flattened PKG-0001 bundle (`ripple-ui/src/data/ripple.bundle.json`) with invented person names. PKG-0002's `baseline_project.json` is normalised (`package`, `reference_data`, `records` with 29 collections) and uses role labels instead of people. Rewriting the bundle would touch every view for no visible gain, so the history was **joined by id** instead:

- Verified on 17 Sep: every commitment (dates, states, latest update), milestone, dependency, approval, impediment, resource, availability period and consumer acknowledgement in PKG-0002 has the same id and values as the frontend bundle. The only differences are the eight intra-team handoffs PKG-0002 removed (AM-24; HO-0012, 13, 16–21, all `AGREED`) and the naming (Ferrogrip line on the web storefront instead of Family F → Channel W; test-exit names spelled out per team).
- `ripple-ui/tools/derive-history.mjs <path to PKG-0002>` writes `ripple-ui/src/data/ripple.history.json`: `users`, `role_assignments`, `approvals` (now with the approver), `status_history`, `consumers`, `progress_updates`, plus the package stamp (PKG-0002, parent PKG-0001, `SYNTHETIC`).
- `model.js` gained read-only helpers over that file: `userName` (maps PKG-0002 role accounts to the frontend's synthetic people: the P1 persona for the program manager, the P3 persona for leadership, each team's manager for its `TEAM_MANAGER` account, and "Previous manager, Content & Digital Assets" for the account that ended 21 Feb), `gateSignoffs`, `forecastHistory`, `historyEvents`, `checkinSummary`, `eventRecipients`, `stateWord`, `REASON_WORDS`, `AVAILABILITY_WORDS`, `CHECKINS`.
- Nothing is stored, and status is still computed live (I-13). The hard stop is read only where it was already read (What-if sheet, P1/P3; I-09).

### Decisions for Aneesh (data package)

| # | Decision | Recommendation |
|---|---|---|
| DP-1 | Join PKG-0002 history to the PKG-0001 view by id (done, above) versus migrating the frontend to the PKG-0002 shape | Keep the join for this build; migrate the bundle when the next package lands, in one change, with the derivation script as the contract. |
| DP-2 | Adopt the PKG-0002 names in the UI: "Ferrogrip line · web storefront" for the scope card and the go-live milestone | Adopt. Two strings (`baseline()` subtitle in `model.js`, `MS-LIVE` name in the bundle). |
| DP-3 | Spell out the test-exit names per team (PKG-0002) or keep the short "(T3)" labels | Keep short names on the board where the team lane already names the team; use the PKG-0002 names in sheets. |
| DP-4 | Drop the eight intra-team handoffs from the bundle to match AM-24 | Drop them; the only visible effect is "—" instead of "AGREED" on eight same-team dependency rows. |

## 3. Design lab, round 0 (before any proposal is built)

Aneesh asked for style choices before implementation. `ripple-ui/src/DesignLab.tsx` (open the app with `?lab` in the URL; no navigation leads there) renders ten element families, each in two or three styles over the same real records. `docs/ui-review/tools/capture-lab.mjs` screenshots them into `docs/ui-review/lab/r0/`; the catalogue and the pick form are in `docs/ui-review/lab/r0/README.md`. Each pick becomes the production construction for every proposal that uses the family:

| Family | Feeds proposals | Styles |
|---|---|---|
| F01 Attention items | P10 contract alert, P13 over-capacity, P20 items | A icon-tile rows · B tinted callout cards · C compact ledger |
| F02 Metadata chips | P14 availability labels, P16 org-card chips, P18 plan state | A outlined · B filled pill with dot · C inline icon text |
| F03 Gate sign-offs | P8 | A avatar stack · B signer rows · C segmented bar |
| F04 Launch guardrail | P4 (What-if only, P1/P3) | A track with ticks · B segmented zones · C three figures |
| F05 Change display | P11 check-in summary, P2 budget lines | A inline arrow · B before/after columns · C sparkline strip |
| F06 Team map | P9 | A radial · B layered flow |
| F07 Team lanes | P7 | A expand in place · B nested mini-cards · C popover table |
| F08 Person sheet | P15, P17 | A facts + stacked bar · B donut · C rows with bars |
| F09 Mode switches | P5 Form/Ask, P9 Table/Map | A segmented control · B underline tabs · C icon toggle |
| F10 Routing note | P20 | A footnote · B recipient chips · C rule pill |

## 4. Build plan after the picks

Every phase ends with `npm run build && npm test && npx tsc --noEmit` green, a capture with `capture.mjs`, and one commit per proposal on the development branch (`p<n>: … (WF)` messages). No pushes to `main`.

**Phase 1 — wiring over data that exists, no new surfaces (8).** P14 availability labels in the Workload grid · P16 chips on org-chart cards (hidden at 375 px) · P10 contract alert as a typed Inbox item and an inline expansion of the "Review required" row · P20 Notifications list in the Inbox with acknowledge / dispute and the routing note · P2 pending-decision lines in the Resource plan card and the decision row · P4 guardrail inside the What-if sheet replacing the h11 limit line · P19 budget roll-up on the builder's analytics card with "send to leadership" · P18 plan state (requested · in · declined) inside each builder node.

**Phase 2 — sheets (5).** P11 Check-in summary sheet with the eight real check-in dates and "Copy as check-in summary", opened from the Overview ("What changed") and Deliverables · P8 sign-offs on the checkpoint cards · P15/P17 person sheet from a Workload row and an org node (hours for P2, cost for P1/P3; both actions are offers to the program manager) · P12 "log a resource change" inside the update form and the team sheet, suggestion marked as assumption · P13 over-capacity warning in the allocation form (cross-team suggestions suppressed until the R-04 split is a record).

**Phase 3 — board and map (4).** P7 team lanes on the timeline, current phase open by default · P9 Table · Map toggle on Dependencies, node click filters the table · P1 folded into the existing cards (blocked / at-risk counts in the Delivery progress detail, "What changed since your last view" link, no strip, no hard stop) · P5 "Ask" mode of the What-if sheet designed as a static, computed conversation (answers from `simulate`, options as real scenarios, same authority gate); the language layer is Phase 4.

**Deferred / not built.** P3 chart markers (deferred until the axis can extend past the target). The hard stop on the Overview, the Delivery pace chart and the timeline board (P1, P3, P6 parts): not built.

## 5. Sources read for this note

PKG-0002: `README.md`, `CHANGELOG.md`, `docs/baseline_launch_overview.md`, `review_findings.json`, `verification/VERIFICATION.md`, `schema/schema.sql`, `data/baseline_project.json` (all 29 collections inspected), `queries/*.sql`; the defense pack v2, the status update v13 and the handoff deck v4 of 11 Sep 2026. Frontend: `ripple.bundle.json`, `assignments.json`, `model.js`, `ripple.logic.js`, `impact.js`, `App.tsx`, `Panels.tsx`, `TimelineBoard.tsx`, `Builder.tsx`, `index.css`. Design references: shadcn/ui components, blocks and chart guidance; the ui-ux-pro-max checklist (no emoji icons, 4.5:1 contrast, visible focus, reduced motion, chips that wrap, 375/768/1024/1440); React Bits "Dashboard 4" brief (status board plus incident list; the page itself is licensed and has no public design detail, so the existing build is the reference).
