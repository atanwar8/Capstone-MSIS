#!/usr/bin/env python3
"""
upgrade_pkg0002_to_pkg0003.py — Produce PKG-0003 (fourteen teams) from PKG-0002.

WHY
---
On 28 September 2026 the team approved the backend golden rules D01–D12
(docs/backend-w4-w5/decisions.md) and amended D05: the data source itself moves
to the fourteen functional teams the application has shown since September,
modeled the way the ten teams were (team records with capability, working week
and manager; members; owned commitments; requirement responsibility; role
assignments). PKG-0002 is left untouched in data/archive/; this script is the
recorded, re-runnable transform from it, exactly as PKG-0002 was produced from
PKG-0001. TEAM DECISION; not sponsor-approved. All data remains synthetic.

WHAT THIS SCRIPT DOES (change control: each block = one recorded amendment)
---------------------------------------------------------------------------
AM-26  Fourteen teams (D05 as amended). The four broadest v0.2 teams are each
       split into two sibling teams that keep ONE shared manager:
         TM-06 Search & Merchandising        -> TM-06 Search      + TM-11 Merchandising
         TM-07 Commerce Experience & Platform -> TM-07 Commerce Experience + TM-12 Platform Engineering
         TM-08 Quality & Release Management   -> TM-08 Quality Assurance   + TM-13 Release Management
         TM-10 Security & Compliance          -> TM-10 Security    + TM-14 Compliance
       The original team keeps its ID for its first half; the second half is a
       new team. Membership and commitment ownership are the ones the app has
       shown since 17 Sep (visible membership preserved, D05), written here as
       explicit literal tables instead of the app's array-position rule.
       Consequences, each recorded:
         - four TEAM_MANAGER role assignments for the new teams (same users);
         - RQ-0007 (platform readiness) moves to TM-12;
         - IMP-0005's blocking team moves to TM-14 (the compliance wording hold);
         - consumer links on a split team are re-pointed by an explicit rule
           (table CONSUMER_RULE below); broadcast outputs reach every other team;
         - acting role assignments on history rows and progress updates follow
           the team whose record it is (same person, that team's role);
         - resource display names re-derived with each new team's practitioner
           noun (AM-25 rule; the former label stays in `description`);
         - assumptions: ASM-0035 supersedes ASM-0011 (team sizes), ASM-0036
           supersedes ASM-0017 (staffing may reach a sibling team under the same
           manager), ASM-0038 records the consumer rule.
AM-27  Two handoffs become valid again. PKG-0002 (AM-24) removed eight handoffs
       whose provider and receiver were the same team. After the split, two of
       them connect different teams (Platform Engineering -> Commerce Experience):
       HO-0020 on DEP-0033 and HO-0021 on DEP-0034. They are restored from the
       PKG-0001 archive with their original IDs, provenance and history.
AM-28  The schedule buffer policy is PRIVILEGED (D06/D10): CN-0003 visibility
       ALL -> PRIVILEGED, the application's newer restriction, from the engineer
       sponsor's guidance on 18 Sep (SRC-0028). ASM-0037 records it.
AM-29  The application's people and roles enter the source (D10): project roles
       PORTFOLIO_MANAGER and PROJECT_MANAGER (closed list extended); users
       USR-030..USR-032; role assignments RA-0031..RA-0041 as the app holds them
       (QA and Security managers as gate approvers on G3A, G3B and G5; a
       portfolio manager; a second leadership user; a team project manager),
       with the portfolio and project manager scopes widened to the split
       halves (RA-0046..RA-0048).
AM-30  Package header: PKG-0003, parent PKG-0002, schema ripple-logical-0.3
       (closed-list extension only; no new tables or fields); package-level
       provenance retargets to PKG-0003; the launch description says fourteen.
AM-31  Reliability windows end on a Reliability working day (correction,
       28 Sep 2026; finding F1 in docs/backend-w4-w5/decisions.md, corrected by
       decision of the data owner). TM-09 works Sunday to Thursday (ASM-0012),
       but its three commitments, and the six assignments on them, ended on
       Fridays. Under golden rule D01 a finish on a non-working day rolls to the
       next working day (Sunday), so the backend read them two days late and
       gate G4 appeared to move. CMT-0029 and CMT-0030 now end on Thursday
       15 Apr, CMT-0031 on Thursday 6 May; their assignments end with them.
       Starts, effort fractions and every other field are unchanged; no
       dependency has these commitments as predecessor. A guard rail now checks
       that every window of a Sunday-to-Thursday team starts and ends on one of
       its working days.
AM-32  The cutover sequence as dependencies (decision E, 29 Sep 2026). ASM-0022
       expressed C-27 -> C-26 -> C-31/C-28 through milestone feeding, so no slip
       upstream of the cutover could reach the launch forecast; the what-if
       always read "launch unchanged". Three schedule-bearing FINISH_TO_START
       dependencies now carry the sequence: C-27 -> C-26 (DEP-0042), C-26 ->
       C-31 (DEP-0043), C-26 -> C-28 (DEP-0044), each declared by the
       successor's team manager, acknowledged by the predecessor's and confirmed
       by the program manager in the planning window (the V-DEP-07 pattern of
       the existing edges). No planned date moves: every successor already
       starts after its predecessor ends. ASM-0039 supersedes ASM-0022.
AM-33  Neutral titles for the sponsor's documents (30 Sep 2026, decided by the
       data owner when closing the open items; the backend's notes and seeds
       had the same fix on 29 Sep, c86be77). Source citations were
       titled with the original file names, which carry the client's name (a
       prohibited term, verification/prohibited_terms.sha256); they now read as
       neutral labels ("W4 sync transcript (raw)"), and the package description
       states the synthetic disclaimer without naming the client. Locators,
       dates and notes are unchanged, so every citation still points at the same
       passage. The archived PKG-0001/PKG-0002 inputs keep their original text.
AM-34  The five test exits gate the cutover (30 Sep 2026, decided by the data
       owner). C-25 is a parent the schedule does not roll up, so the test exits
       reached the cutover only through gate G4 and a late test exit never moved
       the launch. Five schedule-bearing FINISH_TO_START dependencies now carry
       it: C-25.1..C-25.5 -> C-26 (DEP-0045..DEP-0049), declared, acknowledged
       and confirmed as AM-32's. No planned date moves (every test exit ends
       9 Apr, the cutover starts 19 Apr). ASM-0040 supersedes ASM-0039.
AM-35  The calendar moves to autumn 2026 (19 Nov 2026, decided by Aryan, the
       product owner, so a demo speaks of this autumn's dates). Every synthetic
       date moves back 105 days (15 weeks: each date keeps its weekday, so both
       working weeks hold): work from 28 Sep 2026, snapshot Fri 20 Nov 2026,
       go-live Fri 8 Jan 2027. Only 2027 dates are synthetic; the 2026 dates
       are the real dates of the source documents and do not move. Applied last,
       after the guard rails, to the whole package (records and header), so every
       amendment above is written in the dates it was decided in. Thanksgiving,
       Christmas and New Year's Day now fall inside the window (company
       calendar, D01): the 26 planned ends, checkpoints and targets that fell on
       one move to the working day before; the effort of the two commitments
       whose staffing lost a day is re-derived (AM-08), and the integrated QA
       window C-25 opens on Fri 4 Dec, one day before its phase, under an
       approved phase-window exception (APR-0051, as APR-0044 for C-14), so it
       stays as long as the build it validates (AM-20). ASM-0041 supersedes ASM-0001 (dates disjoint from the
       capstone's autumn) and ASM-0042 supersedes ASM-0007 (no holidays).
AM-36  Dates written in words move too (20 Nov 2026, product owner). AM-35
       moved every ISO date, but thirteen sentences (five assumptions, a team
       manager's title, two check-in notes and five impediments) name their
       dates in words, so a blocker on a November deliverable still said
       "forecast (10 Mar)". The same 105 days apply to exactly those fields
       ("10 Mar" -> "25 Nov", "8–19 Mar" -> "23 Nov–4 Dec", "Fri 23 Apr 2027"
       -> "Fri 8 Jan 2027"); each must change, and real 2026 dates do not.

Nothing else changes. Deterministic: no randomness; new IDs continue each
series in a fixed order. The script refuses to write if a guard rail fails.
"""
import json, pathlib, re, copy
from collections import Counter, defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / 'data' / 'archive' / 'baseline_project_pkg0002.json'
PARENT1 = ROOT / 'data' / 'archive' / 'baseline_project_pkg0001.json'
DST = ROOT / 'data' / 'baseline_project.json'

d = json.loads(SRC.read_text())
R = d['records']; REF = d['reference_data']
P1 = json.loads(PARENT1.read_text())['records']
before = {k: len(v) for k, v in R.items()}

AUTHOR, GEN_AT = 'USR-000', '2027-01-11T08:00:00Z'
def hdrG(idf, rid, name, desc=None):
    return {idf: rid, 'display_name': name, 'description': desc, 'synthetic_flag': True,
            'created_by_user_id': AUTHOR, 'created_at': GEN_AT, 'updated_by_user_id': AUTHOR,
            'updated_at': GEN_AT, 'revision_no': 1, 'archived_at': None}
