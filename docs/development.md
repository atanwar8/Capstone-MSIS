# Developing Ripple

How to set up, run, check and change Ripple, and how changes reach `main`.
The rules these steps serve are in [`AGENTS.md`](../AGENTS.md); the design is in
[`architecture.md`](architecture.md). Commands were last run on 30 Sep 2026
with Python 3.12.4 and Node 25.1.

## 1. First-time setup

Prerequisites: Python 3.12 (macOS: `brew install python@3.12`), Node.js 20.19+ or 22.12+ with npm, git, and
optionally the GitHub CLI (`gh`) for pull requests and Docker for the Postgres tests.

```sh
cd backend
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.cli reset          # builds backend/var/ripple.db from the data package and seeds
```

```sh
cd ripple-ui
npm ci                           # exactly what package-lock.json pins (includes Playwright and axe-core)
npx playwright install chromium  # only for screenshots (about 150 MB)
```

## 2. Running

| What | Command | URL |
|---|---|---|
| API | `cd backend && uvicorn app.main:app --port 8000` | http://127.0.0.1:8000/docs (interactive API docs) |
| App, connected | `cd ripple-ui && npm run dev` | http://127.0.0.1:5174 |
| App, offline design build | `cd ripple-ui && VITE_RIPPLE_API=off npx vite --port 5175` | http://127.0.0.1:5175 |

Start the API first; the connected app shows an error with a Retry button
until it can load the workspace. It opens on the sign-in page (`src/roles/`):
pick a role (program manager or employee) and an account; any password is
accepted (`src/roles/session.ts`; a proof of concept, not authentication).
Signing in as the program manager loads that person's workspace from the
service, as the persona switcher did; an employee has no account in the
service and reads the workspace already loaded (the employee view hides
budget and cost itself; the service has no employee role yet). Sign
out is in the account menu at the top right. To script a person, set the
browser's `localStorage["ripple.session.v1"]` to `{"role": "team", "userId":
"USR-016", "teamId": "merch", "name": "Rahul Menon", "title": "Manager,
Search & Merchandising"}` (`role` is `program`, `team` or `leadership`) and
reload; `/api/personas` lists every user. The project the program manager has
open is `localStorage["ripple.api.v1"].current` (`LI-0001`, the launch, or
`PRJ-0002`, the Search refresh). In Claude Code the same three servers are the entries of
`.claude/launch.json`.

The local database is disposable: `python -m app.cli reset` rebuilds it (and
deletes whatever was entered through the app). Back it up first if you want
to keep it: `cp backend/var/ripple.db backend/var/ripple.before-reset-<date>.db`
(git-ignored). Restart the API after a reset or a backend code change; the
server is started without `--reload`.

## 3. Checks before every commit

```sh
cd backend && python -m pytest -q                 # 285 passed, 1 skipped (Postgres-only); Postgres too, Supabase included: docs/deployment.md
cd ripple-ui && npm test                          # 512 checks: 17 + 23 + 33 + 14 + 10 + 6 + 7 + 402 (demo)
cd ripple-ui && npx tsc --noEmit                  # no output
cd ripple-ui && npm run build                     # "built in …"
```

When the data package changed, also run its two verifiers (section 5.3). Then
re-read the diff: every claim in the commit message and in the docs you
touched must be true of the code. Stage by explicit path; `git add -A` would
pick up the untracked sync duplicates in the working tree.

Scan what you add for prohibited names (sponsor, client and team-member names
are held only as SHA-256 hashes):

```sh
python3 - <<'EOF'
import hashlib, re, subprocess
H = {l.strip() for l in open("ripple-data-foundation-v0.3/verification/prohibited_terms.sha256")
     if l.strip() and not l.startswith("#")}
diff = subprocess.run(["git", "diff", "--cached", "-U0"], capture_output=True, text=True).stdout
for line in diff.splitlines():
    if line.startswith("+") and not line.startswith("+++"):
        words = set(re.findall(r"[A-Za-z]+", line)) | set(re.findall(r"[A-Z]?[a-z]+|[A-Z]+(?![a-z])", line))
        hits = [w[0] + "*" * (len(w) - 1) for w in words if hashlib.sha256(w.lower().encode()).hexdigest() in H]
        if hits: print(hits, line[:120])
EOF
```

The team's own first names appear in decision records and code comments by
design; anything else the scan prints must not be committed.

## 4. Branches, commits and pull requests

- `main` receives changes only through pull requests, which Aneesh reviews and
  merges. Never commit to it directly.
- Start a work branch from the latest `main`: `git fetch origin && git switch -c codex/<topic> origin/main`,
  then `git branch --unset-upstream` so a bare `git push` can never go to `main`.
- A UI hypothesis gets its own branch `ab/r<round>-h<id>` from the work branch
  (section 6). Accepted ones are cherry-picked onto the work branch in order.
- Commit messages: `h<id>: <one-line change> (R<round>)` for a hypothesis;
  `data:`, `backend:`, `docs:`, `chore:` for the rest. The body says why, cites
  the golden rule, and names what was verified.
