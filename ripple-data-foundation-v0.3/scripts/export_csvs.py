#!/usr/bin/env python3
"""Derive flat CSV files from the canonical baseline JSON.

The single source of truth in this repository is data/baseline_project.json
(golden baseline PKG-0003 (parent PKG-0002), schema ripple-logical-0.3, SYNTHETIC). The CSVs
written by this script are DERIVED views for spreadsheet inspection and for
loading into tools that prefer CSV. If a CSV and the JSON ever disagree, the
JSON wins; re-run this script to regenerate.

Conventions:
  - null            -> empty cell
  - booleans        -> true / false
  - dates/timestamps stay as the ISO-8601 strings stored in the JSON
  - column order    -> first-seen key order across the collection
"""
import csv
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "baseline_project.json"
OUT = ROOT / "data" / "csv"


def cell(v):
    if v is None:
        return ""
    if v is True:
        return "true"
    if v is False:
        return "false"
    return v


def columns(rows):
    cols = []
    for row in rows:
        for k in row:
            if k not in cols:
                cols.append(k)
    return cols


def write_csv(name, rows):
    cols = columns(rows)
    path = OUT / f"{name}.csv"
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for row in rows:
            w.writerow([cell(row.get(c)) for c in cols])
    return path, len(rows), len(cols)


def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)

    manifest = []
    manifest.append(write_csv("data_package", [data["package"]]))
    for name, rows in data["reference_data"].items():
        manifest.append(write_csv(f"ref_{name}", rows))
    for name, rows in data["records"].items():
        manifest.append(write_csv(name, rows))

    total = sum(n for _, n, _ in manifest)
    print(f"Wrote {len(manifest)} CSV files, {total} data rows, to {OUT}")
    for path, n, c in manifest:
        print(f"  {path.name:45s} {n:5d} rows  {c:3d} cols")


if __name__ == "__main__":
    main()