def hdrL(idf, rid):
    return {idf: rid, 'synthetic_flag': True, 'created_by_user_id': AUTHOR, 'created_at': GEN_AT,
            'updated_by_user_id': AUTHOR, 'updated_at': GEN_AT, 'revision_no': 1, 'archived_at': None}
def hdrA(idf, rid, created_at=GEN_AT):
    return {idf: rid, 'synthetic_flag': True, 'created_by_user_id': AUTHOR, 'created_at': created_at}
def next_id(coll, idf, prefix, width):
    n = max(int(r[idf].split('-')[-1]) for r in R[coll]) + 1
    while True:
        yield f'{prefix}-{n:0{width}d}'; n += 1

BY = lambda coll, idf: {r[idf]: r for r in R[coll]}
T = BY('teams', 'team_id'); C = BY('commitments', 'commitment_id'); RS = BY('resources', 'resource_id')

# ==========================================================================
# AM-29 first: reference data, users and the app's role assignments, so the
# team split below can scope new roles against them.
# ==========================================================================
REF['project_roles'] += [
    {'code': 'PORTFOLIO_MANAGER', 'label': 'Portfolio Manager', 'description': 'Oversees the delivery of a set of teams across projects; reads budget, buffers and the hard stop; does not enter plans or updates',
     'persona_code': 'P3', 'scope_type_code': 'TEAM', 'sort_order': 8, 'active_flag': True, 'list_kind': 'CLOSED'},
    {'code': 'PROJECT_MANAGER', 'label': 'Project Manager', 'description': "A team's own project manager; may enter that team's check-ins and forecasts, not its resource plan",
     'persona_code': 'P2', 'scope_type_code': 'TEAM', 'sort_order': 9, 'active_flag': True, 'list_kind': 'CLOSED'},
]
REF['enumeration_values'] += [
    {'enumeration': 'ROLE_CODE', 'code': 'PORTFOLIO_MANAGER', 'label': 'Portfolio manager', 'description': None, 'sort_order': 8, 'active_flag': True, 'list_kind': 'CLOSED'},
    {'enumeration': 'ROLE_CODE', 'code': 'PROJECT_MANAGER', 'label': 'Project manager', 'description': None, 'sort_order': 9, 'active_flag': True, 'list_kind': 'CLOSED'},
]
for uid, acc, name in [('USR-030', 'pfm.engineering', 'Portfolio manager, engineering teams'),
                       ('USR-031', 'lead.engineering', 'Leadership, engineering'),
                       ('USR-032', 'pjm.t6', 'Project manager, Search and Merchandising')]:
    u = hdrG('user_id', uid, name); u.update(account_ref=acc, active_flag=True, is_author_account_flag=False); R['users'].append(u)

def ra_row(rid, uid, role, team=None, ms=None, launch='LI-0001', frm='2027-01-11', to=None):
    r = hdrL('role_assignment_id', rid)
    r.update(user_id=uid, role_code=role, program_id='PRG-0001', launch_id=launch, team_id=team,
             milestone_id=ms, effective_from=frm, effective_to=to)
    R['role_assignments'].append(r); return r
# RA-0031..RA-0041 exactly as the application holds them (ripple-ui/src/data/ripple.history.json, 25 Sep 2026)
APP_RA = [('RA-0031', 'USR-018', 'GATE_APPROVER', None, 'MS-G3A', 'LI-0001'), ('RA-0032', 'USR-020', 'GATE_APPROVER', None, 'MS-G3A', 'LI-0001'),
          ('RA-0033', 'USR-018', 'GATE_APPROVER', None, 'MS-G3B', 'LI-0001'), ('RA-0034', 'USR-020', 'GATE_APPROVER', None, 'MS-G3B', 'LI-0001'),
          ('RA-0035', 'USR-018', 'GATE_APPROVER', None, 'MS-G5', 'LI-0001'), ('RA-0036', 'USR-020', 'GATE_APPROVER', None, 'MS-G5', 'LI-0001'),
          ('RA-0037', 'USR-030', 'PORTFOLIO_MANAGER', 'TM-06', None, None), ('RA-0038', 'USR-030', 'PORTFOLIO_MANAGER', 'TM-07', None, None),
          ('RA-0039', 'USR-030', 'PORTFOLIO_MANAGER', 'TM-09', None, None), ('RA-0040', 'USR-031', 'LEADERSHIP', None, None, None),
          ('RA-0041', 'USR-032', 'PROJECT_MANAGER', 'TM-06', None, 'LI-0001')]
for rid, uid, role, team, ms, launch in APP_RA:
    ra_row(rid, uid, role, team=team, ms=ms, launch=launch)

# ==========================================================================
# AM-26 — fourteen teams.
# ==========================================================================
# (retained id, retained name, retained capability) + (new id, label, name, capability)
SPLIT = {
    'TM-06': ('Search', 'Facets, synonyms and index inclusion for the family; search test exit',
              'TM-11', 'T11', 'Merchandising', 'Taxonomy and navigation placement; launch merchandising rules'),
    'TM-07': ('Commerce Experience', 'Storefront experience change, launch measurement tagging, experience and platform test exit',
              'TM-12', 'T12', 'Platform Engineering', 'Supporting services, downstream integration, interface contracts and cutover execution'),
    'TM-08': ('Quality Assurance', 'Integrated test plan and integrated test exit',
              'TM-13', 'T13', 'Release Management', 'Release plan and cutover sequence'),
    'TM-10': ('Security', 'Security review of launch changes',
              'TM-14', 'T14', 'Compliance', 'Compliance check of readiness requirements and of regulated content'),
}
SIBLING = {}
for old, (keep_name, keep_cap, new_id, new_lbl, new_name, new_cap) in SPLIT.items():
    t = T[old]; former = t['display_name']
    t['display_name'] = keep_name; t['capability_summary'] = keep_cap
    t['description'] = f'v0.2 team "{former}" split in PKG-0003 (AM-26): this team keeps the ID; {new_id} {new_name} is its sibling under the same manager'
    n = hdrG('team_id', new_id, new_name, f'Split from v0.2 team "{former}" ({old}) in PKG-0003 (AM-26); sibling of {old} under the same manager')
    n.update(planning_label=new_lbl, capability_summary=new_cap, working_week_pattern_code=t['working_week_pattern_code'],
             standard_day_hours=t['standard_day_hours'])
    R['teams'].append(n); T[new_id] = n
    SIBLING[old] = new_id; SIBLING[new_id] = old

# Members that move to the new sibling team. Exactly the app's split since 17 Sep
# (every second person of the v0.2 team, in resource order), written out.
MOVE = {'RS-0020': 'TM-11', 'RS-0022': 'TM-11',
        'RS-0024': 'TM-12', 'RS-0026': 'TM-12', 'RS-0028': 'TM-12', 'RS-0030': 'TM-12',
        'RS-0032': 'TM-13', 'RS-0034': 'TM-13',
        'RS-0041': 'TM-14'}
for rid, tid in MOVE.items():
    RS[rid]['team_id'] = tid

# Commitments owned by the new teams. Exactly the app's ownership since 17 Sep, written out.
OWNER = {'CMT-0015': 'TM-11', 'CMT-0018': 'TM-11',
         'CMT-0020': 'TM-12', 'CMT-0021': 'TM-12', 'CMT-0022': 'TM-12', 'CMT-0026': 'TM-12',
         'CMT-0027': 'TM-13',
         'CMT-0033': 'TM-14', 'CMT-0034': 'TM-14'}
for cid, tid in OWNER.items():
    C[cid]['owner_team_id'] = tid
owner = lambda cid: C[cid]['owner_team_id']

for rq in R['product_readiness_requirements']:
    if rq['requirement_id'] == 'RQ-0007':        # PLATFORM readiness -> Platform Engineering
        rq['responsible_team_id'] = 'TM-12'
for imp in R['impediments']:
    if imp['impediment_id'] == 'IMP-0005':       # compliance wording held the content package
        imp['blocking_team_id'] = 'TM-14'

# Team-manager role assignments for the new teams: the same person manages both siblings.
def tm_ra_of(team, when='2027-03-05'):
    rows = [r for r in R['role_assignments'] if r['role_code'] == 'TEAM_MANAGER' and r['team_id'] == team
            and r['effective_from'] <= when and (r['effective_to'] is None or r['effective_to'] >= when)]
    assert len(rows) == 1, (team, when, rows); return rows[0]
ra_ids = next_id('role_assignments', 'role_assignment_id', 'RA', 4)
NEW_TM_RA = {}
for old, (_, _, new_id, *_rest) in SPLIT.items():
    mgr = tm_ra_of(old)['user_id']
    NEW_TM_RA[new_id] = ra_row(next(ra_ids), mgr, 'TEAM_MANAGER', team=new_id)['role_assignment_id']
