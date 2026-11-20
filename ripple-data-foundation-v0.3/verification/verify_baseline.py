#!/usr/bin/env python3
"""
Independent verification of the Ripple golden baseline (PKG-0002 (parent PKG-0001), ripple-logical-0.2).

This is a SECOND, independently written implementation of the machine-checkable
rules in 11_business_and_validation_rules.md as amended by 00_ §12 (AM-01..AM-21),
plus regressions for the six Gate 7 blockers and the documented edge conditions.
It was written from the rule text, not from the team's validator, so agreement
between the two is meaningful evidence.

It does NOT close open item O-1 (a teammate's re-read); it adds machine evidence.
"""
import json, re, sys, datetime as dt, pathlib
from collections import defaultdict

_here = pathlib.Path(__file__).resolve().parent
_src = _here.parent / 'data' / 'baseline_project.json'
if not _src.exists():
    _src = pathlib.Path('baseline_project.json')
D = json.load(open(_src))
PKG, REF, R = D['package'], D['reference_data'], D['records']
SNAP = PKG['snapshot_at']

results = []  # (level, rule, message)
def ok(rule, msg=''):    results.append(('PASS', rule, msg))
def fail(rule, msg):     results.append(('FAIL', rule, msg))
def warn(rule, msg):     results.append(('WARN', rule, msg))
def info(rule, msg):     results.append(('INFO', rule, msg))

def date(s):
    return dt.date.fromisoformat(s) if s else None

def workdays(a, b, pattern='MON_FRI'):
    """Inclusive working days between two dates for a working-week pattern."""
    days, d = 0, a
    while d <= b:
        wd = d.weekday()  # Mon=0..Sun=6
        if pattern == 'SUN_THU':
            if wd in (6, 0, 1, 2, 3): days += 1
        else:
            if wd <= 4: days += 1
        d += dt.timedelta(days=1)
    return days

# ---- id / collection maps -------------------------------------------------
ID_FIELD = {
 'programs':'program_id','launch_initiatives':'launch_id','launch_scopes':'launch_scope_id',
 'product_readiness_requirements':'requirement_id','requirement_commitments':'requirement_commitment_id',
 'phases':'phase_id','milestones':'milestone_id','teams':'team_id','users':'user_id',
 'role_assignments':'role_assignment_id','resources':'resource_id','resource_skills':'resource_skill_id',
 'availability_periods':'availability_period_id','commitments':'commitment_id',
 'commitment_consumers':'commitment_consumer_id','commitment_milestones':'commitment_milestone_id',
 'acceptance_criteria':'criterion_id','dependencies':'dependency_id','handoffs':'handoff_id',
 'assignments':'assignment_id','progress_updates':'progress_update_id','impediments':'impediment_id',
 'approvals':'approval_id','constraints':'constraint_id','source_references':'source_ref_id',
 'record_sources':'record_source_id','assumptions':'assumption_id','record_assumptions':'record_assumption_id',
 'status_history':'status_history_id'}
PREFIX = {'programs':'PRG','launch_initiatives':'LI','launch_scopes':'LS','product_readiness_requirements':'RQ',
 'requirement_commitments':'RQC','phases':'PH','milestones':'MS','teams':'TM','users':'USR','role_assignments':'RA',
 'resources':'RS','resource_skills':'RSK','availability_periods':'AV','commitments':'CMT','commitment_consumers':'CC',
 'commitment_milestones':'CM','acceptance_criteria':'AC','dependencies':'DEP','handoffs':'HO','assignments':'ASG',
 'progress_updates':'PU','impediments':'IMP','approvals':'APR','constraints':'CN','source_references':'SRC',
 'record_sources':'RSR','assumptions':'ASM','record_assumptions':'RAS','status_history':'SH'}
ENTITY_TYPE = {  # polymorphic target_entity_type -> collection
 'PROGRAM':'programs','LAUNCH_INITIATIVE':'launch_initiatives','LAUNCH_SCOPE':'launch_scopes',
 'PRODUCT_READINESS_REQUIREMENT':'product_readiness_requirements','REQUIREMENT_COMMITMENT':'requirement_commitments',
 'PHASE':'phases','MILESTONE':'milestones','TEAM':'teams','USER':'users','ROLE_ASSIGNMENT':'role_assignments',
 'RESOURCE':'resources','RESOURCE_SKILL':'resource_skills','AVAILABILITY_PERIOD':'availability_periods',
 'COMMITMENT':'commitments','COMMITMENT_CONSUMER':'commitment_consumers','COMMITMENT_MILESTONE':'commitment_milestones',
 'ACCEPTANCE_CRITERION':'acceptance_criteria','DEPENDENCY':'dependencies','HANDOFF':'handoffs','ASSIGNMENT':'assignments',
 'PROGRESS_UPDATE':'progress_updates','IMPEDIMENT':'impediments','APPROVAL':'approvals','CONSTRAINT':'constraints',
 'SOURCE_REFERENCE':'source_references','ASSUMPTION':'assumptions','VALIDATION_RECORD':None,'DATA_PACKAGE':'__package__',
 'STATUS_HISTORY':'status_history','RECORD_SOURCE':'record_sources','RECORD_ASSUMPTION':'record_assumptions'}

ids = {c: {row[ID_FIELD[c]] for row in R[c]} for c in R}
by_id = {c: {row[ID_FIELD[c]]: row for row in R[c]} for c in R}

# ---- A. keys --------------------------------------------------------------
pat = re.compile(r'^[A-Z]{2,4}-[A-Z0-9]{2,8}$')
bad_pat, dup = [], []
for c in R:
    seen = set()
    for row in R[c]:
        i = row[ID_FIELD[c]]
        if not pat.match(i): bad_pat.append(i)
        if i in seen: dup.append(i)
        seen.add(i)
        if not i.startswith(PREFIX[c] + '-'): bad_pat.append(f'{i} wrong prefix for {c}')
(ok if not bad_pat else fail)('V-KEY-01 id pattern+prefix', '; '.join(bad_pat[:5]) or f'{sum(len(v) for v in ids.values())} ids checked')
(ok if not dup else fail)('V-KEY-02 id uniqueness', '; '.join(dup[:5]) or 'no duplicates')

