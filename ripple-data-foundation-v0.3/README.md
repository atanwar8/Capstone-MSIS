# Ripple Data Foundation — package v0.3 (PKG-0003, fourteen teams)

**Project:** Ripple — W.W. Grainger / IU Kelley MSIS Capstone (S546), Fall 2026
**Package:** PKG-0003 (parent PKG-0002, grandparent PKG-0001) · schema `ripple-logical-0.3` · snapshot 2027-03-05T18:00:00Z · 28 September 2026
**Approval state:** TEAM DECISION by the workstream owner. **Nothing here is sponsor-approved.** Every data value is synthetic: no Grainger team, person, system, process, date or metric appears, and "Ferrogrip" is a team-invented fictional brand.

## What changed in v0.3

The data now has **fourteen teams**, the fourteen the application has shown since 17 September. Four of the ten v0.2 teams are each split into two sibling teams that keep one shared manager: Search and Merchandising, Commerce Experience and Platform Engineering, Quality Assurance and Release Management, Security and Compliance. This is the backend golden rule D05 as amended on 28 September 2026 (`docs/backend-w4-w5/decisions.md` in the repository): the data source itself moves to fourteen teams, modeled the way the ten were. The capability map for all fourteen is `docs/foundation/05_team_capability_map.md` §9; every amendment is in `CHANGELOG.md` and `docs/foundation/00_phase_scope_and_decisions.md` §13.

Four amendments followed on 28–30 Sep 2026, each decided by the data owner and recorded in `CHANGELOG.md` (which wins over this file): **AM-31** the three Reliability windows end on Thursdays, Reliability's last working day (finding F1); **AM-32** the cutover sequence C-27 → C-26 → C-31/C-28 as three dependencies (decision E); **AM-33** neutral titles for the source citations that carried the sponsor's file names; **AM-34** the five test exits C-25.1–C-25.5 gate the cutover C-26. After AM-32 and AM-34 a late cutover plan or a late test exit reaches the launch forecast.

The ten-team package is kept unchanged in `../ripple-data-foundation-v0.2/` (PKG-0001 as CSVs, with its authoring script). The intermediate PKG-0002 (11 Sep 2026, the Ferrogrip naming and the removal of eight same-team handoffs) is archived here, since it never entered the repository before.

## Layout

```
data/baseline_project.json          THE source of truth: PKG-0003
data/archive/                       parents, unchanged: PKG-0001, PKG-0002
data/mappings/legacy_team_map.csv   the ten v0.2 team IDs → the fourteen teams
data/mappings/pkg0003_upgrade_report.json   every moved, re-owned, re-pointed and added row
data/csv/                           35 CSVs DERIVED from the JSON
data/database/                      SQLite DERIVED from the JSON (built locally, not committed)
schema/schema.sql                   DDL generated from the JSON: keys, foreign keys, checks, views
scripts/upgrade_pkg0001_to_pkg0002.py   recorded transform PKG-0001 → PKG-0002 (reproduces it byte for byte)
scripts/upgrade_pkg0002_to_pkg0003.py   recorded transform PKG-0002 → PKG-0003 (deterministic)
scripts/export_csvs.py, build_database.py, build_manifest.py
verification/verify_baseline.py     66 structural and rule checks
verification/verify_semantics.py    67 checks that every state is earned, incl. the 24 edge conditions
verification/prohibited_terms.sha256  hashed name list for the name scans (no names stored)
queries/                            starter questions and zero-row integrity checks
docs/foundation/                    the staged design documents 00–15
docs/handoff/                       reading guide, the launch as a story by record ID, validation report
CHANGELOG.md, MANIFEST.md, CLAUDE_CONTEXT.md
```

If a CSV or the database ever disagrees with the JSON, the JSON wins.

## Rebuild and verify (Python 3, standard library only)

```sh
cd ripple-data-foundation-v0.3
python3 scripts/upgrade_pkg0001_to_pkg0002.py   # optional: reproduces the archived PKG-0002
python3 scripts/upgrade_pkg0002_to_pkg0003.py   # writes data/baseline_project.json and data/mappings/
python3 scripts/export_csvs.py
python3 scripts/build_database.py               # schema/schema.sql and data/database/ripple_baseline.sqlite
python3 verification/verify_baseline.py         # expected: 66 PASS · 0 FAIL · 0 WARN · 3 INFO
python3 verification/verify_semantics.py        # expected: 67 PASS · 0 FAIL · 2 WARN · 1 INFO
python3 scripts/build_manifest.py               # MANIFEST.md
```

## The fourteen teams

| ID | Team | Manager (user) |
|---|---|---|
| TM-01 | Product & Category Management | USR-011 |
| TM-02 | Product Data (Master Data) | USR-012 |
| TM-03 | Content & Digital Assets | USR-021 (from 22 Feb; USR-013 before) |
| TM-04 | Pricing & Commercial Rules | USR-014 |
| TM-05 | Inventory & Availability | USR-015 |
| TM-06 | Search | USR-016 |
| TM-07 | Commerce Experience | USR-017 |
| TM-08 | Quality Assurance | USR-018 |
| TM-09 | Reliability & Operations | USR-019 |
| TM-10 | Security | USR-020 |
| TM-11 | Merchandising | USR-016 |
| TM-12 | Platform Engineering | USR-017 |
| TM-13 | Release Management | USR-018 |
| TM-14 | Compliance | USR-020 |

## How the application uses it

The backend in `../backend/` seeds its database from `data/baseline_project.json`, adding only the synthetic display names the application shows (for example "Rahul Menon" for the Search and Merchandising manager, who is also one of the two search engineers). Those names live in the backend's seed overlay, never in this package.

## Who to ask

Workstream owner: Aneesh. Open items are listed at the end of `CHANGELOG.md` and in `docs/handoff/HANDOFF_GUIDE.md` §6.
