# Round 12 — leadership (in place) and the sign-in page

**State:** built 2 Oct 2026 on Aneesh's delegation of that day (the recommended option taken at each pick; `docs/ui-review/DECISIONS.md`). Plan: `docs/role-views/PLAN.md` (round 12). Branch: `codex/role-views-polish`. **All data is synthetic.**

## What was built

| Id | Persona | Change | Pick | Commit |
|---|---|---|---|---|
| h68 | P3 | "What changed since Feb 26 (50)" under the two answers opens the check-in summary sheet the Overview opens (P11; 02 §5.4) | accept (delegated) | `95fdc3c` |
| h69 | P3 | A request under Decisions reads as the Inbox's decision row (a resource plan as the forecast total, its teams and the program manager's note; a support request against the approved budget, h47), and leadership's optional note (Q10) goes with Approve or Decline | accept (delegated) | `6cf4581` |
| h70 | P3 | The Budget card uses the Overview's words: "under by" / "over by" and "At budget" (D03) | accept (delegated) | `f3c5e84` |
| h71 | P3 | Delivery pace is the Overview's chart: one component (`App.tsx` `DeliveryPaceChart`) draws it on both pages; the Overview's own chart is pixel-identical before and after | accept (delegated) | `4b620f2` |
| h72 | all | The sign-in page without Aryan's moving column of the launch's signals (RV9: judged with and without) | **keep A** (delegated; variant B on `ab/r12-h72`, `41301dc`, not merged) | — |
| h73 | all | The sign-in's account rows and "Signing in as" use the workspace's Person with the roles held, as the "Preview as" menu does ("Program Manager · signs 3 gates") | accept (delegated) | `c3b40f9` |

**Why A for h72.** Aneesh asked from the start to build on what Aryan made and replace nothing major (RV1). The moving column is a major part of Aryan's sign-in page, and it shows the launch's own computed signals rather than decoration. Variant B (the form alone, centred, with the launch and its snapshot) is kept on its branch with its pair, so the choice can be reversed with one cherry-pick.

## Method

- Connected app: the branch before the round (A, `dcfe2b9`) on :5188 and each variant (B, `ab/r12-h<id>`) on :5176, both against a fresh throwaway API on :8010 holding one pending resource-plan request made by the program manager (`POST /projects/{id}/budget-requests`), so both sides show the same decision row. Leadership signed in through the sign-in page; the sign-in pictures are the page before signing in.
- An approval with a note was tried before capture: the service kept the note on the decision ("Approved: …") and the approved budget then equalled the forecast ("At budget"). The database was reset before the pairs.
- Scripts: `pairs-r12.mjs`, `combine-r12-pairs.py` in `docs/ui-review/tools/role-views/`.
- Every commit passed `npx tsc --noEmit`, `npm test` (97 checks), `npm run build` and the backend's `pytest` (106).

## Notes from the build

- **h68** places the link under the answers, left-aligned in the workspace's `.text-action`, with the Overview's words, date and count.
- **h69** shows the note field only connected, as the Inbox does (offline decisions keep no note).
- **h71** keeps the leadership card's frame and height; the subtitle and legend are the Overview's. The copy's recharts imports and legend rules are gone.
- **Open, not from this round:** a pending resource-plan request adds its whole forecast total to "pending" on the Budget card ("· $457,220 pending") and in the Decisions tile, as the Overview's "Pending decision" line also does; a plan request is the total, not an addition. For a later round, with the Overview's card.
- During the round, GitHub Desktop switched the branch's review worktree to `ab/r9-h58` and stashed two untracked review files there (`!!GitHub_Desktop<codex/role-views-polish>`); the round was finished in a fresh worktree of the branch, and that worktree and its stash were left as they were.
