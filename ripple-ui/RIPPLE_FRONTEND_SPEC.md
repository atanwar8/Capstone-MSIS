# Ripple Frontend — Requirements & Design Contract
*Owner: Juno (regulator). Builder: Atlas (main coder). This is the contract the UI is measured against.*

> ## ⚠️ v2 DIRECTION (2026-09-13 meeting) — READ FIRST, SUPERSEDES §7
> Aryan's new direction. These override the earlier Apple-glass look.
> 1. **LINEAR-STYLE, not "AI/neon".** He called the current build "very complicated / very AI / neon-coloured." Reference: **linear.app**. **Light format by default, dark optional.** Neutral near-white surfaces, hairline gray borders, **ONE restrained accent used sparingly**, **status as small dots, not big colour fills**, generous whitespace, **flat** (no heavy shadow / glass-blur / pulsing animation), Inter-like sans. Calm and minimal.
> 2. **TWO SURFACES / "two sidebars".** The board has two clearly separate places: **(A) Build a new project** = the drag-drop **Composer** ("Ripple Innovate": pick/connect team cards → draft a cross-team workstream). **(B) Work on current projects** = the **Board** (existing commitments, gates, status) — same content as today, just cleaner. Persona is still a lens over both, not a 3rd surface.
> 3. **CLEAN ORG CHART with the screen-shift reveal.** The current org view is "very bad." When a stream/team is clicked, do **not** pop a side window — **the main content shifts aside** and a clean org chart is revealed in place (master→detail push, not a modal). Show **real people's names** (approved), titles, seniority tiers (Manager → Lead → Senior → IC → contract capacity), skills, and on-leave/PTO markers. **Juno reference implementation: `ripple-ui/orgchart.reference.html`** — match this bar (verified live). Data: `window.RIPPLE_DATA.teams[].org` + `.resources` (43 people + 10 managers, all named, folded in by Juno).
> 4. **Production-ready, Linear-grade PM tool** aligned to the capstone material. Frontend only.
> 5. **Keep exactly these 10 teams** (they cover every function the client liked — Product/Category, Product Data, Content & Assets, Pricing, Inventory & Availability, Search & Merchandising, Experience & Platform, Quality & Release, Reliability & Ops, Security & Compliance). Do not re-team; the 40-commitment graph binds to these 10.
> 6. Data + logic layer is unchanged and canonical: keep binding to `window.RIPPLE_DATA` + `window.RippleLogic`. Hard constraints in §3 still hold.

---

## 0. What Ripple is (one line)
An **AI-enabled project delivery intelligence platform** (proof of concept) for W.W. Grainger — decision support at the level of **team commitments**, *above* individual Jira tasks, *below* the whole program. Built by IU Kelley MSIS Capstone Team 4 (Team Grainger), Fall 2026.

## 1. The job the UI must do (from the Project Charter)
Grainger coordinates 15+ internal teams on hand-maintained spreadsheets and PowerPoint trackers. Two failure modes, both stated by sponsors at kickoff:
1. **No data contracts at service boundaries** — one unannounced API/interface change cascades through 6–7 teams before a customer sees it.
2. **Granularity** — a timeline shows "testing" as one bar when three teams sit inside it; when it slips, the PM must canvass every team to find whose work is outstanding.

The value the sponsors asked for — and the UI must make visceral:
- **What-if over interacting variables**: resource seniority, sequential inter-team dependencies, budget, start/end dates. Record a change → **see downstream impact immediately**.
- **Kill the status light that never turns red.** Surface real status so the check-in is spent on surfaced problems, not a green dot.
- **Not another Jira.** Commitment-level, not task-level.

## 2. The three personas (CLOSED list — do not invent more)
| Code | Persona | Cares about |
|---|---|---|
| **P1** | Program Manager (Launch Coordinator) | The whole launch: gates, cross-team dependencies, impediments, forecast vs. target **and the hard stop**. |
| **P2** | Team Manager | Their team's commitments, staffing/assignments, handoffs in/out, what's blocking them. |
| **P3** | Leadership Consumer | Is the launch on track for the target? Risk posture. Reads, does not edit. **May see the hard stop.** |

UI must have a **persona switch** that changes what is shown and what is permitted. Keep distinct: application persona ≠ project role ≠ team ≠ resource.

