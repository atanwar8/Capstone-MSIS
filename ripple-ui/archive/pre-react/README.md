# Pre-React leftovers (archived 30 Sep 2026)

These files sat at the root of `ripple-ui/` from the first commit (14 Sep 2026)
and are not used by the React app, its tests or its build:

| File | What it was |
|---|---|
| `app.js`, `styles.css` | The pre-React single-page script and stylesheet (see also `../graphite-v3/`). |
| `ripple.data.js`, `ripple.assignments.js`, `ripple.provenance.js`, `ripple_people.js` | Data exported as `window.*` globals for the pre-React page. |
| `orgchart.reference.html` | A stand-alone org-chart reference page that read `ripple.data.js`. |
| `ripple.logic.js`, `impact.js`, `favicon.svg` | Byte-identical copies of the files in `../../public/`, which are the ones `index.html` and `tests/logic.test.cjs` load. |

Checked before moving: nothing outside `archive/` imported or loaded them
(`git grep`), and the type check, `npm test` and `npm run build` pass without
them. They are kept, not deleted, so the history of the prototype stays
readable.
