#!/usr/bin/env python3
"""
build_pkg0002.py — Produce PKG-0002 (the v2 realism upgrade) from PKG-0001.

WHAT THIS SCRIPT DOES (change control: each block = one recorded amendment)
---------------------------------------------------------------------------
AM-22  Brand & narrative rename (18 data rows, text only; no IDs, dates,
       counts or keys change): "Family F" -> the fictional private-label
       fastener line "Ferrogrip"; "Channel W" -> "the web storefront".
       family_ref FAM-F -> FAM-FERROGRIP; channel_ref CHANNEL-W -> CHANNEL-WEB.
AM-23  Role-label realism (reference data labels only; CODES UNCHANGED so
       every role_assignment, rule and FK is untouched):
         P3 "Leadership Consumer"      -> "Senior Leadership (Executive Sponsor)"
         LAUNCH_SCOPE_OWNER label      -> "Product Manager (Launch Scope Owner)"
         GATE_APPROVER label           -> "Sign-off Owner (Gate Approver)"
       Plus the same substitution inside the two data-row texts that carry
       the old phrasing (CMT-0001 outcome_description).
AM-24  F2-01 fix: remove the 8 intra-team handoffs (provider = receiver,
       violating I-05/R17) plus their provenance and history cascade:
       the HANDOFF-targeted record_sources / record_assumptions /
       status_history rows for those ids. Dependencies remain (valid
       intra-team precedence); only the handoff CONTRACT rows go.
AM-25  Derived display labels: resources named by seniority + practitioner title,
       dependencies/handoffs named by the commitments they connect, test-exit
       children named by team. Former labels kept in `description`.
Package header: package_id PKG-0002, parent_package_id PKG-0001,
description updated. generated_at/snapshot_at unchanged (in-universe
timestamps; V-PKG-05 still holds).

Everything else is byte-identical. The script prints a before/after count
table and refuses to write if any removed id is still referenced anywhere.
"""
import json, sys, re, pathlib
from collections import Counter

SRC = str(pathlib.Path(__file__).resolve().parents[1] / 'data' / 'archive' / 'baseline_project_pkg0001.json')
# v0.3: PKG-0002 is now a parent package, so its output lands in data/archive/ and
# data/baseline_project.json holds PKG-0003 (scripts/upgrade_pkg0002_to_pkg0003.py).
DST = str(pathlib.Path(__file__).resolve().parents[1] / 'data' / 'archive' / 'baseline_project_pkg0002.json')

with open(SRC) as f:
    d = json.load(f)
R = d['records']

# --------------------------------------------------------------------------
# AM-24 first (row removal), so the rename pass never touches dead rows.
# --------------------------------------------------------------------------
REMOVE_HO = {'HO-0012', 'HO-0013', 'HO-0016', 'HO-0017', 'HO-0018',
             'HO-0019', 'HO-0020', 'HO-0021'}
before = {k: len(v) for k, v in R.items()}

R['handoffs'] = [h for h in R['handoffs'] if h['handoff_id'] not in REMOVE_HO]
R['record_sources'] = [x for x in R['record_sources']
                       if not (x['target_entity_type'] == 'HANDOFF' and x['target_record_id'] in REMOVE_HO)]
R['record_assumptions'] = [x for x in R['record_assumptions']
                           if not (x['target_entity_type'] == 'HANDOFF' and x['target_record_id'] in REMOVE_HO)]
R['status_history'] = [x for x in R['status_history']
                       if not (x['target_entity_type'] == 'HANDOFF' and x['target_record_id'] in REMOVE_HO)]
# safety: no surviving handoff may point at a removed version
for h in R['handoffs']:
    assert h.get('previous_version_id') not in REMOVE_HO, f"{h['handoff_id']} chains to a removed row"

# --------------------------------------------------------------------------
# AM-22 — brand & narrative rename (surgical, field-addressed; no blind
# global replace so 'family familiarity' (ASM-0016) is never touched).
# --------------------------------------------------------------------------
def sub(text):
    """Ordered, case-aware substitutions for narrative fields."""
    if not isinstance(text, str):
        return text
    text = text.replace('Family F on Channel W', 'the Ferrogrip line on the web storefront')
    text = text.replace('Family F live on Channel W', 'Ferrogrip line live on the web storefront')
    text = text.replace('— Family F', '— Ferrogrip line')
    text = text.replace('Family F', 'the Ferrogrip line')
    text = text.replace('Channel W', 'the web storefront')
    return text