## 3. Hard regulator constraints — non-negotiable (I will reject the build if any is violated)
1. **SYNTHETIC everywhere.** A persistent, visible marker: "Synthetic demonstration data — no W.W. Grainger data, team, person, system or metric." Nothing is Grainger's real org.
2. **No stored derived status (invariant I-13).** There is NO on-track/red/green field in the data. Any status signal the UI shows (on-plan / at-risk / blocked) must be **computed live in the browser** from dates, states, forecasts and impediments — and visibly labelled as *computed*, never presented as a stored value. This is the whole point of the product (the green light that never turns red). Compute it honestly.
3. **Hard-stop confidentiality (CN-0002, visibility PRIVILEGED).** The internal hard stop (2027-05-14) is readable by **P1 and P3 only**. Under P2 it must be hidden/redacted. The communicated **target date** (CN-0001, 2027-04-23, visibility ALL) is visible to everyone.
4. **Nothing approved by sponsors.** All design is TEAM DECISION / TEAM PROPOSAL. Don't imply sponsor sign-off.
5. **Don't fabricate values or counts.** Use the bundle. If something isn't in it, it isn't shown as fact.

## 4. The data (already prepared for you)
- **`ripple-ui/ripple.data.js`** → sets `window.RIPPLE_DATA`. Drop into one `<script>`; no fetch, no CORS, works from `file://`. 59 KB.
- Same content as `ripple-ui/src/data/ripple.bundle.json` if you prefer `fetch`.
- Denormalized from golden baseline **PKG-0001**, snapshot **2027-03-05 18:00 UTC** (week 8 of a 15-week synthetic calendar, 2027-01-11 → target 2027-04-23, hard stop 2027-05-14).
- Contents: `meta`, `reference` (personas, project_roles, readiness_domains), `phases` (10, L0–L9), `teams` (10, with manager), `milestones` (11 — 10 gates G0–G6 + go-live, each with criteria), `commitments` (40, with outcome, owner team, phase, planned window, effort, latest progress update, acceptance criteria, consumer teams, feeds-milestones, impediment ids), `dependencies` (41, pred/succ/type/state/schedule-bearing), `impediments` (7), `constraints` (4), `readiness_requirements` (11).

## 5. Live-computed status model (the honest traffic light)
Compute per commitment, as of the snapshot date (2027-03-05), labelled "computed":
- **BLOCKED** — has an OPEN impediment of kind BLOCKER (2 commitments do).
- **AT RISK** — latest progress update `forecast_completion_date` > `planned_end`, OR feeds a gate whose date is past and state not PASSED, OR a risk impediment is open.
- **ON PLAN** — in-window, forecast ≤ planned end.
- **DONE** — state CLOSED or ACCEPTED-and-complete; **CANCELLED** shown distinctly.
Roll up to gate level and to the launch banner (forecast vs. target; and vs. hard stop for P1/P3 only).

## 6. Required views (v1)
1. **Launch Room (overview)** — the hero. The one initiative: gate timeline across phases L0–L9, with commitment **cards you can pick up and bring** into a focus shelf / inspector. Banner: target date, computed forecast, at-risk/blocked counts (hard stop only for P1/P3).
2. **Commitment Kanban** — columns by state (Accepted → In progress → Delivered → Closed; Cancelled aside), cards draggable, colour by computed status, owning-team chip.
3. **Dependency / what-if** — the differentiator. Show the 41 dependencies as a graph or matrix; let the user nudge a commitment's forecast date and **ripple the impact** downstream (client-side), highlighting threatened successors, gates, the target, and (P1/P3) the hard stop. This demonstrates the charter's core value.
4. **Teams** — 10 teams, manager, capability, their commitments, handoffs in/out, staffing load.
5. **Inspector / detail** — for any selected card: outcome, window, state, acceptance criteria, consumers, impediments, the dependency edges. Show provenance honestly (synthetic).
6. **Copilot** (natural-language layer) — if built, it must answer *from the bundle only* and must not invent. Framed as the charter's "record a change in natural language" entry point.

