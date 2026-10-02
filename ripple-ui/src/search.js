/*
 * Finding a deliverable by its name, its team or its code (29 Sep 2026;
 * Aneesh, while testing the connected app: "make the search box also match
 * codes").
 *
 * Every deliverable carries a short planning code, the `label` field of the
 * bundle and of the server's workspace (the package's planning_label):
 * C-01 … C-34 on the launch, children such as C-25.1, lettered pairs such as
 * C-33a, and B-01 … B-10 on the Search refresh. People say and type codes
 * loosely ("C-5", "c16", "C 25"), so a code query is compared on a normalised
 * key: lower case, without spaces, hyphens or underscores, and without the
 * leading zeros of the number ("C-05", "c-5" and "c5" are all "c5").
 *
 * A code query finds that code and its parts (C-25 finds C-25.1 … C-25.5;
 * C-33 finds C-33a and C-33b), never a different number (C-1 does not find
 * C-10). Any other query is the free-text search the Deliverables list always
 * had, over the name and the owning team, now with the code included.
 *
 * Pure functions with no imports, so the Deliverables search and the ⌘K
 * palette share one rule and tests/search.test.mjs can check it in Node.
 */

/** The comparison key of a code: "C-05" → "c5", "C-25.1" → "c25.1". */
export const codeKey = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[\s_-]+/g, "")
    .replace(/^([a-z]+)0+(?=\d)/, "$1");

/** A query that reads as a code: one to three letters, then a digit. */
export const isCodeQuery = (q) => /^[a-z]{1,3}[\s_-]*\d/i.test(String(q || "").trim());

/** Does this code answer the query? The code itself or one of its parts. */
export function matchesCode(label, query) {
  const k = codeKey(label),
    q = codeKey(String(query || "").trim());
  if (!q || !k.startsWith(q)) return false;
  const next = k.charAt(q.length);
  return next === "" || !/\d/.test(next);
}

/**
 * The Deliverables search. A code query is judged on codes by the rule above
 * (and may still match words of a name or team), so "C-1" cannot slip into
 * "C-10" through plain text; any other query is free text over the code, the
 * name and the owning team ("16" still finds C-16).
 * @param {any} c a deliverable (bundle commitment or workspace row)
 * @param {any} query what the reader typed
 * @param {any} [teamName] the owning team's display name
 */
export function matchesDeliverable(c, query, teamName = "") {
  const q = String(query || "").trim();
  if (!q) return true;
  const words = `${c.name || ""} ${teamName || ""}`.toLowerCase(),
    lq = q.toLowerCase();
  if (isCodeQuery(q)) return matchesCode(c.label, q) || words.includes(lq);
  return `${String(c.label || "").toLowerCase()} ${words}`.includes(lq);
}
