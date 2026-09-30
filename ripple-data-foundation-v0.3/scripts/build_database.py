#!/usr/bin/env python3
"""Build the SQLite database (and schema/schema.sql) from the baseline JSON.

Source of truth: data/baseline_project.json (PKG-0003 (parent PKG-0002), ripple-logical-0.3,
SYNTHETIC). This script derives everything else:

  1. Generates schema/schema.sql:
     - one table per collection (1 package + 5 reference + 29 record tables)
     - primary keys on the natural ids
     - real FOREIGN KEY constraints for every typed reference in the logical
       model (relationship catalog 08_/09_)
     - CHECK constraints on *_code columns where the column maps to exactly
       one enumeration in ref_enumeration_values (unambiguous mapping only;
       ambiguous columns are left to the rule validator, and noted in
       comments)
     - convenience views for common questions
  2. Creates data/database/ripple_baseline.sqlite with PRAGMA foreign_keys=ON
     and loads all rows, so a load that completes proves referential
     integrity inside SQLite itself, independent of the Python validator.

Polymorphic references (target_entity_type + target_record_id on
record_sources, record_assumptions, status_history, approvals, constraints)
cannot be expressed as SQL foreign keys; they are validated by
verification/verify_baseline.py (V-REF checks) and by the shipped
queries/integrity_checks.sql.

Booleans are stored as INTEGER 0/1. Dates and timestamps stay as ISO-8601
TEXT, which sorts and compares correctly in SQLite.
"""
import json
import pathlib
import sqlite3
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "baseline_project.json"
_pkg = json.loads(SRC.read_text(encoding="utf-8"))["package"]
PKG_LINE = f"{_pkg['package_id']} (parent {_pkg['parent_package_id']}) · schema {_pkg['schema_version']}"
SCHEMA = ROOT / "schema" / "schema.sql"
DB = ROOT / "data" / "database" / "ripple_baseline.sqlite"

# ---- logical-model maps (same maps as verification/verify_baseline.py) ----
ID_FIELD = {
 'programs': 'program_id', 'launch_initiatives': 'launch_id', 'launch_scopes': 'launch_scope_id',
 'product_readiness_requirements': 'requirement_id', 'requirement_commitments': 'requirement_commitment_id',
 'phases': 'phase_id', 'milestones': 'milestone_id', 'teams': 'team_id', 'users': 'user_id',
 'role_assignments': 'role_assignment_id', 'resources': 'resource_id', 'resource_skills': 'resource_skill_id',
 'availability_periods': 'availability_period_id', 'commitments': 'commitment_id',
 'commitment_consumers': 'commitment_consumer_id', 'commitment_milestones': 'commitment_milestone_id',
 'acceptance_criteria': 'criterion_id', 'dependencies': 'dependency_id', 'handoffs': 'handoff_id',
 'assignments': 'assignment_id', 'progress_updates': 'progress_update_id', 'impediments': 'impediment_id',
 'approvals': 'approval_id', 'constraints': 'constraint_id', 'source_references': 'source_ref_id',
 'record_sources': 'record_source_id', 'assumptions': 'assumption_id', 'record_assumptions': 'record_assumption_id',
 'status_history': 'status_history_id',
}

# typed references -> real FOREIGN KEYs
FKS = {
 'launch_initiatives': [('program_id', 'programs')],
 'launch_scopes': [('launch_id', 'launch_initiatives')],
 'product_readiness_requirements': [('launch_scope_id', 'launch_scopes'), ('responsible_team_id', 'teams'),
                                    ('domain_code', 'ref_readiness_domains')],
 'requirement_commitments': [('requirement_id', 'product_readiness_requirements'), ('commitment_id', 'commitments')],
 'phases': [('launch_id', 'launch_initiatives')],
 'milestones': [('phase_id', 'phases')],
 'resources': [('team_id', 'teams'), ('user_id', 'users')],
 'resource_skills': [('resource_id', 'resources'), ('skill_id', 'ref_skills')],
 'availability_periods': [('resource_id', 'resources')],
 'role_assignments': [('user_id', 'users'), ('program_id', 'programs'), ('launch_id', 'launch_initiatives'),
                      ('team_id', 'teams'), ('milestone_id', 'milestones'), ('role_code', 'ref_project_roles')],
 'commitments': [('phase_id', 'phases'), ('owner_team_id', 'teams'), ('parent_commitment_id', 'commitments')],
 'commitment_consumers': [('commitment_id', 'commitments'), ('consumer_team_id', 'teams')],
 'commitment_milestones': [('commitment_id', 'commitments'), ('milestone_id', 'milestones')],
 'acceptance_criteria': [('commitment_id', 'commitments'), ('milestone_id', 'milestones'),
                         ('evidence_commitment_id', 'commitments')],
 'dependencies': [('predecessor_commitment_id', 'commitments'), ('successor_commitment_id', 'commitments')],
 'handoffs': [('dependency_id', 'dependencies'), ('previous_version_id', 'handoffs')],
 'assignments': [('resource_id', 'resources'), ('commitment_id', 'commitments')],
 'progress_updates': [('commitment_id', 'commitments'), ('reported_by_role_assignment_id', 'role_assignments')],
 'impediments': [('commitment_id', 'commitments'), ('caused_by_dependency_id', 'dependencies'),
                 ('blocking_team_id', 'teams'), ('raised_in_update_id', 'progress_updates')],
 'approvals': [('approver_role_assignment_id', 'role_assignments')],
 'record_sources': [('source_ref_id', 'source_references')],
 'record_assumptions': [('assumption_id', 'assumptions')],
 'assumptions': [('supersedes_assumption_id', 'assumptions')],
 'status_history': [('acting_role_assignment_id', 'role_assignments'), ('changed_by_user_id', 'users')],
 'ref_project_roles': [('persona_code', 'ref_application_personas')],
}
REF_PK = {
 'ref_application_personas': 'code', 'ref_project_roles': 'code',
 'ref_readiness_domains': 'code', 'ref_skills': 'skill_id',
}
AUDIT_USER_FKS = ('created_by_user_id', 'updated_by_user_id')

