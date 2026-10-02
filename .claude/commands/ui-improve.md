Run the Ripple frontend improvement review. Follow `docs/ui-review/IMPROVEMENT_REVIEW_PROMPT.md` exactly; it is the contract. Before doing anything else, read `AGENTS.md`, `docs/ui-review/DECISIONS.md`, and the review at `docs/ui-review/21_ui_design_language_review_15Sep2026.md` (findings R-01…R-29 are defects with agreed fixes — never list them as improvements).

Steps for this run:

1. Confirm the build is healthy: `cd backend && python -m pytest -q`, then `cd ripple-ui && npm ci && npm run build && npm test && npx tsc --noEmit`. Stop and report if anything fails.
2. Run the connected app (`python -m app.cli reset` and `uvicorn app.main:app --port 8000` in `backend/`, `npm run dev` in `ripple-ui/`) and walk the three persona journeys in a browser (Playwright is available; `docs/development.md` shows how to script a persona and read the resulting PNGs). Count clicks, scrolls and sheet-opens per step. Personas are switched by setting `personaId` in the `ripple.api.v1` localStorage entry to a user ID (`USR-001` Maya = P1, `USR-011` Priya or `USR-016` Rahul = P2, `USR-002` Daniel = P3; `/api/personas` lists all). In the offline build (`VITE_RIPPLE_API=off`) the key is `ripple.react.v4` with `maya`, `category` and `daniel`.
3. Apply the craft lenses view by view. Write every hypothesis in the required form and score it with the yes/no criteria. Discard anything that touches the frozen list (colour palette, dark theme). Park anything structural with `ASK ANEESH`.
4. Write `docs/ui-review/backlog.md`: journey maps, then the scored backlog sorted by score, each row with id (`h<n>`, continuing after the highest id in `DECISIONS.md`), persona, view, file:line, A → B, evidence, score, tag, cost.
5. Propose the next round: the top 3–5 hypotheses that are non-structural and ≤ 1 hour each. Do not implement them yet. End by asking Aneesh whether to proceed with `/ab-round <n>` and whether any `ASK ANEESH` item is approved for a later round.

Extra focus: $ARGUMENTS
