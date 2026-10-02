# Plan: improving Aryan's role views in Ripple's design language

**Status:** round 8 built and picked on 1 Oct 2026 (all four accepted; `docs/ui-review/rounds/r8/README.md`); rounds 9–11 not started. Decided by Aneesh on 1 October 2026 (the record is `docs/ui-review/DECISIONS.md`, entry "1 Oct 2026 — Aryan's role views"). Written at the head of `codex/role-views-polish` for whoever builds it next, person or agent; every file and line below was read on that head. **All data is synthetic.**

The one sentence that governs this plan: *build on what Aryan made, improve it in place, replace nothing major, use Ripple's own patterns, invent nothing.* Every change is shown to Aneesh as a before-and-after screenshot of the connected app with the changed region marked, and he decides each one.

## 0. Read first

1. `AGENTS.md` (the rules; the frozen palette; the A/B conventions; the people).
2. `docs/ui-review/DECISIONS.md`, the two newest entries (30 Sep round 7; 1 Oct role views).
3. `docs/role-views/README.md` (what the views are and what is connected to the service).
4. `docs/backend-w4-w5/decisions.md` D01–D12, and its entry "Role views connected (1 Oct 2026)".
5. `ripple-data-foundation-v0.3/docs/foundation/02_role_based_proto_personas.md` §4 (P2) and §5 (P3); `03_decision_rights_and_information_flows.md` §1–§2.
6. The scope lines in §2 below, each with its source.

## 1. Where things stand