# Portfolio and project manager scopes widen to the split halves they covered in v0.2.
PFM_EXTRA = [ra_row(next(ra_ids), 'USR-030', 'PORTFOLIO_MANAGER', team='TM-11', launch=None),
             ra_row(next(ra_ids), 'USR-030', 'PORTFOLIO_MANAGER', team='TM-12', launch=None),
             ra_row(next(ra_ids), 'USR-032', 'PROJECT_MANAGER', team='TM-11')]

# ---- consumers -----------------------------------------------------------
CONSUMER_RULE = {
    # (commitment, v0.2 consumer team) -> consuming team(s) when no dependency names the half.
    ('CMT-0004', 'TM-06'): ['TM-06'],   # items feed indexing (C-04 -> C-05 -> C-16/C-17, Search)
    ('CMT-0004', 'TM-07'): ['TM-07'],   # items render on the storefront (Commerce Experience)
    ('CMT-0008', 'TM-06'): ['TM-06'],   # approved content feeds indexing, as C-07 -> C-17 (Search)
    ('CMT-0008', 'TM-07'): ['TM-07'],   # approved content renders on the storefront (Commerce Experience)
    ('CMT-0009', 'TM-07'): ['TM-12'],   # price records feed the price service behind C-20 (Platform Engineering)
    ('CMT-0010', 'TM-07'): ['TM-12'],   # pricing rules feed the same service (Platform Engineering)
    ('CMT-0013', 'TM-07'): ['TM-12'],   # fulfilment eligibility feeds the downstream integration C-21 (Platform Engineering)
    ('CMT-0017', 'TM-07'): ['TM-07'],   # the indexed family feeds storefront search results (Commerce Experience)
}
DEFAULT_HALF = {'TM-08': 'TM-08'}      # v0.2 QA & Release consumption with no dependency: every such output is a test-exit input (Quality Assurance)
BROADCAST = {'CMT-0001', 'CMT-0002', 'CMT-0024', 'CMT-0027'}   # outputs every other team consumes
succ = defaultdict(set)
for dp in R['dependencies']:
    succ[dp['predecessor_commitment_id']].add(dp['successor_commitment_id'])
ALL_TEAMS = sorted(T)

def targets(cid, legacy):
    halves = [legacy, SIBLING[legacy]] if legacy in SPLIT else [legacy]
    if cid in BROADCAST:
        return [h for h in halves if h != owner(cid)]
    if legacy not in SPLIT:
        return [legacy]
    via = sorted({owner(s) for s in succ[cid]} & set(halves))
    if via: return via
    if (cid, legacy) in CONSUMER_RULE: return CONSUMER_RULE[(cid, legacy)]
    return [DEFAULT_HALF[legacy]]

cc_ids = next_id('commitment_consumers', 'commitment_consumer_id', 'CC', 4)
history_by_target = defaultdict(list)
for h in R['status_history']:
    history_by_target[(h['target_entity_type'], h['target_record_id'])].append(h)
new_cc, cc_template = [], {}
existing_pairs = set()
for cc in list(R['commitment_consumers']):
    legacy = cc['consumer_team_id']; cid = cc['commitment_id']
    tg = targets(cid, legacy)
    cc['consumer_team_id'] = tg[0]; existing_pairs.add((cid, tg[0]))
    for extra in tg[1:]:
        new_cc.append((cid, extra, cc))
# Broadcasts reach every team except the owner: add the pairs the split created.
for cid in sorted(BROADCAST):
    have = {c2['consumer_team_id'] for c2 in R['commitment_consumers'] if c2['commitment_id'] == cid} | {t for c_, t, _ in new_cc if c_ == cid}
    tmpl = next(c2 for c2 in R['commitment_consumers'] if c2['commitment_id'] == cid)
    for t in ALL_TEAMS:
        if t != owner(cid) and t not in have:
            new_cc.append((cid, t, tmpl))
new_cc.sort(key=lambda x: (x[0], x[1]))
sh_ids = next_id('status_history', 'status_history_id', 'SH', 6)
added_history = []
for cid, team, tmpl in new_cc:
    row = copy.deepcopy(tmpl); row['commitment_consumer_id'] = next(cc_ids); row['consumer_team_id'] = team
    R['commitment_consumers'].append(row); cc_template[row['commitment_consumer_id']] = tmpl['commitment_consumer_id']
    for h in history_by_target[('COMMITMENT_CONSUMER', tmpl['commitment_consumer_id'])]:
        h2 = copy.deepcopy(h); h2['target_record_id'] = row['commitment_consumer_id']
        added_history.append(h2)       # ids and acting roles assigned below, after the remap
# ==========================================================================
# AM-27 — restore HO-0020 and HO-0021 (now Platform Engineering -> Commerce Experience).
# ==========================================================================
RESTORE_HO = {'HO-0020', 'HO-0021'}
for h in P1['handoffs']:
    if h['handoff_id'] in RESTORE_HO: R['handoffs'].append(copy.deepcopy(h))
for coll in ('record_sources', 'record_assumptions', 'status_history'):
    for x in P1[coll]:
        if x['target_entity_type'] == 'HANDOFF' and x['target_record_id'] in RESTORE_HO:
            R[coll].append(copy.deepcopy(x))
R['handoffs'].sort(key=lambda h: h['handoff_id'])

# ---- acting roles follow the team whose record it is (same person) -------
def team_context(h):
    tt, tid, new = h['target_entity_type'], h['target_record_id'], h['new_value']
    if tt == 'COMMITMENT': return owner(tid)
    if tt == 'IMPEDIMENT': return owner(next(i['commitment_id'] for i in R['impediments'] if i['impediment_id'] == tid))
    if tt == 'ACCEPTANCE_CRITERION':
        ac = next(a for a in R['acceptance_criteria'] if a['criterion_id'] == tid)
        return owner(ac['commitment_id']) if ac['commitment_id'] else None
    if tt == 'COMMITMENT_CONSUMER':
        return next(c2['consumer_team_id'] for c2 in R['commitment_consumers'] if c2['commitment_consumer_id'] == tid)
    if tt == 'DEPENDENCY':
        dp = next(x for x in R['dependencies'] if x['dependency_id'] == tid)
        if new == 'DECLARED': return owner(dp['successor_commitment_id'])
        if new == 'ACKNOWLEDGED': return owner(dp['predecessor_commitment_id'])
        return None
    if tt == 'HANDOFF':
        ho = next(x for x in R['handoffs'] if x['handoff_id'] == tid)
        dp = next(x for x in R['dependencies'] if x['dependency_id'] == ho['dependency_id'])
        if new == 'AGREED': return owner(dp['successor_commitment_id'])
        if new == 'CHANGED': return owner(dp['predecessor_commitment_id'])
        return None
    return None
LEGACY_TM_RA = {tm_ra_of(t)['role_assignment_id']: t for t in SPLIT}    # the v0.2 split teams' manager roles
remapped = 0
for h in R['status_history'] + added_history:
    ra = h.get('acting_role_assignment_id')
    if ra in LEGACY_TM_RA:
        team = team_context(h)
        if team in NEW_TM_RA:
            h['acting_role_assignment_id'] = NEW_TM_RA[team]; remapped += 1
for pu in R['progress_updates']:
    if pu['reported_by_role_assignment_id'] in LEGACY_TM_RA and owner(pu['commitment_id']) in NEW_TM_RA:
        pu['reported_by_role_assignment_id'] = NEW_TM_RA[owner(pu['commitment_id'])]; remapped += 1
# Added consumer links: their acknowledgements are made by the consuming team's own manager,
# under that team's role, at the same moments as the link they were copied from.
CC_TEAM = {c2['commitment_consumer_id']: c2['consumer_team_id'] for c2 in R['commitment_consumers']}
for h in added_history:
    ra = tm_ra_of(CC_TEAM[h['target_record_id']], h['changed_at'][:10])
    h['acting_role_assignment_id'] = ra['role_assignment_id']; h['changed_by_user_id'] = ra['user_id']
for c2 in R['commitment_consumers']:
    if c2['commitment_consumer_id'] in cc_template and c2['updated_by_user_id'] != AUTHOR:
        c2['updated_by_user_id'] = tm_ra_of(c2['consumer_team_id'], c2['updated_at'][:10])['user_id']
for h in added_history:
    h['status_history_id'] = next(sh_ids); R['status_history'].append(h)

# ---- display names (AM-25 rule, new teams) -------------------------------
SKILL_LABEL = {sk['skill_id']: sk['label'] for sk in REF['skills']}
primary_skill = {}
for x in sorted(R['resource_skills'], key=lambda x: x['resource_skill_id']):
    primary_skill.setdefault(x['resource_id'], SKILL_LABEL[x['skill_id']])
