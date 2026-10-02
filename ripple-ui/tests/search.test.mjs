// Deliverable search by name, team or code (src/search.js, 29 Sep 2026).
// Run with `node tests/search.test.mjs` (part of `npm test`).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { codeKey, isCodeQuery, matchesCode, matchesDeliverable } from "../src/search.js";

const here = dirname(fileURLToPath(import.meta.url));
const bundle = JSON.parse(readFileSync(join(here, "../src/data/ripple.bundle.json"), "utf8"));
let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};
const find = (q) => bundle.commitments.filter((c) => matchesDeliverable(c, q)).map((c) => c.label);

// 1. Codes are compared on one key, however they are typed.
ok(codeKey("C-05") === "c5" && codeKey("c-5") === "c5" && codeKey("c 05") === "c5", "C-05, c-5 and c 05 share the key c5");
ok(codeKey("C-10") === "c10" && codeKey("C-25.1") === "c25.1" && codeKey("C-33a") === "c33a", "inner zeros, parts and letters are kept");
ok(isCodeQuery("C-16") && isCodeQuery("c16") && isCodeQuery("b 3") && !isCodeQuery("facets") && !isCodeQuery("16"), "a code query is letters then a digit");

// 2. A code query finds that code and its parts, never another number.
ok(JSON.stringify(find("C-5")) === JSON.stringify(["C-05"]), "C-5 finds C-05 only");
ok(JSON.stringify(find("c16")) === JSON.stringify(["C-16"]), "c16 finds C-16");
ok(JSON.stringify(find("C-1")) === JSON.stringify(["C-01"]), "C-1 finds C-01, not C-10 … C-19");
ok(JSON.stringify(find("C-25")) === JSON.stringify(["C-25", "C-25.1", "C-25.2", "C-25.3", "C-25.4", "C-25.5"]), "C-25 finds its five parts");
ok(JSON.stringify(find("C-25.3")) === JSON.stringify(["C-25.3"]), "a part finds itself");
ok(JSON.stringify(find("C-33")) === JSON.stringify(["C-33a", "C-33b"]), "C-33 finds C-33a and C-33b");
ok(find("C-99").length === 0 && matchesCode("B-03", "b3") && !matchesCode("B-03", "b30"), "an unknown code finds nothing; B-codes work the same way");

// 3. Free text is unchanged: name and team, any case; an empty query keeps every row.
ok(find("facets").length === 1 && find("FACETS")[0] === "C-16", "a word of the name finds the deliverable");
ok(matchesDeliverable({ label: "C-16", name: "Facets" }, "search", "Search") && !matchesDeliverable({ label: "C-16", name: "Facets" }, "pricing", "Search"), "the owning team's name matches");
ok(JSON.stringify(find("16")) === JSON.stringify(["C-16"]), "a bare number is free text and still finds C-16");
ok(find("").length === bundle.commitments.length && find("   ").length === bundle.commitments.length, "an empty query keeps every row");

console.log(JSON.stringify({ passed }, null, 2));