- Branch `codex/role-views-polish`: Aryan's four commits (29 Sep, head `ab687d8`) + `518dff6` merge of `main` (PRs #10–#13) + `70a5abe` ui: connect the role views to the Ripple service + `f1fd427` docs. **Pushed by Aneesh** (if `git log origin/codex/role-views-polish` still shows `ab687d8`, it has not been pushed yet; ask him, never push for him).
- Checks at that head: `npx tsc --noEmit` clean · `npm test` 97 checks · `npm run build` · backend `python -m pytest -q` 106.
- The views' code: `ripple-ui/src/roles/` — `Gateway.tsx` (route → view), `Login.tsx`, `session.ts` (demo password rule), `store.ts` (every change a view makes; connected, through `act()` and main's endpoints; `NOT_CONNECTED` for what the service has no rule for), `api.ts`, `kit.tsx` (RoleTopBar, ProfileCard, Pill, StatStrip, SectionHead, Segmented, Sparkline, Monogram), `DeliveryBoard.tsx`, `TeamView.tsx`, `teamMath.ts`, `MemberProfile.tsx`, `AddMember.tsx`, `LeadershipView.tsx`, `leadMath.ts`, `roles.css` (3,819 lines; sections at 47 page shell · 282 primitives · 643 profile card · 700 sign-in · 1082 dashboard tiles · 1262 people · 1510 dialogs and forms · 1666 person profile · 1849 calendar · 2154 reporting line · 2292 saved person · 2395 leadership · 3024 delivery board · 3636 "workspace rules" · 3656 responsive).
- What is connected (see `docs/role-views/README.md`): sign-in loads the person's workspace; add person, time off, Accept/Start/Mark delivered (a check-in carrying the stage), Acknowledge, leadership's Approve/Decline. Disabled with a reason: propose a deliverable, Approve/Send back a delivery, a typed budget amount, remove time off.
- Running it for review: `.claude/launch.json` entries `ripple-api` (:8000) and `ripple-ui` (:5174) run the app from the main checkout. During the 1 Oct review three temporary entries ran the branch from a worktree: `review-api` (:8010, throwaway database `scratchpad/rv-test.db`), `review-role-views` (:5188 connected to :8010) and `review-offline` (:5189). Recreate the same arrangement for the A/B rounds (`docs/development.md` §5: variant in a worktree, throwaway database via `RIPPLE_DATABASE_URL`, same person and steps on both sides) and remove the entries when the round ends.
- Screenshots of the branch as it is (the "before" set): captured 1 Oct with Playwright from the connected app at 1440×900 (`docs/ui-review/rounds/r8/before/` once the round record is written; until then in the session's scratchpad `rv-live/`, `rv-offline/`, `rv-plan/`).

## 2. The scope lines that bound every hypothesis

| Line | Source | Consequence here |
|---|---|---|
| "No boards and no cards moving across a screen. Ripple is for project insight" | Charter v3.2, Out of scope; the engineering-manager sponsor, 28 Aug ("We don't want cards going across the screen") quoted on screen 7 of the 16 Sep deck; the twelve screens approved 18 Sep | Aneesh decided to keep the board (RV2). It is a scope change: the change-request draft is in `docs/backend-w4-w5/charter-raid-change-note.md`; he files it. The board is improved, not restored to the table. |
| "Hour-by-hour reporting … Ripple does not report what each person worked on hour by hour" | Charter v3.2, Out of scope | The 09:00–16:00 column in the person profile goes (X3). |
| "PTO grid and skill levels are deferred until the core is complete" | 25 Sep deck, slide 5 | The month calendar stays only as the date picker for Log time off (RV5); no PTO reporting is built on it. |
| Managers and above; no engineer logins; SSO and a security review out of scope; "Preserve the persona switcher in an explicit synthetic local-demo mode" | Charter v3.2 Layer 4; D11 | The demo passwords stay (RV3) and are always labelled a demo rule. |
| "Anyone views everything; you edit your own team" | the engineering-manager sponsor, 18 Sep (25 Sep deck slides 3, 9) | The standalone pages stay (RV4); a team manager keeps a way into the rest of the workspace (h61 team switcher; links to the deliverable sheet and the person sheet). |
| P2: "What do I owe, what am I owed, whom do I hurt if I slip?" · P3: "On track or not, and why?"; launch, milestone and gate level | 03 §1; 02 §4.4, §5.4, §5.11 | Round 9 (team page) and round 11 (leadership) add the missing answers; nothing below commitment level is added for P3. |
| F2 check-in, F4 acknowledge or dispute, F14 resource plans are Musts | Charter v3.2 functional requirements | The team page reaches them (h58, h59) rather than re-implementing them. |
| D02 exactly full is not over capacity; demand stays visible on PTO days; no overlapping availability · D03 exact equality is "met", no "actual spend" wording · D09 complete = every deliverable closed and every gate passed | `docs/backend-w4-w5/decisions.md` | h56; RF1–RF3 fix the offline calculations (RV8). |
| Frozen: the palette and dark theme (`index.css` `:root` 27–39; status colours 754–781) | AGENTS.md; S1 | h54 moves `roles.css` onto those values. |

## 3. Decisions of 1 Oct 2026 (Aneesh), in short

RV1 improve in place, replace nothing major · RV2 the board stays · RV3 the sign-in page with demo passwords stays · RV4 the team manager and leadership pages stay standalone, restyled · RV5 the person profile dialog stays; the hour-by-hour column goes; the calendar is the date picker · RV6 the leadership page keeps its sections; the typed budget amount goes · RV7 Approve and Send back leave the board · RV8 the offline calculations follow the golden rules · RV9 the sign-in marquee is A/B tested · RV10 rounds of 3–5 hypotheses, as `/ab-round` does. Full text in `DECISIONS.md`.

## 4. How each change is built and judged (the house rules, applied)

- Branch `ab/r<n>-h<id>` from `codex/role-views-polish`; variant A is the branch itself. One variable per hypothesis. Decided removals (X1–X3) and rule fixes (RF1–RF3) are not A/B tested; they are built as plain commits on the branch, still with a before-and-after picture for the record.
- Before-and-after screenshots of the **connected** app, same person and same steps, the changed region marked (the 1 Oct method: a Playwright script signs in, performs the steps, draws amber boxes with a numbered label, saves the picture). A review page listing each hypothesis with its pair, sent to Aneesh; then his picks through the question tool, recommended option first. He also clicks through the branch live (S4).
- Accepted variants are cherry-picked onto `codex/role-views-polish`; commit message `h<id>: <one-line change> (R<n>)`; every commit ends with the agent's co-author line. Rejected ones are recorded with the reason.
- Walk every change as the persona before showing it: what they see first, what each word means to them, what a control does before they click it, how they undo a mistake, whether it repeats what the screen already says.
- A rigorous review precedes every commit (re-read the diff; `npx tsc --noEmit`; `npm test`; `npm run build`; backend `pytest` when the backend is touched; every claim in the message checked).
- Documentation travels with the change: `docs/role-views/README.md`, `docs/ui-review/rounds/r<n>/README.md`, `DECISIONS.md`, and `AGENTS.md` if a count changes.
- No new dependencies. Inter and Lucide stay. The palette and dark theme do not change. Nothing in `ripple-data-foundation-v0.3/` is touched from these branches.
- Names of sponsors stay out of code, data and docs.

## 5. The work, round by round

Estimates are hours of build and capture, rough. "Pattern" is the Ripple pattern reused, with where it lives on the branch head.

### Round 8 — Ripple's language on Aryan's screens (alignment, decided removals, rule fixes)

| Id | Persona | Change | Pattern reused | Evidence | Acceptance (what the after-picture must show) | Est. h |
|---|---|---|---|---|---|---|
| h54 | all | **Tokens and type.** `roles.css` custom properties (`--s0…--s3`, `--ln`, `--ln2`, `--mut`, `--dim`, `--fg`, lines 18–38) are redefined as the `index.css` tokens (`--background`, `--card`, `--popover`, `--border`, `--muted-foreground`, `--foreground`; `:root` 27–39). The 42 colour values that appear nowhere in `index.css` (second surface scale `#0f0f0f #151515 #212121`, text greys `#5d5d5d #6b6b6b #8a8a8a #ccc #d4d4d4 #d9d9d9`, pastel tints `#ffd892 #ffd48a #ffb4bc #ff9ea8 #ffadb6 #ffd6da #9ee9c6 #8fe6bd`, translucent status mixes) become the nearest frozen value (status tints → `#efa520` / `#fa4758` / `#c9c9c9` / `#737373`; greys → `--muted-foreground`). `--today #7c6cff` and `#4fcb96` stay: both are in `index.css` (1963, 2712). Font sizes collapse to the app's steps (`index.css`: 9 · 10 · 11 · 12 · 13 · 14; titles 26–30; `.big-number` 30/500 at 924; `.eyebrow` 9 at 532). The "workspace rules" block (3636–3655, grey at-risk dots and grey bell count on main's screens) is deleted. The 38 `!important` overrides on the app's Dialog/Popover are replaced by classes passed to those components. | `index.css` `:root`; `.status` 754–781; type steps above | Frozen palette (S1); one set of values | A side-by-side of all five screens with no colour outside `index.css`'s set (measure: `comm` of hex values gives 0 new ones) and the sidebar's at-risk dots amber again on the program manager's screens | 4 |
| h55 | all | **Furniture.** `.rv-btn` takes the shadcn Button's values (`components/ui/button.tsx`: default white-on-dark, outline, ghost, size sm h-8) or the elements become `<Button>`; `.rv-pill` becomes the `.status` dot-and-word (the `Status` component, `App.tsx` 243, where the value is a status); `SectionHead` / `.rv-pagehead` take the `Head` component's sizes (`App.tsx` 251); `.rv-eyebrow` = `.eyebrow`; `RoleTopBar` (`kit.tsx` 177–214) takes the app's `.topbar` / `.brand` / `.brand-mark` / `.snapshot-label` / `.profile` values (`index.css` 489, 244, 250, 509, 408), keeping its breadcrumb and the account menu. | the components named | Design language (AGENTS.md) | The team page's and leadership page's top bars read as the workspace's; buttons, pills and section heads match the Overview's at the same zoom | 4 |
| h56 | P2 | **Three words.** `teamMath.ts` `KIND_WORD` / `KIND_TONE` and `TeamView.tsx` `FILTERS` (50–57): Available / Partly booked / Fully booked / Over capacity / Away become **Assigned · Unassigned · Away**, the sponsors' three (`M.personState`, `model.js`), with the amber over-capacity flag kept as a flag, not a fourth state; a fully booked person is not red (D02). The card's pill, the filter chips, the profile's spotlight pill and the day strip legend all read the same three words. | `M.personState`; `.status` colours | 25 Sep slide 5; D02; 02 §4.4 "is my capacity statement still true?" | Filter row: Everyone · Assigned n · Unassigned n · Away n (+ an "Over capacity n" chip only when n > 0, amber); Tara "Assigned", Vera "Unassigned"; no red pill on a full week | 1 |
| h57 | P2 | **Capacity words.** The "Hours assigned" tile's "25% load" badge becomes the team sheet's words: "20h assigned of 80h · 60h free" (`Panels.tsx` 222–226; `M.capacity` available/assigned/free). | team sheet capacity card | Same numbers, same words for the manager and the program manager | The tile and the team sheet (opened as the PM) show identical figures and words for Merchandising | 0.5 |
| X1 | P1 | **Remove Approve / Send back** from the board's panel (`DeliveryBoard.tsx` `Detail`: the `kb-actions` block for `DELIVERED`, the `kb-sendback` form, `NOT_CONNECTED.review` and its note; `store.ts` `setLifecycle` kinds `approved` / `sent_back`; the `Review` column flag). The panel keeps stage, properties, Waiting on, Unblocks, Done when, History, "Full details and check-ins". | — | RV7; charter has no delivery review; D08/D09 | The C-04 panel shows no Approve/Send back and no note | 1 |
| X2 | P3 | **Remove the typed budget amount** (`LeadershipView.tsx` `BudgetDialog`, the "Approve budget / Revise" button, `store.ts` `approveBudget`, `NOT_CONNECTED.budget`). The Decisions section is where leadership approves (the program manager's request, F14; already wired). | — | RV6; F14 | The Budget card has no button; Decisions rows carry Approve/Decline | 1 |
| X3 | P2 | **Remove the hour-by-hour column** (`MemberProfile.tsx` `AvailabilityCalendar`: the `slots` computation and `.rv-slots` / `.rv-slot` / `time` markup; `roles.css` 1849+ the slot rules). The day panel keeps the date, "n of m h assigned" and lists the day's rows (deliverable · hours) from `dayFacts.rows`. | the person sheet's row list | Charter: no hour-by-hour reporting | The calendar's right column lists "C-15 · Taxonomy… · 4h" and "Free · 4h", no clock times | 1 |
| RF1 | P2 | **Offline D02.** `teamMath.ts` `dayFacts` (offline branch): on a day fully away, keep the person's rows (capacity 0, assigned > 0) so the week shows the conflict instead of 0h; `store.ts` `logTimeOff` (offline branch) refuses a period overlapping an existing one with the service's own sentence ("… already has … from … to …; change that period instead of adding an overlapping one"). | the service's rule (`backend/app/services/intake.py` add_availability) | D02 | Offline, Tara away 15–19 Mar shows "20h assigned · 0h available · over" for that week, and a second overlapping period is refused | 1.5 |
| RF2 | P3 | **Offline D03.** `LeadershipView.tsx`: `budgetState` offline uses exact equality (`forecast === approved` → "on"; below → "under"; above → "over"); "used to date" wording becomes "planned to date" everywhere offline (`ld-answer-foot`, the Breakdown key "Used to date" → "Planned to date"). | the service's `budget_outcome` words | D03 | Offline, forecast 402,814 vs approved 402,814 reads "On budget"; 402,813 reads "Under budget"; no "used" word on the page | 1 |
| RF3 | P3 | **Offline D09.** `LeadershipView.tsx`: `complete` offline = every non-cancelled deliverable `CLOSED` and every gate `PASSED` (`M.gateStatus`); the Complete card's line names what is open ("32 deliverables not closed, 7 gates not passed"), as the service's `completion.reason` does. | the service's completion rule | D09 | Offline and connected show the same "Not yet · 32 not closed, 7 gates not passed" | 1 |

Round 8 total about 16 hours. Judge h54–h57 (four hypotheses, RV10); X1–X3 and RF1–RF3 are decided and shown for the record.

**As built (1 Oct 2026).** Measured before building, three items were narrower than written above: h54 mapped only the 40 colours (normalised) and the two font sizes (28, 34 px) that `index.css` does not use, to the nearest value it does, rather than re-pointing every custom property and collapsing the type scale (`index.css` itself uses half sizes; `#141414` and `#1a1a1a` are already its values), and removed the `!important` declarations after checking they changed no layout; h55 kept the availability pills and gave `.rv-btn` the workspace's values; h57 reads "20h of 80h" (the Workload grid's form), not "20h assigned of 80h · 60h free", because the team sheet's words differ and the next tile already shows the free hours. h56 gained a phone-width follow-up. The record and the reasons are in `docs/ui-review/rounds/r8/README.md` and `DECISIONS.md`.