ROLE_NOUN = {
    'TM-06': {'*': 'search specialist'}, 'TM-11': {'*': 'merchandising specialist'},
    'TM-07': {'*': 'storefront engineer'},
    'TM-12': {'*': 'platform engineer', 'Integration Engineering': 'integration engineer'},
    'TM-08': {'*': 'QA engineer'}, 'TM-13': {'*': 'release coordinator'},
    'TM-10': {'*': 'security analyst'}, 'TM-14': {'*': 'compliance analyst'},
}
SENIORITY_WORD = {'LEAD': 'Lead', 'SENIOR': 'Senior', 'MID': '', 'JUNIOR': 'Junior'}
seen = {}
for r in sorted(R['resources'], key=lambda r: r['resource_id']):
    if r['team_id'] not in ROLE_NOUN or r.get('is_capacity_unit_flag'): continue
    old = r['display_name']
    noun = ROLE_NOUN[r['team_id']].get(primary_skill.get(r['resource_id'], ''), ROLE_NOUN[r['team_id']]['*'])
    title = f"{SENIORITY_WORD[r['seniority_code']]} {noun}".strip(); title = title[0].upper() + title[1:]
    key = (r['team_id'], title); seen[key] = seen.get(key, 0) + 1
    if seen[key] > 1: title = f'{title} {seen[key]}'
    tags = [t for t in ('team manager, hands-on', 'part-time') if t in old]
    new = title + (f" ({', '.join(tags)})" if tags else '')
    if new != old:
        r['display_name'] = new
        r['description'] = (r.get('description') + ' · ' if r.get('description') else '') + f'v0.2 display name: {old}'
TEAMNAME = {t['team_id']: t['display_name'] for t in R['teams']}
for c in R['commitments']:
    if c['parent_commitment_id'] == 'CMT-0025':
        c['display_name'] = re.sub(r'\s+—\s+.*$', '', c['display_name']) + f" — {TEAMNAME[c['owner_team_id']]}"
CN_ = {c['commitment_id']: c['display_name'] for c in R['commitments']}
for dp in R['dependencies']:
    dp['display_name'] = f"{CN_[dp['predecessor_commitment_id']]} → {CN_[dp['successor_commitment_id']]}"
KIND_WORD = {'ARTIFACT': 'Artifact handoff', 'READINESS_STATE': 'Readiness handoff', 'INTERFACE_CONTRACT': 'Interface contract'}
DEPX = {x['dependency_id']: x for x in R['dependencies']}
for h in R['handoffs']:
    dp = DEPX[h['dependency_id']]; ver = f" (v{h['version_no']})" if h['version_no'] > 1 else ''
    if h['handoff_id'] in RESTORE_HO and not (h.get('description') or '').startswith('Planning label'):
        h['description'] = f"Planning label: {h['display_name']} · restored in PKG-0003 (AM-27)"
    h['display_name'] = f"{KIND_WORD[h['kind_code']]}{ver}: {CN_[dp['predecessor_commitment_id']]} → {CN_[dp['successor_commitment_id']]}"

# ==========================================================================
# AM-28 — buffer policy is privileged.
# ==========================================================================
for cn in R['constraints']:
    if cn['constraint_id'] == 'CN-0003':
        cn['visibility_code'] = 'PRIVILEGED'

# ==========================================================================
# AM-31 — Reliability windows end on a Reliability working day (F1).
# ==========================================================================
AM31_ENDS = {'CMT-0029': ('2027-04-16', '2027-04-15'), 'CMT-0030': ('2027-04-16', '2027-04-15'),
             'CMT-0031': ('2027-05-07', '2027-05-06')}
am31_commitments, am31_assignments = [], []
for c in R['commitments']:
    if c['commitment_id'] in AM31_ENDS:
        old_end, new_end = AM31_ENDS[c['commitment_id']]
        assert c['owner_team_id'] == 'TM-09' and c['planned_end'] == old_end, c['commitment_id']
        c['planned_end'] = new_end
        am31_commitments.append({'commitment_id': c['commitment_id'], 'field': 'planned_end', 'from': old_end, 'to': new_end})
for a in R['assignments']:
    if a['commitment_id'] in AM31_ENDS and a['effective_to'] == AM31_ENDS[a['commitment_id']][0]:
        old_end, new_end = AM31_ENDS[a['commitment_id']]
        a['effective_to'] = new_end
        am31_assignments.append({'assignment_id': a['assignment_id'], 'commitment_id': a['commitment_id'],
                                 'field': 'effective_to', 'from': old_end, 'to': new_end})
assert len(am31_commitments) == 3 and len(am31_assignments) == 6, (am31_commitments, am31_assignments)

# ==========================================================================
# AM-32 — the cutover sequence as dependencies (decision E).
# ==========================================================================
C32 = {c['commitment_id']: c for c in R['commitments']}
TM_RA = {r['team_id']: r for r in R['role_assignments'] if r['role_code'] == 'TEAM_MANAGER' and r['effective_to'] is None}
PM_RA = next(r for r in R['role_assignments'] if r['role_code'] == 'PROGRAM_MANAGER')
dep_ids = next_id('dependencies', 'dependency_id', 'DEP', 4)
AM32_EDGES = [('CMT-0027', 'CMT-0026'), ('CMT-0026', 'CMT-0031'), ('CMT-0026', 'CMT-0028')]
AM32_TIMES = ('2027-01-20T10:00:00Z', '2027-01-21T10:00:00Z', '2027-01-27T15:00:00Z')   # the planning window, as DEP-0039
am32_deps = []
for pred, succ in AM32_EDGES:
    pc, sc = C32[pred], C32[succ]
    assert pc['planned_end'] < sc['planned_start'], (pred, succ)          # no planned date moves
    did = next(dep_ids)
    row = hdrG('dependency_id', did, f"{pc['display_name']} → {sc['display_name']}",
               f"Planning label: {pc['planning_label']} → {sc['planning_label']} · the cutover sequence as a dependency (AM-32)")
    row.update(updated_by_user_id=PM_RA['user_id'], updated_at=AM32_TIMES[2], revision_no=4,
               predecessor_commitment_id=pred, successor_commitment_id=succ, type_code='FINISH_TO_START',
               required_predecessor_state_code='DELIVERED', lag_days=0, schedule_bearing_flag=True, state_code='CONFIRMED',
               rationale=None)                                    # as DEP-0039; the why is in the description and SRC-0032
    R['dependencies'].append(row)
    for (old_v, new_v, ra, note), at in zip([(None, 'DECLARED', TM_RA[sc['owner_team_id']], "declared by successor's team manager (AM-32)"),
                                             ('DECLARED', 'ACKNOWLEDGED', TM_RA[pc['owner_team_id']], "acknowledged by predecessor's team manager (AM-32)"),
                                             ('ACKNOWLEDGED', 'CONFIRMED', PM_RA, 'confirmed into the dependency register by P1 (ASM-0027; AM-32)')], AM32_TIMES):
        h = hdrA('status_history_id', next(sh_ids), created_at=at)
        h.update(target_entity_type='DEPENDENCY', target_record_id=did, field_name='state_code', old_value=old_v, new_value=new_v,
                 changed_by_user_id=ra['user_id'], acting_role_assignment_id=ra['role_assignment_id'], changed_at=at,
                 source_type_code='ENTERED', reason_note=note)
        R['status_history'].append(h)
    am32_deps.append({'dependency_id': did, 'predecessor': pc['planning_label'], 'successor': sc['planning_label']})
assert len(am32_deps) == 3

# ==========================================================================
# AM-34 — the five test exits gate the cutover.
# ==========================================================================
AM34_EDGES = [(t, 'CMT-0026') for t in ('CMT-0035', 'CMT-0036', 'CMT-0037', 'CMT-0038', 'CMT-0039')]
am34_deps = []
for pred, succ in AM34_EDGES:
    pc, sc = C32[pred], C32[succ]
    assert pc['parent_commitment_id'] == 'CMT-0025', pred                 # a test exit under C-25
    assert pc['planned_end'] < sc['planned_start'], (pred, succ)          # no planned date moves
    did = next(dep_ids)
    row = hdrG('dependency_id', did, f"{pc['display_name']} → {sc['display_name']}",
               f"Planning label: {pc['planning_label']} → {sc['planning_label']} · a test exit gates the cutover (AM-34)")
    row.update(updated_by_user_id=PM_RA['user_id'], updated_at=AM32_TIMES[2], revision_no=4,
               predecessor_commitment_id=pred, successor_commitment_id=succ, type_code='FINISH_TO_START',
               required_predecessor_state_code='DELIVERED', lag_days=0, schedule_bearing_flag=True, state_code='CONFIRMED',
               rationale=None)
    R['dependencies'].append(row)
    # The manager in role on the day each step happened (Content changed manager on 22 Feb).
    for (old_v, new_v, ra, note), at in zip([(None, 'DECLARED', tm_ra_of(sc['owner_team_id'], AM32_TIMES[0][:10]), "declared by successor's team manager (AM-34)"),
                                             ('DECLARED', 'ACKNOWLEDGED', tm_ra_of(pc['owner_team_id'], AM32_TIMES[1][:10]), "acknowledged by predecessor's team manager (AM-34)"),
                                             ('ACKNOWLEDGED', 'CONFIRMED', PM_RA, 'confirmed into the dependency register by P1 (ASM-0027; AM-34)')], AM32_TIMES):
        h = hdrA('status_history_id', next(sh_ids), created_at=at)
        h.update(target_entity_type='DEPENDENCY', target_record_id=did, field_name='state_code', old_value=old_v, new_value=new_v,
                 changed_by_user_id=ra['user_id'], acting_role_assignment_id=ra['role_assignment_id'], changed_at=at,
                 source_type_code='ENTERED', reason_note=note)
        R['status_history'].append(h)
    am34_deps.append({'dependency_id': did, 'predecessor': pc['planning_label'], 'successor': sc['planning_label']})
