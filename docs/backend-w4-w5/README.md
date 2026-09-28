# W4/W5 requirements and backend preparation

Review date: 28 September 2026. **Stage 1 complete; business-rule approval pending.**

This review uses the four W4/W5 documents and the supplied ERD v2 image as evidence. It does not treat a question, a student's proposal, a meeting action item, or an older build brief as a new instruction from the user. Sponsor guidance is distinguished from implementation choices throughout.

The user requested three stages: understand and review the requirements; build a clean database and backend after approving the small details; connect that backend to the existing frontend without changing its design. No database schema, seed migration, application logic, or UI has been changed in this review.

## Read in this order

1. [Requirements and source evidence](requirements.md): the questions, answers, implications, and unresolved details.
2. [Decisions for approval](decisions.md): twelve concrete proposals, all pending. Reply with the IDs to approve or change; approving the recommendations does not imply sponsor sign-off.
3. [Data migration and implementation plan](implementation-plan.md): ERD coverage, current-data discrepancies, and the proposed build order.
4. [Reproducible fixture inventory](inventory.json) and [audit script](audit_inventory.py): counts, source hashes, targeted reference checks, and migration exceptions.

The [source manifest](source-manifest.json) identifies the exact four documents and ERD image reviewed, without copying their contents into Git.

## Working copy

- Repository: `atanwar8/Capstone-MSIS`.
- Branch: `codex/w4-w5-data-foundation`.
- Base: fetched `origin/main`, commit `ffea96e` (merge of PR #8).
- Worktree directory: `Capstone-MSIS-w4-w5`, opened in GitHub Desktop.
- The original main checkout and its files were not changed. Nothing has been pushed or merged.
- The earlier Downloads `ripple-ui` folder is not the Git repository and was not used as the application source.

The review preserves the current dark theme, Inter typography, Lucide icons, shadcn components, navigation, organization chart, and existing interaction patterns. Later integration should replace data access behind those surfaces, with functional additions only where approved requirements need them.

## Verification

See [verification.md](verification.md) for actual command results and their limitations. Existing frontend tests and the old fixture validator are baseline checks, not evidence that the new W5 rules are implemented.

## Approval boundary

The next step is approval of [D01–D12](decisions.md). The user explicitly requested approval before small transcript details enter the code or backend design. The proposed mappings and rules here are review material, not finalized schema or silently accepted assumptions. Once approved, record the response and implement the slices in order on this branch. Test and review the branch before any later merge to main.
