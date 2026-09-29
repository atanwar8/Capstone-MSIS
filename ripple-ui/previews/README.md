# Ripple: three view previews

Local design previews on `codex/three-view-previews`, based on `b45a916` from
`codex/w4-w5-data-foundation`. The W4/W5 work is not merged into main. These
additions do not change the application entrypoint, backend, database, or production
Vite configuration. Review and approve the designs before connecting the new views.

## Run

From `ripple-ui`:

```sh
npm ci
npx vite --config vite.previews.config.ts
```

Open all three pages in the same browser profile:

- http://127.0.0.1:5186/previews/program-manager.html
- http://127.0.0.1:5186/previews/team.html
- http://127.0.0.1:5186/previews/leadership.html

The development server binds to loopback only. No backend service is required.
For a static build, use `npx vite build --config vite.previews.config.ts`, then
`npx vite preview --config vite.previews.config.ts`. Build output is ignored in git.

## The views

**Program manager:** reuses the current `src/App.tsx`, API adapter, and model with
the generated workspace snapshot. Existing navigation remains available. The
preview transport serves snapshot reads and rejects API writes; project editing
controls remain visible because this page preserves the existing frontend.

**Team:** a people-only workspace with member cards, profile dialogs, skills,
weekly hours, planned load, availability, and an add-member form. The default
manager is Rahul Menon, managing Search and Merchandising. `?team=<team-slug>`
previews another manager's teams. No project names, deliverables, or budgets are
rendered in this view. Videos are not present in the current person data model.

**Leadership:** four summary cards, a delivery chart, budget summary, phase
timeline, and read-only phase details. Select either existing project. Missing
approved budgets and actual spending remain explicitly missing. Closed-deliverable
percentage excludes cancelled items; it is intentionally labeled separately from
the program manager's weighted progress. The chart uses latest reported updates
for delivered/closed items, not a complete historical audit trail. Future actual
progress is not invented. Budget and forecast values come from backend calculations.

## Preview state and handoff

- `snapshot.json` is generated from the existing PKG0003 synthetic seed through
  the latest backend's `/api/workspace` response: 14 teams, 2 projects.
- `generate_snapshot.py` creates a temporary SQLite database, seeds it, reads the
  workspace, and removes that temporary database. Run it with the backend's Python
  dependencies available: `python previews/generate_snapshot.py` from `ripple-ui`.
- `store.ts` adds preview members in browser local storage under
  `ripple.three-view-preview.members.v1`. Same-origin tabs receive updates through
  browser storage events. Reloading preserves additions; other browser profiles
  remain independent. Remove just this key in browser site storage to reset.
- New members have no project allocations or account permissions. Their capacity
  follows the selected team's working calendar, holidays, weekly hours, and optional
  dated availability fraction. Adding a person does not invent project spending.
- This is a UI prototype, not an authorization boundary: the full synthetic snapshot
  is bundled. Real team and leadership integration must use server-scoped responses
  and existing authorization rules rather than exposing this snapshot.
- `main.tsx` contains view components; `preview.css` contains isolated `pv-` styles.
  Existing shadcn dialogs, buttons, inputs, typography, and dark theme are reused.

## Validation and quick review — September 28, 2026

The backend/service structure and frontend adapter are coherent for this capstone.
This was a high-level check, not a comprehensive audit.

- Existing frontend checks: 71 passed.
- Backend tests: 93 passed in a temporary Python 3.12 environment using the direct
  dependency versions and compatible resolved transitive dependencies.
- Clean installation from `backend/requirements.txt` failed because
  `annotated-types==0.8.0` was unavailable on the accessible package index. The
  temporary test environment used a compatible available release; this does not
  validate the exact requirements lock. No requirements were changed here.
- Existing documentation identifies out-of-project edit controls still visible
  for project managers even though the server rejects unauthorized writes. Demo
  persona headers are also not production authentication.
- Preview TypeScript checks and production build pass. The build retains the
  existing large-bundle warning from reusing the full app and bundled snapshot.
- Browser checks: profile/cancel, search, add-member with reduced availability,
  cross-tab PM roster/capacity updates, leadership project switching, and phase
  detail dialogs. A 24-hour member at 50% availability adds 12 hours of capacity;
  Search updates from 80 to 92 hours in both team and PM views.
- GitHub showed no open PRs and nine closed/merged PRs when inspected. This does
  not imply that the newer W4/W5 branch is merged; it remains separate from main.

After approval, connect the new view components to the existing API on a separate
implementation branch. Keep these preview-only data and transport helpers out of
the production entrypoint.
