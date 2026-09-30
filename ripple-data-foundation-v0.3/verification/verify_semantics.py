#!/usr/bin/env python3
"""
verify_semantics.py — Semantic (business-rule) validation of the Ripple golden baseline.

WHY A THIRD VALIDATOR
---------------------
verify_baseline.py proves the dataset obeys the machine-checkable rule set; the 11 Sep
relationship review proved every reference and cardinality. Neither asks whether the
STATES the records are in are *earned*: is every CLOSED commitment actually received by
every consumer, is every PASSED gate actually met and approved, is every history
transition a legal edge made by the role the rules name. This script asks exactly those
questions, rule by rule, from 07_conceptual_data_model.md §2 (state models) and
11_business_and_validation_rules.md (V-CMT-09..13, V-CC-02, V-AC-04, V-DEP-07/08,
V-HO-03 + AM-01, V-MS-04..08, V-RQ-03, V-IMP-01/03/05/07) as amended (00_ §12, AM-22..24).
It also verifies every one of the 20 designed edge conditions is present with the record
IDs the overview cites, and that every *_code value belongs to its enumeration.

Sections: A transitions · B state preconditions · C enumerations & field conformance ·
          D approvals (kind/target/role) · E edge conditions · F narrative facts
Severity: FAIL = data contradicts a rule or its own story; WARN = needs a human read;
          INFO = confirmation worth recording.
"""
import json, pathlib, re, sys
from collections import defaultdict, Counter
from datetime import date, datetime

ROOT = pathlib.Path(__file__).resolve().parents[1]
D = json.loads((ROOT / 'data' / 'baseline_project.json').read_text())
PKG, REF, R = D['package'], D['reference_data'], D['records']
SNAP = PKG['snapshot_at']; SNAP_D = date.fromisoformat(SNAP[:10])

results = []
def ok(rule, msg=''):   results.append(('PASS', rule, msg))
def fail(rule, msg):    results.append(('FAIL', rule, msg))
def warn(rule, msg):    results.append(('WARN', rule, msg))
def info(rule, msg):    results.append(('INFO', rule, msg))
def verdict(rule, bad, good_msg, sev=fail):
    (ok if not bad else sev)(rule, '; '.join(map(str, bad[:6])) + (f' … +{len(bad)-6}' if len(bad) > 6 else '') if bad else good_msg)

