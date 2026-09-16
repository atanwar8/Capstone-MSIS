Run A/B round $ARGUMENTS of the Ripple improvement review. Read `CLAUDE.md`, `docs/ui-review/DECISIONS.md` and `docs/ui-review/backlog.md` first. The judging rule is S4: each variant B is a branch Aneesh runs locally against `Aneesh-branch` (variant A); screenshots are for the record. `Aneesh-branch` is the base for every A/B branch; `main` is only the pull-request target and is never checked out or committed to.

For this round:

1. Pick the next 3–5 hypotheses from `backlog.md` that are untested, non-structural, and ≤ 1 hour each, in score order. Skip anything marked ASK ANEESH unless the log shows he approved it.
2. For each hypothesis `h<id>`:
   a. `git checkout Aneesh-branch && git checkout -b ab/r$ARGUMENTS-h<id>` (`Aneesh-branch` is local; there is nothing to pull).
   b. Implement exactly that one change in `ripple-ui/`. One variable. No dependency additions. Comment the change in plain corporate English explaining the data flow it touches and the persona it serves.
   c. `npm run build && npm test && npx tsc --noEmit` must pass. If the build hashes of `dist/` change, commit them with the change.
   d. Commit as `h<id>: <one-line change> (R$ARGUMENTS)`.
   e. Capture B: serve `dist/` and run `node ../docs/ui-review/tools/capture.mjs --out ../docs/ui-review/rounds/r$ARGUMENTS/h<id>/B --widths 1440,375 --personas <the persona the hypothesis is for> --views <the views the change touches>`. Capture A the same way from `Aneesh-branch` into `.../A` (once per round is enough if the views repeat).
3. Write `docs/ui-review/rounds/r$ARGUMENTS/README.md` with, per pair: hypothesis (exact form), branch name, the exact clicks to reach the change from a fresh load, the A and B screenshot paths, the size of the diff (`git diff --stat Aneesh-branch`), and the one question to the judge.
4. Commit the round README and screenshots to the `Aneesh-branch`-based branch `docs/round-r$ARGUMENTS` (not to the A/B branches) so the record is independent of the variants.
5. Present the round to Aneesh in the chat: for each pair, the hypothesis, `git checkout ab/r$ARGUMENTS-h<id> && cd ripple-ui && npm run dev`, and where to look. Then ask for his picks, one line of reason each. Use the AskUserQuestion tool if it is available; otherwise ask in plain text and wait.
6. Log every pick as a row in the A/B round log table in `docs/ui-review/DECISIONS.md` (round, id, branch, pick, reason, outcome, date). Mark the hypothesis tested in `backlog.md`.
7. For confirmed picks: `git checkout ui-improvements` (create from `Aneesh-branch` if absent) and cherry-pick the accepted commit. Re-run build, test, tsc. Do not open a pull request unless Aneesh says so; when he does, `gh pr create --base main --head ui-improvements` with a body listing the accepted hypotheses and their reasons.
8. Close by stating what was confirmed, what was refuted, and which hypotheses are next.
