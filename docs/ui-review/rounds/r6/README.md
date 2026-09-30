# Ripple UI — A/B round 6

**Dates:** built and judged 29 Sep 2026. **Judge:** Aneesh. **Variant A:** the work branch `codex/w4-w5-data-foundation` as it stood before each change (the connected app). **Variant B:** one branch per item, `ab/r6-<id>`, kept on Aneesh's machine; every accepted item was cherry-picked onto the work branch and reached `main` through PR #10.
**Status:** TEAM DECISION on the screens. Nothing here is sponsor-approved. All data on screen is synthetic.

**How it was judged.** Aneesh asked for before-and-after screenshots before any UI change merged ("send me the screenshots so I could visually see differences"), then for everything to follow Ripple's own design language, then for every interaction to be intuitive from the user's side. Each pair below was captured with the same person and the same steps on both variants of the connected app, against a throwaway database (method: `docs/development.md`, section 6). Every item was accepted; the picks are logged in `../../DECISIONS.md` ("round 6").

The round has three parts: the W4–W5 follow-ups (h34–h40, including decisions B, C and D of `docs/backend-w4-w5/decisions.md`), the design pass, and the intuitiveness pass (h41–h50), which refined several earlier items.

## How to run a pair live

```sh
git worktree add ../ripple-b ab/r6-h41            # variant B next to the main checkout (see docs/development.md, section 6)
```

## W4–W5 follow-ups

### h34 — Over-capacity warning lists the server's options

- **For:** P2 team manager. **Commit on `main`:** `4fd7c7c` (5 files, +90 / −10: `backend/app/api/routes.py`, `services/suggestions.py`, `tests/test_workflows.py`, `ripple-ui/src/Panels.tsx`, `index.css`).
- **Change.** When hours typed in the team sheet would put a person over capacity, the warning lists the server's options for the same dates (`/api/suggestions/overload`, counting the hours being typed), with a button to use a colleague instead. Wording and actions were later reworked by h43.
- **Clicks.** Priya (USR-011) → Search refresh → Product Category → hours form: Chloe Dubois, 20 h/week, 19 Apr – 14 May.
- **Screenshots.** `h34/A-options.png`, `h34/B-options.png`.

### h35 — Each person's weekly free hours beside their name while staffing

- **For:** P2. **Commit:** `3a686c5` (4 files, +61: `Builder.tsx`, `Panels.tsx`, `index.css`, `model.js`).
- **Change.** The resource-plan rows and the person list of the hours form show each person's free hours per week over the dates chosen, as a range, in amber when a week is full (`M.freeRange`, the tightest whole week).
- **Clicks.** Priya → Search refresh → Overview, Resource plans; then Product Category → hours form → person list.
- **Screenshots.** `h35/A-plan-rows.png`, `h35/B-plan-rows.png`, `h35/A-person-list.png`, `h35/B-person-list.png`.

### h36 — Budget card shows the forecast against the approved budget and the outcome

- **For:** P1, P3. **Commit:** `2346403` (2 files, +71 / −3: `App.tsx`, `index.css`).
- **Change.** The budget card reads the server's cost block: approved budget, outcome (under by, at budget, over by, or no approved budget yet), labour and other costs, and the estimate for unnamed hours.
- **Clicks.** Maya (USR-001) → Search refresh → Overview, budget card; then the launch.
- **Screenshots.** `h36/A-search-refresh.png`, `h36/B-search-refresh.png`, `h36/A-launch.png`, `h36/B-launch.png`. (The launch had no approved budget until decision A seeded $480,000.)

### h37 — What-if shows the working-day date when a weekend or holiday is typed

- **For:** P1. **Commit:** `be25aff` (2 files, +22 / −1: `Panels.tsx`, `index.css`).
- **Change.** A typed Saturday rolls to the owner's next working day, as the server schedules it (D01), and a note under the date says so.
- **Clicks.** Maya → launch → What-if → C-05 → 20 Mar 2027 → Preview impact.
- **Screenshots.** `h37/A-weekend-date.png`, `h37/B-weekend-date.png`. The note's final style is the design pass's (`design/B-d5-weekend.png`).

### h38 (decision B) — What-if explains why the dates move

- **For:** P1. **Commit:** `9d8160b` (2 files, +87: `Panels.tsx`, `index.css`).
- **Change.** A "Why these dates move" section built from the server's preview (each moved deliverable's driving dependency, the gates, the launch), with no language model (D12). Two faults were found in capture and fixed before it merged: the sheet crashed on open (the server returns the moved sources keyed by ID), and the launch-stays sentence was no longer true after data amendment AM-32. Reorganised by h41.
- **Clicks.** Maya → launch → What-if → C-27 → 23 Apr 2027 (the launch moves to 30 Apr); then C-05 → 19 Mar 2027.
- **Screenshots.** `h38/A-C-27.png`, `h38/B-C-27.png`, `h38/A-C-05.png`, `h38/B-C-05.png`.