assert len(am34_deps) == 5

# ==========================================================================
# Provenance for everything above: sources, assumptions and their links.
# ==========================================================================
def src(sid, typ, title, loc, date, note, auth):
    r = hdrA('source_ref_id', sid); r.update(source_type_code=typ, title=title, locator=loc, source_date=date, authority_note=auth, note=note)
    R['source_references'].append(r)
src('SRC-0027', 'TEAM_DECISION', 'docs/backend-w4-w5/decisions.md', 'D05 as amended (approved 28 Sep 2026)', '2026-09-28',
    'Fourteen functional teams: the data source is re-authored with fourteen teams; one person may manage two sibling teams', 'team decision; not sponsor-approved')
src('SRC-0028', 'SPONSOR_TRANSCRIPT', 'W4 sync transcript (raw)', '28:44–30:30, SPONSOR-B', '2026-09-18',
    'Budget, hard-stop dates and buffers are for the program or portfolio manager and leadership; teams must not see buffer periods', 'raw transcript; not sponsor-confirmed minutes')
src('SRC-0029', 'TEAM_DESIGN_CHOICE', 'docs/erd-v2/NOTES.md', 'ERD v2 follow-ups (25 Sep 2026)', '2026-09-25',
    'Portfolio manager, second leadership user and a team project manager; QA and Security managers as gate approvers on G3A, G3B and G5', 'team draft')
src('SRC-0030', 'SPONSOR_TRANSCRIPT', 'W4 sync transcript (raw)', '23:16, SPONSOR-A', '2026-09-18',
    'Project, team and personnel entities with manager relationships; the program manager staffs teams, the team manager staffs people', 'raw transcript; not sponsor-confirmed minutes')
src('SRC-0031', 'TEAM_DECISION', 'docs/backend-w4-w5/decisions.md', 'Finding F1, decided 28 Sep 2026', '2026-09-28',
    'Reliability works Sunday to Thursday; its windows end on its last working day, not on a Friday (AM-31)', 'team decision; not sponsor-approved')
src('SRC-0032', 'TEAM_DECISION', 'docs/backend-w4-w5/decisions.md', 'Decision E, 29 Sep 2026', '2026-09-29',
    'The cutover sequence C-27 → C-26 → C-31/C-28 is three schedule-bearing dependencies, so an upstream slip reaches the launch forecast (AM-32)',
    'team decision; not sponsor-approved')
src('SRC-0033', 'TEAM_DECISION', 'docs/backend-w4-w5/decisions.md', 'Open item C-25 → C-26, decided 30 Sep 2026', '2026-09-30',
    'Each test exit C-25.1–C-25.5 is a schedule-bearing dependency of the cutover C-26, so a late test exit reaches the launch forecast (AM-34)',
    'team decision; not sponsor-approved')

# AM-33 — neutral titles for the sponsor's documents, by citation ID (the file
# names themselves are not repeated here). The guard rail below fails the build
# if any title or the package text still carries a prohibited term.
AM33_TITLES = {f'SRC-{i:04d}': 'Kickoff sync transcript (raw), part 2' for i in range(1, 11)}   # 28 Aug 2026
AM33_TITLES.update({'SRC-0011': '4 Sep 2026 sync transcript (raw)',
                    'SRC-0012': '4 Sep 2026 sync meeting minutes',
                    'SRC-0013': 'Kickoff meeting minutes'})
am33_titles = []
for sr in R['source_references']:
    if sr['source_ref_id'] in AM33_TITLES:
        assert sr['title'].endswith('.docx'), sr['source_ref_id']     # the original file names, from PKG-0002
        am33_titles.append({'source_ref_id': sr['source_ref_id'], 'to': AM33_TITLES[sr['source_ref_id']]})
        sr['title'] = AM33_TITLES[sr['source_ref_id']]
assert len(am33_titles) == 13, len(am33_titles)      # SRC-0028 and SRC-0030 are written neutral above

ASM = {a['assumption_id']: a for a in R['assumptions']}
def asm(aid, cat, stmt, rat, impact, supersedes=None):
    r = hdrG('assumption_id', aid, stmt[:110]); r.update(statement=stmt, rationale=rat, category_code=cat, state_code='STATED',
                                                         supersedes_assumption_id=supersedes, impact_if_wrong=impact)
    R['assumptions'].append(r); ASM[aid] = r          # a later assumption may supersede this one (AM-34)
    if supersedes: ASM[supersedes]['state_code'] = 'SUPERSEDED'
asm('ASM-0035', 'CAPACITY', 'Fourteen functional teams (T1–T14): the four broadest v0.2 teams are each split into two sibling teams that share one manager; teams of 1–5 people; the content team holds the contract capacity unit',
    'D05 as amended on 28 Sep 2026 makes the fourteen teams the application shows the data’s own teams; membership and ownership follow the application’s split so visible membership is unchanged',
    'Re-split membership or ownership; per-team capacity and resource plans change', 'ASM-0011')
asm('ASM-0036', 'CAPACITY', 'Assignment fractions come from {0.25, 0.5, 0.75, 1.0}, with 1–3 assignments per accepted commitment; a person may be assigned to a commitment of their own team or of a sibling team under the same manager; a person’s project allocation stays with their own team’s resource plan',
    'After the split, 15 of 68 assignments reach a sibling team: the shared manager staffs across both teams, as a manager of two teams would',
    'Move the people or the ownership instead; sibling assignments become loans with their own approval', 'ASM-0017')
asm('ASM-0037', 'GOVERNANCE', 'The schedule buffer policy is held PRIVILEGED: readable by the program manager, a portfolio manager and leadership only',
    'Engineer sponsor, 18 Sep: teams must not see buffer periods because teams will then consume them; the application already restricted it (D06, D10)',
    'Visibility returns to ALL; team managers see the buffer')
asm('ASM-0039', 'DEPENDENCY', 'All dependencies are FINISH_TO_START with lag 0; five are informational (non-schedule-bearing); the cutover sequence (C-27→C-26→C-31/C-28) is three schedule-bearing dependencies (AM-32); the same-gate pairs (C-01/C-02, C-25/C-27) stay expressed through milestone feeding',
    'Decision E, 29 Sep 2026: a slip upstream of the cutover must be able to reach the launch forecast in the what-if (differential analysis, W4 21:48)',
    'Remove the three edges; slips again reach the gates but never the launch forecast', 'ASM-0022')
asm('ASM-0040', 'DEPENDENCY', 'All dependencies are FINISH_TO_START with lag 0; five are informational (non-schedule-bearing); the cutover sequence (C-27→C-26→C-31/C-28, AM-32) and the five test exits into the cutover (C-25.1–C-25.5→C-26, AM-34) are schedule-bearing dependencies; the same-gate pairs (C-01/C-02, C-25/C-27) stay expressed through milestone feeding',
    'Decision of 30 Sep 2026: the cutover waits for every test exit, so a late test exit reaches the launch forecast in the what-if, as a late cutover plan does (decision E)',
    'Remove the five test-exit edges; a late test exit again moves gate G4 but never the launch forecast', 'ASM-0039')
asm('ASM-0038', 'DEPENDENCY', 'Where a v0.2 consuming team was split, the consuming half is the one owning the dependent successor work; outputs every team consumes reach every other team; the remaining consumer links follow the output’s use (AM-26 table)',
    'Keeps each consumer link naming the team that actually needs the output, instead of copying every link to both halves',
    'Consumer links and their acknowledgements are re-pointed')

rsr_ids = next_id('record_sources', 'record_source_id', 'RSR', 4)
ras_ids = next_id('record_assumptions', 'record_assumption_id', 'RAS', 4)
def rsr(tt, tid, sid, field=None, note=None):
    r = hdrL('record_source_id', next(rsr_ids)); r.update(target_entity_type=tt, target_record_id=tid, field_name=field, source_ref_id=sid, note=note)
    R['record_sources'].append(r)
def ras(tt, tid, aid, field=None):
    r = hdrL('record_assumption_id', next(ras_ids)); r.update(target_entity_type=tt, target_record_id=tid, field_name=field, assumption_id=aid)
    R['record_assumptions'].append(r)
for s_ in ('SRC-0027', 'SRC-0028', 'SRC-0029', 'SRC-0030'):
    pass  # source references need no record-source of their own (V-PROV-01 covers governed/link records)
