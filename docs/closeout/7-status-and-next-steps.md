# 7. Status and next steps

## Where Ripple stands on 8 December 2026

| Area | State |
|---|---|
| Source | `main` at commit `850f3a0` (pull request #24, 4 Dec 2026); nothing unmerged that the live site depends on |
| Live site | <https://msis-capstone.vercel.app>, deployed from `main`, data at the baseline |
| Backend | 56 endpoints; 367 tests, 366 passing and 1 Postgres-only test skipped on SQLite |
| Frontend | 516 checks passing, a clean type check and a clean production build |
| Data package | PKG-0003 through amendment AM-36; verifiers 66 PASS · 0 FAIL and 67 PASS · 0 FAIL · 2 WARN |
| Demo | The one-story demo (guide 5) and two more scenarios, each rehearsed end to end in a real browser |

**What works end to end:** live forecasts from people, hours, calendars, time off
and dependencies; the slip and its cause shown to the program manager; the
What-if for someone away, someone moved and new dates; Assistant
recommendations with one-click requests; time-off and staffing requests routed
to the right team manager and stored on the server; moving people between two
projects that share them; a new project built on a canvas; role-based rights and
redaction enforced on the server; light and dark themes.

## Known limits

These are deliberate for a proof of concept, and each is a decision to revisit
before real use:

- **No authentication.** Sign-in is a role picker and any password works. The
  server enforces what each person may do, but trusts the `X-Ripple-Actor`
  header for who they are. Anyone with the live link can act as anyone.
- **Synthetic data only.** There is no connection to any planning tool, HR
  system or calendar. Imports are CSV only (people for a team manager, teams for
  the program manager).
- **Whole-database reads.** Each request loads the whole database into memory:
  right for a few thousand rows, not for a real portfolio.
- **Forecasts move through assigned work.** A people change moves a forecast only
  where people are assigned to deliverables. Both seeded projects have that; a
  project built in the app gets it when the program manager accepts a team's
  plan. Until then, time away shows as a capacity clash and an Assistant
  suggestion only.
- **No leadership sign-in.** Leadership's rights exist in the rules and the API
  (including budget approval), but the leadership view was removed on 7 October
  to focus on three roles.
- **The offline design build approximates dates** with calendar days; only the
  connected app uses the working-day rules.
- **No automated checks on GitHub.** Tests run on the developer's machine before
  each pull request.
- **Older documents still carry real names.** Some documents written early in the
  project (the data package's foundation documents among them) still name the
  sponsor in their disclaimers, or team members by first name. The data, the
  backend, the seeds and these closeout guides do not.

## Recommended next steps

In order of value for a real pilot:

1. **Real sign-in.** Put the app behind the company's single sign-on and map each
   identity to a person in Ripple. The server-side rights (D06) stay as they are;
   only where the actor comes from changes.
2. **Read real commitments.** A read-only import from the planning tool the teams
   already use (commitments, dependencies, owners), through the structured-entry
   path of golden rule D11. Keep Ripple's forecast as a layer on top, not a
   replacement.
3. **Scale the reads.** Replace the whole-database snapshot with targeted queries
   and a cache per project; run Postgres everywhere.
4. **Continuous integration.** A GitHub Actions workflow that runs the backend
   tests on SQLite and on a Postgres service, the frontend checks, the type check
   and the build on every pull request, and blocks a merge that fails.
5. **A leadership view.** Bring back a read-only view for leadership, with the
   budget approval the API already supports, and gate sign-off for gate
   approvers.
6. **Operate it.** Error reporting and uptime monitoring; Vercel deployment
   protection or a password on preview URLs; a scheduled backup of the database.

## Taking ownership

Everything runs on accounts created for the capstone. To move Ripple to a new
owner:

| Step | How |
|---|---|
| 1. The repository | GitHub `atanwar8/Capstone-MSIS` is public, so anyone can read, clone or download it. To change it, either add the new owner as a collaborator, or transfer it (Settings → General → Transfer ownership) to their account or organisation. The full history is also in the handoff package (`3 Code/`). |
| 2. The database | Either transfer the Supabase project "MSIS Capstone" to the new owner's organisation (Supabase → Organization → Projects → Transfer), or create a new project and load it with `python -m app.cli reset-cloud` (guide 2, section 4). |
| 3. The hosting | Either transfer the Vercel project `msis-capstone` to the new owner's team, or import the repository into their own Vercel account (guide 2, section 4). Keep the production branch on `main`. |
| 4. The secrets | Reset the Supabase database password, then update `RIPPLE_DATABASE_URL` in Vercel (Production and Preview) and in any `backend/.env`. Remove the old values from every machine that had them. |
| 5. The keep-alive | Free Supabase projects pause after a week idle. The daily cron in `vercel.json` prevents that; on a paid plan it can stay or go. |
| 6. Access | Decide whether the public URL should stay open. Today anyone with it can act as anyone on synthetic data; turn on Vercel deployment protection if that is no longer wanted. |
| 7. Check | `/api/health` answers `{"ok": true, …}`, the sign-in page loads, and the demo in guide 5 gives the same numbers. |

**Before reusing any material:** the repository has no licence file, so decide
the licence with the university and the team before publishing or reusing the
code. The 60-second intro video uses a commercial song that is not licensed for
redistribution; it is fine for private viewing, but replace the music before
showing it publicly.