s = R['launch_scopes'][0]
s['family_ref'] = 'FAM-FERROGRIP'
s['family_display_name'] = 'Ferrogrip fastener line (synthetic private-label brand)'
s['channel_ref'] = 'CHANNEL-WEB'
s['display_name'] = 'Ferrogrip fastener line on the web storefront'

li = R['launch_initiatives'][0]
li['display_name'] = 'Launch of the Ferrogrip fastener line on the web storefront (synthetic)'
li['description'] = ('Introduce one new synthetic private-label fastener line ("Ferrogrip", a fictional brand) '
                     'to an established synthetic e-commerce web storefront, coordinated across ten synthetic teams.')

for rq in R['product_readiness_requirements']:
    rq['display_name'] = sub(rq['display_name'])

for m in R['milestones']:
    if m['milestone_id'] == 'MS-LIVE':
        m['display_name'] = 'Ferrogrip line live on the web storefront'

for c in R['commitments']:
    if c['commitment_id'] == 'CMT-0001':
        c['outcome_description'] = ('The launch scope record for the Ferrogrip line on the web storefront is approved '
                                    'by the Product Manager (Launch Scope Owner) and visible to every team.')

for cn in R['constraints']:
    if cn['constraint_id'] == 'CN-0001':
        cn['rationale'] = sub(cn['rationale'])

for ap in R['approvals']:
    if ap['approval_id'] == 'APR-0001':
        ap['rationale'] = 'Ferrogrip-line scope and eleven readiness requirements approved at G0'

for sk in d['reference_data']['skills']:
    if sk['skill_id'] == 'SK-0021':
        # reference skill named after the family; resource_skills reference it by
        # skill_id, and nothing references the code string, so both are safe to rename
        sk['code'] = 'FERROGRIP_LINE_DOMAIN_FAMILIARITY'
        sk['label'] = 'Ferrogrip Line Domain Familiarity'

# --------------------------------------------------------------------------
# AM-23 — role-label realism (labels only; codes untouched).
# --------------------------------------------------------------------------
for p in d['reference_data']['application_personas']:
    if p['code'] == 'P3':
        p['label'] = 'Senior Leadership (Executive Sponsor)'
for r in d['reference_data']['project_roles']:
    if r['code'] == 'LAUNCH_SCOPE_OWNER':
        r['label'] = 'Product Manager (Launch Scope Owner)'
    if r['code'] == 'GATE_APPROVER':
        r['label'] = 'Sign-off Owner (Gate Approver)'

# --------------------------------------------------------------------------
# Package header — new package, recorded lineage.
# --------------------------------------------------------------------------
d['package']['package_id'] = 'PKG-0002'
d['package']['parent_package_id'] = 'PKG-0001'
d['package']['description'] = ('Golden baseline v2 (realism upgrade of PKG-0001): one synthetic private-label '
                               'fastener line ("Ferrogrip", a fictional brand) launched on a synthetic web '
                               'storefront by ten synthetic teams, snapshot as of 2027-03-05. Contains no '
                               'W.W. Grainger data, team, person, system, process or metric.')


# --------------------------------------------------------------------------
# AM-25 — derived display labels replace planning algebra in sponsor-facing
# names. Nothing here is authored; every label is composed from fields that
# already exist (team, seniority, primary skill, commitment names, handoff
# kind). The former algebraic label is preserved in `description` so
# traceability to the planning documents is not lost. IDs and planning_label
# fields are untouched.
# --------------------------------------------------------------------------
SKILL_LABEL = {sk['skill_id']: sk['label'] for sk in d['reference_data']['skills']}
primary_skill = {}
for x in sorted(R['resource_skills'], key=lambda x: x['resource_skill_id']):
    primary_skill.setdefault(x['resource_id'], SKILL_LABEL[x['skill_id']])   # first-listed skill = primary