# load order: parents before children (self-references get a topo sort)
LOAD_ORDER = [
 'ref_application_personas', 'ref_project_roles', 'ref_readiness_domains', 'ref_skills',
 'ref_enumeration_values', 'data_package',
 'users', 'teams', 'programs', 'launch_initiatives', 'launch_scopes', 'phases', 'milestones',
 'role_assignments', 'resources', 'resource_skills', 'availability_periods',
 'product_readiness_requirements', 'commitments', 'requirement_commitments',
 'commitment_consumers', 'commitment_milestones', 'acceptance_criteria',
 'dependencies', 'handoffs', 'assignments', 'progress_updates', 'impediments',
 'approvals', 'constraints', 'source_references', 'record_sources',
 'assumptions', 'record_assumptions', 'status_history',
]
SELF_REF = {'commitments': 'parent_commitment_id', 'handoffs': 'previous_version_id',
            'assumptions': 'supersedes_assumption_id'}

VIEWS = """
-- Convenience views -------------------------------------------------------

-- One row per commitment with its team, phase and consumer/criteria counts.
CREATE VIEW v_commitment_summary AS
SELECT c.commitment_id, c.planning_label, c.display_name, c.state_code,
       t.display_name AS owner_team, p.display_name AS phase,
       c.planned_start, c.planned_end, c.planned_effort_value, c.planned_effort_unit_code,
       (SELECT COUNT(*) FROM commitment_consumers cc WHERE cc.commitment_id = c.commitment_id) AS consumer_count,
       (SELECT COUNT(*) FROM acceptance_criteria ac WHERE ac.commitment_id = c.commitment_id) AS criteria_count
FROM commitments c
JOIN teams t ON t.team_id = c.owner_team_id
JOIN phases p ON p.phase_id = c.phase_id;

-- Dependency edges with both endpoint labels and teams.
CREATE VIEW v_dependency_edges AS
SELECT d.dependency_id, d.type_code, d.schedule_bearing_flag, d.lag_days, d.state_code,
       pc.planning_label AS predecessor, pt.display_name AS predecessor_team,
       sc.planning_label AS successor, st.display_name AS successor_team
FROM dependencies d
JOIN commitments pc ON pc.commitment_id = d.predecessor_commitment_id
JOIN teams pt ON pt.team_id = pc.owner_team_id
JOIN commitments sc ON sc.commitment_id = d.successor_commitment_id
JOIN teams st ON st.team_id = sc.owner_team_id;

-- Open impediments with the commitment and blocking team.
CREATE VIEW v_open_impediments AS
SELECT i.impediment_id, i.display_name, i.kind_code, i.impact_code, i.state_code,
       c.planning_label AS commitment, t.display_name AS blocking_team, i.raised_on
FROM impediments i
JOIN commitments c ON c.commitment_id = i.commitment_id
LEFT JOIN teams t ON t.team_id = i.blocking_team_id
WHERE i.state_code != 'RESOLVED';

-- Planned effort by team (as stored on commitments).
CREATE VIEW v_team_commitment_load AS
SELECT t.team_id, t.display_name AS team, COUNT(*) AS commitments,
       SUM(c.planned_effort_value) AS planned_effort_total, c.planned_effort_unit_code AS unit
FROM commitments c
JOIN teams t ON t.team_id = c.owner_team_id
GROUP BY t.team_id, t.display_name, c.planned_effort_unit_code;
"""


def load_source():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    tables = {'data_package': [data['package']]}
    for name, rows in data['reference_data'].items():
        tables[f'ref_{name}'] = rows
    for name, rows in data['records'].items():
        tables[name] = rows
    return tables


def columns(rows):
    cols = []
    for row in rows:
        for k in row:
            if k not in cols:
                cols.append(k)
    return cols


def sql_type(rows, col):
    kinds = {type(row[col]).__name__ for row in rows if col in row and row[col] is not None}
    if kinds <= {'bool'}:
        return 'INTEGER', 'bool'
    if kinds <= {'int', 'bool'}:
        return 'INTEGER', None
    if kinds <= {'float', 'int'}:
        return 'REAL', None
    return 'TEXT', None


