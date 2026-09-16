# Ripple UI review — Claude Code handoff

This folder carries the 15 Sep 2026 UI review and everything needed to continue the improvement rounds in Claude Code. Assembled 16 Sep 2026 from the Cowork session that produced the review.

## What is here

| Path | What it is |
|---|---|
| `../../CLAUDE.md` (repo root) | Standing instructions every Claude Code session reads automatically: ground rules, frozen and touchable lists, commands, conventions. |
| `../../.claude/commands/ui-improve.md` | The `/ui-improve` slash command — runs the improvement review and writes the backlog. |
| `../../.claude/commands/ab-round.md` | The `/ab-round <n>` slash command — builds 3–5 variant branches, captures A/B evidence, asks for picks, logs them. |
| `21_ui_design_language_review_15Sep2026.md` | The full review (revision 2): findings R-01…R-29, spec reconciliation, token inventory, keep-list. |
| `IMPROVEMENT_REVIEW_PROMPT.md` | The prompt the slash commands follow. |
| `DECISIONS.md` | Decision log: D1–D4 (direction), S1–S4 (scope), the Figma-file note, and the A/B round log table. |
| `tools/capture.mjs`, `tools/README.md` | Playwright capture tool for screenshots, overflow, hit targets and axe results. Smoke-tested 16 Sep. |
| `baseline/` | 84 screenshots of commit `0020857` at 375/768/1024/1440 under P1/P2/P3, plus the measurement JSON. Regenerable; git-ignore it. |
| `rounds/` | Empty; each `/ab-round` writes `rounds/r<n>/`. |

The persona documents the prompt relies on are already in the repo at `ripple-data-foundation-v0.2/docs/foundation/02_role_based_proto_personas.md` and `03_decision_rights_and_information_flows.md` (v0.1, 9 Sep) — identical to the copies in the Claude project.

## Setup — do once

1. **Get a clean clone.** The existing `~/Documents/GitHub/Capstone-MSIS` folder has a `.git` but nothing checked out. Simplest: in GitHub Desktop, remove that repository (keep or delete the folder), then clone `atanwar8/Capstone-MSIS` again. Or in Terminal:
   ```sh
   cd ~/Documents/GitHub && mv Capstone-MSIS Capstone-MSIS.broken
   git clone https://github.com/atanwar8/Capstone-MSIS.git && cd Capstone-MSIS
   ```
2. **Unzip the bundle into the repo root** so that `CLAUDE.md`, `.claude/` and `docs/` sit next to `ripple-ui/` and `ripple-data-foundation-v0.2/`. Nothing in the bundle overwrites an existing file.
3. **Ignore the regenerable screenshots.** Append to `.gitignore`:
   ```
   docs/ui-review/baseline/
   ```
4. **Install the app and the capture tool.**
   ```sh
   cd ripple-ui
   npm ci
   npm i -D playwright axe-core
   npx playwright install chromium
   npm run build && npm test && npx tsc --noEmit     # all three must pass before any round
   ```
5. **Optional — connect Figma.** Figma's own dialog (seen 15 Sep) offers `claude plugin install figma@claude-plugins-official`, or manually `claude mcp add --transport http figma https://mcp.figma.com/mcp`. Sign-in happens on first use. With it, Claude Code reads the Linear Design System file's structure and styles directly. Remember: pattern reference only (DECISIONS.md).
6. **Commit the handoff** on a branch and open a PR so Aryan sees the review and the ground rules land in the repo:
   ```sh
   git checkout -b docs/ui-review-handoff
   git add CLAUDE.md .claude docs .gitignore
   git commit -m "docs: UI review 15 Sep, decisions, A/B tooling and Claude Code instructions"
   gh pr create --base main --title "UI review handoff" --body "Review, decision log, capture tool, Claude Code commands."
   ```

## Running the improvement rounds

1. From the repo root: `claude`. It reads `CLAUDE.md` on start.
2. First message: `/ui-improve`. It checks the build, walks the three persona journeys, applies the lenses, writes `docs/ui-review/backlog.md`, and proposes round 1. It will stop and ask before implementing anything.
3. Answer its questions (approve or park any `ASK ANEESH` structural items), then: `/ab-round 1`.
4. It creates branches `ab/r1-h<id>`, one per hypothesis, and writes `docs/ui-review/rounds/r1/README.md` with the exact clicks to reach each change. Judge each pair live:
   ```sh
   cd ripple-ui
   git checkout main && npm run dev            # variant A in one tab
   git checkout ab/r1-h03 && npm run dev       # variant B — same URL, refresh
   ```
   (Vite hot-reloads on branch switch; if state looks stale, use "Reset demo changes" in the persona menu — the app keeps its data in localStorage under `ripple.react.v4`.)
5. Tell Claude Code your picks in one line each, e.g. `r1: h03 B — the reason is visible without opening the sheet; h05 A — the chip fights the dot; h07 B.` It logs them in `DECISIONS.md`, marks the backlog, cherry-picks confirmed changes onto `ui-improvements`, and proposes round 2.
6. When a set of rounds is done: `gh pr create --base main --head ui-improvements` — Claude Code drafts the body from the decision log. Aryan reviews; nothing merges without him.

## The defect list is separate from the improvement rounds

Findings R-01…R-29 in the review have agreed fixes and are *not* improvement candidates. If you want them fixed in Claude Code, ask for a `fix/review-r01-r29` branch explicitly; the eight Majors (R-01 … R-09 minus R-04, which needs the data-package decision D2) are each under an hour except R-09.

## What did not travel

The Cowork session's memory and the Claude project knowledge (77 documents) are not visible to Claude Code. If a round needs a foundation document beyond the two persona files, copy it into `docs/` first. Sponsor names must never appear in this repo.