### Round 9 — the team manager's questions (02 §4.4), on Aryan's page

| Id | Persona | Change | Pattern reused | Evidence | Acceptance | Est. h |
|---|---|---|---|---|---|---|
| h58 | P2 | **Needs you: Acknowledge and Dispute.** Each notification row in the tile (`TeamView.tsx` `needs`, kind `note`) carries both buttons as the Inbox row does; Dispute asks for a one-line note (the Inbox's `AnswerNote`, `Notifications.tsx`); connected → `POST /notifications/{id}/respond` with `DISPUTED` and the note (extend `store.ts` `acknowledge` to `respond(update, n, state, note, me)`). | `NotificationList` row (`Notifications.tsx` ~70), `AnswerNote` | F4 Must; D12 | A row shows ✓ and "Dispute"; disputing writes the record and the row leaves the tile | 1.5 |
| h59 | P2 | **Due next opens the check-in.** The deliverable dialog (`TeamView.tsx` `DeliverableDialog`) gains "Record check-in", which opens the workspace's deliverable sheet (`CommitmentPanel`, `Panels.tsx` 1079: N of M, forecast, reason, blocker, criteria) rendered inside the team view; "Start" and "Mark delivered" go (the stage changes through the check-in, D09; V-CMT-13 starts accepted work on its first check-in). "Accept" stays for a PROPOSED deliverable (the team's right). | `CommitmentPanel` | F2 Must; 02 §4.3 | From Due next, C-15's check-in can be saved with "7 of 14 · forecast Mar 12"; the service answers; the tile updates | 2 |
| h60 | P2 | **"Waiting on, and has it slipped."** Each Due next row gains one small line: "waits on C-06 · Product Data · forecast Feb 26, 3 d late" or "waits on nothing", from `p.data.dependencies` and the predecessor's forecast vs planned end (the board's `openWaits` and `DepRow` already compute "Ready / Due"). | inline reason text (`.impact-row small.reason`, h41) | 02 §4.4 second question | The two Merchandising rows each show their upstream line; C-15's names C-06 | 2 |
| h61 | P2 | **Two teams, one manager.** A manager of two functional teams (Rahul: Search and Merchandising; `session.ts` `managerOf`, the data's shared managers AM-26) gets a team switcher in the page head (two chips, the project switcher's chip style); the sign-in's department choice becomes the default team. | the status/filter chips (`.filter-chip-btn`, `index.css` 1037) | D12; 18 Sep "anyone views everything" | Rahul's page head shows "Search · Merchandising"; switching changes people, tiles and Due next; the URL hash carries the team | 2 |
| h62 | P2 | **Add person: the save confirms like the workspace.** The "saved" animation with Replay (`AddMember.tsx` `Saved`) becomes the app's toast plus a plain confirmation row ("Test Person is on your team · Open profile · Add another"); the form gains the "Import people from a file" text action that opens the workspace's `ImportDialog` (`Intake.tsx` 474, h53). | `.text-action`; toast; `ImportDialog` | N5 clean and simple; F1; h53 | After saving, no animation; the import link opens the same dialog as People & capacity | 1.5 |