## 7. Apple-grade design language (how it must look)
Professional project-management software, Apple-level polish:
- **Type**: system stack `-apple-system, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif`. Large tight display headings (-0.02em tracking), comfortable body, tabular-nums for dates/metrics.
- **Surfaces**: off-white ground (#F5F5F7) + true dark mode; frosted-glass panels (`backdrop-filter: blur(20px)` + translucent fill + hairline border `rgba(0,0,0,.08)`); radii 14–20px; soft layered shadows, never harsh.
- **Colour**: restrained neutral base; accents only for status — ON PLAN green, AT RISK amber, BLOCKED red, DONE/neutral grey, CANCELLED struck. One system blue for interactive/selected. Accessible contrast in both themes.
- **Cards** ("pick and bring"): lift on grab (scale ~1.03, shadow bloom), spring physics, smooth layout transitions when re-homed (FLIP / shared-element). Dragging feels weighty and precise, like iPadOS Stage Manager / widget gallery.
- **Motion**: spring easing, 200–400ms; respect `prefers-reduced-motion`. Nothing bouncy-cartoonish — restrained and confident.
- **Density**: generous whitespace; let content breathe; hairline dividers over boxes.
- Must work at phone width and degrade gracefully.

## 8. Acceptance checklist (Juno signs off against this)
- [ ] Synthetic marker persistently visible.
- [ ] Persona switch P1/P2/P3 changes content + permissions.
- [ ] Hard stop hidden under P2; target date always visible.
- [ ] Status is computed live and labelled computed (no stored red/green).
- [ ] 40 commitments, 41 dependencies, 10 teams, 11 milestones all represented; counts match the bundle.
- [ ] What-if ripples downstream and flags threatened gates/target (/hard stop for P1/P3).
- [ ] The two OPEN blockers and the overdue gate (G2A) surface without being hunted for.
- [ ] Apple-grade: frosted surfaces, spring card motion, dark mode, reduced-motion honoured, phone-width safe.
- [ ] No sponsor-approval implied; no invented values.

---

## 9. Addendum — incorporating Orion's relationship findings + Apollo's IA (v1.1)
The data bundle now also carries (added after Orion's review):
- **`handoffs`** (23) — each rides a dependency (`dependency_id`), with `kind`, `version_no`, `previous_version_id`, `terms_summary`, `state`, and a derived **`contract_changed_unagreed`** flag. **HO-0015** is the interface contract (C-22→C-29) bumped to v2 where the reliability team has **not re-agreed** — this is the Charter's failure-mode #1 (data contracts at service boundaries). The UI MUST surface it as a distinct alert.
- **`approvals`** (50) — gate/scope outcomes incl. the non-clean ones: **APR-0048 QUALIFIED** (gate outcome), **APR-0050 WAIVED** (waiver), **APR-0049 PENDING** (escalation). Gate views must show qualified/waived outcomes, not just pass/fail.
- **`commitments[].consumers`** now carries per-consumer **`ack_state`**. Surface the un-acked: **CMT-0007 has a DISPUTED consumer** (experience team disputes the content package) + 3 PENDING. These are the visible cross-team frictions.

Required additions to the views:
- **"Needs your attention"** strip (from Apollo's IA): auto-surfaced = the 2 blockers, G2A overdue, the unagreed contract HO-0015, the disputed handoff CMT-0007, the escalated supply risk. This is the anti-"green light that never turns red."
- **Dependency graph view** (Orion + Apollo): the 41 dependencies as a network; schedule-bearing (36) vs informational (5) distinct; overlay handoffs; clicking a node opens the inspector.
- **Progress updates keep the sponsor shape verbatim**: "N of M (unit) complete · forecast <date> · <structured reason> · narrative". Do not restyle away the N-of-M + forecast + reason triple.
- **Provenance affordance** (Orion): a "why do we believe this / what does it assume" hook on governed records. Lightweight is fine (the bundle doesn't embed the 699/778 links yet) — at minimum label everything SYNTHETIC and note states are TEAM DECISION/PROPOSAL, not sponsor-approved. Ask Juno if you want source/assumption links added to the bundle.
- **Leadership (P3)**: health roll-up + escalations + "what changed since last view"; reads only; may see hard stop.

Convergence note: Apollo built a reference mockup at `ripple-mockup.html` (3 personas + Impact Studio, illustrative data, good IA). Atlas's build is the authoritative one — reuse Apollo's information architecture, but bind everything to `window.RIPPLE_DATA` so counts and edge cases are real, not illustrative.
