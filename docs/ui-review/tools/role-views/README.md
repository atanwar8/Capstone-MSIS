# Capture tools for the role views (1 Oct 2026)

Playwright scripts used for the scope check of Aryan's role views and meant for the A/B rounds in `docs/role-views/PLAN.md`. Run them from `ripple-ui/` (Playwright is in its `node_modules`), against a dev server of the branch under review; the "connected" ones need the API behind that server's `/api` forwarder.

| Script | What it does | Usage |
|---|---|---|
| `shots.mjs` | Signs in as each role through the sign-in page and captures every screen of the views at 1440×900 and 390×844; reports page errors and horizontal overflow. | `node shots.mjs <out-dir> [base-url]` (default base `http://127.0.0.1:5188/`) |
| `annotate.mjs` + `annotate-spec.json` | Signs in, performs the steps in the spec, draws numbered amber boxes with a label around the selectors named in the spec, and saves the picture: the "highlighted screenshot" Aneesh judges from. Edit the spec per round (one entry per screen: `role`, `dept`, `pw`, `setup` steps, `marks`, optional `clip`, `full`, `height`). | `node annotate.mjs <out-dir> <spec.json> [base-url]` |
| `live-test.mjs` | Connected-mode check: makes real saves as each role against a throwaway database and prints the service's answers (refused stage move, overlapping period, flagged period, person added, decision approved). Reset the database first (`RIPPLE_DATABASE_URL=sqlite:///<path> python -m app.cli reset`). | `node live-test.mjs <out-dir>` |

The sign-in is done as a person does it (role card, department, the password field, Sign in), never by writing storage. The pictures of the branch before round 8 are in `docs/ui-review/rounds/r8/before/`.