Round 9 total about 9 hours.

### Round 10 — the board (RV2), made readable

| Id | Persona | Change | Pattern reused | Evidence | Acceptance | Est. h |
|---|---|---|---|---|---|---|
| h63 | P1 | **Phase strip in launch order.** `DeliveryBoard.tsx` `phases` is sorted by `planned_start`, which puts L6 before L5 (L6 starts 8 Feb, L5 1 Mar); sort by phase label (L0…L9), the lifecycle's own order (04_ §2). "now" stays on every phase containing the snapshot (three do; that is the data). | the Timeline's phase order | 04_ §2 | The strip reads L0 L1 L2 L3 L4 L5 L6 L7 L8 L9 | 0.5 |
| h64 | P1 | **Health is not stage.** The status chips (health) count 13 complete while Delivered 7 + Closed 7 = 14, because C-04 and C-06 are delivered but at risk (they feed overdue gate G2A). Label the chip group "Health" and the column row "Stage" (small `.eyebrow` labels), and give the Delivered column head "7 · 2 at risk" so the two numbers are not read as one. | `.eyebrow`; the column head's count style | D09: stage stored, health computed; I-13 | The two labels are visible; Delivered reads "7 · 2 at risk" | 1 |
| h65 | P1 | **Card: the name first, the code where the table puts it.** The card top (code · phase · gate · grip) becomes the deliverable's name, with the code as the table's small label beneath (`.deliverable-name small`, `App.tsx` Deliverables table) and the gate tag kept; phase stays as the small label only when "All" is selected. Card type takes the app's steps (title 13 → the table's strong; labels 11). | the Deliverables table's name cell | AGENTS "hierarchy and density"; the codes are the data's labels, searched by code (29 Sep) | A card reads name, then "C-08 · G2B", then team, then the foot; the codes are still searchable | 2 |
| h66 | P1 | **"Waits on 1" in words.** The foot's branch icon with a number becomes "waits on 1" (and the panel's "Waiting on" count matches); the hover title stays. | h41 reasons in rows | "what a control means before you click it" | The foot reads "Mar 12 · waits on 1 · Blocked" | 0.5 |
| h67 | P1 | **One scroll.** Columns grow with their cards and the page scrolls once, with sticky column heads, instead of five independently scrolling 676 px boxes under a 606 px header stack. | the Deliverables card's own scroll | measured 1 Oct (two cards visible per column at 1440×900) | At 1440×900 the first screen shows at least four cards per column and one scrollbar | 2 |

