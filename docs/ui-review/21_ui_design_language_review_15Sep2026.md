# Ripple frontend — design-language and UI sanity review

**Subject:** `ripple-ui` in `atanwar8/Capstone-MSIS`, commit `0020857` (14 Sep 2026, "Add Ripple frontend, data foundation, and README"), reviewed from the uploaded `Capstone-MSIS-main.zip`.
**Reviewer:** Claude (Cowork), acting as senior product designer / frontend lead. **Date:** 15 Sep 2026.
**Benchmark used:** **[A] the build as shipped** (near-black canvas, neutral cards, hairline borders, white primary actions, Inter, Lucide), confirmed by Aneesh on 15 Sep (decision log below).
**Status of this document:** TEAM REVIEW / PROPOSAL. Nothing here is sponsor-approved or sponsor-reviewed. **Revision 2 (15 Sep, same day):** re-scored after the decision log; the original scoring is preserved in section C with the reason for each change.

### Decision log — 15 Sep 2026, Aneesh (team decisions, not sponsor-approved)

| # | Question | Decision | Effect on this review |
|---|---|---|---|
| D1 | Theme | **Dark as built is final.** The spec's "light by default" line is stale. | Theme rows in C become MET-by-decision; R-22 keeps its consistency rationale and drops the light-theme rationale. |
| D2 | Team count | **14 functional teams is intentional.** | R-04 is reworded: the defect is no longer "revert to 10" but that the split is arbitrary (alternating index) and shared managers are rendered as if they were two people. Opens a cross-workstream inconsistency with the ten-team golden baseline — see R-04. |
| D3 | Org chart placement | **Keep the side sheet.** | Org-chart placement row in C becomes MET-by-decision; the back-path issue stays a Minor note. |
| D4 | Authority of `RIPPLE_FRONTEND_SPEC.md` | **AI-generated working artefact of Aryan's tooling; not team-endorsed.** | Every finding that cited the spec as its authority is re-anchored to a team document (`02_role_based_proto_personas.md`, `03_decision_rights_and_information_flows.md`, `07_conceptual_data_model.md` invariants, `12_synthetic_universe_specification.md`, the Project Charter) or, where none exists, downgraded to a note. R-01 drops from Blocker to Major. Section C.0 records the ruling item by item. |

## What was actually run and inspected