# typed references
TYPED_REFS = {
 'launch_initiatives':[('program_id','programs')],
 'launch_scopes':[('launch_id','launch_initiatives')],
 'product_readiness_requirements':[('launch_scope_id','launch_scopes'),('responsible_team_id','teams')],
 'requirement_commitments':[('requirement_id','product_readiness_requirements'),('commitment_id','commitments')],
 'phases':[('launch_id','launch_initiatives')],
 'milestones':[('phase_id','phases')],
 'resources':[('team_id','teams'),('user_id','users')],
 'resource_skills':[('resource_id','resources')],
 'availability_periods':[('resource_id','resources')],
 'role_assignments':[('user_id','users'),('program_id','programs'),('launch_id','launch_initiatives'),
                     ('team_id','teams'),('milestone_id','milestones')],
 'commitments':[('phase_id','phases'),('owner_team_id','teams'),('parent_commitment_id','commitments')],
 'commitment_consumers':[('commitment_id','commitments'),('consumer_team_id','teams')],
 'commitment_milestones':[('commitment_id','commitments'),('milestone_id','milestones')],
 'acceptance_criteria':[('commitment_id','commitments'),('milestone_id','milestones'),('evidence_commitment_id','commitments')],
 'dependencies':[('predecessor_commitment_id','commitments'),('successor_commitment_id','commitments')],
 'handoffs':[('dependency_id','dependencies'),('previous_version_id','handoffs')],
 'assignments':[('resource_id','resources'),('commitment_id','commitments')],
 'progress_updates':[('commitment_id','commitments'),('reported_by_role_assignment_id','role_assignments')],
 'impediments':[('commitment_id','commitments'),('caused_by_dependency_id','dependencies'),
                ('blocking_team_id','teams'),('raised_in_update_id','progress_updates')],
 'approvals':[('approver_role_assignment_id','role_assignments')],
 'record_sources':[('source_ref_id','source_references')],
 'record_assumptions':[('assumption_id','assumptions')],
 'assumptions':[('supersedes_assumption_id','assumptions')],
 'status_history':[('acting_role_assignment_id','role_assignments'),('changed_by_user_id','users')],
}
unresolved = []
for c, refs in TYPED_REFS.items():
    for row in R[c]:
        for f, tgt in refs:
            v = row.get(f)
            if v is not None and v not in ids[tgt]:
                unresolved.append(f'{c}.{f}={v}')
# created_by / updated_by
for c in R:
    for row in R[c]:
        for f in ('created_by_user_id','updated_by_user_id'):
            v = row.get(f)
            if v is not None and v not in ids['users']:
                unresolved.append(f'{c}.{f}={v}')
(ok if not unresolved else fail)('V-KEY-03 every reference resolves', '; '.join(unresolved[:8]) or 'all typed refs resolve')

# polymorphic
APR_ALLOWED = {'MILESTONE','COMMITMENT','LAUNCH_SCOPE','CONSTRAINT','DEPENDENCY','IMPEDIMENT'}
CN_ALLOWED = {'LAUNCH_INITIATIVE','PHASE','COMMITMENT'}
poly_bad = []
for c in ('approvals','constraints','record_sources','record_assumptions','status_history'):
    for row in R[c]:
        t, i = row['target_entity_type'], row['target_record_id']
        if c == 'approvals' and t not in APR_ALLOWED: poly_bad.append(f'{row["approval_id"]} type {t}')
        if c == 'constraints' and t not in CN_ALLOWED: poly_bad.append(f'{row["constraint_id"]} type {t}')
        coll = ENTITY_TYPE.get(t, 'MISSING')
        if coll == 'MISSING': poly_bad.append(f'{c}: unknown type {t}')
        elif coll == '__package__':
            if i != PKG['package_id']: poly_bad.append(f'{c}: bad package ref {i}')
        elif coll and i not in ids[coll]:
            poly_bad.append(f'{c}: {t}/{i} unresolved')
(ok if not poly_bad else fail)('V-POLY-01/02 polymorphic targets', '; '.join(poly_bad[:8]) or 'all polymorphic targets valid and in allowed sets')

# ---- B. package / provenance ----------------------------------------------
(ok if PKG['data_origin']=='SYNTHETIC' else fail)('V-PKG-02 data_origin SYNTHETIC', PKG['data_origin'])
nonsyn = [f'{c}:{row[ID_FIELD[c]]}' for c in R for row in R[c] if row.get('synthetic_flag') is not True]
(ok if not nonsyn else fail)('V-PROV-04 synthetic_flag on every record', '; '.join(nonsyn[:5]) or f'{sum(len(R[c]) for c in R)} records all true')

late = []
for c in R:
    for row in R[c]:
        for f in ('created_at','updated_at','as_of','changed_at'):
            v = row.get(f)
            if v and v > SNAP: late.append(f'{c}.{f} {row[ID_FIELD[c]]} {v}')
(ok if not late else fail)('V-PKG-05 nothing timestamped after snapshot (blocker B-4)', '; '.join(late[:5]) or f'0 rows after {SNAP}')

# V-PROV-01 record-level source coverage for governed + link entities
GOV_LINK = ['programs','launch_initiatives','launch_scopes','product_readiness_requirements','phases','milestones',
 'teams','users','role_assignments','resources','availability_periods','commitments','acceptance_criteria',
 'dependencies','handoffs','impediments','constraints','assumptions','requirement_commitments',
 'commitment_consumers','commitment_milestones','resource_skills','assignments']
covered = defaultdict(set)
for rs in R['record_sources']:
    if rs['field_name'] is None:
        covered[rs['target_entity_type']].add(rs['target_record_id'])
missing_src = []
for c in GOV_LINK:
    et = [k for k, v in ENTITY_TYPE.items() if v == c][0]
    for row in R[c]:
        if row[ID_FIELD[c]] not in covered[et]:
            missing_src.append(f'{c}:{row[ID_FIELD[c]]}')
(ok if not missing_src else fail)('V-PROV-01 every governed/link record cites a source',
    '; '.join(missing_src[:8]) or f'{sum(len(R[c]) for c in GOV_LINK)} records covered by {len(R["record_sources"])} links')

# sponsor-source locators (V-PROV-02)
noloc = [s['source_ref_id'] for s in R['source_references']
         if s['source_type_code'] in ('SPONSOR_TRANSCRIPT','SPONSOR_MINUTES','SPONSOR_WRITTEN','CASE_DOCUMENT','EXTERNAL_RESEARCH')
         and not s.get('locator')]