### h39 (decision C) — The assumptions Ripple calculates with, on the Activity tab

- **For:** P1 edits; P2 and P3 read. **Commit:** `a63cb94` (5 files, +215: `App.tsx`, `Assumptions.tsx`, `index.css`, `rights.js`, `tests/rights.test.mjs`).
- **Change.** A card lists every keyed assumption with its value and record ID; the program manager changes the two ramp-up ones (`PUT /api/assumptions/{key}`); a team manager's list omits the rates (D06). Wording by h46, editor by h50.
- **Clicks.** Maya → launch → Activity → Assumptions card → Change (ramp-up); Rahul (USR-016) for the team manager's view.
- **Screenshots.** `h39/A-activity-tab.png`, `h39/B-assumptions-pm.png`, `h39/B-editing-ramp-up.png`, `h39/B-assumptions-team-manager.png`.

### h40 (decision D) — The budget card lists the other cost lines; the program manager adds one there

- **For:** P1 (P3 reads). **Commit:** `10da1f7` (5 files, +153 / −1: `App.tsx`, `Intake.tsx`, `index.css`, `rights.js`, `tests/rights.test.mjs`).
- **Change.** The non-labour lines behind "other costs" are listed; "+ Add a cost line" opens a small form (`POST /api/projects/{id}/cost-items`). Measured: a $3,600 license moved the Search refresh forecast from $111,300 to $114,900 and the outcome from under by $4,700 to under by $1,100. The capture also caught the action stretched across the card and the form outside the card's inset; both fixed before merge. Removal added by h45.
- **Clicks.** Maya → Search refresh → Overview, budget card → + Add a cost line.
- **Screenshots.** `h40/A-budget-card.png`, `h40/B-budget-card.png`, `h40/B-adding-a-line.png`, `h40/B-saved.png`.

## Design pass

- **Commit:** `87b48dd` (4 files, +108 / −148: `App.tsx`, `Notifications.tsx`, `Panels.tsx`, `index.css`).
- **Change.** Everything built on 28–29 Sep restyled with Ripple's own patterns: inline text actions (`.text-action`, as "View all … in Inbox →"), notes (`.permission-note`), kept notes as the Inbox's quoted note (`.decision-note`), controls inside a rule sentence at the c6-05 inline input's size, options inside a warning in the warning's own small text. Found and left open: a global 39 px minimum height on inputs (fixed in round 7, h51).
- **Screenshots** (`design/`, A then B for each): `d1-empty` (empty search, Rahul, "C-5"), `d2-note-closed`, `d2-note-open`, `d2-note-kept` (Inbox note, Rahul), `d3-decision-open`, `d3-decision-kept` (leadership decision with a note, Daniel), `d4-ramp-default`, `d4-ramp-edited`, `d4-ramp-refused` (resource change ramp-up, Rahul on C-16; reworked by h42), `d5-weekend` (h37's note), `d6-options` (h34's options; reworked by h43).

## Intuitiveness pass

Asked on 29 Sep: think from the user's side about how every interaction should work. Each item names what the user met and the fix.

### h41 — What-if: each moved date's reason in its own row, once

- **For:** P1. **Commit:** `6a59a6c` (2 files, +79 / −51). **Met:** the same deliverables listed twice, the scheduling rule repeated in every reason, checkpoints only in the second list. **Fix:** each moved deliverable (titled with its code) says what it waits for; checkpoints get their own list; the rule is said once. The section got about 170 px shorter.
- **Clicks.** As h38. **Screenshots.** `h41/A-C-27.png`, `h41/B-C-27.png`, `h41/A-C-05.png`, `h41/B-C-05.png`.

### h42 — Resource change explains in a sentence and asks in labelled fields

- **For:** P2. **Commit:** `93c70a3` (2 files, +142 / −61). **Met:** about sixty words with a dropdown and three number boxes inside one paragraph; a refused curve restated the rule without saying which week was wrong. **Fix:** the server's sentence explains; familiarity and the three weekly shares are labelled fields like "Who is away"; a refused curve names the week ("Week 2 (10 %) is below week 1 (25 %)") and outlines that box. Reverses the design pass's in-sentence controls here.
- **Clicks.** Rahul → launch → Deliverables → "facets" → C-16 → Reason: Capacity lost → Umar Sheikh away 8–19 Mar, Rahul Menon covers, new to this project; then week 1 = 25, week 2 = 10.
- **Screenshots.** `h42/{A,B}-default.png`, `h42/{A,B}-edited.png`, `h42/{A,B}-refused.png`.

