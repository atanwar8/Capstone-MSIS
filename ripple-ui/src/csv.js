/*
 * h53 (30 Sep 2026): reading a CSV file for the people and team imports
 * (Intake.tsx ImportDialog; golden rule D11; W5 14:51-17:01, "a file load").
 * The browser only splits the file into rows keyed by column; every check that
 * decides whether a row can be added is the server's (services/intake.py
 * import_people, import_teams), so the file and the form follow one rule.
 *
 * Handles what spreadsheet exports produce: a byte-order mark, CRLF or LF line
 * ends, quoted fields with commas, line breaks and doubled quotes, blank lines.
 * Column names are matched loosely ("Weekly hours", "weekly_hours" and
 * "WEEKLY-HOURS" are one column), so a file saved from a spreadsheet works.
 */

/** "Weekly hours" -> "weekly_hours". */
export const columnKey = (name) =>
  String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[\s\-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");

/** Split CSV text into records of fields. */
export function splitCsv(text) {
  const src = String(text || "").replace(/^﻿/, "");
  const records = [];
  let field = "",
    record = [],
    quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      record.push(field);
      records.push(record);
      field = "";
      record = [];
    } else field += ch;
  }
  if (field !== "" || record.length) {
    record.push(field);
    records.push(record);
  }
  // Blank lines (every field empty) are not rows.
  return records.filter((r) => r.some((f) => f.trim() !== ""));
}

/**
 * The file as rows keyed by column. `required` names the columns a file must
 * have; the result says which are missing and which columns were not used.
 */
export function readCsv(text, { required = [], known = [] } = {}) {
  const records = splitCsv(text);
  if (!records.length) return { rows: [], columns: [], missing: required, unused: [] };
  const columns = records[0].map(columnKey);
  const rows = records.slice(1).map((r) => Object.fromEntries(columns.map((c, i) => [c, (r[i] ?? "").trim()])));
  return {
    rows,
    columns,
    missing: required.filter((c) => !columns.includes(c)),
    unused: known.length ? columns.filter((c) => c && !known.includes(c)) : [],
  };
}

/** A template a manager can fill in: the header and one example row. */
export const templateCsv = (columns, example) =>
  [columns.join(","), example.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")].join("\n") + "\n";