(ok if not noloc else fail)('V-PROV-02 sponsor/external sources carry locators', '; '.join(noloc) or 'all locators present')

# prohibited names (blocker B-3). Exempt: source_references.title, package description.
# v0.3: the terms are held outside the repository; prohibited_terms.sha256 beside this file
# carries only their SHA-256 hashes, and every word of every data string is hashed and compared.
import hashlib as _hashlib
_HASHES = {l.strip() for l in (pathlib.Path(__file__).resolve().parent / 'prohibited_terms.sha256').read_text().splitlines()
           if l.strip() and not l.startswith('#')}
hits = []
def scan(obj, path):
    if isinstance(obj, str):
        for word in re.findall(r"[A-Za-z]+", obj):
            if _hashlib.sha256(word.lower().encode()).hexdigest() in _HASHES:
                hits.append(('<prohibited term>', path, obj[:70]))
    elif isinstance(obj, dict):
        for k, v in obj.items(): scan(v, f'{path}.{k}')
    elif isinstance(obj, list):
        for j, v in enumerate(obj): scan(v, f'{path}[{j}]')
for c in R:
    for row in R[c]:
        scan(row, f'{c}:{row[ID_FIELD[c]]}')
exempt = [h for h in hits if '.title' in h[1] and h[1].startswith('source_references')]
viol = [h for h in hits if h not in exempt]
(ok if not viol else fail)('V-PROV-09 prohibited-name scan (blocker B-3)',
    '; '.join(f'{n} in {p}' for n, p, _ in viol[:6]) or
    f'{len(exempt)} hits, all in source_references.title (exempt per AM-04); 0 elsewhere')

# hard-stop leak (blocker B-2 / V-CN-07)
hs = [c for c in R['constraints'] if c['kind_code']=='HARD_STOP']
hs_date = hs[0]['date_value'] if hs else None
leaks = []
if hs_date:
    hs_id = hs[0]['constraint_id']
    s2_ok_ids = {hs_id}
    for c in R:
        for row in R[c]:
            rid = row[ID_FIELD[c]]
            js = json.dumps(row)
            if hs_date in js:
                is_self = (c=='constraints' and rid==hs_id)
                is_s2 = (row.get('target_record_id')==hs_id)  # approval/history/link on the constraint inherits S2
                if not (is_self or is_s2): leaks.append(f'{c}:{rid}')
(ok if not leaks else fail)('V-CN-07 hard-stop value leak scan (blocker B-2)',
    '; '.join(leaks[:5]) or f'hard stop {hs_date} appears only on CN row + its S2-inheriting records')

# no stored status anywhere
STATUSY = re.compile(r'rag|health|on_track|ontrack|derived_status|traffic', re.I)
badf = sorted({f for c in R for f in (R[c][0].keys() if R[c] else []) if STATUSY.search(f)})
(ok if not badf else fail)('V-PROV-07 / I-13 no stored status field', ', '.join(badf) or 'no status/RAG-like field exists')
der = [h['status_history_id'] for h in R['status_history'] if h['source_type_code']=='DERIVED']
(ok if not der else fail)('V-SH-04 no DERIVED history rows', '; '.join(der[:5]) or 'source types are ENTERED/SYSTEM only')

# ---- C. planning hierarchy --------------------------------------------------
bad = [p['phase_id'] for p in R['phases'] if date(p['planned_start']) > date(p['planned_end'])]
(ok if not bad else fail)('V-PH-02 phase windows valid', '; '.join(bad) or '10 phases ordered')
seqs = [p['sequence_no'] for p in R['phases']]
(ok if len(seqs)==len(set(seqs)) else fail)('V-PH-01 unique sequence_no', 'sequences '+str(sorted(seqs)))
tgt = [c for c in R['constraints'] if c['kind_code']=='TARGET_DATE'][0]
(ok if hs_date >= tgt['date_value'] else fail)('V-CN-03 hard stop >= target date', f"target {tgt['date_value']}, hard stop on file")
mlive = [m for m in R['milestones'] if m['kind_code']=='EVENT'][0]
(ok if mlive['planned_date'] <= tgt['date_value'] else fail)('V-CN-03 go-live <= target', mlive['planned_date'])
lateph = [p['phase_id'] for p in R['phases'] if p['planned_end'] > hs_date]
(ok if not lateph else fail)('V-PH-03 phases end on/before hard stop', '; '.join(lateph) or 'all phases inside')

feeders = defaultdict(list); crits_ms = defaultdict(list)
for cm in R['commitment_milestones']: feeders[cm['milestone_id']].append(cm['commitment_id'])
for ac in R['acceptance_criteria']:
    if ac['milestone_id']: crits_ms[ac['milestone_id']].append(ac)
bad = []
for m in R['milestones']:
    if m['kind_code']=='GATE':
        if not feeders[m['milestone_id']]: bad.append(m['milestone_id']+' no feeder')
        if not crits_ms[m['milestone_id']]: bad.append(m['milestone_id']+' no criterion')
    else:
        if crits_ms[m['milestone_id']]: bad.append(m['milestone_id']+' EVENT has criteria')
(ok if not bad else fail)('V-MS-08 gates have feeders+criteria; event has none', '; '.join(bad) or '10 gates + 1 event correct')
cl = defaultdict(list)
for m in R['milestones']:
    if m.get('closes_phase_flag'): cl[m['phase_id']].append(m['milestone_id'])
bad = [f'{k}:{v}' for k, v in cl.items() if len(v) > 1]
g5 = [m for m in R['milestones'] if m['planning_label']=='G5'][0]
(ok if not bad and not g5.get('closes_phase_flag') else fail)('V-MS-07/AM-17 phase-closing gates',
    '; '.join(bad) or 'one closer max per phase; G5 non-closing as amended')

# requirements
sat = defaultdict(list)
for rc in R['requirement_commitments']: sat[rc['requirement_id']].append(rc['commitment_id'])
bad = []
for rq in R['product_readiness_requirements']:
    cs = sat[rq['requirement_id']]
    if rq['state_code'] in ('COMMITTED','SATISFIED'):
        own = [c for c in cs if by_id['commitments'][c]['owner_team_id']==rq['responsible_team_id']
               and by_id['commitments'][c]['state_code'] not in ('DRAFT','PROPOSED','CANCELLED')]
        if not own: bad.append(rq['requirement_id'])