for aid, srcs in [('ASM-0035', ['SRC-0027', 'SRC-0030']), ('ASM-0036', ['SRC-0027']), ('ASM-0037', ['SRC-0028', 'SRC-0027']), ('ASM-0038', ['SRC-0027']), ('ASM-0039', ['SRC-0032'])]:
    for s_ in srcs: rsr('ASSUMPTION', aid, s_)
for old, (_, _, new_id, *_r) in SPLIT.items():
    rsr('TEAM', new_id, 'SRC-0027', note='Team created by the fourteen-team split (AM-26)')
    rsr('TEAM', old, 'SRC-0027', 'display_name', 'Renamed to its half of the split (AM-26)')
    ras('TEAM', new_id, 'ASM-0018', 'standard_day_hours'); ras('TEAM', new_id, 'ASM-0035')
for x in R['record_assumptions']:
    if x['target_entity_type'] == 'TEAM' and x['assumption_id'] == 'ASM-0011': x['assumption_id'] = 'ASM-0035'
    if x['target_entity_type'] == 'ASSIGNMENT' and x['assumption_id'] == 'ASM-0017': x['assumption_id'] = 'ASM-0036'
for rid in MOVE: rsr('RESOURCE', rid, 'SRC-0027', 'team_id', 'Member of the new sibling team (AM-26)')
for cid in OWNER: rsr('COMMITMENT', cid, 'SRC-0027', 'owner_team_id', 'Owned by the new sibling team (AM-26)')
rsr('PRODUCT_READINESS_REQUIREMENT', 'RQ-0007', 'SRC-0027', 'responsible_team_id', 'Platform readiness moves to Platform Engineering (AM-26)')
rsr('IMPEDIMENT', 'IMP-0005', 'SRC-0027', 'blocking_team_id', 'The compliance hold now names the Compliance team (AM-26)')
for tid, ra in NEW_TM_RA.items(): rsr('ROLE_ASSIGNMENT', ra, 'SRC-0027', note='Manager of both sibling teams (AM-26)')
for r in PFM_EXTRA: rsr('ROLE_ASSIGNMENT', r['role_assignment_id'], 'SRC-0029', note='Scope widened to the split half (AM-29)')
for rid, *_x in APP_RA: rsr('ROLE_ASSIGNMENT', rid, 'SRC-0029', note='Carried from the application (AM-29)')
for uid in ('USR-030', 'USR-031', 'USR-032'): rsr('USER', uid, 'SRC-0029', note='Carried from the application (AM-29)')
for cc in R['commitment_consumers']:
    if cc['commitment_consumer_id'] in cc_template:
        rsr('COMMITMENT_CONSUMER', cc['commitment_consumer_id'], 'SRC-0027', note=f"Added by the split (AM-26); history copied from {cc_template[cc['commitment_consumer_id']]}")
        ras('COMMITMENT_CONSUMER', cc['commitment_consumer_id'], 'ASM-0038', 'consumer_team_id')
RE_POINTED = [cc['commitment_consumer_id'] for cc in R['commitment_consumers'] if cc['commitment_consumer_id'] not in cc_template
              and cc['consumer_team_id'] in NEW_TM_RA]
for ccid in RE_POINTED: ras('COMMITMENT_CONSUMER', ccid, 'ASM-0038', 'consumer_team_id')
rsr('CONSTRAINT', 'CN-0003', 'SRC-0028', 'visibility_code', 'Buffer visibility restricted (AM-28)')
ras('CONSTRAINT', 'CN-0003', 'ASM-0037', 'visibility_code')
for x in am31_commitments:
    rsr('COMMITMENT', x['commitment_id'], 'SRC-0031', 'planned_end', f"Ends on Thursday {x['to']}, Reliability's last working day (AM-31); was {x['from']}")
    ras('COMMITMENT', x['commitment_id'], 'ASM-0012', 'planned_end')
for x in am31_assignments:
    rsr('ASSIGNMENT', x['assignment_id'], 'SRC-0031', 'effective_to', f"Ends with {x['commitment_id']} on {x['to']} (AM-31); was {x['from']}")
for x in am32_deps:
    rsr('DEPENDENCY', x['dependency_id'], 'SRC-0032', note=f"The cutover sequence {x['predecessor']} → {x['successor']} as a dependency (AM-32)")
    ras('DEPENDENCY', x['dependency_id'], 'ASM-0039', 'lag_days')
    ras('DEPENDENCY', x['dependency_id'], 'ASM-0027', 'state_code')
for x in am34_deps:
    rsr('DEPENDENCY', x['dependency_id'], 'SRC-0033', note=f"The test exit {x['predecessor']} gates the cutover {x['successor']} (AM-34)")
    ras('DEPENDENCY', x['dependency_id'], 'ASM-0040', 'lag_days')
    ras('DEPENDENCY', x['dependency_id'], 'ASM-0027', 'state_code')
# ASM-0040's own sources, appended last so no existing record ID shifts. As in
# AM-32, the older dependencies keep their links to the superseded statements
# (lossless history, D10); only the new edges cite ASM-0040.
for s_ in ('SRC-0032', 'SRC-0033'): rsr('ASSUMPTION', 'ASM-0040', s_)

# ==========================================================================
# AM-30 — package header and lineage.
# ==========================================================================
d['package']['package_id'] = 'PKG-0003'
d['package']['parent_package_id'] = 'PKG-0002'
d['package']['schema_version'] = 'ripple-logical-0.3'
d['package']['description'] = ('Golden baseline v3 (fourteen-team upgrade of PKG-0002): one synthetic private-label fastener line '
                               '("Ferrogrip", a fictional brand) launched on a synthetic web storefront by fourteen synthetic teams, '
                               'snapshot as of 2027-03-05. Contains no data, team, person, system, process or metric of the sponsor (AM-33).')
li = R['launch_initiatives'][0]
li['description'] = li['description'].replace('ten synthetic teams', 'fourteen synthetic teams')
for coll in ('record_sources', 'record_assumptions'):
    for x in R[coll]:
        if x['target_entity_type'] == 'DATA_PACKAGE' and x['target_record_id'] == 'PKG-0002':
            x['target_record_id'] = 'PKG-0003'

# ==========================================================================
# Guard rails before writing.
# ==========================================================================
IDF = {'teams': 'team_id', 'users': 'user_id', 'role_assignments': 'role_assignment_id', 'resources': 'resource_id',
       'commitments': 'commitment_id', 'commitment_consumers': 'commitment_consumer_id', 'handoffs': 'handoff_id',
       'record_sources': 'record_source_id', 'record_assumptions': 'record_assumption_id', 'status_history': 'status_history_id',
       'assumptions': 'assumption_id', 'source_references': 'source_ref_id'}
for coll, idf in IDF.items():
    ids = [r[idf] for r in R[coll]]; dup = [k for k, v in Counter(ids).items() if v > 1]
    assert not dup, f'duplicate ids in {coll}: {dup}'
team_ids = set(T)
assert len(team_ids) == 14, team_ids
for r in R['resources']: assert r['team_id'] in team_ids
for c in R['commitments']: assert c['owner_team_id'] in team_ids
pairs = Counter((c2['commitment_id'], c2['consumer_team_id']) for c2 in R['commitment_consumers'])
assert all(v == 1 for v in pairs.values()), [k for k, v in pairs.items() if v > 1]
for c2 in R['commitment_consumers']:
    assert c2['consumer_team_id'] in team_ids and c2['consumer_team_id'] != owner(c2['commitment_id']), c2
for cid in BROADCAST:
    got = {c2['consumer_team_id'] for c2 in R['commitment_consumers'] if c2['commitment_id'] == cid}
    assert got == team_ids - {owner(cid)}, (cid, sorted(team_ids - {owner(cid)} - got))
for h in R['handoffs']:
    dp = DEPX[h['dependency_id']]
    assert owner(dp['predecessor_commitment_id']) != owner(dp['successor_commitment_id']), f"{h['handoff_id']} is intra-team"
for t in team_ids: tm_ra_of(t)                     # exactly one active manager per team at the snapshot
import datetime as _dt
SUN_THU = {t['team_id'] for t in R['teams'] if t['working_week_pattern_code'] == 'SUN_THU'}
_workday = lambda iso: _dt.date.fromisoformat(iso).isoweekday() in (7, 1, 2, 3, 4)     # Sunday..Thursday
for c in R['commitments']:
    if c['owner_team_id'] in SUN_THU:
        assert _workday(c['planned_start']) and _workday(c['planned_end']), f"{c['commitment_id']} window is off its team's week"
for a in R['assignments']:
    if owner(a['commitment_id']) in SUN_THU:
        assert _workday(a['effective_from']) and _workday(a['effective_to']), f"{a['assignment_id']} window is off its team's week"
