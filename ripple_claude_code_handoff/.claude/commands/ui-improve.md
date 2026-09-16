Run the Ripple frontend improvement review. Follow `docs/ui-review/IMPROVEMENT_REVIEW_PROMPT.md` exactly; it is the contract. Before doing anything else, read `CLAUDE.md`, `docs/ui-review/DECISIONS.md`, and the review at `docs/ui-review/21_ui_design_language_review_15Sep2026.md` (findings R-01…R-29 are defects with agreed fixes — never list them as improvements).

Steps for this run:

1. Confirm the build is healthy: `cd ripple-ui && npm ci && npm run build && npm test && npx tsc --noEmit`. Stop and report if anything fails.
2. Serve `dist/` (`npm run preview` or `python3 -m http.server 5174 -d dist`) and walk the three persona journeys in a browser (Playwright is available via `docs/ui-review/tools/capture.mjs`; use it to reach each view, and read the resulting PNGs). Count clicks, scrolls and sheet-opens per step. Personas are switched by editing `personaId` in the `ripple.react.v4` localStorage entry (`maya` = P1, `category` = P2 Product Category manager, `daniel` = P3).
3. Apply the craft lenses view by view. Write every hypothesis in the required form and score it with the yes/no criteria. Discard anything that touches the frozen list (colour palette, dark theme). Park anything structural with `ASK ANEESH`.
4. Write `docs/ui-review/backlog.md`: journey maps, then the scored backlog sorted by score, each row with id (`h01`, `h02`, …), persona, view, file:line, A → B, evidence, score, tag, cost.
5. Propose round 1: the top 3–5 hypotheses that are non-structural and ≤ 1 hour each. Do not implement them yet. End by asking Aneesh whether to proceed with `/ab-round 1` and whether any `ASK ANEESH` item is approved for a later round.

Extra focus: $ARGUMENTS