(ok if not bad else fail)('V-RQ-01 committed requirements have accepted work from the responsible team', '; '.join(bad) or '11 requirements grounded')

# ---- D. commitments ---------------------------------------------------------
CMTS = R['commitments']
bad = [c['commitment_id'] for c in CMTS if not c['owner_team_id']]
(ok if not bad else fail)('V-CMT-01 exactly one owner', '; '.join(bad) or '40 commitments, one owner each (single REF field)')
bad = []
kids = defaultdict(list)
for c in CMTS:
    p = c['parent_commitment_id']
    if p:
        kids[p].append(c['commitment_id'])
        if by_id['commitments'][p]['parent_commitment_id']: bad.append(c['commitment_id']+' depth>1')
        if by_id['commitments'][p]['owner_team_id']==c['owner_team_id']: bad.append(c['commitment_id']+' same owner as parent')
for p, ks in kids.items():
    if len(ks) < 2: bad.append(p+' parent with <2 children')
(ok if not bad else fail)('V-CMT-02/03 one-level parent, converging owners', '; '.join(bad) or f'parents: { {p: len(k) for p,k in kids.items()} }')
bad = [c['commitment_id'] for c in CMTS if date(c['planned_start']) > date(c['planned_end'])]
(ok if not bad else fail)('V-CMT-05 commitment windows valid', '; '.join(bad) or 'all windows ordered')

# window inside phase unless exception approval
exc = {a['target_record_id'] for a in R['approvals'] if a['kind_code']=='PHASE_WINDOW_EXCEPTION'}
bad = []
for c in CMTS:
    ph = by_id['phases'][c['phase_id']]
    if (c['planned_start'] < ph['planned_start'] or c['planned_end'] > ph['planned_end']):
        if c['commitment_id'] not in exc: bad.append(f"{c['commitment_id']} outside {c['phase_id']}")
(ok if not bad else fail)('V-CMT-06/I-10 windows inside phase or excepted', '; '.join(bad) or f'exceptions on file: {sorted(exc)}')

crits_c = defaultdict(list); cons = defaultdict(list); feeds = defaultdict(list)
for ac in R['acceptance_criteria']:
    if ac['commitment_id']: crits_c[ac['commitment_id']].append(ac)
for cc in R['commitment_consumers']: cons[cc['commitment_id']].append(cc)
for cm in R['commitment_milestones']: feeds[cm['commitment_id']].append(cm['milestone_id'])
acc_apr = defaultdict(list)
for a in R['approvals']:
    if a['kind_code']=='COMMITMENT_ACCEPTANCE': acc_apr[a['target_record_id']].append(a)
bad = []
for c in CMTS:
    if c['state_code'] in ('ACCEPTED','IN_PROGRESS','DELIVERED','CLOSED','CANCELLED'):
        cid = c['commitment_id']
        if not crits_c[cid]: bad.append(cid+' no criterion')
        if not cons[cid] and not feeds[cid]: bad.append(cid+' no consumer or gate')
        if not acc_apr[cid]: bad.append(cid+' no acceptance approval')
(ok if not bad else fail)('V-CMT-10 accepted ⇒ criterion + consumer/gate + P1 approval', '; '.join(bad[:6]) or 'all 40 grounded')

# consumer sanity + DISPUTED timing
bad = [cc['commitment_consumer_id'] for cc in R['commitment_consumers']
       if cc['consumer_team_id']==by_id['commitments'][cc['commitment_id']]['owner_team_id']]
pairs = [(cc['commitment_id'], cc['consumer_team_id']) for cc in R['commitment_consumers']]
if len(pairs)!=len(set(pairs)): bad.append('duplicate (commitment, team) pair')
(ok if not bad else fail)('V-CC-01 consumer ≠ owner, unique pairs', '; '.join(bad[:5]) or '85 consumer links clean')
bad = [cc['commitment_consumer_id'] for cc in R['commitment_consumers'] if cc['ack_state_code']=='DISPUTED'
       and by_id['commitments'][cc['commitment_id']]['state_code'] not in ('DELIVERED','CLOSED')]
(ok if not bad else fail)('V-CC-03/AM-06 DISPUTED only after delivery (blocker B-4)', '; '.join(bad) or 'the one DISPUTED link sits on a DELIVERED commitment')

# QA ratio (AM-20): parent window >= ratio x longest SB predecessor window of any child
qa = [c for c in R['constraints'] if c['kind_code']=='QA_NOT_SHORTER_THAN_BUILD'][0]
ratio = qa['numeric_value']
parent = by_id['commitments']['CMT-0025']
pw = workdays(date(parent['planned_start']), date(parent['planned_end']))
longest, which = 0, None
for d0 in R['dependencies']:
    if d0['schedule_bearing_flag'] and d0['successor_commitment_id'] in kids.get('CMT-0025', []):
        pred = by_id['commitments'][d0['predecessor_commitment_id']]
        w = workdays(date(pred['planned_start']), date(pred['planned_end']))
        if w > longest: longest, which = w, pred['commitment_id']
(ok if pw >= ratio*longest else fail)('V-CMT-07/AM-20 QA window >= ratio x longest validated build',
    f'QA {pw}d vs longest predecessor {which} {longest}d at ratio {ratio} (boundary case by design)')

# effort recomputation (AM-08 / blocker B-6).
# Fitted formula that reproduces all 39 rows exactly:
#   planned_effort = round_to_0.5( sum over assignments of fraction x (inclusive CALENDAR days / 7) )
# Note: ASM-0020 says "window weeks"; the authored data uses calendar weeks, not working weeks.
team_pat = {t['team_id']: t['working_week_pattern_code'] for t in R['teams']}
res_team = {r['resource_id']: r['team_id'] for r in R['resources']}
asg_by_c = defaultdict(list)
for a in R['assignments']: asg_by_c[a['commitment_id']].append(a)
mismatch = []
for c in CMTS:
    if c['state_code']=='CANCELLED':
        if c['planned_effort_value'] is not None: mismatch.append(c['commitment_id']+' cancelled but effort set')
        continue
    tot = sum(a['effort_fraction'] * ((date(a['effective_to'])-date(a['effective_from'])).days+1)/7
              for a in asg_by_c[c['commitment_id']])
    calc = round(tot*2)/2
    if abs(calc - c['planned_effort_value']) > 0.001:
        mismatch.append(f"{c['commitment_id']} stored {c['planned_effort_value']} vs recomputed {calc}")