### h43 — Over-capacity options say what their buttons do

- **For:** P2. **Commit:** `4f35502` (1 file, +77 / −17). **Met:** "Move 30 h to Aisha" beside a button that books Aisha for the whole weekly hours; two lines could not be acted on; "Keep it" repeated the heading. **Fix:** "Switch to Aisha" beside each colleague's free hours; "Book 10h / week" offered only after the server confirms it keeps the person within capacity. **Measured:** both buttons clear the warning.
- **Clicks.** Priya → Search refresh → Product Category → Chloe Dubois 20 h/week, 19 Apr – 14 May; then Ben Carter 45 h/week.
- **Screenshots.** `h43/{A,B}-chloe.png`, `h43/{A,B}-ben.png`.

### h44 — A flagged person in a resource plan reads as one state

- **For:** P2, P1. **Commit:** `e736184` (1 file, +26 / −3). **Met:** "booked in some weeks · up to 20h/wk free · Chloe Dubois is over capacity". **Fix:** "over capacity on 20 working days · up to 20h/wk free in some weeks"; hours booked on leave read "booked on 5 working days while away".
- **Clicks.** Priya → Search refresh → Overview, Resource plans; Grace (USR-017) for Platform.
- **Screenshots.** `h44/{A,B}-over.png`, `h44/{A,B}-away.png`.

### h45 — The program manager can take back a cost line; the form's labels say what they want

- **For:** P1. **Commit:** `84f5b78` (3 files, +67 / −10). **Met:** a mistyped line could not be removed; the form asked for "Kind" and "Planned on". **Fix:** a × per line asks "Remove this line?" before the server's logged removal; "Type of cost", "Date (optional)". **Measured:** adding and removing a $100 line took the forecast $114,900 → $115,000 → $114,900.
- **Clicks.** Maya → Search refresh → budget card → × on a line; + Add a cost line.
- **Screenshots.** `h45/{A,B}-card.png`, `h45/B-remove-this-line.png`, `h45/{A,B}-form.png`.

### h46 — The assumptions card in the reader's words, with what a change affects

- **For:** P1. **Commit:** `48ec8e5` (1 file, +28 / −2). **Met:** "versioned on the server … fixed for the POC"; no word on whether saved forecasts move. **Fix:** a subtitle in the viewer's own terms, and while editing: "Used for every re-forecast from now on … dates already saved stay as they are."
- **Screenshots.** `h46/{A,B}-pm.png`, `h46/{A,B}-tm.png`.

### h47 — Leadership reads a decision's if-approved total against the approved budget

- **For:** P3. **Commit:** `1b5aa6b` (1 file, +30 / −5). **Met:** "if approved $465,620" with nothing to compare. **Fix:** "… within the $480,000 budget", or in amber how far over.
- **Clicks.** Daniel (USR-002) → Inbox → a pending decision. **Screenshots.** `h47/A-decision-row.png`, `h47/B-decision-row.png`.

### h48 — The Inbox note says where it goes for either answer

- **For:** P2. **Commit:** `9f3f5a8` (2 files, +6 / −2). **Fix:** "Optional; kept with your answer, and sent to the program manager if you dispute", in a field wide enough to show it.
- **Clicks.** Rahul → Inbox → + Add a note on a notification. **Screenshots.** `h48/A-note.png`, `h48/B-note.png`.

### h49 — No client name in the product; each page names its project

- **For:** all. **Commit:** `b8ec967` (2 files, +19 / −4: `App.tsx`, `api/adapter.js`). **Met:** the sidebar, the page eyebrow and the footer carried the client's name on every screen, and the eyebrow and breadcrumb called the Search refresh a launch. **Fix:** "Synthetic workspace"; the eyebrow names the project's own kind; the breadcrumb names the project; the footer reads "capstone proof of concept".
- **Screenshots.** After only: `h49/B-search-refresh.png`, `h49/B-launch.png`, `h49/B-footer.png`. The "before" images are not committed because they show the client's name.

### h50 — The assumptions editor asks for the ramp-up the way the resource change does

- **For:** P1. **Commit:** `7b5838b` (4 files, +73 / −45; the week rule moved to `model.js` `curveProblem`, shared). **Fix:** h42's labelled week fields and week-naming rule in the Assumptions editor; Save waits until the curve is valid.
- **Screenshots.** `h50/{A,B}-edit.png`, `h50/{A,B}-refused.png`, `h50/{A,B}-familiarity.png`.
