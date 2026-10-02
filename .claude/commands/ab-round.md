Run A/B round $ARGUMENTS of the Ripple improvement review. Read `AGENTS.md`, `docs/ui-review/DECISIONS.md`, `docs/ui-review/backlog.md` and the "A/B rounds" section of `docs/development.md` first. The judging rule is S4: each variant B is a branch Aneesh runs locally against variant A, the current work branch; screenshots are for the record. `main` is only the pull-request target and is never committed to.

For this round:

1. Confirm the work branch: a `codex/<topic>` branch from `main`, with no uncommitted changes. If there is none, ask Aneesh whether to create one.
2. Pick the next 3–5 hypotheses from `backlog.md` (or from the findings Aneesh has asked to build) that are untested, non-structural, and ≤ 1 hour each, in score order. Skip anything marked ASK ANEESH unless the log shows he approved it.
3. For each hypothesis `h<id>`:
   a. Create `ab/r$ARGUMENTS-h<id>` from the work branch and check it out in a git worktree, so variant A keeps running from the main checkout (`docs/development.md`).
   b. Implement exactly that one change. One variable. No dependency additions. Comment the change in plain corporate English explaining the data flow it touches and the persona it serves.
   c. `npm test && npx tsc --noEmit` in `ripple-ui/` must pass, and `python -m pytest -q` in `backend/` if the backend changed. `dist/` is git-ignored; never commit it.
   d. Commit as `h<id>: <one-line change> (R$ARGUMENTS)`.
   e. Capture A and B with the same person and the same steps against a throwaway database (`docs/development.md`, "A/B screenshots of the connected app"). For a change that only affects the offline build, `docs/ui-review/tools/capture.mjs` also works.
4. Write `docs/ui-review/rounds/r$ARGUMENTS/README.md` with, per pair: hypothesis (exact form), branch name, the exact clicks to reach the change from a fresh load, the A and B screenshot paths, the size of the diff (`git diff --stat <work branch> ab/r$ARGUMENTS-h<id>`), and the one question to the judge.
5. Present the round to Aneesh: for each pair, the hypothesis, the screenshots, and how to run it (`git worktree add … ab/r$ARGUMENTS-h<id>`, or check the branch out and `cd ripple-ui && npm run dev`). Then ask for his picks with the AskUserQuestion tool, recommended option first; otherwise ask in plain text and wait.
6. Log every pick in `docs/ui-review/DECISIONS.md` (a dated section for the round: item, change, pick, commit). Mark the hypothesis tested in `backlog.md`.
7. For accepted picks: cherry-pick the accepted commits onto the work branch in order; re-run `npm test`, `npx tsc --noEmit`, `npm run build` (and the backend tests), and check that the stacked change equals the sum of the variants' changes. Commit the round README and screenshots on the work branch. Open a pull request into `main` only when Aneesh says so, with a body listing the accepted hypotheses and their reasons.
8. Close by stating what was confirmed, what was refuted, and which hypotheses are next. Remove temporary `.claude/launch.json` entries and worktrees; keep the `ab/…` branches.