blob = json.dumps(d)
assert 'ten synthetic teams' not in blob, 'stale ten-team text remains'
# AM-33: no prohibited term (verification/prohibited_terms.sha256) in any string
# of the package, with words split at case changes, digits and punctuation, so a
# name inside a file name ("TeamXxxx_Meeting") is caught too.
import hashlib
_HASHES = {l.strip() for l in (ROOT / 'verification' / 'prohibited_terms.sha256').read_text().splitlines() if l.strip() and not l.startswith('#')}
_words = set(re.findall(r'[A-Z]?[a-z]+|[A-Z]+(?![a-z])', blob))
_hits = sorted(w[0] + '*' * (len(w) - 1) for w in _words if hashlib.sha256(w.lower().encode()).hexdigest() in _HASHES)
assert not _hits, f'prohibited terms in the package: {_hits}'

after = {k: len(v) for k, v in R.items()}
print('collection changes:')
for k in sorted(set(before) | set(after)):
    if before.get(k) != after.get(k):
        print(f'  {k}: {before.get(k)} -> {after.get(k)}  (delta {after.get(k, 0) - before.get(k, 0)})')
print(f'acting roles re-pointed: {remapped}; consumer links added: {len(new_cc)}; re-pointed to a new team: {len(RE_POINTED)}')
total = sum(after.values()) + sum(len(v) for v in REF.values()) + 1
print('total rows incl. package header:', total)
DST.write_text(json.dumps(d, indent=1))
print(f'written {DST}')