def enum_checks(tables):
    """Map each *_code column to an enumeration when the mapping is unambiguous."""
    enums = defaultdict(set)
    for row in tables['ref_enumeration_values']:
        enums[row['enumeration']].add(row['code'])
    checks, skipped = {}, []
    for tname, rows in tables.items():
        if tname.startswith('ref_') or tname == 'data_package':
            continue
        for col in columns(rows):
            if not col.endswith('_code'):
                continue
            observed = {row[col] for row in rows if row.get(col) is not None}
            if not observed:
                continue
            candidates = [e for e, codes in enums.items() if observed <= codes]
            if len(candidates) == 1:
                checks[(tname, col)] = (candidates[0], sorted(enums[candidates[0]]))
            else:
                skipped.append((tname, col, sorted(candidates)))
    return checks, skipped


def generate_schema(tables):
    checks, skipped = enum_checks(tables)
    out = ["-- Generated by scripts/build_database.py from data/baseline_project.json",
           "-- Package " + PKG_LINE + " · SYNTHETIC data",
           "-- Do not edit by hand; regenerate instead.",
           "", "PRAGMA foreign_keys = ON;", ""]
    for tname in LOAD_ORDER:
        rows = tables[tname]
        cols = columns(rows)
        pk = ID_FIELD.get(tname) or REF_PK.get(tname) or ('package_id' if tname == 'data_package' else None)
        fks = dict(FKS.get(tname, []))
        lines = []
        for col in cols:
            ctype, flavor = sql_type(rows, col)
            parts = [f'  {col} {ctype}']
            if col == pk:
                parts.append('PRIMARY KEY')
            if flavor == 'bool':
                parts.append(f'CHECK ({col} IN (0, 1))')
            if (tname, col) in checks:
                enum, codes = checks[(tname, col)]
                codelist = ', '.join(f"'{c}'" for c in codes)
                parts.append(f'CHECK ({col} IN ({codelist})) /* enumeration {enum} */')
            lines.append(' '.join(parts))
        if tname == 'ref_enumeration_values':
            lines.append('  PRIMARY KEY (enumeration, code)')
        for col, target in fks.items():
            tgt_pk = ID_FIELD.get(target) or REF_PK.get(target)
            lines.append(f'  FOREIGN KEY ({col}) REFERENCES {target}({tgt_pk})')
        if not tname.startswith('ref_') and tname != 'data_package':
            for col in AUDIT_USER_FKS:
                if col in cols:
                    lines.append(f'  FOREIGN KEY ({col}) REFERENCES users(user_id)')
        body = ',\n'.join(lines)
        out.append(f'CREATE TABLE {tname} (\n{body}\n);\n')
    if skipped:
        out.append('-- *_code columns left without an enumeration CHECK (mapping not unique');
        out.append('-- from data alone; covered by verification/verify_baseline.py instead):')
        for tname, col, cands in skipped:
            out.append(f'--   {tname}.{col}  candidates: {", ".join(cands) or "none"}')
        out.append('')
    out.append(VIEWS)
    SCHEMA.parent.mkdir(parents=True, exist_ok=True)
    SCHEMA.write_text('\n'.join(out), encoding='utf-8')
    return checks, skipped


def topo(rows, id_field, parent_field):
    """Parents before children for self-referencing tables."""
    done, out, pending = set(), [], list(rows)
    while pending:
        rest = []
        for row in pending:
            p = row.get(parent_field)
            if p is None or p in done:
                out.append(row)
                done.add(row[id_field])
            else:
                rest.append(row)
        if len(rest) == len(pending):
            raise SystemExit(f'cycle in self-reference {parent_field}')
        pending = rest
    return out


def build_db(tables):
    DB.parent.mkdir(parents=True, exist_ok=True)
    if DB.exists():
        DB.unlink()
    con = sqlite3.connect(DB)
    con.executescript(SCHEMA.read_text(encoding='utf-8'))
    con.execute('PRAGMA foreign_keys = ON')
    for tname in LOAD_ORDER:
        rows = tables[tname]
        if tname in SELF_REF:
            rows = topo(rows, ID_FIELD[tname], SELF_REF[tname])
        cols = columns(tables[tname])
        sql = f"INSERT INTO {tname} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})"
        for row in rows:
            vals = [int(v) if isinstance(v, bool) else v for v in (row.get(c) for c in cols)]
            con.execute(sql, vals)
    con.commit()
    bad = con.execute('PRAGMA foreign_key_check').fetchall()
    if bad:
        raise SystemExit(f'foreign_key_check failed: {bad[:5]}')
    n = {t: con.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0] for t in LOAD_ORDER}
    con.close()
    return n


def main():
    tables = load_source()
    checks, skipped = generate_schema(tables)
    print(f'schema.sql written: {len(LOAD_ORDER)} tables, '
          f'{len(checks)} enumeration CHECKs, {len(skipped)} columns left to the validator')
    n = build_db(tables)
    total = sum(n.values())
    print(f'{DB.name} built and foreign_key_check passed: {total} rows')
    for t in LOAD_ORDER:
        print(f'  {t:35s} {n[t]:5d}')


if __name__ == '__main__':
    main()
