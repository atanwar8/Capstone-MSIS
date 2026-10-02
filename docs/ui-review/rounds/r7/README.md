# Ripple UI — A/B round 7

**Date:** 30 Sep 2026. **Judge:** Aneesh. **Variant A:** the work branch `codex/open-items-30sep` (the connected app, after the data amendments AM-33 and AM-34). **Variant B:** `ab/r7-h51`, `ab/r7-h52`, `ab/r7-h53`, kept on Aneesh's machine. All three were accepted and cherry-picked onto the work branch (PR #12); the picks are logged in `../../DECISIONS.md` ("round 7").
**Status:** TEAM DECISION on the screens. Nothing here is sponsor-approved. All data on screen is synthetic.

These are the screen changes among the open items Aneesh asked to close on 30 Sep. Each pair was captured with the same person and steps on both variants against a throwaway database (`docs/development.md`, section 6), with the measurement printed by the capture script.

### h51 — Compact controls keep their declared height under the 39 px field floor

- **For:** P2. **Commit:** `f847eee` (1 file, +9: `ripple-ui/src/index.css`).
- **Met.** A global rule gives every input and select at least 39 px, so the hours boxes of a resource plan (drawn at 30 px beside 31 px buttons) and the Inbox note (30 px beside 30 px buttons) stood taller than their neighbours. The rule came from the first build; the design review's token inventory lists the drift.
- **Fix.** The three compact controls state their own `min-height`; every other field keeps the 39 px floor, explained where the rule is declared.
- **Measured.** Hours box 39 → 30 px beside a 31 px button; note field 39 → 30 px beside 30 px buttons.
- **Clicks.** Priya (USR-011) → Search refresh → Overview, Resource plans; Rahul (USR-016) → Inbox → + Add a note.
- **Screenshots.** `h51/{A,B}-plan.png`, `h51/{A,B}-note.png`.

### h52 — Inbox recipients read as separate people, not one word

- **For:** all personas. **Commit:** `d5fcbe9` (2 files, +24 / −3: `Notifications.tsx`, `index.css`).
- **Met.** The recipient initials ran together ("EVRMGKMT"): the avatar fallback's own 12.25 px text sat inside 21–24 px circles.
- **Fix.** Each recipient is a 24 px filled circle with 9 px initials and a border in the row's colour, built like the "+N" chip beside it and the Timeline's avatar stack.
- **Clicks.** Rahul → Inbox → any notification row.
- **Screenshots.** `h52/{A,B}-zoom.png` (3× zoom), `h52/{A,B}-row.png`.

### h53 — Import people or teams from a file, beside the form each one replaces

- **For:** P2 (people), P1 (teams). **Commit:** `25500cc` (10 files, +585 / −6: backend `routes.py`, `schemas.py`, `services/intake.py`, `tests/test_import.py`; frontend `App.tsx`, `Intake.tsx`, `csv.js`, `index.css`, `tests/csv.test.mjs`, `package.json`).
- **Asked for.** W5 14:51–17:01: how data ingest starts ("a file load"), and adding people with their attributes as MVP work. Deferred on 29 Sep; built on 30 Sep. The first design described (one program-manager dialog importing people) conflicted with golden rules D06/D11, which let only a team's own manager add people; Aneesh chose two entry points with the rules unchanged.
- **Change.** A team's own manager imports people beside "Add a person"; the program manager imports teams beside "New team". One dialog: a template, a CSV file, every row checked by the server with the form's own rules (`intake.import_people`, `import_teams`), nothing added until every row is ready, then all rows in one transaction through `add_person` / `create_team`.
- **Measured.** A clean two-person file added two people to Search (2 → 4 members) and closed the dialog; a file with problems named each one per line and added nothing.
- **Clicks.** Rahul → a Search team sheet → Add a person → Import people from a file; Maya (USR-001) → People & capacity → Import teams.
- **Screenshots.** `h53/{A,B}-add-a-person.png`, `h53/{A,B}-people-and-capacity.png`, `h53/B-dialog.png`, `h53/B-file-with-problems.png`, `h53/B-file-ready.png`, `h53/B-teams-ready.png`.