Round 10 total about 6 hours. The "Proposed" column and "New deliverable" dialog stay as built; connected they wait for the add-deliverable endpoint (§6).

### Round 11 — leadership (in place) and the sign-in page

| Id | Persona | Change | Pattern reused | Evidence | Acceptance | Est. h |
|---|---|---|---|---|---|---|
| h68 | P3 | **"What changed since last check-in."** A text action under the two answers opens the check-in summary sheet (`CheckinSheet`, `Checkin.tsx` 134; P11) for the project. | `.text-action`; `CheckinSheet` | 02 §5.4 second question; 22_ §3 screen 1 | The link opens the same sheet the Overview opens | 1 |
| h69 | P3 | **Decision rows with a note.** The Decisions section uses the Inbox's decision row (who asked, cost, if-approved total against the approved budget, h47) with leadership's optional note (Q10, `decisionNotes`) sent with Approve/Decline (`store.ts` `decide` gains `note`). | the Inbox decision row (`App.tsx` ~1100–1150) | Q10; h47 | A pending request shows the note field; the note is in the record after Approve | 1.5 |
| h70 | P3 | **Budget card words.** "Forecast cost · approved $480,000 · −$22,780" takes the Overview budget card's wording and order (h47: forecast, approved, the difference as "under by $22,780"); the burn bar's label matches ("95% of approved"). | the Overview's `.budget-card` | one vocabulary for cost | Both cards say the same thing for the same project | 1 |
| h71 | P3 | **Delivery pace is the Overview's chart.** The leadership page renders the Overview's chart component (same `M.effortTrend`, axes, colours and legend) rather than its own copy. | the Overview's Recharts block | one chart, one truth | Pixel-equal chart on both pages at the same width | 1 |
| h72 | all | **Sign-in marquee: with and without** (RV9). B removes `signals()` and the `rv-auth-side` column; the page keeps the brand, the project's name from the data and the synthetic line, centred. | `.boot-screen` card (`Boot.tsx`) for the layout | N5; RV9 | A/B pair at 1440 and 390 | 1 |
| h73 | all | **Sign-in person rows.** The account rows use the workspace's `Person` component (`App.tsx` 230: name, title · the roles held), as the "Preview as" menu does (825–837). | `Person` | one way to show a person | Maya's row reads "Program Manager · launch scope…" exactly as in the menu | 1 |