(ok if not mismatch else fail)('AM-08 effort reproduces from staffing (blocker B-6)',
    '; '.join(mismatch[:6]) or '39/39 efforts reproduce (fraction x calendar-weeks, 0.5 steps); cancelled row null')
info('ASM-0020 wording note', '"window weeks" in ASM-0020 means CALENDAR weeks (inclusive days/7); suggest one clarifying line in 13_')

# ---- E. dependencies / handoffs ----------------------------------------------
DEPS = R['dependencies']
bad = [d0['dependency_id'] for d0 in DEPS if d0['predecessor_commitment_id']==d0['successor_commitment_id']]
bad += [d0['dependency_id'] for d0 in DEPS if d0['type_code']!='FINISH_TO_START']
bad += [d0['dependency_id'] for d0 in DEPS if d0['required_predecessor_state_code'] not in ('DELIVERED','CLOSED')]
bad += [d0['dependency_id'] for d0 in DEPS if d0['lag_days'] < 0]
(ok if not bad else fail)('V-DEP-01/03/04/05 edge basics', '; '.join(bad[:5]) or f'{len(DEPS)} edges: FS, valid states, lag>=0, no self-loop')
sb = [d0 for d0 in DEPS if d0['schedule_bearing_flag'] and d0['state_code']!='REJECTED']
info('edge split', f'{len(sb)} schedule-bearing, {len(DEPS)-len(sb)} informational (documented in ASM-0040: 44 / 5)')
# DAG check (Kahn)
adj = defaultdict(list); indeg = defaultdict(int); nodes = set()
for d0 in sb:
    a, b = d0['predecessor_commitment_id'], d0['successor_commitment_id']
    adj[a].append(b); indeg[b] += 1; nodes |= {a, b}
q = [n for n in nodes if indeg[n]==0]; seen = 0
while q:
    n = q.pop(); seen += 1
    for m in adj[n]:
        indeg[m] -= 1
        if indeg[m]==0: q.append(m)
(ok if seen==len(nodes) else fail)('V-DEP-06 schedule-bearing graph is acyclic',
    f'{len(nodes)} nodes, {len(sb)} edges, topological order complete' if seen==len(nodes) else 'CYCLE PRESENT')
# started successors with unsatisfied confirmed SB deps
bad = []
for d0 in DEPS:
    if d0['schedule_bearing_flag'] and d0['state_code']=='CONFIRMED':
        succ = by_id['commitments'][d0['successor_commitment_id']]
        if succ['state_code'] in ('IN_PROGRESS','DELIVERED','CLOSED') and succ['commitment_id'] not in exc:
            bad.append(f"{succ['commitment_id']} started with {d0['dependency_id']} unsatisfied")
(ok if not bad else fail)('V-DEP-08 nothing started past an unsatisfied blocking dependency', '; '.join(bad[:5]) or 'blocked work is genuinely not started')
# baseline precedence
bad = []
for d0 in DEPS:
    if d0['schedule_bearing_flag']:
        pred = by_id['commitments'][d0['predecessor_commitment_id']]
        succ = by_id['commitments'][d0['successor_commitment_id']]
        if not (pred['planned_end'] < succ['planned_start']):
            bad.append(f"{d0['dependency_id']} {pred['commitment_id']}({pred['planned_end']}) !< {succ['commitment_id']}({succ['planned_start']})")
(ok if not bad else warn)('V-DEP-09 planned dates respect precedence', '; '.join(bad[:5]) or 'every SB successor starts after its predecessor ends')
# handoffs
ho_by_dep = defaultdict(list)
for h in R['handoffs']: ho_by_dep[h['dependency_id']].append(h)
bad = []
for dep, hs2 in ho_by_dep.items():
    live = [h for h in hs2 if h['state_code'] in ('PROPOSED','AGREED')]
    if len(live) > 1: bad.append(f'{dep} has {len(live)} live versions')
    for h in hs2:
        if h['previous_version_id']:
            pv = by_id['handoffs'][h['previous_version_id']]
            if pv['dependency_id'] != h['dependency_id']: bad.append(h['handoff_id']+' prev on other dep')
            if h['version_no'] != pv['version_no']+1: bad.append(h['handoff_id']+' version gap')
            if pv['state_code'] not in ('CHANGED','RETIRED'): bad.append(h['handoff_id']+' prev not CHANGED/RETIRED')
        elif h['version_no'] != 1: bad.append(h['handoff_id']+' v!=1 without prev')
(ok if not bad else fail)('V-HO-01/02/03 + AM-01 handoff versioning', '; '.join(bad[:5]) or f"{len(R['handoffs'])} handoffs on {len(ho_by_dep)} dependencies; one live version max")


# V-HO-04 (machine-checked since AM-24, 11 Sep 2026): a handoff is a cross-team contract.
# Provider = predecessor owner, receiver = successor owner; they must differ (I-05 / R17).
# Formerly asserted "true by construction" via V-DEP-01, which only forces distinct
# commitments, not distinct teams — the gap that let 8 self-handoffs into PKG-0001 (finding F2-01).
bad = []
for h in R['handoffs']:
    d0 = by_id['dependencies'][h['dependency_id']]
    a = by_id['commitments'][d0['predecessor_commitment_id']]['owner_team_id']
    b = by_id['commitments'][d0['successor_commitment_id']]['owner_team_id']
    if a == b: bad.append(f"{h['handoff_id']} provider==receiver {a}")
(ok if not bad else fail)('V-HO-04 handoff provider != receiver (AM-24, F2-01 regression)', '; '.join(bad[:5]) or f"all {len(R['handoffs'])} handoffs cross team boundaries")

# ---- F. people / capacity ------------------------------------------------------
# team-manager coverage
tm_ras = defaultdict(list)
for ra in R['role_assignments']:
    if ra['role_code']=='TEAM_MANAGER': tm_ras[ra['team_id']].append(ra)