- Record every decision where it belongs (`docs/ui-review/DECISIONS.md` for
  picks, `docs/backend-w4-w5/decisions.md` for data, backend and process), and
  update the documents your change makes stale, in the same pull request.
- Push and open the pull request: `git push -u origin codex/<topic>`, then
  `gh pr create --base main --head codex/<topic> --title … --body-file …`.
  The first time, sign the CLI in with `gh auth login --web` (a one-time code
  in the browser). A pull request can be stacked on another one that is still
  open by branching from its branch.

## 5. Making a change

### 5.1 A backend rule or endpoint

1. Find the rule's module in `backend/app/services/` (the table in
   `architecture.md`). Put the logic there, citing the D-ID in a comment; a
   service takes a `Data` snapshot and raises `ValueError` (422), `LookupError`
   (404), `Conflict` (409) or `Forbidden` (403) with a sentence a manager can
   act on.
2. Check the right first: `require(actor, "<right>", target)`. A new right goes
   into `services/rights.py` (and `PM_ONLY` if it is the program manager's) and
   into the frontend mirror `ripple-ui/src/rights.js` with a check in
   `ripple-ui/tests/rights.test.mjs`.
3. Record the change: `audit.log_change(...)` for every row a user changes.
4. Add the request body to `api/schemas.py` (types only) and the endpoint to
   `api/routes.py`, wrapped in `write(...)` if it changes anything.
5. Test it in the matching `backend/tests/test_*.py` (rights, the rule, the
   refusal). Each test gets a fresh seeded database.
6. Update `backend/README.md` (API overview) and regenerate
   `docs/api-reference.md` (section 7).
7. A model change needs an Alembic revision in `backend/migrations/versions/`
   and a regenerated data dictionary:
   `python -m app.cli dictionary > ../docs/backend-w4-w5/data-dictionary.md`.
   The schema has had one migration (`0001_initial_schema.py`) since 28 Sep
   2026.

### 5.2 A screen change

1. Read the ground rules in `AGENTS.md` (frozen palette, touchable list,
   structure needs Aneesh's yes, design language, intuitive first).
2. Find the screen in the frontend map in `architecture.md`. Read what it
   shows from `M` (`model.js`); in connected mode every business value comes
   from the server, so do not compute one in the component.
3. Hide what a person may not use with `M.can(me, right, target)`; the server
   refuses on its own anyway.
4. Change the server through `act(() => post(...), message)`; never write
   server facts into local state.
5. Reuse an existing class from `src/index.css` before adding one; new CSS goes
   at the end of `index.css` with a comment naming the hypothesis and why.
6. Test with `npm test`, `npx tsc --noEmit`, `npm run build`, and look at it as
   each persona it touches (section 6).

### 5.3 A data change (data workstream; Aneesh decides)

The package is never edited directly. In
`ripple-data-foundation-v0.3/scripts/upgrade_pkg0002_to_pkg0003.py`:

1. Add an entry `AM-<n>` to the docstring's amendment list: what, why, who
   decided and when.
2. Add a block after the last amendment that changes `R[...]`, with `assert`s
   that fail if the input is not what you expect.
3. Add its provenance: a source (`src(...)`), an assumption if one is stated or
   superseded (`asm(...)`), and the links (`rsr(...)`, `ras(...)`), appended
   after the existing ones so no existing record ID shifts.
4. Add it to the upgrade report at the end of the script.

Then rebuild and verify, in this order:

```sh
cd ripple-data-foundation-v0.3
python3 scripts/upgrade_pkg0002_to_pkg0003.py
python3 scripts/export_csvs.py
python3 scripts/build_database.py
python3 verification/verify_baseline.py > verification/verification_output_pkg0003.txt; tail -1 verification/verification_output_pkg0003.txt
python3 verification/verify_semantics.py > verification/semantic_output_pkg0003.txt;   tail -1 verification/semantic_output_pkg0003.txt
python3 scripts/build_manifest.py
```

Expected: 66 PASS · 0 FAIL · 0 WARN · 3 INFO and 67 PASS · 0 FAIL · 2 WARN ·
1 INFO. Check that the diff of `data/baseline_project.json` holds only what the
amendment intends (append-only where possible). Update `CHANGELOG.md` (row and
counts), `docs/foundation/13_assumption_register.md`,
`docs/handoff/baseline_launch_overview.md`, `verification/VERIFICATION.md`
and anything else that states a count. Then `python -m app.cli reset` and the
backend tests; a test that pins the amendment's effect belongs in
`backend/tests/`.

### 5.4 A decision

A detail the golden rules do not cover is asked before it enters the code
(options with a recommended one) and recorded once answered: data, backend and
process in `docs/backend-w4-w5/decisions.md`, UI picks in
`docs/ui-review/DECISIONS.md`, each with the date, the choice and the commit.

## 6. A/B rounds and screenshots of the connected app

`/ab-round` (Claude Code) automates this; the method, for anyone:

1. **Variant A** is the work branch, running from the main checkout: the API on
   :8000 and `npm run dev` on :5174.
2. **Variant B** runs from a git worktree, so both are live at once:

   ```sh
   git worktree add ../ripple-b ab/r<n>-h<id>
   ln -s "$PWD/ripple-ui/node_modules" ../ripple-b/ripple-ui/node_modules
   ```

   The symlinked `node_modules` lies outside the worktree, so Vite refuses to
   serve its fonts until it is allowed. Create an untracked
   `../ripple-b/ripple-ui/vite.ab.config.ts`:

   ```ts
   import { defineConfig, mergeConfig } from "vite";
   import base from "./vite.config.ts";
   export default mergeConfig(base, defineConfig({ server: { fs: { allow: ["<absolute path of the main checkout>", "<absolute path of the worktree>"] } } }));
   ```

   and start B with `npx vite --config vite.ab.config.ts --port 5176` from
   `../ripple-b/ripple-ui`. Both A and B forward `/api` to :8000.
3. **One throwaway database** for both, so your own data is untouched:
   `RIPPLE_DATABASE_URL=sqlite:////absolute/path/ab.db python -m app.cli reset`,
   then run the API with the same variable. If variant B changes the backend,
   run that API from the worktree's `backend/` (with the main checkout's
   `.venv`), and restart it after each change.
4. **Capture** with Playwright from `ripple-ui/` (so `require("playwright")`
   resolves): for each side, open the page, set `localStorage["ripple.api.v1"]`
   to the persona and project, reload, perform the same steps, and screenshot
   the element that changed. Measure what the hypothesis claims (pixel heights,
   counts, the server's answer) and print it. Look at every screenshot before
   showing it.
5. **Show** A and B side by side with what the user met, the fix, and the
   measurement; ask for the pick; log it; cherry-pick accepted commits onto the
   work branch; commit the round's README and screenshots under
   `docs/ui-review/rounds/r<n>/`.
6. **Clean up**: stop the servers, restore `.claude/launch.json` if you added
   entries, `unlink ../ripple-b/ripple-ui/node_modules` (so removing the
   worktree cannot touch the real one), then `git worktree remove --force ../ripple-b`.
   Keep the `ab/…` branches.

For the offline build, `docs/ui-review/tools/capture.mjs` captures views ×
widths × personas in one run (`docs/ui-review/tools/README.md`).

## 7. Generated documents

| Document | Regenerate with |
|---|---|
| `docs/api-reference.md` | `cd backend && python -m app.cli api-docs > ../docs/api-reference.md` |
| `docs/backend-w4-w5/data-dictionary.md` | `cd backend && python -m app.cli dictionary > ../docs/backend-w4-w5/data-dictionary.md` |
| `ripple-data-foundation-v0.3/MANIFEST.md` | `python3 scripts/build_manifest.py` in the package |
| `ripple-data-foundation-v0.3/data/csv/*` | `python3 scripts/export_csvs.py` in the package |

## 8. Problems met on this project, and the fix

| Symptom | Cause | Fix |
|---|---|---|
| The checkout is suddenly on `main` with thousands of staged files (`.venv`, databases) | GitHub Desktop switched branches and staged everything | `git restore --staged .`, switch back, check `git branch --show-current` before any git work |
| Files named `… 2.png`, `… 2.md` appear | A file-sync tool duplicates files | Never stage them; stage by explicit path. They are untracked on disk |
| `git show $ref:path` fails in zsh | zsh reads `:r`, `:h` … after a variable as modifiers | Quote: `git show "${ref}:path"` |
| Variant B shows a blank page right after switching its branch | Vite is still reloading the changed files | Wait for the reload (or reload the page) before capturing |
| Fonts return 403 in a worktree | `node_modules` is a symlink outside the worktree | `server.fs.allow` in `vite.ab.config.ts` (section 6) |
| A new endpoint returns 404 | The API was started without `--reload` | Restart the API |
| Port 8000 is in use | Two APIs (your demo and a capture one) | Stop one; both UIs forward to :8000 |
| `gh pr create` fails with a GraphQL error or 502 | GitHub-side failure | Check `gh pr list --head <branch>` before retrying: the pull request may exist already |
| A preview in the what-if shows old dependencies after a data change | The local database predates the amendment | Back up and `python -m app.cli reset`, restart the API |
| `pip install` fails: "No matching distribution found for annotated-types==0.8.0", or `pydantic_core` will not build | The virtual environment uses Python 3.9 (macOS's built-in `python3`) or 3.14 | Recreate it with `python3.12 -m venv .venv` |
| The app is a blank page: "does not provide an export named AssistantPanel" | Two files differing only in letter case (`Assistant.tsx`, `assistant.ts`) on a case-insensitive disk | Fixed on 15 Oct (`assistant-client.ts`); never give two source files names that differ only in case |
| The deployed `/api/…` answers 500 at once | `RIPPLE_DATABASE_URL` is missing in Vercel, or the database was never seeded | `docs/deployment.md`, First-time setup |
