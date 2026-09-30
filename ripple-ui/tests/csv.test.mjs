// Reading a CSV file for the people and team imports (src/csv.js, h53, 30 Sep 2026).
// Run with `node tests/csv.test.mjs` (part of `npm test`).
import assert from "node:assert/strict";
import { columnKey, readCsv, splitCsv, templateCsv } from "../src/csv.js";

let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed += 1;
};

// 1. Columns are matched loosely, as spreadsheets name them.
ok(columnKey("Weekly hours") === "weekly_hours" && columnKey(" WEEKLY-HOURS ") === "weekly_hours" && columnKey("weekly_hours") === "weekly_hours", "one column however it is written");

// 2. What spreadsheet exports produce.
ok(JSON.stringify(splitCsv("﻿name,level\r\nAna,Mid\r\n")) === JSON.stringify([["name", "level"], ["Ana", "Mid"]]), "byte-order mark and CRLF");
ok(JSON.stringify(splitCsv('name,title\n"Ortiz, Lena","Analyst ""search"""\n')) === JSON.stringify([["name", "title"], ["Ortiz, Lena", 'Analyst "search"']]), "quoted commas and doubled quotes");
ok(splitCsv('name,note\nAna,"two\nlines"\n')[1][1] === "two\nlines", "a quoted line break stays inside the field");
ok(splitCsv("name,level\n\n,\nAna,Mid").length === 2, "blank lines and the last line without a line end");

// 3. Rows keyed by column, with missing and unused columns named.
const r = readCsv("Name,Level,Weekly hours,Shoe size\nAna,Mid,32,9\nBo,Senior,,\n", { required: ["name", "level"], known: ["name", "title", "level", "weekly_hours"] });
ok(r.rows.length === 2 && r.rows[0].weekly_hours === "32" && r.rows[1].weekly_hours === "", "each row keyed by its column");
ok(r.missing.length === 0 && JSON.stringify(r.unused) === JSON.stringify(["shoe_size"]), "an extra column is named as not used");
ok(JSON.stringify(readCsv("name,title\nAna,x", { required: ["name", "level"] }).missing) === JSON.stringify(["level"]), "a missing required column is named");
ok(readCsv("").rows.length === 0, "an empty file has no rows");

// 4. The template round-trips.
const t = templateCsv(["name", "title", "level"], ["Ana Ortiz", "Analyst, search", "Mid"]);
ok(JSON.stringify(readCsv(t).rows[0]) === JSON.stringify({ name: "Ana Ortiz", title: "Analyst, search", level: "Mid" }), "the template reads back as written");

console.log(JSON.stringify({ passed }, null, 2));