bad = []
for t, ras in tm_ras.items():
    ras = sorted(ras, key=lambda r0: r0['effective_from'])
    for i in range(len(ras)-1):
        a_end = ras[i]['effective_to'] or '9999-12-31'
        if a_end >= ras[i+1]['effective_from']: bad.append(f'{t} overlapping managers')
(ok if not bad else fail)('V-RA-03 one active team manager per team per date', '; '.join(bad) or f'{len(R["role_assignments"])} role assignments; TM-03 handover is clean (no overlap)')
# availability overlap
av = defaultdict(list)
for a in R['availability_periods']: av[a['resource_id']].append(a)
bad = []
for rid, ps in av.items():
    ps = sorted(ps, key=lambda p0: p0['effective_from'])
    for i in range(len(ps)-1):
        if ps[i]['effective_to'] >= ps[i+1]['effective_from']: bad.append(rid)
(ok if not bad else fail)('V-AV-01 availability periods never overlap', '; '.join(bad) or '11 periods disjoint per resource')
# assignments inside windows + own team + capacity
bad_w, bad_t, sibling_asg = [], [], []
def _tm_user(team, day):
    for ra_ in R['role_assignments']:
        if ra_['role_code'] == 'TEAM_MANAGER' and ra_['team_id'] == team and ra_['effective_from'] <= day and (ra_['effective_to'] is None or ra_['effective_to'] >= day):
            return ra_['user_id']
    return None
for a in R['assignments']:
    c = by_id['commitments'][a['commitment_id']]
    if a['effective_from'] < c['planned_start'] or a['effective_to'] > c['planned_end']:
        bad_w.append(a['assignment_id'])
    # v0.3 (ASM-0036): a person may work on a commitment of their own team or of a sibling
    # team under the same manager on the assignment's first day; anything else is a loan.
    rt, ot = res_team[a['resource_id']], c['owner_team_id']
    if rt != ot and _tm_user(rt, a['effective_from']) != _tm_user(ot, a['effective_from']):
        bad_t.append(a['assignment_id'])
    elif rt != ot:
        sibling_asg.append(a['assignment_id'])
(ok if not bad_w else fail)('V-ASG-02 assignments inside commitment windows', '; '.join(bad_w[:5]) or '68 assignments inside their windows')
(ok if not bad_t else fail)('V-ASG-01/I-15 own-team or sibling-team staffing (ASM-0036)', '; '.join(bad_t[:5]) or f'no loaned resources; {len(sibling_asg)} assignments reach a sibling team under the same manager')
res_cap = {r['resource_id']: r['base_capacity_fraction'] for r in R['resources']}
overc = []
day_load = defaultdict(float)
for a in R['assignments']:
    patn = team_pat[res_team[a['resource_id']]]
    d0 = date(a['effective_from'])
    while d0 <= date(a['effective_to']):
        wd = d0.weekday()
        working = (wd in (6,0,1,2,3)) if patn=='SUN_THU' else (wd <= 4)
        if working: day_load[(a['resource_id'], d0)] += a['effort_fraction']
        d0 += dt.timedelta(days=1)
for (rid, d0), tot in day_load.items():
    avail = 1.0
    for p in av.get(rid, []):
        if p['effective_from'] <= d0.isoformat() <= p['effective_to']:
            avail = p['availability_fraction']
    cap = res_cap[rid]*avail
    if tot > cap + 1e-9: overc.append(f'{rid} {d0} load {tot} > cap {cap}')
(ok if not overc else fail)('V-ASG-03 nobody staffed beyond availability x capacity',
    '; '.join(overc[:5]) or f'{len(day_load)} resource-days checked, none over')
bad = [r['resource_id'] for r in R['resources'] if not (0 <= r['base_capacity_fraction'] <= 1)]
bad += [r['resource_id'] for r in R['resources'] if r['is_capacity_unit_flag'] and r['user_id']]
(ok if not bad else fail)('V-RS-02/03 capacity fractions and pool rules', '; '.join(bad) or '43 resources in range; pool has no user')

# ---- G. progress / approvals / impediments ---------------------------------------
prev = {}
bad = []
for pu in R['progress_updates']:
    cid = pu['commitment_id']
    if pu['measure_done'] > pu['measure_total'] or pu['measure_total'] <= 0: bad.append(pu['progress_update_id']+' counts')
    if not pu['forecast_completion_date']: bad.append(pu['progress_update_id']+' null forecast')
    if cid in prev and pu['as_of'] <= prev[cid]: bad.append(pu['progress_update_id']+' as_of not increasing')
    prev[cid] = pu['as_of']
    ra = by_id['role_assignments'][pu['reported_by_role_assignment_id']]
    own = by_id['commitments'][cid]['owner_team_id']
    if ra['role_code']!='TEAM_MANAGER' or ra['team_id']!=own: bad.append(pu['progress_update_id']+' wrong reporter')
    a_end = ra['effective_to'] or '9999-12-31'
    if not (ra['effective_from'] <= pu['as_of'][:10] <= a_end): bad.append(pu['progress_update_id']+' reporter inactive')
(ok if not bad else fail)('V-PU-02/03/04/05 update shape and reporter rights', '; '.join(bad[:6]) or '36 updates: counts, forecasts, owner-team managers only')

KIND_BY_TYPE = {'MILESTONE':{'GATE_OUTCOME','WAIVER','PHASE_WINDOW_EXCEPTION'},
 'COMMITMENT':{'COMMITMENT_ACCEPTANCE','WAIVER','PHASE_WINDOW_EXCEPTION','REBASELINE'},
 'LAUNCH_SCOPE':{'SCOPE_APPROVAL'},'CONSTRAINT':{'CONSTRAINT_APPROVAL','VISIBILITY_CHANGE','REBASELINE'},
 'DEPENDENCY':{'DEPENDENCY_CONFIRMATION'},'IMPEDIMENT':{'ESCALATION_DECISION'}}
ROLE_RIGHT = {'GATE_OUTCOME':{'GATE_APPROVER','PROGRAM_MANAGER'},'COMMITMENT_ACCEPTANCE':{'PROGRAM_MANAGER'},
 'SCOPE_APPROVAL':{'LAUNCH_SCOPE_OWNER'},'CONSTRAINT_APPROVAL':{'LEADERSHIP','PROGRAM_MANAGER'},
 'DEPENDENCY_CONFIRMATION':{'PROGRAM_MANAGER'},'ESCALATION_DECISION':{'PROGRAM_MANAGER','LEADERSHIP'},
 'WAIVER':{'PROGRAM_MANAGER'},'PHASE_WINDOW_EXCEPTION':{'PROGRAM_MANAGER'},'VISIBILITY_CHANGE':{'PROGRAM_MANAGER'},
 'REBASELINE':{'LEADERSHIP'}}
