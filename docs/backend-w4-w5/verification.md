# Baseline verification — 28 September 2026

Checked in the new worktree based on `ffea96e`, before application changes. This branch adds review documentation and a read-only inventory script only.

| Check | Actual result | Limit |
|---|---|---|
| `cd ripple-ui && npm test` | PASS: 17 logic checks + 23 allocation checks + 31 rights checks = 71 | Existing behavior only; not W5 calendar/backend coverage |
| `cd ripple-ui && npm ci --ignore-scripts --no-audit --no-fund` | Installed 168 locked packages after a sandbox DNS failure was retried with network permission | No package manifest or lockfile change; lifecycle scripts disabled |
| `cd ripple-ui && npm run build` | PASS; Vite 8.3.0, 2,596 modules, production bundle generated | Existing large-chunk warning: JS about 1.32 MB / 337 KB gzip; not addressed by a documentation change |
| `cd ripple-ui && ./node_modules/.bin/tsc --noEmit` | PASS, no diagnostics | Existing compiler settings retained |
| `python3 ripple-data-foundation-v0.2/tests/validate_baseline.py` | 2,978 rows checked; 110 rule IDs implemented; **0 failures, 10 warnings** | Old fixture model, several explicitly unimplemented/human-review rules; not ERD v2/W5 compliance |
| `python3 docs/backend-w4-w5/audit_inventory.py` | Recorded deterministic counts/hashes; no duplicate IDs or unresolved references in the checked subset | See `inventory.json` for exact scope and migration discrepancies |

Existing fixture-validator warnings: nine commitments satisfy no readiness requirement (C-01, C-02, C-25.1 through C-25.5, C-26, C-28), and MS-G5 is not a phase-closing gate. These were reported, not silently repaired.

No browser interaction or visual regression suite was run against the application in this stage because no application file changed. GitHub Desktop was used to verify the correct repository, worktree and branch. Runtime localStorage was not inspected or migrated. No API/database exists from this stage, so no claim is made about backend persistence, authorization enforcement, database performance or new calculation correctness.

The current frontend/data files and package lock are unchanged. No push, merge, deployment or external message was performed.
