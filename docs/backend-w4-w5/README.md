# W4/W5 requirements and backend preparation

Review date: 28 September 2026. **Stage 1 complete. D01–D12 approved by Aneesh on 28 September 2026 as the golden rules (D05 amended: the data source moves to fourteen teams). Stage 2 (the backend in `backend/`) built and tested; Stage 3 (connecting the frontend) in progress on this branch.**

This review uses the four W4/W5 documents and the supplied ERD v2 image as evidence. It does not treat a question, a student's proposal, a meeting action item, or an older build brief as a new instruction from the user. Sponsor guidance is distinguished from implementation choices throughout.

The user requested three stages: understand and review the requirements; build a clean database and backend after approving the small details; connect that backend to the existing frontend without changing its design. Stage 1 changed no application file; Stage 2 added the backend in `backend/` without changing the frontend or the data packages.

## Read in this order

1. [Requirements and source evidence](requirements.md): the questions, answers, implications, and unresolved details.
2. [Golden rules](decisions.md): D01–D12, approved on 28 September 2026 (team approval, not sponsor sign-off), with the details still awaiting approval and the findings for the data workstream at the end.
3. [Data migration and implementation plan](implementation-plan.md): ERD coverage, current-data discrepancies, and the proposed build order.
4. [Reproducible fixture inventory](inventory.json) and [audit script](audit_inventory.py): counts, source hashes, targeted reference checks, and migration exceptions.
5. [Backend](../../backend/README.md) and its [data dictionary](data-dictionary.md), generated from the model.
6. [Charter and RAID change note](charter-raid-change-note.md): the wording for finding F2, applied on 30 Sep 2026 outside Git.
7. [Verification](verification.md): the check results of 28 Sep, Stages 1–3.

The [source manifest](source-manifest.json) identifies the exact four documents and ERD image reviewed, without copying their contents into Git.

## Where this work went

This folder was written on `codex/w4-w5-data-foundation`, branched from `main` at `ffea96e` (the merge of PR #8), in a separate worktree. That branch reached `main` through PR #10 on 30 Sep 2026 (with PR #11), and the open items closed on 30 Sep followed in PR #12. The decisions since 28 Sep are appended to [decisions.md](decisions.md); the current state of the whole repository is in [`../handoff.md`](../handoff.md).

## Verification

See [verification.md](verification.md) for actual command results and their limitations. Existing frontend tests and the old fixture validator are baseline checks, not evidence that the new W5 rules are implemented.

## Approval boundary

[D01–D12](decisions.md) were approved on 28 September 2026 and are the golden rules; the decision record at the end of that file carries the D05 amendment. Any small transcript detail these rules do not cover is still asked for before it enters the code, and recorded there when answered. The slices are implemented in order on this branch, tested and reviewed before any later merge to main.
