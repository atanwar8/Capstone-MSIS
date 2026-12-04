# Screenshot capture tool

`capture.mjs` produces the same kind of evidence the 15 Sep review used: PNGs per view, per persona, per width, plus console errors, page-level horizontal overflow, interactive elements smaller than 24×24 px, and (optionally) axe-core WCAG violations. It is the "for the record" half of every A/B round; the judging itself is the live branch.

## One-time setup (inside `ripple-ui/`)

```sh
npm i -D playwright axe-core
npx playwright install chromium
```

Playwright's Chromium download is about 150 MB. `axe-core` is only needed with `--axe on`.

## Serving the build

The app must be served over HTTP (Vite requirement). Either:

```sh
npm run build && npm run preview        # serves dist/ on http://127.0.0.1:5174
# or
npm run build && python3 -m http.server 5174 -d dist
```

## Capturing

```sh
# variant A (main) — the views a hypothesis touches, at the widths that matter
node ../docs/ui-review/tools/capture.mjs --out ../docs/ui-review/rounds/r1/A --widths 1440,375 --personas P1 --views overview,deliverables

# variant B — same call from the ab/ branch, different --out
node ../docs/ui-review/tools/capture.mjs --out ../docs/ui-review/rounds/r1/h03/B --widths 1440,375 --personas P1 --views overview,deliverables

# the full baseline sweep the review used (84 shots, ~3 minutes)
node ../docs/ui-review/tools/capture.mjs --out ../docs/ui-review/baseline --widths 375,768,1024,1440 --personas P1,P2,P3 --views all --axe on
```

Views: `overview workload deliverables timeline dependencies activity builder capacity inbox team-sheet deliverable-sheet whatif-sheet cmdk`. Personas: `P1` Maya Thompson (Program Manager), `P2` Priya Nair (Product Category manager — editable deliverables C-01…C-03), `P3` Daniel Brooks (Leadership).

## Reading the results

- `_results.json` in the output folder holds console errors, overflow per view, small targets per view and axe violations per view.
- File names are `NNN-<persona>-<width>-<view>[-orgchart|-bottom].png`.
- A pair is comparable only when persona, width and view match. Claude Code can read PNGs directly with its Read tool.

## Baseline

`docs/ui-review/baseline/` contains the 84 screenshots and `_axe_targets_overflow_results.json` from the 15 Sep review of commit `0020857`. It is regenerable with the full sweep above, so add it to `.gitignore`; commit only round folders.

## Role views (1 Oct 2026)

`role-views/`: the scripts used for the scope check of Aryan's role views and for their A/B rounds (sign in through the page, capture every screen, draw numbered boxes around the regions a proposal changes, exercise the connected saves). See `role-views/README.md` and `docs/role-views/PLAN.md`.

## Rehearsing the final demo (`rehearse-w13.mjs`, 1 Dec 2026)

Runs the story in [`../../demo/ripple-demo.md`](../../demo/ripple-demo.md) (the W13 review's one persona at a time) against a **local** build on a freshly reset database (`python -m app.cli reset-demo`): Grace Kim's timeline, dependencies, people and the waiting PTO request she approves; Maya Thompson's late launch, why, the What-if and the Assistant's request; Grace approves the cover; the launch is back on Jan 8. Each persona signs in from its own browser profile, as on separate computers, so every request has to travel through the service. Prints PASS/FAIL per check (20), saves a screenshot per step and resets the local database at the end. Never against the live site.

```sh
cd ripple-ui
node ../docs/ui-review/tools/rehearse-w13.mjs --base http://127.0.0.1:5174 --out /tmp/w13
```

## Rehearsing the move and the employee's PTO (`rehearse-ripple.mjs`, 20 Nov 2026)

Runs the "More scenarios" of [`../../demo/ripple-demo.md`](../../demo/ripple-demo.md) against a **local** build on a freshly reset database (`python -m app.cli reset-demo`): Part 1 moves Will Hastings from the Search refresh to the launch and back with cover, Part 2 is Lena Fischer's PTO during the launch (and checks her Dependencies page is the shared report, and switching team manager, then role, from the account menu). Prints PASS/FAIL per check (29), saves a screenshot per step and resets the local database at the end. Never against the live site.

```sh
cd ripple-ui
node ../docs/ui-review/tools/rehearse-ripple.mjs --base http://127.0.0.1:5174 --out /tmp/ripple
```

## Rehearsing the someone-away demo (`rehearse-away.mjs`, 19 Nov 2026)

Runs every step of [`../../demo/someone-away-demo.md`](../../demo/someone-away-demo.md) against a **local** build on a freshly reset database (`python -m app.cli reset-demo`), prints PASS/FAIL per check (17), saves a screenshot per step and resets the local database at the end. Never against the live site.

```sh
cd ripple-ui
node ../docs/ui-review/tools/rehearse-away.mjs --base http://127.0.0.1:5174 --out /tmp/away
```

## Rehearsing the PHP patch demo (`rehearse-demo.mjs`, round 13; retired)

Runs every step of [`../../demo/php-patch-demo.md`](../../demo/php-patch-demo.md) against a **local** build on a freshly reset database, prints PASS/FAIL per check, and saves a screenshot per step. Never point it at the live site: it changes the data.

```sh
cd backend && python -m app.cli reset            # then restart the API
cd ../ripple-ui
node ../docs/ui-review/tools/rehearse-demo.mjs --base http://127.0.0.1:5174 --out /tmp/demo
# add --chrome <path to a Chromium> if Playwright's own browser is not downloaded
```