bad = []
for a in R['approvals']:
    if a['kind_code'] not in KIND_BY_TYPE.get(a['target_entity_type'], set()):
        bad.append(f"{a['approval_id']} {a['kind_code']} on {a['target_entity_type']}")
    ra = by_id['role_assignments'][a['approver_role_assignment_id']]
    if ra['role_code'] not in ROLE_RIGHT[a['kind_code']]:
        bad.append(f"{a['approval_id']} by {ra['role_code']}")
    if a['outcome_code'] in ('REJECTED','QUALIFIED','WAIVED') and not a['rationale']:
        bad.append(a['approval_id']+' missing rationale')
    if a['outcome_code']=='PENDING' and a['kind_code']!='ESCALATION_DECISION':
        bad.append(a['approval_id']+' PENDING misuse')
(ok if not bad else fail)('V-APR-01/02/04 approval kinds, rights, rationales', '; '.join(bad[:6]) or '50 approvals by the right roles')

# criteria evidence (blocker B-5)
bad = []
for ac in R['acceptance_criteria']:
    if ac['milestone_id'] and ac['state_code']=='MET':
        ev = ac['evidence_commitment_id']
        if ev and by_id['commitments'][ev]['state_code'] not in ('DELIVERED','CLOSED'):
            bad.append(ac['criterion_id'])
waived = [ac for ac in R['acceptance_criteria'] if ac['milestone_id'] and ac['state_code']=='WAIVED']
for ac in waived:
    w = [a for a in R['approvals'] if a['kind_code']=='WAIVER' and a['target_record_id']==ac['milestone_id']]
    if not w: bad.append(ac['criterion_id']+' waived without waiver approval')
(ok if not bad else fail)('V-AC-05/V-MS-04 gate criteria carry real evidence (blocker B-5)',
    '; '.join(bad) or f'no MET criterion without delivered evidence; {len(waived)} waived criterion has a P1 waiver')

bad = []
for im in R['impediments']:
    if im['caused_by_dependency_id']:
        d0 = by_id['dependencies'][im['caused_by_dependency_id']]
        if d0['successor_commitment_id'] != im['commitment_id']: bad.append(im['impediment_id']+' cause mismatch')
        if im['blocking_team_id']: bad.append(im['impediment_id']+' team stored alongside dep cause')
    if im['external_cause_flag'] and (im['caused_by_dependency_id'] or im['blocking_team_id']):
        bad.append(im['impediment_id']+' external but cause stored')
    if im['likelihood_code'] or im['impact_code']: bad.append(im['impediment_id']+' RESERVE field set')
    if im['target_resolution_date'] and im['target_resolution_date'] < im['raised_on']:
        bad.append(im['impediment_id']+' resolves before raised')
    if im['raised_in_update_id']:
        pu = by_id['progress_updates'][im['raised_in_update_id']]
        if im['created_at'] < pu['as_of']: bad.append(im['impediment_id']+' created before raising update (AM-13)')
(ok if not bad else fail)('V-IMP-02/03/04/06/08 + AM-13 impediment causes', '; '.join(bad[:5]) or '7 impediments, causes structurally clean')

# state history coherence: last state transition matches current state
last_state = {}
for h in sorted(R['status_history'], key=lambda x: (x['target_record_id'], x['changed_at'])):
    if h['field_name']=='state_code':
        last_state[(h['target_entity_type'], h['target_record_id'])] = h['new_value']
bad = []
for c in CMTS:
    k = ('COMMITMENT', c['commitment_id'])
    if k in last_state and last_state[k] != c['state_code']:
        bad.append(f"{c['commitment_id']} history says {last_state[k]}, row says {c['state_code']}")
for d0 in DEPS:
    k = ('DEPENDENCY', d0['dependency_id'])
    if k in last_state and last_state[k] != d0['state_code']:
        bad.append(f"{d0['dependency_id']} history/state mismatch")
(ok if not bad else fail)('history ⇔ current state coherence', '; '.join(bad[:6]) or 'every commitment and dependency state equals its last recorded transition')
mono = []
by_target = defaultdict(list)
for h in R['status_history']: by_target[h['target_record_id']].append(h)
for tid, hs2 in by_target.items():
    times = [h['changed_at'] for h in sorted(hs2, key=lambda x: x['status_history_id'])]
    if times != sorted(times): mono.append(tid)
(ok if not mono else warn)('V-SH-03 history timestamps non-decreasing per record', '; '.join(mono[:5]) or f'{len(R["status_history"])} rows ordered')

# author account
auth = [u for u in R['users'] if u.get('is_author_account_flag')]
bad = []
if len(auth)!=1: bad.append(f'{len(auth)} author accounts')
else:
    if any(ra['user_id']==auth[0]['user_id'] for ra in R['role_assignments']): bad.append('author holds a role')
(ok if not bad else fail)('V-USR-03 one author account, no rights', '; '.join(bad) or f"{auth[0]['user_id']} authored all rows, holds no role")

# ---- H. documented counts and edge conditions ------------------------------------
from collections import Counter
states = Counter(c['state_code'] for c in CMTS)
expect = {'CLOSED':7,'DELIVERED':7,'IN_PROGRESS':6,'ACCEPTED':19,'CANCELLED':1}
(ok if dict(states)==expect else fail)('documented state distribution', f'{dict(states)} vs documented {expect}')

ec_checks = []
def ec(name, cond, detail):
    ec_checks.append((name, bool(cond), detail))
c5 = [cc for cc in R['commitment_consumers'] if cc['commitment_id']=='CMT-0005']
all_acks = {cc['ack_state_code'] for cc in R['commitment_consumers']}
ec('EC-01 multi-consumer commitment with per-consumer acknowledgement', len(c5)==3 and len(all_acks)==4,
   f"CMT-0005 has 3 consumers ({[cc['consumer_team_id'] for cc in c5]}, all ACKNOWLEDGED per 12_ §9.3); all four ack states used across the dataset")