Round 11 total about 6.5 hours.

### Later, when the service has the endpoint

- **Propose a deliverable** (`DeliveryBoard.tsx` `NewDeliverableDialog`, `store.ts` `proposeDeliverable`): connect to the add-deliverable endpoint (§6) and remove `NOT_CONNECTED.propose`.
- **Remove time off**: only if a remove-availability endpoint is decided (§6).

## 6. Backend items this plan needs (for the backend workstream, recorded in `decisions.md`)

1. `POST /api/projects/{project_id}/deliverables`: a program manager adds a deliverable to an existing project (phase, owning team, gate, window, effort, optional predecessor), lifecycle PROPOSED; the owning team's manager accepts (→ ACCEPTED) under the team's right (F1, D11, D09). The dialog's fields are already the ERD's.
2. Whether a period of availability can be removed (today: replaced, not removed; D02). If yes, `DELETE /api/availability/{id}` under the team manager's right.
3. No endpoint for a delivery review or a typed budget amount: both are out (RV6, RV7).

## 7. Change control (RV2, Q9)

Keeping the board departs from the charter's "no boards and no cards moving across a screen". The draft change request is in `docs/backend-w4-w5/charter-raid-change-note.md` ("Change request: the Deliverables board, 1 Oct 2026"). Aneesh copies it into the RAID log and raises it at the Friday sync; the client approval signatory confirms in writing (charter, Change control). Until then the board is a team decision, not sponsor-approved, and the round record says so.