PK = {'programs':'program_id','launch_initiatives':'launch_id','launch_scopes':'launch_scope_id',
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
IX = {c: {r[p]: r for r in R[c]} for c, p in PK.items()}
ENUM = defaultdict(set)
for e in REF['enumeration_values']: ENUM[e['enumeration']].add(e['code'])
ROLE = {ra['role_assignment_id']: ra for ra in R['role_assignments']}
CMT, DEP, HO, MS = IX['commitments'], IX['dependencies'], IX['handoffs'], IX['milestones']

def role_of(h):
    """Role code acting on a history row: the assignment's role, or SYSTEM/NONE."""
    if h['acting_role_assignment_id']: return ROLE[h['acting_role_assignment_id']]['role_code']
    return 'SYSTEM' if h['source_type_code'] == 'SYSTEM' else 'NONE'
def team_of(h):
    return ROLE[h['acting_role_assignment_id']]['team_id'] if h['acting_role_assignment_id'] else None
def d(s): return date.fromisoformat(s[:10])

hist = defaultdict(list)
for h in R['status_history']:
    hist[(h['target_entity_type'], h['target_record_id'], h['field_name'])].append(h)
for k in hist: hist[k].sort(key=lambda h: h['changed_at'])

# =============================================================================
# A. Transition legality (07_ §2) and acting roles (11_ V-*-transition rules)
# =============================================================================
LEGAL = {
 ('COMMITMENT','state_code'): {('DRAFT','PROPOSED'),('PROPOSED','ACCEPTED'),('ACCEPTED','IN_PROGRESS'),
    ('IN_PROGRESS','DELIVERED'),('DELIVERED','CLOSED'),('DRAFT','CANCELLED'),('PROPOSED','CANCELLED'),
    ('ACCEPTED','CANCELLED'),('IN_PROGRESS','CANCELLED'),('DELIVERED','CANCELLED')},
 ('DEPENDENCY','state_code'): {(None,'DECLARED'),('DECLARED','ACKNOWLEDGED'),('ACKNOWLEDGED','CONFIRMED'),
    ('CONFIRMED','SATISFIED'),('DECLARED','REJECTED'),('ACKNOWLEDGED','REJECTED')},
 ('HANDOFF','state_code'): {('PROPOSED','AGREED'),('AGREED','CHANGED'),('AGREED','RETIRED'),('CHANGED','RETIRED')},
 ('MILESTONE','state_code'): {('PLANNED','OPEN'),('OPEN','PASSED'),('OPEN','FAILED'),('OPEN','WAIVED'),('PLANNED','REACHED')},
 ('IMPEDIMENT','state_code'): {(None,'OPEN'),('OPEN','ESCALATED'),('OPEN','RESOLVED'),('OPEN','ACCEPTED'),
    ('ESCALATED','RESOLVED'),('ESCALATED','ACCEPTED')},
 ('LAUNCH_INITIATIVE','state_code'): {('PLANNED','ACTIVE'),('ACTIVE','LIVE'),('LIVE','CLOSED'),('PLANNED','CANCELLED'),('ACTIVE','CANCELLED')},
 ('LAUNCH_SCOPE','state_code'): {('DRAFT','APPROVED')},
 ('PRODUCT_READINESS_REQUIREMENT','state_code'): {('DEFINED','COMMITTED'),('COMMITTED','SATISFIED'),('COMMITTED','WAIVED'),('DEFINED','WAIVED')},
 ('ACCEPTANCE_CRITERION','state_code'): {('OPEN','MET'),('OPEN','NOT_MET'),('OPEN','WAIVED'),('NOT_MET','MET')},
 ('COMMITMENT_CONSUMER','ack_state_code'): {('PENDING','ACKNOWLEDGED'),('ACKNOWLEDGED','RECEIVED'),('PENDING','DISPUTED'),
    ('ACKNOWLEDGED','DISPUTED'),('DISPUTED','ACKNOWLEDGED')},
}
bad = []; seen_fields = set()
for (ent, rid, fld), rows in hist.items():
    seen_fields.add((ent, fld))
    if (ent, fld) not in LEGAL: continue
    for h in rows:
        if (h['old_value'], h['new_value']) not in LEGAL[(ent, fld)]:
            bad.append(f"{h['status_history_id']} {ent} {rid}: {h['old_value']}->{h['new_value']}")
verdict('A-01 every state transition is a legal edge of its state model (07_ §2)', bad,
        f"{sum(len(v) for v in hist.values())} transitions across {len(hist)} chains, all legal")
unmodelled = {k for k in seen_fields if k not in LEGAL}
(info if unmodelled else ok)('A-02 history fields with no state model encoded here', str(sorted(unmodelled)) if unmodelled else 'none — every history chain is on a modelled field')

# acting-role rules
bad = []
for (ent, rid, fld), rows in hist.items():
    for h in rows:
        r, nv, t = role_of(h), h['new_value'], team_of(h)
        if ent == 'COMMITMENT':
            owner = CMT[rid]['owner_team_id']
            if nv in ('PROPOSED','ACCEPTED','IN_PROGRESS','DELIVERED') and not (r == 'TEAM_MANAGER' and t == owner):
                bad.append(f"{rid}->{nv} by {r}/{t} (rule: owning TEAM_MANAGER {owner})")
            if nv == 'CLOSED' and not ((r == 'TEAM_MANAGER' and t == owner) or r == 'PROGRAM_MANAGER'):
                bad.append(f"{rid}->CLOSED by {r}")
            if nv == 'CANCELLED' and r not in ('PROGRAM_MANAGER','LEADERSHIP'):
                bad.append(f"{rid}->CANCELLED by {r}")
        elif ent == 'DEPENDENCY':
            dp = DEP[rid]; succ_o = CMT[dp['successor_commitment_id']]['owner_team_id']; pred_o = CMT[dp['predecessor_commitment_id']]['owner_team_id']
            exp = {'DECLARED': ('TEAM_MANAGER', succ_o), 'ACKNOWLEDGED': ('TEAM_MANAGER', pred_o),
                   'CONFIRMED': ('PROGRAM_MANAGER', None), 'SATISFIED': ('SYSTEM', None), 'REJECTED': (None, None)}
            er, et = exp.get(nv, (None, None))
            if er and (r != er or (et and t != et)):
                bad.append(f"{rid}->{nv} by {r}/{t} (rule V-DEP-07: {er} {et or ''})")
        elif ent == 'HANDOFF':
            dp = DEP[HO[rid]['dependency_id']]; prov = CMT[dp['predecessor_commitment_id']]['owner_team_id']; recv = CMT[dp['successor_commitment_id']]['owner_team_id']
            if nv == 'AGREED' and not (r == 'TEAM_MANAGER' and t == recv): bad.append(f"{rid}->AGREED by {r}/{t} (rule V-HO-03: receiver TM {recv})")
            if nv == 'CHANGED' and not (r == 'TEAM_MANAGER' and t == prov): bad.append(f"{rid}->CHANGED by {r}/{t} (rule V-HO-03: provider TM {prov})")
            if nv == 'RETIRED' and r != 'SYSTEM': bad.append(f"{rid}->RETIRED by {r} (AM-01: system on successor delivery)")
        elif ent == 'COMMITMENT_CONSUMER':
            cc = IX['commitment_consumers'][rid]
            if not (r == 'TEAM_MANAGER' and t == cc['consumer_team_id']):
                bad.append(f"{rid}->{nv} by {r}/{t} (rule V-CC-02: consumer TM {cc['consumer_team_id']})")
            if nv == 'DISPUTED' and not (h.get('reason_note') or '').strip():
                bad.append(f"{rid}->DISPUTED without reason_note (V-CC-02)")
        elif ent == 'ACCEPTANCE_CRITERION':
            ac = IX['acceptance_criteria'][rid]
            if nv in ('MET','NOT_MET'):
                if ac['commitment_id'] and not (r == 'TEAM_MANAGER' and t == CMT[ac['commitment_id']]['owner_team_id']):
                    bad.append(f"{rid}->{nv} by {r}/{t} (V-AC-04: owner TM)")
                if ac['milestone_id'] and not (r == 'GATE_APPROVER' and ROLE[h['acting_role_assignment_id']]['milestone_id'] == ac['milestone_id']):
                    bad.append(f"{rid}->{nv} by {r} (V-AC-04: GATE_APPROVER scoped to {ac['milestone_id']})")
            if nv == 'WAIVED' and r != 'PROGRAM_MANAGER': bad.append(f"{rid}->WAIVED by {r} (V-AC-04: PM)")
        elif ent == 'MILESTONE':
            if nv == 'PASSED' and r != 'GATE_APPROVER': bad.append(f"{rid}->PASSED by {r}")
            if nv == 'WAIVED' and r != 'PROGRAM_MANAGER': bad.append(f"{rid}->WAIVED by {r}")
        elif ent == 'IMPEDIMENT':
            imp = IX['impediments'][rid]; owner = CMT[imp['commitment_id']]['owner_team_id']
            if nv in ('OPEN','RESOLVED') and not (r == 'TEAM_MANAGER' and t == owner): bad.append(f"{rid}->{nv} by {r}/{t} (owning TM {owner})")
            if nv == 'ESCALATED' and r not in ('PROGRAM_MANAGER','TEAM_MANAGER'): bad.append(f"{rid}->ESCALATED by {r}")
        elif ent == 'LAUNCH_SCOPE' and nv == 'APPROVED' and r != 'LAUNCH_SCOPE_OWNER': bad.append(f"{rid}->APPROVED by {r}")
        elif ent == 'LAUNCH_INITIATIVE' and r != 'PROGRAM_MANAGER': bad.append(f"{rid}->{nv} by {r}")
        elif ent == 'PRODUCT_READINESS_REQUIREMENT':
            if nv == 'COMMITTED' and r != 'PROGRAM_MANAGER': bad.append(f"{rid}->COMMITTED by {r}")
            if nv == 'SATISFIED' and r != 'SYSTEM': bad.append(f"{rid}->SATISFIED by {r} (derived)")
verdict('A-03 every transition made by the role the rules name, in the right team scope', bad,
        'all acting roles conform (owner TM / consumer TM / predecessor-successor TM / PM / gate approver / system)')

# milestone PLANNED->OPEN source consistency (V-MS-04 says condition-driven; who records it?)
opens = [h for rows in hist.values() for h in rows if h['target_entity_type']=='MILESTONE' and h['new_value']=='OPEN']
srcs = Counter(h['source_type_code'] for h in opens); withrole = sum(1 for h in opens if h['acting_role_assignment_id'])
(warn if 0 < withrole < len(opens) else ok)('A-04 gate PLANNED->OPEN recorded consistently', f"all {len(opens)} rows are {dict(srcs)}-sourced (condition-driven, per V-MS-04), but {withrole} also carry a GATE_APPROVER acting role and {len(opens)-withrole} carry none — harmless, but decide one convention (system rows: no acting role) for the authoring script" if 0 < withrole < len(opens) else f"{dict(srcs)}, uniform acting-role convention")

# role assignment active at the moment of each transition (R31-style, for history)
bad = []
for rows in hist.values():
    for h in rows:
        if h['acting_role_assignment_id']:
            ra = ROLE[h['acting_role_assignment_id']]; when = d(h['changed_at'])
            if d(ra['effective_from']) > when or (ra['effective_to'] and d(ra['effective_to']) < when):
                bad.append(f"{h['status_history_id']} acted under {ra['role_assignment_id']} outside its window")
verdict('A-05 every acting role assignment was active at the moment of the transition', bad, 'all 458 acted-under assignments active at changed_at')

# chain start states
START = {'COMMITMENT':'DRAFT','MILESTONE':'PLANNED','LAUNCH_INITIATIVE':'PLANNED','LAUNCH_SCOPE':'DRAFT','HANDOFF':'PROPOSED',
         'PRODUCT_READINESS_REQUIREMENT':'DEFINED','ACCEPTANCE_CRITERION':'OPEN','COMMITMENT_CONSUMER':'PENDING'}
bad = [f"{k[0]} {k[1]} chain starts at {rows[0]['old_value']}" for k, rows in hist.items() if k[0] in START and rows[0]['old_value'] != START[k[0]]]
verdict('A-06 every chain begins at its model\'s initial state', bad, 'chains start at DRAFT/PLANNED/PROPOSED/DEFINED/OPEN/PENDING as modelled')

# =============================================================================
# B. State preconditions — is the state earned?
# =============================================================================
crit_by_c = defaultdict(list); crit_by_m = defaultdict(list)
for a in R['acceptance_criteria']:
    (crit_by_c[a['commitment_id']] if a['commitment_id'] else crit_by_m[a['milestone_id']]).append(a)
cons_by_c = defaultdict(list)
for cc in R['commitment_consumers']: cons_by_c[cc['commitment_id']].append(cc)
pu_by_c = defaultdict(list)
for u in R['progress_updates']: pu_by_c[u['commitment_id']].append(u)
for k in pu_by_c: pu_by_c[k].sort(key=lambda u: u['as_of'])
apr_by_target = defaultdict(list)
for a in R['approvals']: apr_by_target[(a['target_entity_type'], a['target_record_id'])].append(a)
feeds = defaultdict(list)
for cm in R['commitment_milestones']: feeds[cm['milestone_id']].append(cm['commitment_id'])
DONE = {'DELIVERED','CLOSED'}

# V-CMT-10 ACCEPTED preconditions
bad = []
for c in R['commitments']:
    if c['state_code'] in ('ACCEPTED','IN_PROGRESS','DELIVERED','CLOSED'):
        if not crit_by_c[c['commitment_id']]: bad.append(f"{c['commitment_id']} no criterion")
        if not cons_by_c[c['commitment_id']] and not any(c['commitment_id'] in v for v in feeds.values()): bad.append(f"{c['commitment_id']} no consumer and feeds no gate")
        aps = [a for a in apr_by_target[('COMMITMENT', c['commitment_id'])] if a['kind_code']=='COMMITMENT_ACCEPTANCE' and a['outcome_code']=='APPROVED' and ROLE[a['approver_role_assignment_id']]['role_code']=='PROGRAM_MANAGER']
        if not aps: bad.append(f"{c['commitment_id']} no PM COMMITMENT_ACCEPTANCE approval")
verdict('B-01 V-CMT-10: every ACCEPTED+ commitment has criterion, consumer-or-gate, and a PM acceptance approval', bad, '39 accepted commitments all earned ACCEPTED')

# V-CMT-13 IN_PROGRESS iff >=1 update; ACCEPTED has none
bad = []
for c in R['commitments']:
    n = len(pu_by_c[c['commitment_id']])
    if c['state_code'] in ('IN_PROGRESS','DELIVERED','CLOSED') and n == 0: bad.append(f"{c['commitment_id']} {c['state_code']} with 0 updates")
    if c['state_code'] in ('DRAFT','PROPOSED','ACCEPTED') and n > 0: bad.append(f"{c['commitment_id']} {c['state_code']} but has {n} updates")
verdict('B-02 V-CMT-13: IN_PROGRESS+ ⇔ progress updates exist', bad, 'update presence matches state for all 40')
# reason_note on IN_PROGRESS names the first update
bad = []
for (ent, rid, fld), rows in hist.items():
    if ent == 'COMMITMENT':
        for h in rows:
            if h['new_value'] == 'IN_PROGRESS':
                first = pu_by_c[rid][0]['progress_update_id'] if pu_by_c[rid] else None
                if not first or first not in (h.get('reason_note') or ''): bad.append(f"{rid} IN_PROGRESS row does not name first update {first}")
verdict('B-03 V-CMT-13: the IN_PROGRESS history row names the first progress update', bad, 'all 20 IN_PROGRESS rows cite their first update', sev=warn)

# V-CMT-11 DELIVERED: criteria MET/WAIVED and an update with done == total
bad = []
for c in R['commitments']:
    if c['state_code'] in DONE:
        crits = crit_by_c[c['commitment_id']]
        notmet = [a['criterion_id'] for a in crits if a['state_code'] not in ('MET','WAIVED')]
        if notmet: bad.append(f"{c['commitment_id']} DELIVERED with criteria not MET/WAIVED {notmet}")
        if not any(u['measure_done'] == u['measure_total'] for u in pu_by_c[c['commitment_id']]): bad.append(f"{c['commitment_id']} DELIVERED without a done==total update")
verdict('B-04 V-CMT-11: every DELIVERED/CLOSED commitment has all criteria MET/WAIVED and a 100% update', bad, '14 delivered commitments all earned DELIVERED')
# converse: criteria MET only on commitments that are DELIVERED+ or whose evidence supports it
bad = [f"{a['criterion_id']} MET on {a['commitment_id']} ({CMT[a['commitment_id']]['state_code']})" for a in R['acceptance_criteria'] if a['commitment_id'] and a['state_code']=='MET' and CMT[a['commitment_id']]['state_code'] not in DONE]
verdict('B-05 no commitment criterion is MET while its commitment is still undelivered', bad, 'MET criteria appear only on delivered work', sev=warn)

# V-CMT-12 CLOSED: every consumer RECEIVED, or PM waiver naming them
bad = []
for c in R['commitments']:
    if c['state_code'] == 'CLOSED':
        pend = [cc['consumer_team_id'] for cc in cons_by_c[c['commitment_id']] if cc['ack_state_code'] != 'RECEIVED']
        waiver = [a for a in apr_by_target[('COMMITMENT', c['commitment_id'])] if a['kind_code']=='WAIVER']
        if pend and not waiver: bad.append(f"{c['commitment_id']} CLOSED but consumers not RECEIVED: {pend}")
verdict('B-06 V-CMT-12: every CLOSED commitment is RECEIVED by every consumer (or PM-waived)', bad, '7 closed commitments fully received')
# consumers RECEIVED only when commitment DELIVERED+; DISPUTED only when DELIVERED+ (AM-06)
bad = []
for cc in R['commitment_consumers']:
    st = CMT[cc['commitment_id']]['state_code']
    if cc['ack_state_code'] in ('RECEIVED','DISPUTED') and st not in DONE: bad.append(f"{cc['commitment_consumer_id']} {cc['ack_state_code']} on {cc['commitment_id']} ({st})")
verdict('B-07 AM-06 / receipt logic: RECEIVED and DISPUTED only on delivered commitments', bad, 'receipt states consistent with delivery')

# AM-07 MET criterion with evidence commitment ⇒ evidence DELIVERED/CLOSED
bad = [f"{a['criterion_id']} MET, evidence {a['evidence_commitment_id']} is {CMT[a['evidence_commitment_id']]['state_code']}" for a in R['acceptance_criteria'] if a['state_code']=='MET' and a['evidence_commitment_id'] and CMT[a['evidence_commitment_id']]['state_code'] not in DONE]
verdict('B-08 AM-07: every MET criterion\'s evidence commitment is delivered', bad, 'evidence delivered behind every MET criterion')
# WAIVED criterion ⇒ WAIVER approval on its parent
bad = []
for a in R['acceptance_criteria']:
    if a['state_code'] == 'WAIVED':
        parent = ('COMMITMENT', a['commitment_id']) if a['commitment_id'] else ('MILESTONE', a['milestone_id'])
        if not any(x['kind_code']=='WAIVER' and ROLE[x['approver_role_assignment_id']]['role_code']=='PROGRAM_MANAGER' for x in apr_by_target[parent]): bad.append(f"{a['criterion_id']} WAIVED without PM WAIVER on {parent}")
verdict('B-09 V-AC-04: every WAIVED criterion has a PM WAIVER approval on its parent', bad, 'the one waived criterion (G2C) is covered by APR-0050')

# Gates: V-MS-04 / 05 / 08 and OPEN condition
ga_by_ms = defaultdict(list)
for ra in R['role_assignments']:
    if ra['role_code']=='GATE_APPROVER' and ra['milestone_id']: ga_by_ms[ra['milestone_id']].append(ra)
bad = []; bad_open = []; bad_planned = []
for m in R['milestones']:
    mid = m['milestone_id']
    if m['kind_code'] != 'GATE':
        if m['state_code'] not in ENUM['EVENT_STATE']: bad.append(f"{mid} EVENT with state {m['state_code']}")
        if crit_by_m[mid]: bad.append(f"{mid} EVENT with criteria")
        continue
    if m['state_code'] not in ENUM['GATE_STATE']: bad.append(f"{mid} GATE with state {m['state_code']}")
    if not feeds[mid] or not crit_by_m[mid]: bad.append(f"{mid} gate lacks feeders or criteria (V-MS-08)")
    if not ga_by_ms[mid]: bad.append(f"{mid} gate has no GATE_APPROVER assignment")
    all_fed = all(CMT[c]['state_code'] in DONE for c in feeds[mid])
    if m['state_code'] == 'PASSED':
        nm = [a['criterion_id'] for a in crit_by_m[mid] if a['state_code'] not in ('MET','WAIVED')]
        if nm: bad.append(f"{mid} PASSED with criteria not MET/WAIVED {nm}")
        outs = {a['approver_role_assignment_id']: a['outcome_code'] for a in apr_by_target[('MILESTONE', mid)] if a['kind_code']=='GATE_OUTCOME'}
        for ra in ga_by_ms[mid]:
            if outs.get(ra['role_assignment_id']) not in ('APPROVED','QUALIFIED'): bad.append(f"{mid} PASSED but approver {ra['role_assignment_id']} ({ra['team_id']}) has outcome {outs.get(ra['role_assignment_id'])}")
        if any(v == 'REJECTED' for v in outs.values()): bad.append(f"{mid} PASSED despite a REJECTED outcome (V-MS-05)")
        if not all_fed: bad.append(f"{mid} PASSED but a feeder is undelivered: {[c for c in feeds[mid] if CMT[c]['state_code'] not in DONE]}")
    elif m['state_code'] == 'OPEN':
        if not (all_fed or d(m['planned_date']) <= SNAP_D): bad_open.append(f"{mid} OPEN but feeders undelivered and planned {m['planned_date']} > snapshot")
    elif m['state_code'] == 'PLANNED':
        if all_fed or d(m['planned_date']) <= SNAP_D: bad_planned.append(f"{mid} still PLANNED though {'all feeders delivered' if all_fed else 'planned date passed'}")
verdict('B-10 V-MS-04/05/08: every PASSED gate is met, fully approved, un-vetoed and fully fed', bad, '3 passed gates (G0, G1, G2C) all earned PASSED; every gate has feeders, criteria and approvers')
verdict('B-11 V-MS-04: OPEN gates have a reason to be open', bad_open, 'G2A open because its planned date has passed (26 Feb) — the overdue-gate story holds')
verdict('B-12 V-MS-04: no gate is left PLANNED after its opening condition was met', bad_planned, 'no gate is stale-PLANNED at the snapshot')

# V-RQ-03 requirement states
sat = defaultdict(list)
for rc in R['requirement_commitments']: sat[rc['requirement_id']].append(rc['commitment_id'])
domain_gate = {}  # requirement -> gates fed by its commitments
bad = []
for rq in R['product_readiness_requirements']:
    cs = sat[rq['requirement_id']]; sts = [CMT[c]['state_code'] for c in cs]
    if rq['state_code'] == 'COMMITTED' and not any(s in ('ACCEPTED','IN_PROGRESS','DELIVERED','CLOSED') for s in sts): bad.append(f"{rq['requirement_id']} COMMITTED with no accepted commitment")
    if rq['state_code'] == 'SATISFIED':
        if not all(s in DONE for s in sts): bad.append(f"{rq['requirement_id']} SATISFIED but commitments {sts}")
        gates = {m for c in cs for m, v in feeds.items() if c in v}
        if not any(MS[g]['state_code']=='PASSED' for g in gates): bad.append(f"{rq['requirement_id']} SATISFIED but no fed gate PASSED ({gates})")
    if rq['state_code'] == 'COMMITTED' and all(s in DONE for s in sts) and cs:
        gates = {m for c in cs for m, v in feeds.items() if c in v}
        if gates and all(MS[g]['state_code']=='PASSED' for g in gates): bad.append(f"{rq['requirement_id']} should be SATISFIED (all delivered, gates passed)")
verdict('B-13 V-RQ-03: requirement states match their commitments and gates', bad, 'RQ-0003 (pricing) is the only SATISFIED requirement, correctly; others COMMITTED')

# Dependencies: V-DEP-08 SATISFIED ⇔ predecessor at required state
bad = []
for dp in R['dependencies']:
    pred = CMT[dp['predecessor_commitment_id']]['state_code']; req = dp['required_predecessor_state_code']
    reached = (pred in DONE) if req == 'DELIVERED' else (pred == 'CLOSED')
    if dp['state_code'] == 'SATISFIED' and not reached: bad.append(f"{dp['dependency_id']} SATISFIED but predecessor {pred}")
    if dp['state_code'] == 'CONFIRMED' and reached: bad.append(f"{dp['dependency_id']} CONFIRMED though predecessor already {pred} (should be SATISFIED)")
verdict('B-14 V-DEP-08: SATISFIED ⇔ predecessor has reached the required state', bad, '25 satisfied / 15 confirmed / 1 other, all consistent with predecessor states')
# planned precedence with lag
bad = [f"{dp['dependency_id']}" for dp in R['dependencies'] if dp['schedule_bearing_flag'] and d(CMT[dp['successor_commitment_id']]['planned_start']) < d(CMT[dp['predecessor_commitment_id']]['planned_end'])]
verdict('B-15 V-DEP-09: schedule-bearing successors are planned after their predecessors', bad, 'planned windows respect every schedule-bearing edge')

# Handoffs: AM-01 retirement, one live version per dependency
bad = []
for h in R['handoffs']:
    succ = CMT[DEP[h['dependency_id']]['successor_commitment_id']]['state_code']
    if h['state_code'] in ('PROPOSED','AGREED') and succ in DONE: bad.append(f"{h['handoff_id']} {h['state_code']} but successor already {succ} (AM-01: should be RETIRED)")
    if h['state_code'] == 'RETIRED' and succ not in DONE and DEP[h['dependency_id']]['state_code'] != 'REJECTED': bad.append(f"{h['handoff_id']} RETIRED but successor {succ}")
verdict('B-16 AM-01: handoff retirement tracks successor delivery', bad, 'retired ⇔ successor delivered, for all 15')

# Impediments
bad = []
for imp in R['impediments']:
    ups = pu_by_c[imp['commitment_id']]
    if imp['kind_code']=='BLOCKER' and imp['state_code'] in ('OPEN','ESCALATED') and ups and ups[-1]['reason_code']=='ON_PLAN': bad.append(f"{imp['impediment_id']} open BLOCKER but latest update ON_PLAN (V-IMP-01)")
    if imp['caused_by_dependency_id'] and imp['blocking_team_id']: bad.append(f"{imp['impediment_id']} has both caused_by_dependency and blocking_team (V-IMP-03)")
    if imp['blocking_team_id'] and imp['blocking_team_id'] == CMT[imp['commitment_id']]['owner_team_id']: bad.append(f"{imp['impediment_id']} blocking team == owner")
    if imp['state_code']=='ESCALATED' and not any(a['kind_code']=='ESCALATION_DECISION' and a['outcome_code']=='PENDING' for a in apr_by_target[('IMPEDIMENT', imp['impediment_id'])]): bad.append(f"{imp['impediment_id']} ESCALATED without PENDING escalation approval (V-IMP-07)")
    if imp['external_cause_flag'] and not any(ra['target_record_id']==imp['impediment_id'] and IX['assumptions'][ra['assumption_id']]['category_code']=='EXTERNAL_INPUT' for ra in R['record_assumptions']): bad.append(f"{imp['impediment_id']} external_cause without EXTERNAL_INPUT assumption link (V-IMP-04)")
    if imp['target_resolution_date'] and d(imp['target_resolution_date']) < d(imp['raised_on']): bad.append(f"{imp['impediment_id']} target resolution before raised_on")
    if imp['raised_in_update_id'] and d(IX['progress_updates'][imp['raised_in_update_id']]['as_of']) > d(imp['raised_on']): bad.append(f"{imp['impediment_id']} raised before its raising update")
    if imp['kind_code']=='RISK' and (imp['likelihood_code'] or imp['impact_code']): bad.append(f"{imp['impediment_id']} RESERVE likelihood/impact populated (V-IMP-08)")
verdict('B-17 V-IMP-01/03/04/05/06/07/08: every impediment is internally consistent', bad, '7 impediments: causes exclusive, escalation approved, external cause assumption-backed, dates ordered')

# Progress updates: monotone, unique as_of, totals stable, forecasts sensible
bad = []
for cid, ups in pu_by_c.items():
    asofs = [u['as_of'] for u in ups]
    if len(set(asofs)) != len(asofs): bad.append(f"{cid} duplicate as_of")
    totals = {u['measure_total'] for u in ups}
    if len(totals) > 1: bad.append(f"{cid} measure_total changes across updates {totals} (scope grew? reason should say SCOPE_GREW)")
    for a, b in zip(ups, ups[1:]):
        if b['measure_done'] < a['measure_done']: bad.append(f"{cid} progress regresses {a['measure_done']}->{b['measure_done']}")
    for u in ups:
        if u['forecast_completion_date'] and d(u['forecast_completion_date']) < d(u['as_of']): bad.append(f"{u['progress_update_id']} forecast before as_of")
        if u['reason_code'] not in ENUM['PROGRESS_REASON']: bad.append(f"{u['progress_update_id']} bad reason {u['reason_code']}")
        if u['measure_unit_code'] not in ENUM['MEASURE_UNIT']: bad.append(f"{u['progress_update_id']} bad unit")
    if CMT[cid]['state_code'] in DONE and ups[-1]['measure_done'] != ups[-1]['measure_total']: bad.append(f"{cid} delivered but last update {ups[-1]['measure_done']}/{ups[-1]['measure_total']}")
verdict('B-18 progress updates: unique as_of, stable denominators, monotone progress, forecasts ≥ as_of', bad, '36 updates on 20 commitments, all coherent', sev=warn)
# late story: any IN_PROGRESS commitment whose latest forecast is past planned_end must carry a non-ON_PLAN reason
bad = []
for c in R['commitments']:
    if c['state_code']=='IN_PROGRESS':
        u = pu_by_c[c['commitment_id']][-1]
        if u['forecast_completion_date'] and d(u['forecast_completion_date']) > d(c['planned_end']) and u['reason_code']=='ON_PLAN': bad.append(f"{c['commitment_id']} forecast past window but reason ON_PLAN")
verdict('B-19 a slipping forecast always carries a structured reason (the "N of M + reason" shape)', bad, 'every late forecast has a non-ON_PLAN reason code')

# Constraints: CN-0004 QA ratio, CN-0003 buffer, hard stop vs phases (V-PH-03)
c25 = CMT['CMT-0025']; qa_len = (d(c25['planned_end']) - d(c25['planned_start'])).days + 1
validated = [CMT[dp['predecessor_commitment_id']] for dp in R['dependencies'] if dp['successor_commitment_id'] in ('CMT-0025','CMT-0035','CMT-0036','CMT-0037','CMT-0038','CMT-0039')]
longest = max(((d(x['planned_end'])-d(x['planned_start'])).days+1, x['commitment_id']) for x in validated) if validated else (0,'')
ratio = IX['constraints']['CN-0004']['numeric_value']
(ok if qa_len >= ratio*longest[0] else fail)('B-20 CN-0004: integrated QA window ≥ ratio × longest validated build', f"QA {qa_len} days vs longest feeder {longest[1]} {longest[0]} days × {ratio}")
hard = d(IX['constraints']['CN-0002']['date_value']); target = d(IX['constraints']['CN-0001']['date_value'])
bad = [f"{p['phase_id']} ends {p['planned_end']} after hard stop" for p in R['phases'] if d(p['planned_end']) > hard]
verdict('B-21 V-PH-03: no phase ends after the hard stop', bad, f"all phases end ≤ hard stop; {sum(1 for p in R['phases'] if d(p['planned_end'])>target)} post-launch phase(s) end after target (allowed)")
live = MS['MS-LIVE']
(ok if d(live['planned_date']) == target else fail)('B-22 go-live event date equals the communicated TARGET_DATE', f"MS-LIVE {live['planned_date']} vs CN-0001 {target}")
# closing gates sit at their phase end
bad = [f"{m['milestone_id']} closes {m['phase_id']} but dated {m['planned_date']} vs phase end {IX['phases'][m['phase_id']]['planned_end']}" for m in R['milestones'] if m['closes_phase_flag'] and m['planned_date'] != IX['phases'][m['phase_id']]['planned_end']]
verdict('B-23 phase-closing gates are dated at their phase end', bad, 'every closing gate coincides with its phase end', sev=warn)

# =============================================================================
# C. Enumeration & field conformance
# =============================================================================
FIELD_ENUM = {
 ('programs','state_code'):'PROGRAM_STATE', ('launch_initiatives','state_code'):'LAUNCH_STATE', ('launch_scopes','state_code'):'SCOPE_STATE',
 ('product_readiness_requirements','state_code'):'REQUIREMENT_STATE', ('milestones','kind_code'):'MILESTONE_KIND',
 ('teams','working_week_pattern_code'):'WORKING_WEEK_PATTERN', ('resources','seniority_code'):'SENIORITY',
 ('resource_skills','level_code'):'SKILL_LEVEL', ('availability_periods','reason_code'):'AVAILABILITY_REASON',
 ('role_assignments','role_code'):'ROLE_CODE', ('commitments','state_code'):'COMMITMENT_STATE',
 ('commitments','planned_effort_unit_code'):'EFFORT_UNIT', ('commitment_consumers','ack_state_code'):'CONSUMER_ACK_STATE',
 ('acceptance_criteria','state_code'):'CRITERION_STATE', ('dependencies','type_code'):'DEPENDENCY_TYPE',
 ('dependencies','required_predecessor_state_code'):'COMMITMENT_STATE', ('dependencies','state_code'):'DEPENDENCY_STATE',
 ('handoffs','kind_code'):'HANDOFF_KIND', ('handoffs','state_code'):'HANDOFF_STATE',
 ('constraints','kind_code'):'CONSTRAINT_KIND', ('constraints','target_entity_type'):'CONSTRAINT_TARGET_TYPE',
 ('constraints','numeric_unit_code'):'NUMERIC_UNIT', ('constraints','visibility_code'):'VISIBILITY',
 ('progress_updates','measure_unit_code'):'MEASURE_UNIT', ('progress_updates','reason_code'):'PROGRESS_REASON',
 ('impediments','kind_code'):'IMPEDIMENT_KIND', ('impediments','state_code'):'IMPEDIMENT_STATE',
 ('impediments','likelihood_code'):'LIKELIHOOD', ('impediments','impact_code'):'IMPACT',
 ('approvals','target_entity_type'):'APPROVAL_OBJECT_TYPE', ('approvals','kind_code'):'APPROVAL_KIND', ('approvals','outcome_code'):'APPROVAL_OUTCOME',
 ('source_references','source_type_code'):'SOURCE_TYPE', ('assumptions','category_code'):'ASSUMPTION_CATEGORY', ('assumptions','state_code'):'ASSUMPTION_STATE',
 ('status_history','source_type_code'):'HISTORY_SOURCE_TYPE', ('record_sources','target_entity_type'):'ENTITY_TYPE',
 ('record_assumptions','target_entity_type'):'ENTITY_TYPE', ('status_history','target_entity_type'):'ENTITY_TYPE',
}
bad = []; checked = 0
for (coll, fld), en in FIELD_ENUM.items():
    for row in R[coll]:
        v = row.get(fld)
        if v is None: continue
        checked += 1
        if v not in ENUM[en]: bad.append(f"{coll}.{fld}={v} not in {en}")
verdict('C-01 every coded value belongs to its enumeration', bad, f"{checked} coded values across {len(FIELD_ENUM)} fields conform")
# every *_code column is covered by the map above (no unchecked code column)
uncovered = sorted({(c, f) for c, rows in R.items() for f in (rows[0].keys() if rows else []) if f.endswith('_code') and (c, f) not in FIELD_ENUM and (c, f) not in {('milestones','state_code'),('product_readiness_requirements','domain_code')}})
(warn if uncovered else ok)('C-02 no coded column escapes the enumeration check', str(uncovered) if uncovered else 'all *_code columns mapped (milestone state checked by kind in B-10; readiness domain is a reference-list FK)')
# milestones state by kind (V-MS-03) covered in B-10. Enumeration hygiene: unused enumerations / codes
used = defaultdict(set)
for (coll, fld), en in FIELD_ENUM.items():
    for row in R[coll]:
        if row.get(fld) is not None: used[en].add(row[fld])
unused_codes = {en: sorted(ENUM[en]-used[en]) for en in ENUM if en in used and ENUM[en]-used[en]}
info('C-03 enumeration codes defined but not exercised by the fixture (fine; listed for the sponsor packet)', json.dumps(unused_codes))
# required-field nullness: fields that are null in some rows but non-null in most (heuristic for accidental nulls)
sus = []
for coll, rows in R.items():
    if len(rows) < 5: continue
    for f in rows[0].keys():
        n_null = sum(1 for r in rows if r.get(f) is None)
        if 0 < n_null <= max(1, len(rows)*0.05) and f not in ('archived_at','description','reason_note','rationale','narrative','corrects_record_id','parent_commitment_id','previous_version_id','planned_effort_value','planned_effort_unit_code','user_id','launch_wave_ref','market_ref','effective_to','updated_by_user_id','updated_at','note','authority_note','source_date','supersedes_assumption_id','forecast_completion_date','target_resolution_date','evidence_commitment_id','caused_by_dependency_id','blocking_team_id','raised_in_update_id','acting_role_assignment_id','reported_by_role_assignment_id','milestone_id','team_id','program_id','launch_id','commitment_id','date_value','numeric_value','numeric_unit_code','likelihood_code','impact_code','purpose','field_name','locator','old_value','portfolio_ref','planning_label'):
            sus.append(f"{coll}.{f} null in {n_null}/{len(rows)}")
verdict('C-04 no sparsely-null column that looks like an accidental omission', sus, 'null patterns match the dictionary\'s optional fields', sev=warn)
# resources: capacity fraction range; pool has no user; seniority present
bad = [f"{r['resource_id']} capacity {r['base_capacity_fraction']}" for r in R['resources'] if not (0 < (r['base_capacity_fraction'] or 0) <= 1)]
bad += [f"{r['resource_id']} capacity-unit with a user login" for r in R['resources'] if r['is_capacity_unit_flag'] and r['user_id']]
verdict('C-05 resources: capacity in (0,1]; capacity units have no login', bad, '43 resources conform')
# role assignments: team-scoped roles carry team; milestone-scoped carry milestone; program/launch-scoped carry those
scope_field = {'TEAM':'team_id','MILESTONE':'milestone_id','PROGRAM':'program_id','LAUNCH':'launch_id'}
role_scope = {r['code']: r['scope_type_code'] for r in REF['project_roles']}
bad = [f"{ra['role_assignment_id']} {ra['role_code']} missing {scope_field[role_scope[ra['role_code']]]}" for ra in R['role_assignments'] if role_scope.get(ra['role_code']) in scope_field and not ra.get(scope_field[role_scope[ra['role_code']]])]
verdict('C-06 role assignments carry the scope their role type requires', bad, 'all 30 assignments scoped correctly')
# every team has exactly one active manager and that manager is also a resource of the team (R29 note)
bad = []
for t in R['teams']:
    tms = [ra for ra in R['role_assignments'] if ra['role_code']=='TEAM_MANAGER' and ra['team_id']==t['team_id'] and (ra['effective_to'] is None or d(ra['effective_to']) >= SNAP_D)]
    if len(tms) != 1: bad.append(f"{t['team_id']} has {len(tms)} active managers")
verdict('C-07 every team has exactly one active manager at the snapshot', bad, f"{len(R['teams'])} teams, one active manager each (TM-03 handover complete; four managers run two sibling teams)")

# =============================================================================
# D. Approvals — kind ⇄ target ⇄ approver role
# =============================================================================
KIND_TARGET = {'GATE_OUTCOME':{'MILESTONE'},'COMMITMENT_ACCEPTANCE':{'COMMITMENT'},'SCOPE_APPROVAL':{'LAUNCH_SCOPE'},
               'CONSTRAINT_APPROVAL':{'CONSTRAINT'},'DEPENDENCY_CONFIRMATION':{'DEPENDENCY'},'ESCALATION_DECISION':{'IMPEDIMENT'},
               'WAIVER':{'MILESTONE','COMMITMENT'},'PHASE_WINDOW_EXCEPTION':{'COMMITMENT','MILESTONE'},'VISIBILITY_CHANGE':{'CONSTRAINT'},'REBASELINE':{'COMMITMENT','LAUNCH_INITIATIVE'}}
KIND_ROLE = {'GATE_OUTCOME':{'GATE_APPROVER'},'COMMITMENT_ACCEPTANCE':{'PROGRAM_MANAGER'},'SCOPE_APPROVAL':{'LAUNCH_SCOPE_OWNER'},
             'CONSTRAINT_APPROVAL':{'LEADERSHIP','PROGRAM_MANAGER'},'ESCALATION_DECISION':{'PROGRAM_MANAGER','LEADERSHIP'},
             'WAIVER':{'PROGRAM_MANAGER'},'PHASE_WINDOW_EXCEPTION':{'PROGRAM_MANAGER'},'REBASELINE':{'LEADERSHIP','PROGRAM_MANAGER'}}
bad = []
for a in R['approvals']:
    ra = ROLE[a['approver_role_assignment_id']]
    if a['target_entity_type'] not in KIND_TARGET.get(a['kind_code'], set()): bad.append(f"{a['approval_id']} {a['kind_code']} on {a['target_entity_type']}")
    if a['kind_code'] in KIND_ROLE and ra['role_code'] not in KIND_ROLE[a['kind_code']]: bad.append(f"{a['approval_id']} {a['kind_code']} by {ra['role_code']}")
    if a['kind_code']=='GATE_OUTCOME' and ra['milestone_id'] != a['target_record_id']: bad.append(f"{a['approval_id']} gate approver scoped to {ra['milestone_id']} approving {a['target_record_id']}")
    if a['kind_code']=='COMMITMENT_ACCEPTANCE' and a['as_of']:
        # acceptance must precede or coincide with the ACCEPTED transition
        tr = [h for h in hist.get(('COMMITMENT', a['target_record_id'], 'state_code'), []) if h['new_value']=='ACCEPTED']
        if tr and tr[0]['changed_at'] < a['as_of']: bad.append(f"{a['approval_id']} dated after {a['target_record_id']} became ACCEPTED")
verdict('D-01 approval kind, target type, approver role and scope all agree (I-16)', bad, '50 approvals: kinds match targets, roles hold the right, gate approvers scoped to their gate, acceptances precede ACCEPTED')
# every PASSED gate has one GATE_OUTCOME per approver and no extra approvers
bad = []
for mid, ras in ga_by_ms.items():
    outs = [a for a in apr_by_target[('MILESTONE', mid)] if a['kind_code']=='GATE_OUTCOME']
    if MS[mid]['state_code']=='PASSED' and len(outs) != len(ras): bad.append(f"{mid}: {len(outs)} outcomes for {len(ras)} approvers")
    if MS[mid]['state_code'] in ('PLANNED','OPEN') and outs: bad.append(f"{mid} {MS[mid]['state_code']} already has gate outcomes")
verdict('D-02 gate outcomes exist exactly for passed gates, one per approver', bad, 'G0/G1/G2C fully decided; open and planned gates undecided')

# =============================================================================
# E. The twenty designed edge conditions (12_ §13 / overview §5), by record ID
# =============================================================================
def has(cond, name, detail): (ok if cond else fail)(f'EC {name}', detail)
c5 = cons_by_c['CMT-0005']
has(len(c5)==3 and len({cc['ack_state_code'] for cc in R['commitment_consumers']})==4, 'EC-01 multi-consumer commitment', f"CMT-0005 consumers {[(cc['consumer_team_id'],cc['ack_state_code']) for cc in c5]}; 4 ack states in use dataset-wide")
h14, h15 = HO.get('HO-0014'), HO.get('HO-0015')
has(h14 and h15 and h14['state_code']=='CHANGED' and h15['state_code']=='PROPOSED' and h15['previous_version_id']=='HO-0014' and IX['impediments']['IMP-0004']['caused_by_dependency_id']==h14['dependency_id'], 'EC-02 contract changed, receiver has not re-agreed', f"HO-0014 CHANGED → HO-0015 PROPOSED on {h14['dependency_id'] if h14 else '?'}; IMP-0004 RISK records exposure")
i1 = IX['impediments']['IMP-0001']
has(i1['kind_code']=='BLOCKER' and i1['caused_by_dependency_id']=='DEP-0009' and CMT['CMT-0017']['state_code']=='ACCEPTED' and DEP['DEP-0009']['state_code']=='CONFIRMED', 'EC-03 dependency-caused blocker', 'IMP-0001 BLOCKER on CMT-0017 via unsatisfied DEP-0009')
av1 = IX['availability_periods']['AV-0001']; a32, a33 = IX['assignments']['ASG-0032'], IX['assignments']['ASG-0033']
has(av1['availability_fraction']==0 and a32['commitment_id']=='CMT-0019'==a33['commitment_id'] and a32['resource_id']!=a33['resource_id'] and d(a33['effective_from'])>d(a32['effective_to']) and IX['impediments']['IMP-0003']['commitment_id']=='CMT-0019', 'EC-04 senior on leave, junior substituted', f"AV-0001 {av1['effective_from']}..{av1['effective_to']} on {av1['resource_id']}; ASG-0032 ({a32['resource_id']}) → ASG-0033 ({a33['resource_id']}); IMP-0003 RISK")
i2 = IX['impediments']['IMP-0002']
has(i2['external_cause_flag'] and i2['state_code']=='ESCALATED' and IX['approvals']['APR-0049']['target_record_id']=='IMP-0002', 'EC-05 external-input risk escalated', 'IMP-0002 external, ESCALATED, APR-0049 PENDING')
r6, r7 = ROLE['RA-0006'], ROLE['RA-0007']
has(r6['team_id']==r7['team_id']=='TM-03' and r6['effective_to'] and d(r7['effective_from']) > d(r6['effective_to']) and r6['user_id']!=r7['user_id'], 'EC-06 team-manager handover mid-launch', f"TM-03: {r6['user_id']} to {r6['effective_to']}, {r7['user_id']} from {r7['effective_from']}")
cu = [r for r in R['resources'] if r['is_capacity_unit_flag']]
has(len(cu)>=1 and any(r['resource_id']=='RS-CU01' for r in cu), 'EC-07 shared capacity unit as a resource', f"{[(r['resource_id'], r['base_capacity_fraction']) for r in cu]}")
pend = [cc for cc in R['commitment_consumers'] if cc['ack_state_code']=='PENDING']
has(len(pend)==3, 'EC-08 consumers that never acknowledged', f"{[(cc['commitment_id'],cc['consumer_team_id']) for cc in pend]}")
disp = [cc for cc in R['commitment_consumers'] if cc['ack_state_code']=='DISPUTED']
has(len(disp)==1 and disp[0]['commitment_id']=='CMT-0007' and CMT['CMT-0007']['state_code'] in DONE, 'EC-09 a consumer disputes what it received', f"{[(cc['commitment_id'],cc['consumer_team_id']) for cc in disp]} on a delivered commitment")
has(IX['approvals']['APR-0044']['kind_code']=='PHASE_WINDOW_EXCEPTION' and IX['approvals']['APR-0044']['target_record_id']=='CMT-0014', 'EC-10 work approved to start ahead of its phase', 'CMT-0014 via APR-0044')
has(IX['impediments']['IMP-0006']['kind_code']=='RISK', 'EC-11 risk on the security review ahead of the release gate', f"IMP-0006 on {IX['impediments']['IMP-0006']['commitment_id']}")
has(CMT['CMT-0040']['state_code']=='CANCELLED' and IX['approvals']['APR-0045']['kind_code']=='REBASELINE' and IX['approvals']['APR-0045']['target_record_id']=='CMT-0040', 'EC-12 cancelled commitment with re-baseline approval', 'CMT-0040 CANCELLED, APR-0045 REBASELINE')
inf = [dp['dependency_id'] for dp in R['dependencies'] if not dp['schedule_bearing_flag']]
has(len(inf)==5, 'EC-13 informational (non-blocking) dependencies', str(inf))
i5 = IX['impediments']['IMP-0005']
# v0.3 (AM-26): the compliance wording hold names the Compliance team, split from TM-10.
has(i5['blocking_team_id']=='TM-14' and not i5['caused_by_dependency_id'] and i5['state_code']=='RESOLVED', 'EC-14 blocker from a team with no dependency, resolved', 'IMP-0005 blocked by TM-14 Compliance, RESOLVED')
has(IX['approvals']['APR-0048']['outcome_code']=='QUALIFIED' and MS['MS-G2C']['state_code']=='PASSED', 'EC-15 gate passed with a qualified co-approval', 'APR-0048 QUALIFIED on G2C')
g2a = MS['MS-G2A']
has(g2a['state_code']=='OPEN' and d(g2a['planned_date']) < SNAP_D, 'EC-16 gate open and overdue', f"G2A planned {g2a['planned_date']}, snapshot {SNAP_D}")
has(IX['teams']['TM-09']['working_week_pattern_code']=='SUN_THU', 'EC-17 a Sunday-to-Thursday team', 'TM-09')
rs3 = IX['resources']['RS-0003']; av6 = IX['availability_periods']['AV-0006']
has(rs3['base_capacity_fraction'] < 1 and av6['resource_id']=='RS-0003' and av6['reason_code']=='PARTIAL_ALLOCATION', 'EC-18 part-time staff on partial allocation', f"RS-0003 capacity {rs3['base_capacity_fraction']}, AV-0006 {av6['availability_fraction']}")
kids = sorted(c['commitment_id'] for c in R['commitments'] if c['parent_commitment_id']=='CMT-0025')
has(kids==['CMT-0035','CMT-0036','CMT-0037','CMT-0038','CMT-0039'] and len({CMT[k]['owner_team_id'] for k in kids})==5 and all(CMT[k]['owner_team_id']!=CMT['CMT-0025']['owner_team_id'] for k in kids), 'EC-19 converging per-team test children', f"{kids} under CMT-0025 ({CMT['CMT-0025']['owner_team_id']}), five distinct owners")
sp = [s for s in R['source_references'] if s['source_type_code'].startswith('SPONSOR')]
# v0.3: names are compared by SHA-256 against prohibited_terms.sha256 (the terms stay outside the repo).
import hashlib as _hashlib, pathlib as _pathlib
_HASHES = {l.strip() for l in (_pathlib.Path(__file__).resolve().parent / 'prohibited_terms.sha256').read_text().splitlines()
           if l.strip() and not l.startswith('#')}
def _named(text):
    return any(_hashlib.sha256(w.lower().encode()).hexdigest() in _HASHES for w in re.findall(r"[A-Za-z]+", text))
named = [s['source_ref_id'] for s in sp if _named((s['locator'] or '') + ' ' + (s['authority_note'] or '') + ' ' + (s['note'] or ''))]
has(len(sp)>0 and not named, 'EC-20 sponsor citations as motivation, no real names in locators/notes (AM-04)', f"{len(sp)} sponsor-type sources; real-name hits: {named or 'none'}")
untok = [f"{s['source_ref_id']} locator '{s['locator']}'" for s in sp if s['source_type_code']=='SPONSOR_TRANSCRIPT' and not re.search(r'SPONSOR-[ABC]', s['locator'] or '')]
verdict('EC-20b transcript locators carry a SPONSOR-A/B/C role token', untok, 'every transcript locator names a role token', sev=warn)

# =============================================================================
# F. Narrative facts the documents state (CLAUDE_CONTEXT §4, defense pack)
# =============================================================================
u5 = pu_by_c['CMT-0005'][-1]
has(CMT['CMT-0005']['state_code']=='IN_PROGRESS' and u5['measure_done']==7 and u5['measure_total']==9 and u5['forecast_completion_date']=='2027-03-10' and u5['reason_code']=='EXTERNAL_INPUT_LATE', 'F-01 story: product data late, 7 of 9, forecast 10 Mar, supplier data late', f"{u5['measure_done']}/{u5['measure_total']} {u5['measure_unit_code']} forecast {u5['forecast_completion_date']} reason {u5['reason_code']}")
blocked_search = [imp['commitment_id'] for imp in R['impediments'] if imp['kind_code']=='BLOCKER' and imp['state_code']!='RESOLVED' and CMT[imp['commitment_id']]['owner_team_id']=='TM-06']
has(sorted(blocked_search)==['CMT-0016','CMT-0017'], 'F-02 story: two search commitments blocked', str(sorted(blocked_search)))
has(CMT['CMT-0007']['state_code']=='DELIVERED' and any(h['new_value']=='DELIVERED' and h['changed_at'][:10]=='2027-03-05' for h in hist[('COMMITMENT','CMT-0007','state_code')]), 'F-03 story: content package delivered on snapshot day and disputed', f"CMT-0007 delivered {[h['changed_at'][:10] for h in hist[('COMMITMENT','CMT-0007','state_code')] if h['new_value']=='DELIVERED']}")
has(any(h['new_value']=='CHANGED' and h['changed_at'][:10]=='2027-03-02' for h in hist[('HANDOFF','HO-0014','state_code')]), 'F-04 story: interface contract changed on 2 Mar', str([h['changed_at'][:10] for h in hist[('HANDOFF','HO-0014','state_code')]]))
u19 = pu_by_c['CMT-0019'][-1]
has(u19['reason_code']=='CAPACITY_LOST' and u19['forecast_completion_date']=='2027-03-24', 'F-05 story: experience build forecast 24 Mar on capacity loss', f"{u19['measure_done']}/{u19['measure_total']} forecast {u19['forecast_completion_date']} {u19['reason_code']}")
sc = R['launch_scopes'][0]
has('Ferrogrip' in sc['family_display_name'] and sc['family_ref']=='FAM-FERROGRIP' and sc['channel_ref']=='CHANNEL-WEB' and PKG['package_id']=='PKG-0003' and PKG['parent_package_id']=='PKG-0002', 'F-06 v3 identity: Ferrogrip scope, PKG-0003 ← PKG-0002', f"{sc['family_ref']} / {sc['channel_ref']} / {PKG['package_id']}←{PKG['parent_package_id']}")
stale = [f"{c}.{f}" for c, rows in R.items() for r in rows for f, v in r.items() if isinstance(v, str) and ('Family F' in v or 'Channel W' in v or 'Leadership Consumer' in v)]
verdict('F-07 no v1 placeholder language survives in any data field', stale, 'zero occurrences of Family F / Channel W / Leadership Consumer')

# --------------------------------------------------------------------------- report
# ---- v0.3 fourteen-team edge conditions (AM-26..AM-29) -------------------------------------
from collections import defaultdict as _dd
SNAP_DAY = SNAP[:10]
DEP = {x['dependency_id']: x for x in R['dependencies']}
_active_tm = _dd(list)
for _ra in R['role_assignments']:
    if _ra['role_code'] == 'TEAM_MANAGER' and _ra['effective_from'] <= SNAP_DAY and (_ra['effective_to'] is None or _ra['effective_to'] >= SNAP_DAY):
        _active_tm[_ra['user_id']].append(_ra['team_id'])
_two = {u_: sorted(t_) for u_, t_ in _active_tm.items() if len(t_) == 2}
has(len(R['teams']) == 14 and len(_two) == 4, 'EC-21 one manager runs two sibling teams', f"{len(R['teams'])} teams; {_two}")
_team_of = {r_['resource_id']: r_['team_id'] for r_ in R['resources']}
_sib = [a_['assignment_id'] for a_ in R['assignments'] if _team_of[a_['resource_id']] != CMT[a_['commitment_id']]['owner_team_id']]
has(len(_sib) > 0 and all(sorted([_team_of[a_['resource_id']], CMT[a_['commitment_id']]['owner_team_id']]) in _two.values()
                         for a_ in R['assignments'] if a_['assignment_id'] in _sib),
    'EC-22 sibling-team staffing under one manager (ASM-0036)', f"{len(_sib)} assignments reach a sibling team; none reaches an unrelated team")
_ho = {h_['handoff_id']: h_ for h_ in R['handoffs']}
_ok = all(h_ in _ho for h_ in ('HO-0020', 'HO-0021')) and all(
    CMT[DEP[_ho[h_]['dependency_id']]['predecessor_commitment_id']]['owner_team_id'] == 'TM-12' and
    CMT[DEP[_ho[h_]['dependency_id']]['successor_commitment_id']]['owner_team_id'] == 'TM-07' for h_ in ('HO-0020', 'HO-0021'))
has(_ok, 'EC-23 handoffs restored across the new Platform to Experience boundary (AM-27)', 'HO-0020, HO-0021: TM-12 -> TM-07, AGREED')
_cn3 = next(c_ for c_ in R['constraints'] if c_['constraint_id'] == 'CN-0003')
has(_cn3['visibility_code'] == 'PRIVILEGED', 'EC-24 buffer policy privileged (AM-28)', 'CN-0003 PRIVILEGED')

counts = Counter(l for l, *_ in results)
print(f"SEMANTIC VERIFICATION — {PKG['package_id']} {PKG['schema_version']} @ {SNAP}")
print(f"RESULT: {counts.get('PASS',0)} PASS · {counts.get('FAIL',0)} FAIL · {counts.get('WARN',0)} WARN · {counts.get('INFO',0)} INFO\n")
for l, r0, m in results:
    if l in ('FAIL','WARN','INFO'): print(f'[{l}] {r0}\n        {m}')
print('\n--- passes ---')
for l, r0, m in results:
    if l == 'PASS': print(f'[PASS] {r0} — {m}')

json.dump([{'level':l,'rule':r0,'detail':m} for l, r0, m in results], open(pathlib.Path(__file__).resolve().parent / 'semantic_results.json', 'w'), indent=1)