ROLE_NOUN = {   # team -> {primary skill label -> practitioner title}; '*' = default for the team
    'TM-01': {'*': 'product & category analyst', 'Launch Measurement': 'launch analytics analyst'},
    'TM-02': {'*': 'product data steward'},
    'TM-03': {'*': 'content specialist', 'Digital Asset Production': 'digital asset producer'},
    'TM-04': {'*': 'pricing analyst'},
    'TM-05': {'*': 'inventory & availability planner'},
    'TM-06': {'*': 'search & merchandising specialist'},
    'TM-07': {'*': 'storefront engineer', 'Service Engineering': 'platform engineer', 'Integration Engineering': 'integration engineer'},
    'TM-08': {'*': 'QA engineer', 'Release Coordination': 'release coordinator'},
    'TM-09': {'*': 'site reliability engineer'},
    'TM-10': {'*': 'security analyst', 'Compliance Review': 'compliance analyst'},
}
SENIORITY_WORD = {'LEAD': 'Lead', 'SENIOR': 'Senior', 'MID': '', 'JUNIOR': 'Junior'}
seen = {}
for r in sorted(R['resources'], key=lambda r: r['resource_id']):
    old = r['display_name']
    if r.get('is_capacity_unit_flag'):
        new = 'Contract copywriting pool (2-FTE capacity unit)'
    else:
        noun = ROLE_NOUN[r['team_id']].get(primary_skill.get(r['resource_id'], ''), ROLE_NOUN[r['team_id']]['*'])
        title = f"{SENIORITY_WORD[r['seniority_code']]} {noun}".strip()
        title = title[0].upper() + title[1:]
        key = (r['team_id'], title); seen[key] = seen.get(key, 0) + 1
        if seen[key] > 1: title = f"{title} {seen[key]}"          # second senior storefront engineer -> "... 2"
        tags = []
        if '(team manager, hands-on)' in old: tags.append('team manager, hands-on')
        if '(part-time)' in old: tags.append('part-time')
        new = title + (f" ({', '.join(tags)})" if tags else '')
    r['display_name'] = new
    r['description'] = (r.get('description') + ' · ' if r.get('description') else '') + f'Planning label: {old}'
# per-team (must precede dependency/handoff naming, which reads commitment names) test-exit children: team name instead of T-code
TEAMNAME = {t['team_id']: t['display_name'] for t in R['teams']}
for c in R['commitments']:
    if c['parent_commitment_id'] == 'CMT-0025':
        c['display_name'] = re.sub(r'\s*\(T\d+\)$', '', c['display_name']) + f" — {TEAMNAME[c['owner_team_id']]}"
# dependencies and handoffs: name by the commitments they connect
CN = {c['commitment_id']: c['display_name'] for c in R['commitments']}
for dp in R['dependencies']:
    old = dp['display_name']
    dp['display_name'] = f"{CN[dp['predecessor_commitment_id']]} → {CN[dp['successor_commitment_id']]}"
    dp['description'] = (dp.get('description') + ' · ' if dp.get('description') else '') + f'Planning label: {old}'
KIND_WORD = {'ARTIFACT': 'Artifact handoff', 'READINESS_STATE': 'Readiness handoff', 'INTERFACE_CONTRACT': 'Interface contract'}
DEPX = {x['dependency_id']: x for x in R['dependencies']}
for h in R['handoffs']:
    old = h['display_name']; dp = DEPX[h['dependency_id']]
    ver = f" (v{h['version_no']})" if h['version_no'] > 1 else ''
    h['display_name'] = f"{KIND_WORD[h['kind_code']]}{ver}: {CN[dp['predecessor_commitment_id']]} → {CN[dp['successor_commitment_id']]}"
    h['description'] = (h.get('description') + ' · ' if h.get('description') else '') + f'Planning label: {old}'

# Package-level provenance rows (2 record_sources + 4 record_assumptions)
# target the package itself; they follow the new package id so every
# polymorphic reference still resolves inside PKG-0002.
for coll in ('record_sources', 'record_assumptions'):
    for x in R[coll]:
        if x['target_entity_type'] == 'DATA_PACKAGE' and x['target_record_id'] == 'PKG-0001':
            x['target_record_id'] = 'PKG-0002'

# --------------------------------------------------------------------------
# Guard rails before writing.
# --------------------------------------------------------------------------
blob = json.dumps(d)
for hid in REMOVE_HO:
    assert hid not in blob, f'removed handoff {hid} still referenced somewhere'
assert 'Family F' not in blob and 'FAM-F"' not in blob.replace('FAM-FERROGRIP', ''), 'stale Family F text remains'
assert 'Channel W' not in blob and 'CHANNEL-W"' not in blob.replace('CHANNEL-WEB', ''), 'stale Channel W text remains'
assert 'Leadership Consumer' not in blob, 'stale P3 label remains'

after = {k: len(v) for k, v in R.items()}
print('collection changes:')
for k in sorted(before):
    if before[k] != after[k]:
        print(f'  {k}: {before[k]} -> {after[k]}  (delta {after[k]-before[k]})')
total = sum(after.values()) + sum(len(v) for v in d['reference_data'].values()) + 1
print('total rows incl. package header:', total)

with open(DST, 'w') as f:
    json.dump(d, f, indent=1)
print(f'\nwritten {DST}')