# --------------------------------------------------------------------------
# Import mapping and upgrade report (D05: keep the ten legacy team IDs in an
# explicit mapping; D10: ID maps and an import report). Both derived here.
# --------------------------------------------------------------------------
import csv
MAP_DIR = ROOT / 'data' / 'mappings'; MAP_DIR.mkdir(parents=True, exist_ok=True)
P2 = json.loads(SRC.read_text())['records']
legacy_name = {t['team_id']: t['display_name'] for t in P2['teams']}
with (MAP_DIR / 'legacy_team_map.csv').open('w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['legacy_team_id', 'legacy_display_name', 'team_id', 'team_display_name', 'relation', 'shared_manager_user_id'])
    for lt in sorted(legacy_name):
        if lt in SPLIT:
            mgr = tm_ra_of(lt)['user_id']
            w.writerow([lt, legacy_name[lt], lt, TEAMNAME[lt], 'SPLIT_RETAINS_ID', mgr])
            w.writerow([lt, legacy_name[lt], SIBLING[lt], TEAMNAME[SIBLING[lt]], 'SPLIT_NEW_TEAM', mgr])
        else:
            w.writerow([lt, legacy_name[lt], lt, TEAMNAME[lt], 'UNCHANGED', tm_ra_of(lt)['user_id']])
p2c = {c['commitment_consumer_id']: c['consumer_team_id'] for c in P2['commitment_consumers']}
report = {
    'package': 'PKG-0003', 'parent': 'PKG-0002', 'generated_by': 'scripts/upgrade_pkg0002_to_pkg0003.py',
    'teams_added': [{'team_id': SIBLING[o], 'split_from': o, 'shared_manager_user_id': tm_ra_of(o)['user_id']} for o in SPLIT],
    'teams_renamed': [{'team_id': o, 'from': legacy_name[o], 'to': TEAMNAME[o]} for o in SPLIT],
    'resources_moved': [{'resource_id': r, 'from': [o for o in SPLIT if SIBLING[o] == t][0], 'to': t} for r, t in sorted(MOVE.items())],
    'commitments_reowned': [{'commitment_id': c_, 'from': [o for o in SPLIT if SIBLING[o] == t][0], 'to': t} for c_, t in sorted(OWNER.items())],
    'requirements_reassigned': [{'requirement_id': 'RQ-0007', 'from': 'TM-07', 'to': 'TM-12'}],
    'impediments_reassigned': [{'impediment_id': 'IMP-0005', 'field': 'blocking_team_id', 'from': 'TM-10', 'to': 'TM-14'}],
    'consumers_repointed': [{'commitment_consumer_id': c2['commitment_consumer_id'], 'commitment_id': c2['commitment_id'],
                             'from': p2c[c2['commitment_consumer_id']], 'to': c2['consumer_team_id']}
                            for c2 in R['commitment_consumers'] if c2['commitment_consumer_id'] in p2c and p2c[c2['commitment_consumer_id']] != c2['consumer_team_id']],
    'consumers_added': [{'commitment_consumer_id': c2['commitment_consumer_id'], 'commitment_id': c2['commitment_id'], 'consumer_team_id': c2['consumer_team_id'],
                         'ack_state_code': c2['ack_state_code'], 'history_copied_from': cc_template[c2['commitment_consumer_id']]}
                        for c2 in R['commitment_consumers'] if c2['commitment_consumer_id'] in cc_template],
    'handoffs_restored': sorted(RESTORE_HO),
    'role_assignments_added': [r['role_assignment_id'] for r in R['role_assignments'] if int(r['role_assignment_id'][3:]) > 30],
    'users_added': ['USR-030', 'USR-031', 'USR-032'],
    'acting_roles_repointed': remapped,
    'sibling_team_assignments': sorted(a['assignment_id'] for a in R['assignments']
                                       if {r['resource_id']: r['team_id'] for r in R['resources']}[a['resource_id']] != owner(a['commitment_id'])),
    'assumptions': {'added': ['ASM-0035', 'ASM-0036', 'ASM-0037', 'ASM-0038'], 'superseded': {'ASM-0011': 'ASM-0035', 'ASM-0017': 'ASM-0036'}},
    'constraints_changed': [{'constraint_id': 'CN-0003', 'field': 'visibility_code', 'from': 'ALL', 'to': 'PRIVILEGED'}],
    'windows_corrected': {'amendment': 'AM-31', 'commitments': am31_commitments, 'assignments': am31_assignments},
    'dependencies_added': {'amendment': 'AM-32', 'dependencies': am32_deps, 'assumptions': {'added': ['ASM-0039'], 'superseded': {'ASM-0022': 'ASM-0039'}}},
    'test_exits_gate_cutover': {'amendment': 'AM-34', 'dependencies': am34_deps, 'assumptions': {'added': ['ASM-0040'], 'superseded': {'ASM-0039': 'ASM-0040'}}},
    'source_titles_neutral': {'amendment': 'AM-33', 'titles': am33_titles, 'written_neutral': ['SRC-0028', 'SRC-0030']},
    'row_counts': {'before': before, 'after': after},
}
(MAP_DIR / 'pkg0003_upgrade_report.json').write_text(json.dumps(report, indent=1, ensure_ascii=False) + '\n')
print(f"written {MAP_DIR / 'legacy_team_map.csv'} and {MAP_DIR / 'pkg0003_upgrade_report.json'}")

# ==========================================================================
# AM-35 — the calendar moves to autumn 2026 (19 Nov 2026, product owner).
# Applied last: the guard rails and the report above ran on the dates every
# earlier amendment was decided in; the shift keeps every interval and weekday.
# ==========================================================================
import datetime as _dtm
AM35_DAYS = -105                                   # 15 weeks: weekdays and working weeks hold
_ISO27 = re.compile(r'2027-\d{2}-\d{2}')            # synthetic dates only; 2026 source dates are real
def am35_text(s_):
    return _ISO27.sub(lambda m_: (_dtm.date.fromisoformat(m_.group(0)) + _dtm.timedelta(days=AM35_DAYS)).isoformat(), s_)
def _am35(x):
    """Every synthetic date, wherever it sits (fields and text), moved exactly once:
    the structure is shifted as one serialized text, so a record shared by two
    collections cannot be moved twice."""
    return json.loads(am35_text(json.dumps(x)))
src('SRC-0034', 'TEAM_DECISION', 'docs/backend-w4-w5/decisions.md', 'Calendar moved to autumn 2026, decided 19 Nov 2026', '2026-11-19',
    "Every synthetic date moves back 15 weeks so the demo uses this autumn's dates; the data stays synthetic (AM-35)",
    'product owner decision; not sponsor-approved')
asm('ASM-0041', 'SCOPE', 'Synthetic launch calendar placed around the presentation: work from 28 Sep 2026, snapshot 20 Nov 2026, go-live 8 Jan 2027',
    "Product owner, 19 Nov 2026: a demo is easier to follow in this autumn's dates; the app still labels the workspace synthetic, so the dates are not read as the engagement's own plan",
    'All dates shift by a constant', 'ASM-0001')
asm('ASM-0042', 'DURATION', "Thanksgiving, Christmas and New Year's Day fall inside the launch window and are company holidays (D01); a planned end, checkpoint or target that fell on one is on the working day before",
    'The calendar moved to autumn 2026 (AM-35); the company calendar observes six holidays',
    'Windows shift by up to two days', 'ASM-0007')
rsr('ASSUMPTION', 'ASM-0041', 'SRC-0034'); rsr('ASSUMPTION', 'ASM-0042', 'SRC-0034')
for x in R['record_assumptions']:
    if x['assumption_id'] == 'ASM-0001': x['assumption_id'] = 'ASM-0041'
    if x['assumption_id'] == 'ASM-0007': x['assumption_id'] = 'ASM-0042'
_latest = max(_ISO27.findall(json.dumps(d)))
d = _am35(d); R = d['records']
_dates = re.findall(r'20\d\d-\d{2}-\d{2}', json.dumps(d))
assert max(_dates) == am35_text(_latest) <= '2027-01-31', ('a date was not moved', max(_dates))
assert all(sr['source_date'] < '2027' for sr in R['source_references']), 'a source date moved'
# A plan ends before a company holiday, not on it: every planned end, window end,
# checkpoint and target date that now falls on Thanksgiving, Christmas or New
# Year's Day moves to the working day before (Thu 24 Dec, Thu 31 Dec, Wed 25 Nov),
# as a planner would have written it. Starts are untouched (none falls on one).
_HOLI = {'2026-11-26', '2026-12-25', '2027-01-01'}
_ENDS = {'planned_end', 'effective_to', 'planned_date', 'target_resolution_date'}
def _before(day):
    x = _dtm.date.fromisoformat(day) - _dtm.timedelta(days=1)
    while x.isoweekday() > 5 or x.isoformat() in _HOLI: x -= _dtm.timedelta(days=1)
    return x.isoformat()
am35_rolled = []
for coll, rows in R.items():
    for r_ in rows:
        for k_ in _ENDS & set(r_):
            if isinstance(r_[k_], str) and r_[k_] in _HOLI:
                am35_rolled.append({'collection': coll, 'field': k_, 'id': next(iter(r_.values())), 'from': r_[k_], 'to': _before(r_[k_])})
                r_[k_] = _before(r_[k_])
# Two authored rules stay true after that move. AM-08: a commitment's effort is its
# staffing (fraction x inclusive calendar weeks, in half person-weeks), so a commitment
# whose staffing lost a holiday is re-derived. AM-20 (CN-0004, ratio 1.0): the integrated
# QA window C-25 is no shorter, in weekdays, than the longest build its test exits
# validate (C-21, 20 days); ending on Thu 31 Dec instead of New Year's Day cost it one,
# so it opens one working day earlier, Fri 4 Dec (its test exits still start 7 Dec).
_asg = defaultdict(list)
for a_ in R['assignments']: _asg[a_['commitment_id']].append(a_)
_rolled_c = {x['id'] for x in am35_rolled if x['collection'] == 'assignments'}
am35_effort = []
for c in R['commitments']:
    if c['state_code'] == 'CANCELLED' or not any(a_['assignment_id'] in _rolled_c for a_ in _asg[c['commitment_id']]): continue
    tot = sum(a_['effort_fraction'] * ((_dtm.date.fromisoformat(a_['effective_to']) - _dtm.date.fromisoformat(a_['effective_from'])).days + 1) / 7
              for a_ in _asg[c['commitment_id']])
    calc = round(tot * 2) / 2
    if calc != c['planned_effort_value']:
        am35_effort.append({'commitment_id': c['commitment_id'], 'from': c['planned_effort_value'], 'to': calc})
        c['planned_effort_value'] = calc
_C = {c['commitment_id']: c for c in R['commitments']}
assert _C['CMT-0025']['planned_start'] == '2026-12-07' and _C['CMT-0025']['planned_end'] == '2026-12-31'
_C['CMT-0025']['planned_start'] = '2026-12-04'
am35_effort.append({'commitment_id': 'CMT-0025', 'field': 'planned_start', 'from': '2026-12-07', 'to': '2026-12-04'})
# I-10: a window outside its phase needs an approved exception (as APR-0044 does for
# C-14). The phase itself keeps 7 Dec, so the timeline's phase lanes do not change.
assert not any(a_['approval_id'] == 'APR-0051' for a_ in R['approvals'])
_apr = {k_: v_ for k_, v_ in next(a_ for a_ in R['approvals'] if a_['approval_id'] == 'APR-0044').items()}
_apr.update(approval_id='APR-0051', target_record_id='CMT-0025', created_at='2026-11-20T17:00:00Z', as_of='2026-11-20T17:00:00Z',
            rationale="Integrated test exit opens on Fri 4 Dec, one working day before L7, so it stays as long as the build it validates (CN-0004) now that New Year's Day falls on its last day (AM-35)")
R['approvals'].append(_apr)
rsr('APPROVAL', 'APR-0051', 'SRC-0034')
R['record_sources'][-1] = _am35(R['record_sources'][-1])     # written after the shift: its stamp moves too
am35_effort.append({'approval_id': 'APR-0051', 'kind': 'PHASE_WINDOW_EXCEPTION', 'target': 'CMT-0025'})
for c in R['commitments']:
    assert c['planned_start'] <= c['planned_end'] and c['planned_end'] not in _HOLI, c['commitment_id']

# ==========================================================================
# AM-36 — dates written inside sentences move too (20 Nov 2026, product owner).
# AM-35 moved every ISO date (2027-03-10), but thirteen sentences name their
# dates in words ("forecast (10 Mar)", "8–19 Mar", "Fri 5 Mar 2027"), so after
# the move a blocker on a November deliverable still spoke of March. Found by
# the product owner reading the live notifications. The same 105 days apply;
# a weekday written in front of a date still holds (15 whole weeks). Applied to
# exactly the fields listed, each of which must change: dates the package names
# in the real project calendar (meetings and decisions of Sep-Nov 2026) and the
# records AM-35 wrote in the new dates are not touched.
# ==========================================================================
_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
_WORDS = re.compile(r'\b(\d{1,2})(?:\s*([–-])\s*(\d{1,2}))?\s+(Jan|Feb|Mar|Apr|May|Jun)\b(\s+2027)?')
def _am36_day(day, mon):
    return _dtm.date(2027, _MON.index(mon) + 1, int(day)) + _dtm.timedelta(days=AM35_DAYS)
def am36_text(s_):
    def rep(m_):
        a = _am36_day(m_.group(1), m_.group(4))
        if m_.group(3):
            b = _am36_day(m_.group(3), m_.group(4))
            left = f"{a.day} {_MON[a.month - 1]}" if a.month != b.month else f"{a.day}"
            out = f"{left}{m_.group(2)}{b.day} {_MON[b.month - 1]}"
        else:
            b, out = a, f"{a.day} {_MON[a.month - 1]}"
        return out + (f" {b.year}" if m_.group(5) else '')
    return _WORDS.sub(rep, s_)
AM36_FIELDS = {('assumptions', 'ASM-0005'): ('display_name', 'statement'), ('assumptions', 'ASM-0009'): ('display_name', 'statement'),
               ('assumptions', 'ASM-0023'): ('display_name', 'statement'), ('assumptions', 'ASM-0024'): ('display_name', 'statement'),
               ('assumptions', 'ASM-0031'): ('display_name', 'statement'), ('users', 'USR-021'): ('display_name',),
               ('progress_updates', 'PU-0013'): ('narrative',), ('progress_updates', 'PU-0030'): ('narrative',),
               ('impediments', 'IMP-0001'): ('description',), ('impediments', 'IMP-0003'): ('description',),
               ('impediments', 'IMP-0004'): ('description',), ('impediments', 'IMP-0005'): ('description',),
               ('impediments', 'IMP-0007'): ('description',)}
am36_changed = []
for (coll, rid), fields in AM36_FIELDS.items():
    row = next(r_ for r_ in R[coll] if next(iter(r_.values())) == rid)
    for f_ in fields:
        new = am36_text(row[f_])
        assert new != row[f_], ('AM-36 found no date to move', rid, f_)
        am36_changed.append({'collection': coll, 'id': rid, 'field': f_, 'from': row[f_], 'to': new})
        row[f_] = new
# Nothing in the listed sentences still names a spring 2027 date.
assert not any(_WORDS.search(x['to']) and _WORDS.search(x['to']).group(4) in ('Feb', 'Mar', 'Apr', 'May', 'Jun') for x in am36_changed), am36_changed
DST.write_text(json.dumps(d, indent=1))
report['calendar_shift'] = {'amendment': 'AM-35', 'days': AM35_DAYS, 'snapshot_at': d['package']['snapshot_at'],
                            'assumptions': {'added': ['ASM-0041', 'ASM-0042'], 'superseded': {'ASM-0001': 'ASM-0041', 'ASM-0007': 'ASM-0042'}},
                            'sources_added': ['SRC-0034'], 'off_holidays': am35_rolled, 'kept_rules': am35_effort,
                            'dates_in_words': {'amendment': 'AM-36', 'changed': am36_changed}}
report['row_counts']['after'] = {k: len(v) for k, v in R.items()}
report = _am35(report)
(MAP_DIR / 'pkg0003_upgrade_report.json').write_text(json.dumps(report, indent=1, ensure_ascii=False) + '\n')
print(f"AM-35: every synthetic date moved {AM35_DAYS} days; {len(am35_rolled)} planned dates moved off a holiday; snapshot {d['package']['snapshot_at']}; written {DST}")
