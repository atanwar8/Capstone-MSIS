# Ripple UI review — decisions, rounds and records

This folder holds the 15 Sep 2026 design-language review of the build, every
UI decision since, and the record of each improvement round. It was first
assembled on 16 Sep 2026 as the handoff from the Cowork session that produced
the review; the one-time setup it described then (a clean clone, unzipping the
bundle, installing the capture tool) is done.

## What is here

| Path | What it is |
|---|---|
| `../../AGENTS.md` (repo root) | The rules every contributor and agent follows: ground rules, frozen and touchable lists, commands, conventions. `CLAUDE.md` imports it. |
| `../../.claude/commands/ui-improve.md`, `ab-round.md` | The `/ui-improve` and `/ab-round <n>` slash commands. |
| `DECISIONS.md` | **The decision log**: D1–D4 (direction), S1–S4 (scope), the Figma note, the A/B round log (rounds 1–5), and dated sections for everything since, including rounds 6 and 7. Authoritative. |
| `21_ui_design_language_review_15Sep2026.md` | The full review (revision 2): findings R-01…R-29, spec reconciliation, token inventory, keep-list. |
| `22_wireframe_proposals_evaluation_17Sep2026.md` | Evaluation of the 20 proposals of the 16 Sep wireframe deck (P1–P20). |
| `23_pkg0002_readiness_and_build_plan_17Sep2026.md` | PKG-0002 readiness and the wireframe build plan of 17 Sep (history). |
| `IMPROVEMENT_REVIEW_PROMPT.md` | The prompt the slash commands follow. |
| `backlog.md` | The scored hypothesis backlog of 16 Sep. |
| `rounds/r1` … `r7` | One README per A/B round: hypotheses, branches, screenshots, picks. Rounds 1–5 were judged on 16–17 Sep; rounds 6–7 on 29–30 Sep against the connected app. |
| `build/s1` … `s7-backend` | Screenshots and notes per slice of the wireframe build; `s6/PLAN.md` is the slice-6 correction plan. |
| `lab/r0` … `r5` | Design lab rounds (the `?lab` page, `ripple-ui/src/DesignLab.tsx`). |
| `deck-status/` | The wireframe deck screen by screen against the build (19 Sep). |
| `baseline/` | Reference screenshots of commit `0020857` at 375/768/1024/1440 under P1/P2/P3, plus the measurement JSON. Kept tracked; regenerable with the capture tool. |
| `tools/capture.mjs`, `tools/README.md` | Playwright capture tool for the offline build: screenshots, overflow, hit targets and axe results. |

The persona documents every hypothesis is written for are
`ripple-data-foundation-v0.3/docs/foundation/02_role_based_proto_personas.md`
and `03_decision_rights_and_information_flows.md`.

## How a round runs now

1. `/ui-improve` (or a review Aneesh asks for) proposes hypotheses; nothing is
   built until he says which.
2. `/ab-round <n>` builds each hypothesis as `ab/r<n>-h<id>` from the current
   work branch, captures the same person and steps on both variants of the
   connected app, and writes `rounds/r<n>/README.md`. The method, including the
   git worktree and the throwaway database, is in `docs/development.md`,
   section 6.
3. Aneesh judges each pair from the screenshots or by running the branch, and
   picks. Every pick is logged in `DECISIONS.md`; accepted commits are
   cherry-picked onto the work branch, which reaches `main` through a pull
   request he reviews and merges.

Rounds 1–5 used the earlier flow (variant A was `Aneesh-branch`; accepted
changes were collected on `ui-improvements` and merged by PR #4 and #5);
`docs/handoff.md` has the branch map.

## The defect list is separate from the improvement rounds

Findings R-01…R-29 in the review have agreed fixes and are *not* improvement candidates. If you want them fixed, ask for a `fix/review-r01-r29` branch explicitly; the eight Majors (R-01 … R-09 minus R-04, which needs the data-package decision D2) are each under an hour except R-09. This handoff did not re-audit which of them are fixed; check the review, the build slices and `DECISIONS.md` before starting.

## What did not travel

The Cowork session's memory and the Claude project knowledge (77 documents) are not in this repository. If a round needs a foundation document beyond the persona files, copy it into `docs/` first. Sponsor names must never appear in this repo.