## 8. Documentation each round updates

`docs/ui-review/rounds/r<n>/README.md` with the pairs · `docs/ui-review/DECISIONS.md` (the picks) · `docs/role-views/README.md` (what the views now do) · `docs/handoff.md` §3 and §5 · `AGENTS.md` only if a count or command changes · `backend/README.md` and `docs/api-reference.md` (regenerate with `python -m app.cli api-docs`) if §6 lands.

## 9. Capture and review tooling (as used on 1 Oct)

Playwright is installed in `ripple-ui/node_modules`. The 1 Oct scripts (in the session's scratchpad; copy what is still useful into `docs/ui-review/tools/`): `rv-shots.mjs` (every screen as each role, 1440 and 390), `rv-live-test.mjs` (connected-mode saves with the service's answers), `rv-annotate.mjs` + `rv-annotate-spec.json` (numbered amber boxes around selectors, the "highlighted screenshot" Aneesh asked for). Sign in through the page as a person would (`label.rv-role` click, the password field, Sign in); never through storage.

## 10. Not decided, and not to be assumed

- Whether leadership should see the read-only timeline at all is no longer a question (RV6 keeps every section); whether the board should exist for the sponsors is (§7).
- The sponsors' unanswered 16 Sep questions still stand (leadership landing page; chat beside What-if; board opens on phases or team lanes; which roles sign which gate; table or map for dependencies; weekly "what changed"; check-in fields; hours per day or week; what a manager sees first on a person; budget roll-up; who is notified).
- Nothing in this plan changes the data package, the backend's rules or the frozen palette.