Read in full: `src/index.css` (2,990 lines), `src/App.tsx`, `src/Panels.tsx`, `src/Builder.tsx`, `src/TimelineBoard.tsx`, `src/ProjectFlow.tsx`, `src/model.js`, `public/ripple.logic.js`, `public/impact.js`, `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, `components.json`, `tests/logic.test.cjs`, `README.md`, `RIPPLE_FRONTEND_SPEC.md`, `RIPPLE_SCOPE_V2_DATASHAPES.md`. Spot-checked, not read line by line: the 17 shadcn primitives in `src/components/ui/` (`progress.tsx`, `dialog.tsx`, `command.tsx`, `button.tsx`, `tabs.tsx` were read; the rest look stock), `archive/`, `src/data/*.json`, `dist/`.

Executed: `npm ci` (lockfile, 168 packages), `npm run build` (passes; output hashes `index-BqkwA8ek.css` / `index-KTnV--0q.js` match the committed `dist/`, so the build is reproducible; one warning: 1,000 kB JS chunk), `npm test` (11/11 pass), `npx tsc --noEmit` (passes, with `strict: false`). Served `dist/` and drove it with Playwright/Chromium: 84 screenshots across 375 / 768 / 1024 / 1440 px under P1 (Maya Thompson), P2 (Priya Nair, Product Category manager) and P3 (Daniel Brooks); axe-core 4 (WCAG 2.x A/AA + best-practice) on 22 view/persona/width combinations; a hit-target scan; console capture; a light-vs-dark OS colour-scheme pixel diff. Contrast ratios below were computed from the actual hex pairs and cross-checked against axe's measured values (they agree to two decimals).

Not verified: real assistive-technology behaviour (axe only), touch on a physical device (pointer events only), Safari/Firefox rendering.

---

## A. Verdict

The design language is sound enough to standardise on: a coherent near-black / neutral-card / hairline-border / white-action system with dot statuses, Inter and Lucide, already consistent across thirteen views, renders with zero console errors and zero page-level horizontal overflow at 375, 768, 1024 and 1440, and honours reduced motion. Three things must change before it is treated as the standard: (1) the language exists only as 298 hard-coded hex literals and 29 `!important` overrides on top of unused shadcn tokens, so it cannot be enforced or themed until it is tokenised (R-22–R-24); (2) the computed status — the product's stated reason to exist — is visually quiet where it matters most: the overdue gate is labelled "Next checkpoint", reasons are hidden until a sheet opens, threatened gates and disputed handoffs are never rendered (R-02, R-03, R-08, R-09); (3) three items that the team's own foundation documents and the charter require are currently not met — the synthetic marker is hidden at phone width, the read-only Leadership persona can create projects and edit the timeline, and the fourteen functional teams are an arbitrary frontend split of the ten-team baseline with shared managers rendered as if they were two people (R-01, R-04, R-07).

---

## B. Findings

Severity: **Blocker** = violates a SPEC §3 hard constraint or breaks a core task; **Major** = misleads the user, fails WCAG AA on primary content, or hides the core value; **Minor** = consistency, polish, secondary a11y; **Nit** = cosmetic. Effort: S < 1 h, M = half a day, L = multi-day. Status: CONFIRMED = observed in code, screenshot or measurement; INFERENCE = reasoned from code, not reproduced. Screenshot ids refer to files in `ripple_ui_review_screenshots_15Sep2026.zip`.

| id | Sev | View | Location | What is wrong (measured) | Why it matters | Smallest fix | Effort | Status |
|---|---|---|---|---|---|---|---|---|
| R-01 | Major (was Blocker; D4) | Every view < 800 px | `index.css:2705-2707` (`.snapshot-label{display:none}`), `App.tsx:492` | The only "Synthetic demo data" marker is hidden at 375 and 768 px. What remains is "Demo workspace · Mar 5, 2027" inside the *closed* navigation drawer (`App.tsx:430-433`) and a 9 px "Frontend preview" footer. Screenshot `0001-P1-375-overview`, `_crop-375-overview-no-synthetic-marker`. | The charter and every foundation document require that nothing implies real Grainger teams or data (Charter "Out of scope: uses no Grainger data"; `18_defense_pack` do-not-say list "This is how your teams work"). A UI branded "Grainger workspace" that shows named people needs its synthetic marker visible on every screen, not only on desktop. Spec §3.1's "reject if violated" wording is not team-endorsed (D4), hence Major, not Blocker. | Keep the chip at all widths (shorten to "Synthetic data" under 800 px) or put the marker in the topbar breadcrumb. | S | CONFIRMED |
| R-02 | Major | Overview › Resource plan; Timeline › Shared checkpoints | `App.tsx:1030-1038`; `App.tsx:1570-1575`; `ripple.logic.js:99-101` | Gate G2A "Product data ready" is due 26 Feb, snapshot is 5 Mar. The overview labels it **"Next checkpoint — Feb 26"** in neutral text; the checkpoint grid shows "At risk". `gateStatus()` returns `overdue: true` with a reason, and nothing in the UI renders it. Screenshots `0040-P1-1440-overview`, `0043-P1-1440-timeline`. | G2A's overdue state was *deliberately built into the fixture* so that "red" is derivable (`12_synthetic_universe_specification.md`, edge case "G2a OPEN, planned 26 Feb … overdue, with the reason visible in data — Pt2 14:29ff 'never goes red'"); the Charter requires status "derived from input data rather than asserted". The UI is hiding the one edge case the data was designed to expose. | Use `gateStatus().overdue` to render "Overdue checkpoint · Feb 26 · 7 days" on the overview and an "Overdue" word (red dot) in the milestone grid. | S | CONFIRMED |
| R-03 | Major | Deliverables table; Team readiness; Team sheet lists | `App.tsx:1128-1136`, `App.tsx:203-210` (Status), `Panels.tsx:154-162`; label only at `App.tsx:878-881` | Status is a dot plus a word; the computed reason (`health.reason`) is only visible after opening the sheet. Rows such as C-04 "At risk · 100% · forecast Feb 5" read as contradictions (`0042-P1-1440-deliverables`). "Labelled computed" is satisfied only by one card footer on the overview. | P3 trust need "colour traces to inputs in one step" and P2 trust need "reasons are structured" (`03_decision_rights_and_information_flows.md` §1); Charter Layer 3 "problems become visible in the check-in itself rather than reconciled after it". A PM cannot act on "At risk" without the why. (The spec's "labelled computed" wording is a note only — D4.) | Give `Status` a `title`/tooltip carrying the reason and the word "computed"; add the reason as the secondary line in the Deliverables table (data already on the row). | S | CONFIRMED |
| R-04 | Major (reworded; D2) | Sidebar, People & capacity, Org chart, Overview avatars, project description | `model.js:33-61` (14 definitions; `members.filter((m,i) => i % 2 === split)` at `:59`), `model.js:114-115`, `README.md:36` | The fourteen functional teams are intentional (D2), but they exist only in the frontend: four source teams (Search & Merchandising, Experience & Platform, Security & Compliance, Quality & Release) are split by **alternating member index**, so which people land in Search versus Merchandising is accidental. The shared manager is then rendered as if they were two people: duplicate manager cards with identical purpose text (`_crop-capacity-duplicate-managers`), "RM RM" duplicate collaborator avatars (`0040`), and an org chart that says "1 manager · 4 direct reports" for Grace Kim, who manages 8 across two functional teams (`0049-P1-1440-team-sheet`). | The golden baseline the sponsors saw on 11 Sep has ten teams (TM-01…TM-10; `CLAUDE_CONTEXT.md` §3); the frontend shows fourteen. If fourteen is the intent, the membership must be a deliberate, recorded decision in the data package, not a parity rule in `model.js`, and shared managers must read as shared. **Cross-workstream inconsistency, owner: Aneesh (data foundation) with Aryan.** | (1) Define the 14-team membership explicitly — a `functional_team` on each resource, or 14 team rows with a `parent_team` — in the bundle, and delete the `split` rule; (2) give each functional team its own purpose text; (3) render shared managers as "Manager · shared with Merchandising" and let the org chart show all 8 reports grouped by functional team; (4) de-duplicate the collaborator avatars by manager. | M (frontend) + a data-package decision | CONFIRMED |
| R-05 | Major | Everywhere `Progress` renders (1,388 instances across the 22 scanned views; 302 in Workload alone) | `components/ui/progress.tsx`; call sites `App.tsx:781, 852-861, 1133, 1513, 555-558`; `Panels.tsx:105` | Radix emits `role="progressbar"` with no accessible name at every call site. axe: serious, 1,388 nodes. | Screen-reader users hear "progress bar" hundreds of times with no meaning. Cheapest large a11y win in the codebase. | Pass `aria-label={\`${pc}% complete, ${t.name}\`}` (or a `label` prop on `Progress`). | S | CONFIRMED |
| R-06 | Major | Sidebar section labels, ⌘K hint, footer, table sub-labels, cancelled status, "Off" cells, card footers | `index.css:334-343` (#777 on #101010, 9 px → **4.25:1**), `:286-291` (#777 on #161616, 10 px → **4.04:1**), `:884-892` & `:2806` (#626262 on #0b0b0b, 9 px / 8 px → **3.23:1**), `:963-968` & `:997-1002` (#777 on #171717 → **4.00:1**), `:726-728` & `:679-683` (#666 → **3.12:1**), `:777-786` (#7f7f7f → **4.48:1**), `:1061-1063` (opacity .38 → effective #3f3f3f → **1.70:1**) | Seven colour pairs fail WCAG 1.4.3 (4.5:1; all are ≤ 11 px so no large-text relief). axe reports 1,198 nodes, but it is these seven pairs repeated. | AA failure on the persistent chrome (sidebar labels, footer) and on the labels that carry ids and units. | One token `--fg-subtle: #8c8c8c` (5.43:1 on card, 5.85:1 on page) replaces #777 / #7f7f7f / #666 / #626262 for text; give `.day-cell.off` a colour instead of an opacity. | S | CONFIRMED |
| R-07 | Major | Persona lens — Build new project; Timeline board | `Builder.tsx:170-455` (no role check; `me` only used for owner), `App.tsx:512-525`; `TimelineBoard.tsx:141-145` (layout edits saved for any persona) | Leadership (P3) can create projects and rearrange the timeline; so can P2. Screenshot `0065-P3-1440-builder`. Contrast with the correct gating in `Panels.tsx:109, 291, 722`. | `02_role_based_proto_personas.md` §5: P3 "Does not edit … Read-only in Ripple"; `03_decision_rights_and_information_flows.md` §1 "Enters data: None" and §3 CRUA matrix (no Create/Update cell for P3); Charter Layer 3 "a leadership dashboard derived from the core input data". | Gate the Builder page and timeline saves on `me.role !== "P3"` and reuse the lock-note pattern from `Panels.tsx:141-145`. | S | CONFIRMED |
| R-08 | Major | What-if sheet | `Panels.tsx:614-659`; `impact.js` `simulate()` returns `gates` (unused) | Threatened gates are never shown; `result.gates` is computed and discarded. The hard stop appears as a bare muted line "Internal planning limit: May 14" (`0051-P1-1440-whatif-sheet-bottom`) with no comparison to the launch forecast. Redaction for P2 is correct (verified: absent in `0055-P2`, present in `0051-P1` and `0062-P3`). | P1's stated goal: "know, *before* the meeting, which team's slip changes the launch date or breaches a gate" (`02_role_based_proto_personas.md` §3.2); Charter Layer 3 "a change recorded by one team manager surfaces to the dependent teams' managers and to the program manager". Hard-stop handling follows invariant I-09 (`07_conceptual_data_model.md`). | Under "Downstream impact", list gates whose `after > before` with the push in days; colour the limit line amber when `launchAfter > hardStop`. | S–M | CONFIRMED |
| R-09 | Major | Inbox › Needs attention; Overview › Action queue | `App.tsx:296-300, 646-671`; `model.js:154-155` (`attention()` defined, never called); no reference to `approvals` or `ack_state` anywhere in `src/` | "Needs attention" is simply the list of at-risk/blocked deliverables. The disputed consumer on CMT-0007, the QUALIFIED/WAIVED approvals (APR-0048/0050) and the unagreed contract HO-0015 are not rendered anywhere; HO-0015 surfaces only because a separate RISK impediment happens to mention it (`0048-P1-1440-inbox`). | These three records are designed fixture edge cases (`CLAUDE_CONTEXT.md` §3: a handoff "versioned to show a contract changed without the receiver re-agreeing"; per-consumer acknowledgement including disputed; qualified/waived approvals) and the unannounced-interface-change cascade is the charter's first stated failure mode. A demo that never renders them cannot show what the data was built to show. The logic already exists (`ripple.logic.js:193-233`). | Render `M.attention(p.data)` as a second Inbox group with type-specific icons (contract, dispute, approval, gate). | M | CONFIRMED |
| R-10 | Minor | Timeline board | `index.css:1825-1834` (`.tl-card-meta`: `overflow:hidden; white-space:nowrap`, no `text-overflow`); today line `index.css:1733-1764` z-index 3 over cards z-index 2 | Status word truncated mid-word — "Complet", "Commercial & availabilit…" — at 1440 (`_crop-1440-timeline-truncation`); the violet today line draws across card text. | Consistency and legibility on the hero view. | `text-overflow: ellipsis` on `.tl-card-meta`, or hide the word (keep the dot) under `.compact`; draw the today line beneath cards. | S | CONFIRMED |
| R-11 | Minor | Timeline board | `TimelineBoard.tsx:296-298` | Day ticks read "M 15", "M 22" (M = Monday). | Nielsen #2 (match to the real world): not a recognisable date notation. | "Mon 15", or the bare day number under the month row. | S | CONFIRMED |
| R-12 | Minor | Dependencies | `App.tsx:1223-1229`; view is a 41-row flat table with no search, filter or grouping | Handoff state is raw enum text ("RETIRED", "AGREED") while every other status in the product is sentence case with a dot (`0044-P1-1440-dependencies`). HO-0015's "Review required" is one amber phrase buried mid-table. | Consistency; recognition over recall. (A graph view was a spec-only idea — note, not requirement; D4.) | Map states through a label dictionary like `labels` (`App.tsx:179-185`); add the Deliverables search/filter tools; the graph is a separate scope decision. | S (labels) / L (graph) | CONFIRMED |
| R-13 | Minor | Inbox reasons; Deliverable sheet signal note | `App.tsx:663-666`; `Panels.tsx:361-364`; strings built in `ripple.logic.js:64, 72, 77` | Reasons are machine strings: ISO dates ("2027-03-10"), semicolon-joined lists, internal gate ids ("G2A"), while every other date uses `M.fmt` ("Mar 10"). | Consistency; match to the real world. | Format in the UI: split on "; ", run dates through `fmt`, expand gate labels to names. | S | CONFIRMED |
| R-14 | Minor | Deliverable sheet under non-owner personas | `Panels.tsx:370-463` (`<fieldset disabled>`), `index.css:1572-1575` (`opacity: .65`) | Read-only viewers get a full editable-looking form (five controls) whose only cue is a lock note at the bottom (`0050-P1-1440-deliverable-sheet`). The progress update also drops the sponsor triple: unit and structured reason are not shown. | Affordance mismatch (Nielsen #1/#4). The sponsor-described progress shape "N of M complete, forecast date, structured reason" is a foundation requirement (`02_role_based_proto_personas.md` A2.5 and §4.10; `CLAUDE_CONTEXT.md` §3), and the reason is what "survives into the check-in". | For `!can`, render a read-only summary in the sponsor shape; show the form only to the owner. | S–M | CONFIRMED |
| R-15 | Minor | Copy | `model.js:42`; `Builder.tsx:704`; `ProjectFlow.tsx:97` | "Q&A" (questions and answers) is used for the QA / Quality & Release team. | Reads as a typo to any engineering audience. | "QA". | S | CONFIRMED |
| R-16 | Minor | Naming across views | `App.tsx:889-893` "Action queue", `:645` "Needs attention", `:583` "delivery signals", `:1061-1065` "Deliverables", `:1557-1560` "Shared checkpoints" | Three names for the same computed list; deliverable / commitment / checkpoint / gate used interchangeably against the data foundation's commitment / gate vocabulary (`06_domain_glossary.md`). | Nielsen #4 (consistency). | One term per concept, applied everywhere: "Needs attention", "Deliverables", "Gates". | S | CONFIRMED |
| R-17 | Minor | Builder toolbar; date fields | `Builder.tsx:462-474` + `index.css:2006-2014` (native `<select>`); `Panels.tsx:393-402, 594-604`, `Builder.tsx:435-442` (native `type="date"`) | The one native `<select>` in the product shows "Search" as its default option and reads as a search box (`0046-P1-1440-builder`); native date inputs display "01/15/2027" while every read-only date is "Jan 15". | Two control styles for the same job; inconsistent date grammar. | Use the shadcn `Select` with placeholder "Add a team…"; keep native dates for now but add a formatted helper line. | S | CONFIRMED |
| R-18 | Minor | Small hit targets | `App.tsx:928-933` (17×17), `Builder.tsx:714-719` (13×13 ×4), `components/ui/dialog.tsx:73` (14×14 close in ⌘K, axe target-size) | Below WCAG 2.2 2.5.8 (24×24) with no spacing exception. Builder ports are 12×12 but pass via the 30 px `::after` halo at `index.css:2178-2183`. | Touch and motor accessibility. | Pad to 24×24 minimum. | S | CONFIRMED |
| R-19 | Minor | View tabs | `App.tsx:718-734` (`Tabs` with no `TabsContent`) | Radix emits `aria-controls` pointing at panels that do not exist (16 axe "critical" nodes). | Broken ARIA relationship; screen readers announce a control with no target. | Render `TabsContent` wrappers, or replace with a `role="tablist"` of plain buttons. | S | CONFIRMED |
| R-20 | Minor | Overview ≤ 1200 px and ≤ 800 px | `index.css:2642-2644` (`.budget-card{display:none}`), `:2797-2799` (`.launch-card`), `:2630-2632` (`.collaborators`) | The Resource plan card (labour estimate, next checkpoint, dependency count) silently disappears below 1200 px; there is no other route to the checkpoint date (`0027-P1-1024-overview` vs `0040`). | Content loss on a common laptop width. | Stack the card instead of hiding it; hiding collaborators is fine. | S | CONFIRMED |
| R-21 | Minor | Team readiness at 375 px | `index.css:2780-2785` (first column `min-width: 215px`) | The Status column — the point of the table — is off-screen at phone width with no scroll cue (`0001-P1-375-overview`). | Core information hidden on mobile. | Under 800 px drop "Work", shrink Progress, or move the status dot into the first cell. | S | CONFIRMED |
| R-22 | Minor | Design tokens | `index.css:27-39` declare 11 variables; the file then uses **298** hex literals (141 unique: 103 greys, 15 chromatic), **23** `var()` references, **29** `!important` (e.g. `:602, :797, :2066-2072`); **25** distinct `font-size` values; **16** distinct `border-radius` values (4 declared in `@theme`); **42** distinct spacing values; 6 more literal colours in `TimelineBoard.tsx:11` and `App.tsx:996-1011` | The design language exists only as literals. shadcn's CSS-variable system is declared and then bypassed with `[data-slot]` overrides, so components look right only because a parallel stylesheet re-styles them. | Consistency cannot be enforced and every new screen re-invents greys. (Light theme is off the table — D1 — so the token work is justified by consistency alone.) | Introduce the ~26 tokens in section D and replace literals mechanically (sed-able). | M | CONFIRMED |
| R-23 | Minor | Status colour semantics | `index.css:717-724` (dots #efa520 / #fa4758), `:172-177` (bars #eaa229 / #ee4b58), `:901-903` (`.amber` #e8ad42), `:1857-1859` (`.late` #f2b653), `:2326-2334` (#f4c46c), `:17` (`--color-destructive` #ef555d), `:2422-2431` (#56cf9b / #f37b84); `TimelineBoard.tsx:11` (6 phase tones) | Five ambers, four reds, three greens, three violets for two semantic states (at risk, blocked) plus decoration. | Drift, not intent: two semantic states should not need fifteen hues. | `--status-risk`, `--status-blocked`, `--status-done`, `--status-plan`, `--accent`; the phase tone array references tokens. | S | CONFIRMED |
| R-24 | Minor | Type scale | `index.css`: 21 declarations at 9 px, 28 at 10 px, 48 at 11 px, one at 8 px (`:2806`); base is 14 px (`:45`) | 108 declarations at ≤ 11.5 px; almost no body text uses the declared base. Section labels, eyebrows and footers are 9 px. | Below Apple HIG (11 pt) and Material (12 sp) floors; the contrast failures in R-06 are all in this band. | Floor at 11 px; use 10 px only for tracked uppercase eyebrows; collapse to the 7-step scale in section D. | S–M | CONFIRMED |
| R-25 | Minor | Build health that affects UI | `package.json` (13 dependencies at `"latest"`; unused `cn@0.3.0` — `src/lib/utils.ts` defines its own `cn`), `tsconfig.json` (`strict: false`, `any` throughout), ripple-ui root (≈ 400 kB of dead duplicates: `app.js`/`styles.css` = `archive/graphite-v3/*`, `ripple.logic.js`/`impact.js`/`favicon.svg` = `public/*`, plus unreferenced `ripple.data.js`, `ripple.provenance.js`, `ripple.assignments.js`, `ripple_people.js`, `orgchart.reference.html`), `index.html` (`class="dark"` is inert — no `@custom-variant dark` in `index.css`, so Tailwind v4 `dark:` variants compile to `prefers-color-scheme`; measured **0 px** difference between light and dark OS scheme; `theme-color #0a0a0a` ≠ `--background #0b0b0b`), `App.tsx:254` (unguarded `localStorage.setItem`, no error boundary), 1.0 MB JS chunk, `next-themes` present with no provider | None of this is visible today (0 console errors; reproducible build), which is exactly why it will bite the next contributor. | Pin versions from the lockfile; delete root duplicates and `cn`; wrap `setItem` in try/catch and add an error boundary; turn on `strict` incrementally. | S each | CONFIRMED (0 px diff measured; localStorage failure mode is INFERENCE) |
| R-26 | Nit | Overview › Delivery pace | `App.tsx:996-1011` | Plan (#eee) and Forecast (#737373) overlap almost entirely; the legend is two greys. Reads as one line. | Chart carries no information at a glance. | Dashed forecast stroke. | S | CONFIRMED |
| R-27 | Nit | Document structure | axe `heading-order` (h1 → h3, no h2, 22 nodes); `region` (Toaster outside landmarks); `empty-table-header` (chevron/arrow columns, `App.tsx:817, 1182`); `Panels.tsx:221` (`.org-scroll` not keyboard-scrollable) | Structural a11y noise. | Minor for AT users. | Card titles as `h2`; `sr-only` text in empty headers; `tabIndex={0}` on `.org-scroll`. | S | CONFIRMED |
| R-28 | Nit | Milestone grid | `App.tsx:1577` | "View criteria (0)" disclosure on the go-live milestone. | Empty control. | Hide when the count is 0. | S | CONFIRMED |
| R-29 | Nit | Copy register | `Builder.tsx:410` "Build something together.", `:580` "Great launches start with the right teams.", `model.js:114-115` "A new product family. Fourteen teams. One coordinated launch." | Marketing cadence in an internal PM tool. Subjective; flagged because the sponsor-facing register elsewhere is plain. | Tone consistency. | Optional: "New project" / "Add teams and connect their handoffs." | S | INFERENCE (taste) |

Out of scope but surfaced by the UI, recorded without severity: the bundle shipped in `src/data/ripple.bundle.json` still uses the "Family F → Channel W" scenario and intra-team dependencies (e.g. Product Data → Product Data rows in `0044`), so it predates the v2 data-foundation changes you made on 11 Sep. Whatever data package the frontend is finally bound to, expect naming and dependency counts on screen to change.

---

## C. Spec-vs-build reconciliation

> **Read C.1–C.4 through C.0.** Tables C.1–C.4 are preserved exactly as scored on the first pass, when `RIPPLE_FRONTEND_SPEC.md` was treated as the contract. Decision D4 (15 Sep) rules that the spec is an AI-generated working artefact, not a team position, so C.0 records for each spec item whether an independent team source carries the requirement. Where none does, the C.1–C.4 status is historical and the current reading is **NOTE**.

### C.0 Authority ruling after D1–D4 (15 Sep)

| Spec item | Independent team authority? | Current reading |
|---|---|---|
| Light by default, dark optional (v2 §1) | None; D1 chooses dark | **MET by decision** |
| One restrained accent; flat; hairline (v2 §1) | None as a requirement; retained as a design-quality observation | NOTE — informs R-22/R-23 only |
| Two surfaces + persona lens (v2 §2) | Personas P1–P3 and their distinct information needs: `02_…` §2, `03_…` §1 | Requirement stands; MET |
| Org chart in place, not a side window (v2 §3) | None; D3 keeps the sheet | **MET by decision** |
| Org chart shows names, titles, seniority tiers, skills, PTO (v2 §3) | Resource attributes (seniority, skills, availability) are foundation entities (`06_domain_glossary.md`); how they are shown is a design choice | NOTE — Partially MET stands as an observation, not a defect |
| Exactly 10 teams (v2 §5) | Golden baseline has 10 teams; D2 chooses 14 | **OPEN cross-workstream item** — see R-04 |
| Bind to `window.RIPPLE_DATA` (v2 §6) | None | NOTE |
| Synthetic marker persistent and visible (§3.1) | Charter "uses no Grainger data"; defense-pack do-not-say list | Requirement stands (as Major, not auto-reject) — R-01 |
| No stored derived status; computed live (§3.2) | Invariant I-13 (`07_…`); Charter "derived from input data rather than asserted" | Requirement stands; MET (computed via `RippleLogic`) |
| "Labelled computed" (§3.2) | None as wording; the trust needs in `03_…` §1 require the *reason* to be reachable | NOTE — folded into R-03 |
| Hard stop readable by P1/P3 only (§3.3) | Invariant I-09; `03_…` §3 (P2 read is OPEN, default privileged) | Requirement stands; MET |
| No sponsor approval implied; no invented values (§3.4–3.5) | Project instructions; `00_phase_scope_and_decisions.md` labelling rules | Requirement stands; MET |
| Persona switch changes content and permissions (§8) | `03_…` §3 CRUA matrix; `02_…` §5 P3 read-only | Requirement stands — R-07 |
| Counts 40 / 41 / 10 / 11 (§8) | Golden baseline counts (`CLAUDE_CONTEXT.md` §3) | Stands for 40/41/11; teams per D2/R-04 |
| What-if flags threatened gates / target / hard stop (§8) | P1 goal §3.2 in `02_…`; Charter Layer 3 | Requirement stands — R-08 |
| Blockers and G2A surface without hunting (§8) | Fixture edge case in `12_…`; Charter Layer 3 | Requirement stands — R-02 |
| Apple-grade / frosted / spring motion (§7, §8) | None; superseded inside the spec itself | NOTE |
| Attention strip: HO-0015, CMT-0007 disputed, qualified/waived approvals, escalated risk (§9) | Fixture edge cases (`CLAUDE_CONTEXT.md` §3, `12_…`); Charter failure-mode #1 | Requirement stands in substance (render the records), not in form (a "strip") — R-09 |
| Dependency graph view (§9) | Charter says "dependency and blocker views", not a graph | NOTE — table is acceptable; R-12 keeps only the labelling/filter points |
| Progress-update shape N of M (unit) · forecast · reason · narrative (§9) | `02_…` A2.5 and §4.10; `CLAUDE_CONTEXT.md` §3 | Requirement stands — R-14 |
| Provenance affordance (§9) | Source Reference / Assumption entities are CORE NOW (`06_…`) but no UI requirement is recorded | NOTE |
| P3 "what changed since last view" (§9) | `02_…` §5.4 "What changed since last time, and which team/decision caused it?" | Requirement stands; not built — recorded as OPEN, no finding raised (scope decision for the team) |

### C.1 Disagreements between `README.md` and `RIPPLE_FRONTEND_SPEC.md` (both in commit `0020857`) — as first scored; resolutions per D1–D4 in the Status column

| # | Topic | `RIPPLE_FRONTEND_SPEC.md` | `README.md` | Build | Status |
|---|---|---|---|---|---|
| 1 | Theme | v2 §1 (line 6): "Light format by default, dark optional" | line 3: "near-black canvas"; line 40: "the user's dark screenshot direction supersedes older light-theme notes" | dark only; `index.css:28` `color-scheme: dark`, no light token set | ~~UNRESOLVED~~ → **RESOLVED 15 Sep (D1): dark is final**; the spec line is stale |
| 2 | Team count | v2 §5 (line 10): "Keep exactly these 10 teams … Do not re-team" | line 36: "Fourteen functional teams adapt the source's ten team groups" | 14 (`model.js:33-61`) | ~~UNRESOLVED~~ → **RESOLVED 15 Sep (D2): 14 intended**; but the split must move into the data package and the golden baseline still says 10 — see R-04 |
| 3 | Org chart placement | v2 §3 (line 8): "do **not** pop a side window — the main content shifts aside" | line 28: "Team drawers with a manager above connected direct reports" | side `Sheet`, 880 px (`Panels.tsx:44-45`, `index.css:1134-1136`) | ~~UNRESOLVED~~ → **RESOLVED 15 Sep (D3): keep the sheet** |
| 4 | Data binding | v2 §6 (line 11): "keep binding to `window.RIPPLE_DATA` + `window.RippleLogic`" | line 38: React app in `src/…` | imports `ripple.bundle.json` directly (`model.js:1`); uses `window.RippleLogic` (`model.js:152-155`) | Same content, different mechanism — note only |
| 5 | Motion / surfaces | §7 (lines 66-74) Apple-glass, spring motion; v2 block (line 6) "flat, no glass-blur / pulsing animation" | line 3 flat neutral | flat, 0.15 s transitions | Superseded inside the spec itself; build follows v2 |

### C.2 v2 DIRECTION (spec lines 4-11)

| Item | Build | Evidence | Status |
|---|---|---|---|
| Linear-style, light by default, dark optional | Dark only | `index.css:27-39` | DEVIATES (intended under benchmark A; see C.1 #1) |
| One restrained accent, used sparingly | 15 chromatic literals: 5 ambers, 4 reds, 3 greens, 3 violets; 6 phase tones; violet today-marker | R-23 | DEVIATES |
| Status as small dots, not colour fills | 6 px dot + word | `index.css:702-731` | MET |
| Flat, no heavy shadow / glass / pulsing | Cards flat; canvases use shadows (`.tl-card` 0 6px 18px, `.org-root` 0 10px 28px, `.builder-node` 0 4px 15px, `.flow-node` 0 10px 30px); zoom controls use `backdrop-filter` | `index.css:1776, 1268, 2072, 2308, 1411` | Partially MET |
| Generous whitespace, hairline borders, Inter-like sans | Yes; Inter bundled | `main.tsx:3-5`, `index.css:25` | MET |
| Two surfaces: Composer + Board, persona as lens | "Build new project" + "Current projects"; persona menu | `App.tsx:351-384, 434-462` | MET |
| Clean org chart revealed in place (master→detail push) | In a side sheet | `Panels.tsx:44-73` | DEVIATES |
| Org chart shows names, titles, seniority tiers, skills, PTO markers | Names, titles, first skill, weekly hours; no tier grouping, no on-leave marker (availability exists in `resourceDay`, `model.js:179-191`, but is not rendered on the chart) | `Panels.tsx:240-259` | Partially MET |
| Production-ready, frontend only | Frontend only; build/test/tsc green | this review | Frontend-only MET; "production-ready" per section B |
| Exactly 10 teams | 14 | R-04 | DEVIATES |
| Bind to `window.RIPPLE_DATA` + `RippleLogic` | Logic yes; data via import | C.1 #4 | MET in substance |

### C.3 §8 acceptance checklist (spec lines 76-85)

| Checklist item | Status | Evidence |
|---|---|---|
| Synthetic marker persistently visible | DEVIATES | hidden < 800 px (R-01); copy is "Synthetic demo data", not the §3.1 sentence |
| Persona switch changes content + permissions | Partially MET | content and most edits gated; Builder and timeline edits open to P3 (R-07) |
| Hard stop hidden under P2; target date always visible | MET | measured on `0051/0055/0062` what-if text; Launch target metric on every project view (`App.tsx:767-773`) |
| Status computed live and labelled computed | Partially MET | computed live via `RippleLogic` (`model.js:152-153`); labelled only on one card footer (R-03) |
| 40 commitments, 41 dependencies, 10 teams, 11 milestones represented | Partially MET | 40 in Deliverables (cancelled shown as "Cancelled"), "41 connections" (`0044`), 11 checkpoint cards (`0043`); **14 teams, not 10** |
| What-if ripples downstream and flags threatened gates/target (/hard stop) | Partially MET | ripple yes; gates not rendered; hard stop shown but not compared (R-08) |
| Two OPEN blockers and overdue G2A surface without hunting | Partially MET | blockers in Action queue and Inbox (`0048`); G2A only as "At risk" on the Timeline tab and "Next checkpoint Feb 26" (R-02) |
| Apple-grade: frosted, spring motion, dark mode, reduced motion, phone-width | Superseded by v2 | reduced motion MET (`index.css:2958-2966`); phone width MET (0 px overflow, 375); frosted/spring absent by v2 design |
| No sponsor approval implied; no invented values | MET | no approval language found; labour rates and "$402,814" are labelled "demo role rates" / "Indicative" (`App.tsx:1021-1029`, `README.md:46`) |

### C.4 §9 addendum (spec lines 89-102)

| Requirement | Status | Evidence |
|---|---|---|
| HO-0015 unagreed contract as a distinct alert | Partially MET | "Review required" cell in Dependencies (`App.tsx:1224-1226`); no alert; appears in Inbox only via a RISK impediment (R-09) |
| QUALIFIED / WAIVED approvals shown on gate views | DEVIATES | `approvals` never referenced in `src/` |
| Disputed / pending consumer acknowledgements surfaced | DEVIATES | `ack_state` never referenced in `src/` |
| "Needs your attention" strip with the five named items | DEVIATES | list = at-risk/blocked commitments only (R-09) |
| Dependency graph view, schedule-bearing vs informational, handoffs overlaid, node → inspector | DEVIATES | table only; Schedule/Informational badge and handoff column present (R-12) |
| Progress updates keep "N of M (unit) · forecast · reason · narrative" | Partially MET | done/total/forecast/narrative; no unit, no reason (R-14) |
| Provenance affordance; label SYNTHETIC; states are TEAM DECISION | Partially MET | marker chip and footers; no per-record provenance; no "team decision" wording anywhere |
| P3: health roll-up + escalations + "what changed since last view"; reads only | Partially MET | same overview + decision approvals; no "what changed"; not read-only (R-07) |

---

## D. Design-token inventory

**In use today** (from `src/index.css` unless noted):

| Dimension | Count in use | Declared as tokens | Examples of drift |
|---|---|---|---|
| Colours | 141 unique (103 greys, 15 chromatic, rest 3-digit/alpha) in 298 declarations; +6 in `TimelineBoard.tsx:11`, +6 in `App.tsx:972-1009` | 11 (`--background` … `--border`, `:29-39`) referenced 23 times | page #0b0b0b / sidebar #101010 / control #111 / sheet #131313 / card #171717 / raised #181818–#1d1d1d / hover #242424–#282828 / borders #2a2a2a–#353535 — ~40 greys doing 5 jobs |
| Text greys | ~40 (#ededed → #626262) | 2 (`--foreground`, `--muted-foreground`) | #777, #7f7f7f, #818181, #828282, #838383, #858585, #888, #8b8b8b, #8c8c8c, #8d8d8d, #8f8f8f, #929292, #939393, #979797, #999, #9b9b9b, #a5a5a5, #a8a8a8, #aaa, #adadad … |
| Status / accent | 5 ambers, 4 reds, 3 greens, 3 violets, 6 phase tones | 1 (`--color-destructive`) | R-23 |
| Font sizes | 25 distinct (8 → 30 px); 108 declarations ≤ 11.5 px | base 14 px | 9, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5 … |
| Radii | 16 distinct (2 → 18 px, plus 999) | 4 (`--radius-sm/md/lg/xl` = 6/8/12/16) | 5, 7, 9, 10, 11, 14, 15 |
| Spacing | 42 distinct px values in padding/margin/gap | none | 17, 19, 21, 22, 23, 25, 33 … |
| Control heights | 24, 28, 31, 35, 37, 39, 40 | none | inputs 39 px next to buttons 37 px (`.inline-form`, `.builder-settings`) |
| `!important` | 29 | — | `.metric`, `.launch-card`, `.builder-node`, `.criterion`, sheet widths |
| Measured contrast (text on its actual surface) | passes: #ededed/#0b0b0b 16.8, #979797/#171717 6.1, #939393/#171717 5.8, #8b8b8b/#0b0b0b 5.8, #828282/#0b0b0b 5.1, #9b9b9b/#101010 6.9, #aaa/#171717 7.7, #e8ad42/#171717 9.0, #f2b653/#1c1c1c 9.4 · fails: see R-06 | | |

**Proposed minimal token set** (26 tokens; every existing literal maps to one of these, and R-06 is fixed by the mapping alone):

```css
:root {
  /* surfaces */
  --bg-page: #0b0b0b;      --bg-nav: #101010;      --bg-card: #171717;
  --bg-raised: #1c1c1c;    /* sheets, popovers, canvas nodes */
  --bg-control: #111111;   --bg-hover: #242424;    --bg-selected: #282828;
  /* lines */
  --line-subtle: #242424;  --line: #2b2b2b;        --line-strong: #3a3a3a;
  /* text — all ≥ 4.5:1 on --bg-card and --bg-page */
  --fg: #ededed;           --fg-secondary: #aaaaaa; /* 7.7:1 */
  --fg-subtle: #8c8c8c;    /* 5.4:1 — replaces #777/#7f7f7f/#666/#626262 for text */
  --fg-disabled: #666666;  /* icons and decoration only, never text ≤ 14px */
  /* actions */
  --primary: #f4f4f4;      --primary-fg: #161616;  --focus: #aaaaaa;
  /* status (semantic, not decorative) */
  --status-plan: #737373;  --status-risk: #efa520; --status-risk-text: #e8ad42;
  --status-blocked: #fa4758; --status-done: #c9c9c9; --status-cancelled: #444444;
  /* single accent (today marker, selection) */
  --accent: #7c6cff;
  /* scales */
  --text-xs: 11px; --text-sm: 12px; --text-md: 13px; --text-lg: 15px;
  --text-xl: 22px; --text-2xl: 29px; --text-display: 30px;
  --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px; --radius-xl: 16px; --radius-pill: 999px;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-5: 20px; --space-6: 24px; --space-8: 32px;
  --control-sm: 32px; --control-md: 36px; --control-lg: 40px;
}
```

Phase tones (`TimelineBoard.tsx:11`) stay as a 6-entry decorative palette, declared once as `--tone-1 … --tone-6`. Wiring these into shadcn's `@theme inline` block (`index.css:2-26`) makes the `[data-slot]` overrides mostly unnecessary, which is what removes the `!important`s.

---

## E. What works and should be kept as-is

- **The shell.** 246 px fixed sidebar (brand, ⌘K search, four primary items, project list, team list, persona switcher at the foot), 60 px topbar with breadcrumb and the synthetic chip, 1780 px max content width. It holds at 1440 and 1024 and collapses to a left sheet under 800 px with no layout breakage (`index.css:224-463`, `App.tsx:335-465`; screenshots `0040`, `0027`, `0001`).
- **Metric cards** — label + icon / value / detail + optional extra (`App.tsx:222-236`, `index.css:595-633`). Reusable, scannable, and the 2-up collapse at phone width works.
- **Status as a 6 px dot plus a sentence-case word** (`App.tsx:203-210`, `index.css:702-731`). This *is* the v2 "status as small dots" idea; keep it and add the reason tooltip (R-03).
- **Card head / card foot** with honest footers: "Computed from team updates", "Schedule forecast, not actual throughput", "Based on the Mar 5 snapshot" (`index.css:640-653, 777-795`).
- **Detail sheets** with the eyebrow / title / description header and a 660 px / 880 px width rhythm, used identically for team, deliverable and scenario (`index.css:1127-1171`).
- **Timeline board interaction model**: pan the board, drag a card, resize its edges, arrow keys move a day (Shift resizes), and the `aria-label` explains all of it (`TimelineBoard.tsx:146-228, 317`); zoom anchored on the centre date (`:129-140`); "Today" and "Fit to screen"; edits marked "Adjusted" and reversible via "Reset layout".
- **Builder interaction model**: four ports with 30 px hit halos, drag-to-connect with a live dashed preview and arrowheads, click-to-connect fallback for keyboard, cycle prevention with a toast, undo on unlink (`Builder.tsx:249-267`), keyboard "Add team", and the "How the current project works" auto-layout (`:91-169`) which is a good explanation device.
- **Org chart**: search that dims non-matches instead of hiding them, live zoom read-out, dotted canvas (`Panels.tsx:188-278`).
- **Type and icons**: Inter at a 14 px base with tightened display headings (`index.css:83-97`), Lucide at a single 1.65 stroke through one `Icon` wrapper (`App.tsx:186-189`).
- **Empty states** with icon, headline, one sentence, one action (`App.tsx:1260-1275`, `Builder.tsx:575-591`).
- **Honest microcopy**: "Board changes don't alter reported forecasts", "This cost option does not automatically shorten the schedule", "Changes saved on this browser", "Resource optimization is not included".
- **Motion and focus**: global `prefers-reduced-motion` (`index.css:2958-2966`); `:focus-visible` outlines on buttons, links, timeline cards and ports; 0.15 s transitions only.
- **Persona menu** labelled "Preview as", and the "Reset demo" confirmation dialog.
- **Verification hygiene the README claims and this review confirms**: build, tsc and 11 tests green; 0 console errors or warnings in 66 page loads; 0 px horizontal overflow at every width.

---

## F. Screenshots referenced by finding

Bundle: `ripple_ui_review_screenshots_15Sep2026.zip` (84 PNGs + three crops + `_axe_targets_overflow_results.json` with every axe node, hit-target measurement and overflow value).

| Finding | Files |
|---|---|
| R-01 | `0001-P1-375-overview`, `0014-P1-768-overview`, `_crop-375-overview-no-synthetic-marker` |
| R-02 | `0040-P1-1440-overview` (Resource plan card), `0043-P1-1440-timeline` (checkpoint grid) |
| R-03 | `0042-P1-1440-deliverables` (rows C-04, C-06) |
| R-04 | `_crop-capacity-duplicate-managers`, `0047-P1-1440-capacity`, `0049-P1-1440-team-sheet`, `0040` (avatars) |
| R-05, R-06, R-18, R-19, R-27 | `_axe_targets_overflow_results.json` |
| R-07 | `0065-P3-1440-builder`, `0058-P2-1440-builder` |
| R-08 | `0051-P1-1440-whatif-sheet-bottom`, `0055-P2-1440-whatif-sheet-bottom`, `0062-P3-1440-whatif-sheet-bottom` |
| R-09, R-13 | `0048-P1-1440-inbox`, `0061-P3-1440-inbox` |
| R-10, R-11 | `_crop-1440-timeline-truncation`, `0004-P1-375-timeline` |
| R-12 | `0044-P1-1440-dependencies` |
| R-14 | `0050-P1-1440-deliverable-sheet`, `0050-…-bottom`, `0056-P2-1440-deliverable-sheet` |
| R-17 | `0046-P1-1440-builder` |
| R-20 | `0027-P1-1024-overview` vs `0040-P1-1440-overview` |
| R-21 | `0001-P1-375-overview` |
| R-25 | `scheme-light-deliverables` vs `scheme-dark-deliverables` (0 px difference) |
| R-26 | `0040-P1-1440-overview` (Delivery pace) |
| E (keep-list) | `0040`, `0043`, `0046`, `0049-…-orgchart`, `0052-P1-1440-cmdk`, `0010-P1-375-team-sheet-orgchart` |

Naming: `NNNN-<persona>-<width>-<view>[-orgchart|-bottom].png`.