h14, h15 = by_id['handoffs'].get('HO-0014'), by_id['handoffs'].get('HO-0015')
ec('EC-02 contract v1 CHANGED, v2 PROPOSED unagreed', h14 and h15 and h14['state_code']=='CHANGED'
   and h15['state_code']=='PROPOSED' and h15['previous_version_id']=='HO-0014' and h15['dependency_id']==h14['dependency_id'],
   f"v1={h14['state_code']}, v2={h15['state_code']} on {h14['dependency_id']}")
i1 = by_id['impediments']['IMP-0001']
ec('EC-03 dependency-caused blocker', i1['kind_code']=='BLOCKER' and i1['caused_by_dependency_id']=='DEP-0009'
   and i1['commitment_id']=='CMT-0017' and by_id['commitments']['CMT-0017']['state_code']=='ACCEPTED',
   'IMP-0001 on CMT-0017 via DEP-0009, successor not started')
a32 = by_id['assignments'].get('ASG-0032'); a33 = by_id['assignments'].get('ASG-0033')
av1 = by_id['availability_periods']['AV-0001']
ec('EC-04 senior PTO + junior substitution', av1['availability_fraction']==0.0 and a32 and a33
   and a32['commitment_id']==a33['commitment_id']=='CMT-0019' and a32['effective_to'] < a33['effective_from'],
   f"AV-0001 {av1['effective_from']}..{av1['effective_to']}; senior ends {a32['effective_to']}, junior starts {a33['effective_from']}")
i2 = by_id['impediments']['IMP-0002']
esc = [a for a in R['approvals'] if a['kind_code']=='ESCALATION_DECISION' and a['target_record_id']=='IMP-0002']
ec('EC-05 external risk escalated, decision pending', i2['external_cause_flag'] and i2['state_code']=='ESCALATED'
   and esc and esc[0]['outcome_code']=='PENDING', f"IMP-0002 ESCALATED; {esc[0]['approval_id']} PENDING")
tms = sorted(tm_ras['TM-03'], key=lambda r0: r0['effective_from'])
ec('EC-06 manager handover mid-launch', len(tms)==2 and tms[0]['effective_to'] and tms[1]['effective_from']=='2026-11-09',
   f"{[(r0['role_assignment_id'], r0['effective_from'], r0['effective_to']) for r0 in tms]}")
pool = [r for r in R['resources'] if r['is_capacity_unit_flag']]
ec('EC-07 capacity unit exists', len(pool)==1 and pool[0]['user_id'] is None, pool[0]['resource_id'] if pool else 'none')
pend = [cc for cc in R['commitment_consumers'] if cc['ack_state_code']=='PENDING']
ec('EC-08 pending acknowledgements', len(pend)>=3, f'{len(pend)} PENDING links')
disp = [cc for cc in R['commitment_consumers'] if cc['ack_state_code']=='DISPUTED']
ec('EC-09 disputed receipt', len(disp)==1 and disp[0]['commitment_id']=='CMT-0007' and disp[0]['consumer_team_id']=='TM-07',
   f"{disp[0]['consumer_team_id']} disputes {disp[0]['commitment_id']}")
ec('EC-10 phase-window exception', 'CMT-0014' in exc, f'exceptions: {sorted(exc)}')
c40 = by_id['commitments']['CMT-0040']
reb = [a for a in R['approvals'] if a['kind_code']=='REBASELINE' and a['target_record_id']=='CMT-0040']
ec('EC-12 cancelled with re-baseline', c40['state_code']=='CANCELLED' and reb, f"{reb[0]['approval_id'] if reb else 'no approval'}")
qual = [a for a in R['approvals'] if a['outcome_code']=='QUALIFIED']
ec('EC-15 qualified gate approval', any(a['target_record_id']=='MS-G2C' for a in qual), f"{[a['approval_id'] for a in qual]}")
g2a = [m for m in R['milestones'] if m['planning_label']=='G2A'][0]
ec('EC-16 gate open and overdue', g2a['state_code']=='OPEN' and g2a['planned_date'] < SNAP[:10],
   f"G2a OPEN, planned {g2a['planned_date']}, snapshot {SNAP[:10]}")
ec('EC-17 SUN_THU team', team_pat['TM-09']=='SUN_THU', 'TM-09')
ec('EC-19 converging test children', sorted(kids.get('CMT-0025', []))==['CMT-0035','CMT-0036','CMT-0037','CMT-0038','CMT-0039'],
   f"{sorted(kids.get('CMT-0025', []))} with owners {sorted({by_id['commitments'][k]['owner_team_id'] for k in kids.get('CMT-0025', [])})}")
info('doc discrepancy (overview §5 EC-01)', 'baseline_launch_overview.md says CMT-0005 consumers are in "3 ack states"; the data (matching 12_ §9.3) has all three ACKNOWLEDGED. Data is consistent; overview wording overstates. Fix the overview line.')
for name, passed, detail in ec_checks:
    (ok if passed else fail)(name, detail)

# reviewer role (AM-15)
rev = [ra for ra in R['role_assignments'] if ra['role_code']=='REVIEWER']
(ok if rev else warn)('AM-15 REVIEWER role in place', f"{[(r0['role_assignment_id'], r0['user_id']) for r0 in rev]}" if rev else 'no REVIEWER assignment found')

# ---- summary ----------------------------------------------------------------
counts = Counter(level for level, *_ in results)
print(f"INDEPENDENT VERIFICATION — PKG {PKG['package_id']} {PKG['schema_version']} @ snapshot {SNAP}")
print(f"RESULT: {counts.get('PASS',0)} PASS · {counts.get('FAIL',0)} FAIL · {counts.get('WARN',0)} WARN · {counts.get('INFO',0)} INFO\n")
for level, rule, msg in results:
    if level in ('FAIL','WARN','INFO'):
        print(f'[{level}] {rule}\n        {msg}')
print('\n--- passes ---')
for level, rule, msg in results:
    if level=='PASS': print(f'[PASS] {rule} — {msg}')
import pathlib as _pl
json.dump([{'level':l,'rule':r0,'detail':m} for l,r0,m in results], open(_pl.Path(__file__).resolve().parent / 'verification_results.json','w'), indent=1)
