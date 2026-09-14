"""
Ripple Stage 6 — golden-baseline VALIDATOR (fixture tooling, not application code).
Implements the machine-checkable rules of 11_business_and_validation_rules.md v0.1.
Rules marked V (human review) are listed at the end as NOT machine-checked.
Usage: python3 validate_baseline.py [path/to/baseline_project.json]
"""
import json, re, sys, datetime as dt
from collections import defaultdict, Counter
import os
P = sys.argv[1] if len(sys.argv) > 1 else __file__.replace("tests/validate_baseline.py", "data/golden/baseline_project.json")
pkg = json.load(open(P)); R = pkg["records"]; REF = pkg["reference_data"]; PK = pkg["package"]
SNAP = PK.get("snapshot_at") or PK["generated_at"]
IMPLEMENTED = set()
_fail0 = None
F = []  # findings: (rule, severity, message)
def fail(rule, msg, sev="FAIL"): F.append((rule, sev, msg))
def ran(*rules): IMPLEMENTED.update(rules)
def d(s): return dt.date.fromisoformat(s) if s else None
def t(s): return dt.datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ") if s else None
IDPAT = re.compile(r"^[A-Z]{2,4}-[A-Z0-9]{2,8}$")
IDF = {"programs":"program_id","launch_initiatives":"launch_id","launch_scopes":"launch_scope_id","product_readiness_requirements":"requirement_id","requirement_commitments":"requirement_commitment_id","phases":"phase_id","milestones":"milestone_id","teams":"team_id","users":"user_id","role_assignments":"role_assignment_id","resources":"resource_id","resource_skills":"resource_skill_id","availability_periods":"availability_period_id","commitments":"commitment_id","commitment_consumers":"commitment_consumer_id","commitment_milestones":"commitment_milestone_id","acceptance_criteria":"criterion_id","dependencies":"dependency_id","handoffs":"handoff_id","assignments":"assignment_id","progress_updates":"progress_update_id","impediments":"impediment_id","approvals":"approval_id","constraints":"constraint_id","source_references":"source_ref_id","record_sources":"record_source_id","assumptions":"assumption_id","record_assumptions":"record_assumption_id","validation_records":"validation_record_id","status_history":"status_history_id"}
ET = {"PROGRAM":"programs","LAUNCH_INITIATIVE":"launch_initiatives","LAUNCH_SCOPE":"launch_scopes","PRODUCT_READINESS_REQUIREMENT":"product_readiness_requirements","REQUIREMENT_COMMITMENT":"requirement_commitments","PHASE":"phases","MILESTONE":"milestones","TEAM":"teams","USER":"users","ROLE_ASSIGNMENT":"role_assignments","RESOURCE":"resources","RESOURCE_SKILL":"resource_skills","AVAILABILITY_PERIOD":"availability_periods","COMMITMENT":"commitments","COMMITMENT_CONSUMER":"commitment_consumers","COMMITMENT_MILESTONE":"commitment_milestones","ACCEPTANCE_CRITERION":"acceptance_criteria","DEPENDENCY":"dependencies","HANDOFF":"handoffs","ASSIGNMENT":"assignments","PROGRESS_UPDATE":"progress_updates","IMPEDIMENT":"impediments","APPROVAL":"approvals","CONSTRAINT":"constraints","SOURCE_REFERENCE":"source_references","RECORD_SOURCE":"record_sources","ASSUMPTION":"assumptions","RECORD_ASSUMPTION":"record_assumptions","VALIDATION_RECORD":"validation_records","STATUS_HISTORY":"status_history","DATA_PACKAGE":"package"}
ENUM = defaultdict(set)
for e in REF["enumeration_values"]: ENUM[e["enumeration"]].add(e["code"])
IDX = {}
for e, f in IDF.items():
    for r in R.get(e, []): IDX.setdefault(e, {})[r[f]] = r
def get(e, i): return IDX.get(e, {}).get(i)
by = lambda e: R.get(e, [])
# ---------- V-KEY / V-SYS / V-PKG
if PK["data_origin"] != "SYNTHETIC": fail("V-PKG-02", "data_origin must be SYNTHETIC")
if PK["parent_package_id"] is not None: fail("V-PKG-04", "parent_package_id must be null")
for e, f in IDF.items():
    seen = set()
    for r in by(e):
        i = r[f]
        if not IDPAT.match(i): fail("V-KEY-01", f"{e}.{i} bad id pattern")
        if i in seen: fail("V-KEY-02", f"{e}.{i} duplicate id")
        seen.add(i)
        if r.get("synthetic_flag") is not True: fail("V-PROV-04", f"{e}.{i} synthetic_flag not true")
        if "updated_at" in r and r["updated_at"] < r["created_at"]: fail("V-SYS-01", f"{e}.{i} updated_at < created_at")
# reference resolution (V-KEY-03)
REFF = {"program_id":"programs","launch_id":"launch_initiatives","launch_scope_id":"launch_scopes","requirement_id":"product_readiness_requirements","phase_id":"phases","milestone_id":"milestones","team_id":"teams","owner_team_id":"teams","consumer_team_id":"teams","responsible_team_id":"teams","blocking_team_id":"teams","user_id":"users","created_by_user_id":"users","updated_by_user_id":"users","changed_by_user_id":"users","role_assignment_id":None,"approver_role_assignment_id":"role_assignments","reported_by_role_assignment_id":"role_assignments","acting_role_assignment_id":"role_assignments","validator_role_assignment_id":"role_assignments","resource_id":"resources","skill_id":"skills","commitment_id":"commitments","parent_commitment_id":"commitments","predecessor_commitment_id":"commitments","successor_commitment_id":"commitments","dependency_id":"dependencies","caused_by_dependency_id":"dependencies","previous_version_id":"handoffs","raised_in_update_id":"progress_updates","source_ref_id":"source_references","assumption_id":"assumptions","supersedes_assumption_id":"assumptions"}
SK = {s["skill_id"] for s in REF["skills"]}
for e in IDF:
    for r in by(e):
        for k, v in r.items():
            if v is None or k == IDF[e]: continue
            tgt = REFF.get(k)
            if tgt == "skills":
                if v not in SK: fail("V-KEY-03", f"{e}.{r[IDF[e]]}.{k}={v} unresolved")
            elif tgt and not get(tgt, v): fail("V-KEY-03", f"{e}.{r[IDF[e]]}.{k}={v} unresolved")
# polymorphic (V-POLY)
POLY_ALLOWED = {"approvals":set(ENUM["APPROVAL_OBJECT_TYPE"]),"constraints":set(ENUM["CONSTRAINT_TARGET_TYPE"])}
ENTITY_TYPES = set(ENUM["ENTITY_TYPE"])
for e in ("approvals","constraints","record_sources","record_assumptions","status_history","validation_records"):
    for r in by(e):
        tt, ti = r.get("target_entity_type"), r.get("target_record_id")
        if tt is None: continue
        if e in POLY_ALLOWED and tt not in POLY_ALLOWED[e]: fail("V-POLY-01", f"{e}.{r[IDF[e]]} target type {tt} not allowed")
        if tt not in ENTITY_TYPES or tt not in ET: fail("V-POLY-01", f"{e}.{r[IDF[e]]} entity type {tt} not in ENTITY_TYPE enumeration"); continue
        if tt == "DATA_PACKAGE":
            if ti != PK["package_id"]: fail("V-POLY-02", f"{e}.{r[IDF[e]]} package ref unresolved")
        elif not get(ET[tt], ti): fail("V-POLY-02", f"{e}.{r[IDF[e]]} {tt}:{ti} unresolved")
# enumerations (V-REF-02) — field -> enum
ENF = {"state_code":None,"kind_code":None,"seniority_code":"SENIORITY","level_code":"SKILL_LEVEL","reason_code":None,"ack_state_code":"CONSUMER_ACK_STATE","type_code":"DEPENDENCY_TYPE","required_predecessor_state_code":"COMMITMENT_STATE","measure_unit_code":"MEASURE_UNIT","outcome_code":"APPROVAL_OUTCOME","visibility_code":"VISIBILITY","source_type_code":None,"category_code":"ASSUMPTION_CATEGORY","working_week_pattern_code":"WORKING_WEEK_PATTERN","planned_effort_unit_code":"EFFORT_UNIT","numeric_unit_code":"NUMERIC_UNIT","domain_code":None,"role_code":"ROLE_CODE","persona_code":"PERSONA_CODE","scope_type_code":"ROLE_SCOPE_TYPE","verdict_code":"VALIDATION_VERDICT","target_type_code":"VALIDATION_TARGET_TYPE","likelihood_code":"LIKELIHOOD","impact_code":"IMPACT"}
STATE_ENUM = {"programs":"PROGRAM_STATE","launch_initiatives":"LAUNCH_STATE","launch_scopes":"SCOPE_STATE","product_readiness_requirements":"REQUIREMENT_STATE","commitments":"COMMITMENT_STATE","acceptance_criteria":"CRITERION_STATE","dependencies":"DEPENDENCY_STATE","handoffs":"HANDOFF_STATE","impediments":"IMPEDIMENT_STATE","assumptions":"ASSUMPTION_STATE"}
KIND_ENUM = {"milestones":"MILESTONE_KIND","handoffs":"HANDOFF_KIND","impediments":"IMPEDIMENT_KIND","constraints":"CONSTRAINT_KIND","approvals":"APPROVAL_KIND"}
DOM = {x["code"] for x in REF["readiness_domains"] if x["active_flag"]}
for e in IDF:
    for r in by(e):
        for k, v in r.items():
            if v is None or k not in ENF: continue
            en = ENF[k]
            if k == "state_code": en = STATE_ENUM.get(e);
            if k == "state_code" and e == "milestones": en = "GATE_STATE" if r["kind_code"] == "GATE" else "EVENT_STATE"
            if k == "kind_code": en = KIND_ENUM.get(e)
            if k == "reason_code": en = "AVAILABILITY_REASON" if e == "availability_periods" else "PROGRESS_REASON"
            if k == "source_type_code": en = "SOURCE_TYPE" if e == "source_references" else "HISTORY_SOURCE_TYPE"
            if k == "domain_code":
                if v not in DOM: fail("V-REF-02", f"{e}.{r[IDF[e]]} domain {v} not active")
                continue
            if en and v not in ENUM[en]: fail("V-REF-02", f"{e}.{r[IDF[e]]}.{k}={v} not in {en}")
# ENUM-01: closed lists complete (spot: COMMITMENT_STATE)
for en, need in {"COMMITMENT_STATE":7,"DEPENDENCY_STATE":5,"APPROVAL_KIND":10,"SOURCE_TYPE":8}.items():
    if len(ENUM[en]) != need: fail("V-ENUM-01", f"{en} has {len(ENUM[en])} codes, expected {need}")
# ---------- text rules (V-TXT-01 simplified): resolvable ID pattern inside free text
ALLIDS = set(); [ALLIDS.update(IDX[e].keys()) for e in IDX]
for e in IDF:
    for r in by(e):
        for k in ("display_name","description","outcome_description","rationale","note","narrative","terms_summary","condition_text","reason_note","purpose","statement","capability_summary"):
            v = r.get(k)
            if not v: continue
            for m in re.findall(r"\b[A-Z]{2,4}-[A-Z0-9]{2,8}\b", v):
                EXEMPT = {("source_references","note"),("assumptions","statement"),("assumptions","rationale"),("assumptions","display_name"),("assumptions","impact_if_wrong"),("status_history","reason_note"),("approvals","rationale"),("record_sources","note")}
                if m in ALLIDS and (e, k) not in EXEMPT:
                    fail("V-TXT-01", f"{e}.{r[IDF[e]]}.{k} contains resolvable id {m}")
# ---------- provenance
rs_rec = {(r["target_entity_type"], r["target_record_id"]) for r in by("record_sources") if r["field_name"] is None}
GOV = ["programs","launch_initiatives","launch_scopes","product_readiness_requirements","requirement_commitments","phases","milestones","teams","users","role_assignments","resources","resource_skills","availability_periods","commitments","commitment_consumers","commitment_milestones","acceptance_criteria","dependencies","handoffs","assignments","impediments","constraints","assumptions"]
INV_ET = {v: k for k, v in ET.items()}
for e in GOV:
    for r in by(e):
        if (INV_ET[e], r[IDF[e]]) not in rs_rec: fail("V-PROV-01", f"{e}.{r[IDF[e]]} has no record-level source")
for s in by("source_references"):
    if s["source_type_code"] in ("SPONSOR_TRANSCRIPT","SPONSOR_MINUTES","SPONSOR_WRITTEN","CASE_DOCUMENT","EXTERNAL_RESEARCH") and not s["locator"]: fail("V-PROV-02", f"{s['source_ref_id']} missing locator")
# V-PROV-05: ASSUMED-class fields need a RECORD_ASSUMPTION (field-level or record-level)
ASSUMED = {"phases":["planned_start","planned_end"],"milestones":["planned_date"],"teams":["standard_day_hours"],"resources":["seniority_code"],"resource_skills":["level_code"],"availability_periods":["effective_from","effective_to","availability_fraction"],"commitments":["planned_start","planned_end","planned_effort_value","planned_effort_unit_code"],"dependencies":["lag_days"],"assignments":["effective_from","effective_to","effort_fraction"],"constraints":["date_value","numeric_value"]}
ras = defaultdict(set)
for r in by("record_assumptions"): ras[(r["target_entity_type"], r["target_record_id"])].add(r["field_name"])
for e, fs in ASSUMED.items():
    for r in by(e):
        key = (INV_ET[e], r[IDF[e]])
        for f in fs:
            if r.get(f) is None: continue
            if f not in ras[key] and None not in ras[key]: fail("V-PROV-05", f"{e}.{r[IDF[e]]}.{f} assumed value without assumption link")
for r in by("resources"):
    if r["base_capacity_fraction"] < 1 and "base_capacity_fraction" not in ras[("RESOURCE", r["resource_id"])]: fail("V-PROV-05", f"resource {r['resource_id']} part-time without assumption")
for a in by("assumptions"):
    if a["state_code"] != "STATED" and not [v for v in by("validation_records") if v["target_record_id"] == a["assumption_id"]]: fail("V-PROV-06", f"{a['assumption_id']} state changed without validation record")
# V-SYS-02 revision vs history
hist = Counter(h["target_record_id"] for h in by("status_history") if h["source_type_code"] != "SYSTEM")
for e in IDF:
    for r in by(e):
        if "revision_no" in r and r["revision_no"] != 1 + hist[r[IDF[e]]]: fail("V-SYS-02", f"{e}.{r[IDF[e]]} revision {r['revision_no']} vs history {hist[r[IDF[e]]]}", "WARN")
# ---------- planning hierarchy
LAUNCH_C = {}
for li in by("launch_initiatives"):
    cns = [c for c in by("constraints") if c["target_record_id"] == li["launch_id"] and c["archived_at"] is None]
    kinds = Counter(c["kind_code"] for c in cns)
    if kinds["TARGET_DATE"] < 1 or kinds["HARD_STOP"] < 1: fail("V-LI-03", f"{li['launch_id']} lacks TARGET_DATE or HARD_STOP"); continue
    if kinds["TARGET_DATE"] > 1 or kinds["HARD_STOP"] > 1: fail("V-CN-01", f"{li['launch_id']} >1 active TARGET_DATE/HARD_STOP")
    TD = [c for c in cns if c["kind_code"] == "TARGET_DATE"][0]; HS = [c for c in cns if c["kind_code"] == "HARD_STOP"][0]
    LAUNCH_C[li["launch_id"]] = (TD, HS)
    if d(HS["date_value"]) < d(TD["date_value"]): fail("V-CN-03", f"{li['launch_id']} hard stop before target")
    if HS["visibility_code"] != "PRIVILEGED": fail("V-CN-05", f"{li['launch_id']} hard stop not privileged")
    scopes = [s for s in by("launch_scopes") if s["launch_id"] == li["launch_id"]]
    if len(scopes) != 1: fail("V-LS-01", f"{li['launch_id']} has {len(scopes)} scopes")
    if not [p for p in by("phases") if p["launch_id"] == li["launch_id"]]: fail("V-LI-03", f"{li['launch_id']} has no phase")
    lives = [m for m in by("milestones") if m["kind_code"] == "EVENT" and IDX["phases"][m["phase_id"]]["launch_id"] == li["launch_id"]]
    for live in lives:
        if d(live["planned_date"]) > d(TD["date_value"]): fail("V-CN-03", f"{live['milestone_id']} after target date")
    # V-CN-07: privileged values must not appear outside S2-classed rows
    hsv = HS["date_value"]
    for e in IDF:
        for r in by(e):
            for k, v in r.items():
                if e == "constraints" and r["kind_code"] == "HARD_STOP": continue
                if isinstance(v, str) and (hsv in v or d(hsv).strftime("%-d %b %Y") in v or d(hsv).strftime("%d %B %Y") in v): fail("V-CN-07", f"{e}.{r[IDF[e]]}.{k} exposes the PRIVILEGED hard-stop value")
ran("V-LI-03","V-CN-01","V-CN-03","V-CN-05","V-LS-01","V-CN-07")
TD, HS = list(LAUNCH_C.values())[0] if LAUNCH_C else (None, None)
for c in by("constraints"):
    if c["kind_code"] in ("TARGET_DATE","HARD_STOP") and (c["date_value"] is None or c["numeric_value"] is not None): fail("V-CN-04", c["constraint_id"])
    if c["kind_code"] in ("BUFFER_POLICY","QA_NOT_SHORTER_THAN_BUILD") and (c["numeric_value"] is None or c["date_value"] is not None): fail("V-CN-04", c["constraint_id"])
    if c["kind_code"] in ("TARGET_DATE","HARD_STOP") and c["target_entity_type"] != "LAUNCH_INITIATIVE": fail("V-CN-02", c["constraint_id"])
for s in by("launch_scopes"):
    if s["launch_wave_ref"] or s["market_ref"]: fail("V-LS-04", s["launch_scope_id"])
PHW = {p["phase_id"]: (d(p["planned_start"]), d(p["planned_end"])) for p in by("phases")}
seqs = Counter((p["launch_id"], p["sequence_no"]) for p in by("phases"))
if any(v > 1 for v in seqs.values()): fail("V-PH-01", "duplicate sequence_no within a launch")
for p in by("phases"):
    s, e = PHW[p["phase_id"]]
    if s > e: fail("V-PH-02", p["phase_id"])
    TDl, HSl = LAUNCH_C.get(p["launch_id"], (None, None))
    if HSl and e > d(HSl["date_value"]): fail("V-PH-03", f"{p['phase_id']} ends after hard stop")
    if TDl and e > d(TDl["date_value"]) and not any(m["kind_code"]=="EVENT" and d(m["planned_date"]) <= s for m in by("milestones")): fail("V-PH-03", f"{p['phase_id']} ends after target", "WARN")
# milestones
EXC = {(a["target_entity_type"], a["target_record_id"]) for a in by("approvals") if a["kind_code"] == "PHASE_WINDOW_EXCEPTION" and a["outcome_code"] == "APPROVED"}
feeders = defaultdict(list); [feeders[x["milestone_id"]].append(x["commitment_id"]) for x in by("commitment_milestones")]
crit_ms = defaultdict(list); [crit_ms[x["milestone_id"]].append(x) for x in by("acceptance_criteria") if x["milestone_id"]]
closing = Counter(m["phase_id"] for m in by("milestones") if m["closes_phase_flag"])
if any(v > 1 for v in closing.values()): fail("V-MS-07", "phase with >1 closing gate")
GA = defaultdict(list); [GA[r["milestone_id"]].append(r) for r in by("role_assignments") if r["role_code"] == "GATE_APPROVER"]
apps = defaultdict(list); [apps[(a["target_entity_type"], a["target_record_id"])].append(a) for a in by("approvals")]
CM = IDX["commitments"]
for m in by("milestones"):
    s, e = PHW[m["phase_id"]]; pd = d(m["planned_date"])
    if not (s <= pd <= e) and ("MILESTONE", m["milestone_id"]) not in EXC: fail("V-MS-02", m["milestone_id"])
    if m["kind_code"] == "GATE":
        if not feeders[m["milestone_id"]] or not crit_ms[m["milestone_id"]]: fail("V-MS-08", m["milestone_id"])
        if m["closes_phase_flag"] is False: fail("V-MS-07", f"{m['milestone_id']} gate not closing", "WARN")
        if m["state_code"] == "PASSED":
            if any(c["state_code"] not in ("MET","WAIVED") for c in crit_ms[m["milestone_id"]]): fail("V-MS-04", f"{m['milestone_id']} PASSED with unmet criteria")
            if any(c["state_code"] == "WAIVED" for c in crit_ms[m["milestone_id"]]) and not [a for a in apps[("MILESTONE", m["milestone_id"])] if a["kind_code"] == "WAIVER" and a["outcome_code"] == "WAIVED" and IDX["role_assignments"][a["approver_role_assignment_id"]]["role_code"] == "PROGRAM_MANAGER"]: fail("V-AC-04", f"{m['milestone_id']} has a WAIVED criterion without a P1 WAIVER approval")
            for ra in GA[m["milestone_id"]]:
                if ra["effective_to"] and d(ra["effective_to"]) < pd: continue
                ok = [a for a in apps[("MILESTONE", m["milestone_id"])] if a["kind_code"] == "GATE_OUTCOME" and a["approver_role_assignment_id"] == ra["role_assignment_id"] and a["outcome_code"] in ("APPROVED","QUALIFIED")]
                if not ok: fail("V-MS-04", f"{m['milestone_id']} PASSED without approval from {ra['role_assignment_id']}")
        if m["state_code"] == "OPEN":
            allfed = all(CM[c]["state_code"] in ("DELIVERED","CLOSED") for c in feeders[m["milestone_id"]])
            if not allfed and pd > t(SNAP).date(): fail("V-MS-04", f"{m['milestone_id']} OPEN before planned date with undelivered feeders")
    else:
        if crit_ms[m["milestone_id"]]: fail("V-MS-08", f"{m['milestone_id']} EVENT with criteria")
for x in by("commitment_milestones"):
    c = CM[x["commitment_id"]]; m = IDX["milestones"][x["milestone_id"]]
    if d(c["planned_end"]) > d(m["planned_date"]) and ("COMMITMENT", c["commitment_id"]) not in EXC: fail("V-CM-02", f"{c['planning_label']} ends after {m['milestone_id']}", "WARN")
# requirements
rqc = defaultdict(list); [rqc[x["requirement_id"]].append(x["commitment_id"]) for x in by("requirement_commitments")]
for q in by("product_readiness_requirements"):
    cs = [CM[c] for c in rqc[q["requirement_id"]]]
    if q["state_code"] in ("COMMITTED","SATISFIED"):
        if not any(c["owner_team_id"] == q["responsible_team_id"] and c["state_code"] in ("ACCEPTED","IN_PROGRESS","DELIVERED","CLOSED") for c in cs): fail("V-RQ-01", q["requirement_id"])
    if q["state_code"] == "SATISFIED" and any(c["state_code"] not in ("DELIVERED","CLOSED") for c in cs): fail("V-RQ-03", q["requirement_id"])
    if not any(c["owner_team_id"] == q["responsible_team_id"] for c in CM.values()): fail("V-RQ-04", q["requirement_id"], "WARN")
# teams / users / roles
owned = Counter(c["owner_team_id"] for c in CM.values()); cons = {x["consumer_team_id"] for x in by("commitment_consumers")}; resp = {q["responsible_team_id"] for q in by("product_readiness_requirements")}
for tm in by("teams"):
    if owned[tm["team_id"]] == 0 or (tm["team_id"] not in cons and tm["team_id"] not in resp): fail("V-TM-03", tm["team_id"], "WARN")
    if tm["working_week_pattern_code"] == "CUSTOM" and None not in ras[("TEAM", tm["team_id"])]: fail("V-TM-01", tm["team_id"])
auth = [u for u in by("users") if u["is_author_account_flag"]]
if len(auth) != 1: fail("V-USR-03", "author accounts != 1")
if any(r["user_id"] == auth[0]["user_id"] for r in by("role_assignments")): fail("V-USR-03", "author holds a role")
for u in by("users"):
    if "@" in u["account_ref"]: fail("V-USR-01", u["user_id"])
SCOPE = {r["code"]: r["scope_type_code"] for r in REF["project_roles"]}
for ra in by("role_assignments"):
    st = SCOPE[ra["role_code"]]; l, tmi, ms = ra["launch_id"], ra["team_id"], ra["milestone_id"]
    ok = {"PROGRAM": l is None and tmi is None and ms is None, "LAUNCH": l and not tmi and not ms, "TEAM": l and tmi and not ms, "MILESTONE": l and ms and not tmi}[st]
    if not ok: fail("V-RA-02", ra["role_assignment_id"])
    if ms and IDX["milestones"][ms]["kind_code"] != "GATE": fail("V-RA-04", ra["role_assignment_id"])
    if d(ra["effective_from"]) > (d(ra["effective_to"]) or dt.date(2099,1,1)): fail("V-EFF-01", ra["role_assignment_id"])
def active(ra, day): return d(ra["effective_from"]) <= day and (ra["effective_to"] is None or d(ra["effective_to"]) >= day)
_all_dates = [d(p["planned_start"]) for p in by("phases")] + [d(p["planned_end"]) for p in by("phases")] + [d(c["date_value"]) for c in by("constraints") if c["date_value"]]
_d0, _d1 = min(_all_dates), max(_all_dates)
days = [_d0 + dt.timedelta(days=i) for i in range(0, (_d1 - _d0).days + 1)]
for day in days:
    tmc = Counter(r["team_id"] for r in by("role_assignments") if r["role_code"] == "TEAM_MANAGER" and active(r, day))
    for tmi, n in tmc.items():
        if n > 1: fail("V-RA-03", f"{tmi} has {n} managers on {day}"); break
    for tmi in IDX["teams"]:
        if tmc[tmi] == 0 and any(c["owner_team_id"] == tmi and c["state_code"] not in ("CLOSED","CANCELLED") for c in CM.values()): fail("V-TM-04", f"{tmi} no manager on {day}"); break
# resources / availability / assignments (V-ASG-03)
for r in by("resources"):
    if r["is_capacity_unit_flag"] and r["user_id"]: fail("V-RS-03", r["resource_id"])
    if not 0 <= r["base_capacity_fraction"] <= 1: fail("V-RS-02", r["resource_id"])
uc = Counter(r["user_id"] for r in by("resources") if r["user_id"])
if any(v > 1 for v in uc.values()): fail("V-RS-01", "user linked to >1 resource")
avp = defaultdict(list); [avp[a["resource_id"]].append(a) for a in by("availability_periods")]
for rid, lst in avp.items():
    lst.sort(key=lambda a: a["effective_from"])
    for a, b in zip(lst, lst[1:]):
        if d(a["effective_to"]) >= d(b["effective_from"]): fail("V-AV-01", f"{rid} overlapping periods")
    for a in lst:
        if not a["effective_to"]: fail("V-AV-01", f"{a['availability_period_id']} missing effective_to")
        if a["reason_code"] == "OTHER" and not a["description"]: fail("V-REF-02", f"{a['availability_period_id']} OTHER without description")
PAT = {"MON_FRI": {0,1,2,3,4}, "SUN_THU": {6,0,1,2,3}, "MON_SAT": {0,1,2,3,4,5}}
RES = IDX["resources"]; TM = IDX["teams"]
asg_by = defaultdict(list); [asg_by[a["resource_id"]].append(a) for a in by("assignments")]
for rid, lst in asg_by.items():
    r = RES[rid]; pat = PAT[TM[r["team_id"]]["working_week_pattern_code"]]
    for a in lst:
        c = CM[a["commitment_id"]]
        if c["owner_team_id"] != r["team_id"]: fail("V-ASG-01", a["assignment_id"])
        if d(a["effective_from"]) < d(c["planned_start"]) or d(a["effective_to"]) > d(c["planned_end"]): fail("V-ASG-02", f"{a['assignment_id']} outside {c['planning_label']} window")
    for x, y in [(x, y) for i, x in enumerate(lst) for y in lst[i+1:]]:
        if x["commitment_id"] == y["commitment_id"] and d(x["effective_from"]) <= d(y["effective_to"]) and d(y["effective_from"]) <= d(x["effective_to"]): fail("V-ASG-04", f"{x['assignment_id']}/{y['assignment_id']}")
    for day in days:
        if day.weekday() not in pat: continue
        load = sum(a["effort_fraction"] for a in lst if d(a["effective_from"]) <= day <= d(a["effective_to"]))
        if load == 0: continue
        avail = r["base_capacity_fraction"]
        for a in avp[rid]:
            if d(a["effective_from"]) <= day <= d(a["effective_to"]): avail *= a["availability_fraction"]
        if load > avail + 1e-9: fail("V-ASG-03", f"{rid} load {load} > availability {avail} on {day}"); break
for c in CM.values():
    if c["state_code"] in ("ACCEPTED","IN_PROGRESS","DELIVERED","CLOSED") and not [a for a in by("assignments") if a["commitment_id"] == c["commitment_id"]]: fail("V-ASG-05", c["planning_label"], "WARN")
# commitments
crit_c = defaultdict(list); [crit_c[x["commitment_id"]].append(x) for x in by("acceptance_criteria") if x["commitment_id"]]
cons_c = defaultdict(list); [cons_c[x["commitment_id"]].append(x) for x in by("commitment_consumers")]
feed_c = defaultdict(list); [feed_c[x["commitment_id"]].append(x["milestone_id"]) for x in by("commitment_milestones")]
pus = defaultdict(list); [pus[p["commitment_id"]].append(p) for p in by("progress_updates")]
for c in CM.values():
    i = c["commitment_id"]; lbl = c["planning_label"]
    if not c["owner_team_id"]: fail("V-CMT-01", lbl)
    if c["parent_commitment_id"]:
        p = CM[c["parent_commitment_id"]]
        if p["parent_commitment_id"]: fail("V-CMT-02", lbl)
        if p["owner_team_id"] == c["owner_team_id"]: fail("V-CMT-03", lbl)
    if d(c["planned_start"]) > d(c["planned_end"]): fail("V-CMT-05", lbl)
    s, e = PHW[c["phase_id"]]
    if not (s <= d(c["planned_start"]) and d(c["planned_end"]) <= e) and ("COMMITMENT", i) not in EXC: fail("V-CMT-06", lbl)
    if (c["planned_effort_value"] is None) != (c["planned_effort_unit_code"] is None): fail("V-CMT-08", lbl)
    if c["state_code"] in ("ACCEPTED","IN_PROGRESS","DELIVERED","CLOSED"):
        if not crit_c[i]: fail("V-CMT-10", f"{lbl} no criteria")
        if not cons_c[i] and not feed_c[i]: fail("V-CMT-10", f"{lbl} no consumer and no gate")
        if not [a for a in apps[("COMMITMENT", i)] if a["kind_code"] == "COMMITMENT_ACCEPTANCE" and a["outcome_code"] == "APPROVED"]: fail("V-CMT-10", f"{lbl} no acceptance approval")
    if c["state_code"] in ("DELIVERED","CLOSED"):
        if any(x["state_code"] not in ("MET","WAIVED") for x in crit_c[i]): fail("V-CMT-11", lbl)
        if not any(p["measure_done"] == p["measure_total"] for p in pus[i]): fail("V-CMT-11", f"{lbl} no complete progress update")
    if c["state_code"] == "CLOSED" and any(x["ack_state_code"] != "RECEIVED" for x in cons_c[i]): fail("V-CMT-12", lbl)
    if c["state_code"] == "IN_PROGRESS" and not pus[i]: fail("V-CMT-13", lbl)
    if c["state_code"] == "ACCEPTED" and pus[i]: fail("V-CMT-13", f"{lbl} ACCEPTED but has updates")
    if not any(rq for rq, cs in rqc.items() if i in cs) and c["state_code"] not in ("CANCELLED",): fail("V-CMT-14", f"{lbl} satisfies no requirement", "WARN")
for x in by("commitment_consumers"):
    if x["consumer_team_id"] == CM[x["commitment_id"]]["owner_team_id"]: fail("V-CC-01", x["commitment_consumer_id"])
pair = Counter((x["commitment_id"], x["consumer_team_id"]) for x in by("commitment_consumers"))
if any(v > 1 for v in pair.values()): fail("V-CC-01", "duplicate consumer pair")
for x in by("acceptance_criteria"):
    if x.get("evidence_commitment_id") and x["state_code"] == "MET" and CM[x["evidence_commitment_id"]]["state_code"] not in ("DELIVERED","CLOSED"): fail("V-AC-05", f"{x['criterion_id']} MET but evidence commitment {CM[x['evidence_commitment_id']]['planning_label']} not delivered")
    if (x["commitment_id"] is None) == (x["milestone_id"] is None): fail("V-AC-01", x["criterion_id"])
    if x["milestone_id"] and IDX["milestones"][x["milestone_id"]]["kind_code"] != "GATE": fail("V-AC-02", x["criterion_id"])
# QA rule V-CMT-07 (interpretation: C-25 window >= ratio x longest window among commitments feeding G3B/G3A that are predecessors of C-25 children)
qa = [c for c in by("constraints") if c["kind_code"] == "QA_NOT_SHORTER_THAN_BUILD"]
if qa:
    ratio = qa[0]["numeric_value"]
    for parent in [c for c in CM.values() if any(k["parent_commitment_id"] == c["commitment_id"] for k in CM.values())]:
        kids = [c for c in CM.values() if c["parent_commitment_id"] == parent["commitment_id"]]
        preds = [CM[dp["predecessor_commitment_id"]] for dp in by("dependencies") if dp["successor_commitment_id"] in {k["commitment_id"] for k in kids} and dp["schedule_bearing_flag"]]
        if not preds: continue
        longest = max((d(p["planned_end"]) - d(p["planned_start"])).days + 1 for p in preds)
        qa_len = (d(parent["planned_end"]) - d(parent["planned_start"])).days + 1
        if qa_len < ratio * longest: fail("V-CMT-07", f"{parent['planning_label']} QA window {qa_len}d < {ratio} x build {longest}d")
# dependencies
import itertools
DEP = by("dependencies")
for dp in DEP:
    if dp["predecessor_commitment_id"] == dp["successor_commitment_id"]: fail("V-DEP-01", dp["dependency_id"])
    if dp["type_code"] != "FINISH_TO_START": fail("V-DEP-03", dp["dependency_id"])
    if dp["required_predecessor_state_code"] not in ("DELIVERED","CLOSED"): fail("V-DEP-04", dp["dependency_id"])
    if dp["lag_days"] < 0: fail("V-DEP-05", dp["dependency_id"])
    a, b = CM[dp["predecessor_commitment_id"]], CM[dp["successor_commitment_id"]]
    if dp["state_code"] == "SATISFIED" and a["state_code"] not in ("DELIVERED","CLOSED"): fail("V-DEP-08", f"{dp['dependency_id']} SATISFIED but predecessor {a['state_code']}")
    if dp["state_code"] == "CONFIRMED" and a["state_code"] in ("DELIVERED","CLOSED"): fail("V-DEP-08", f"{dp['dependency_id']} predecessor delivered but not SATISFIED")
    if dp["schedule_bearing_flag"] and dp["state_code"] == "CONFIRMED" and b["state_code"] in ("IN_PROGRESS","DELIVERED","CLOSED") and ("COMMITMENT", b["commitment_id"]) not in EXC: fail("V-DEP-08", f"{b['planning_label']} started with unsatisfied {dp['dependency_id']}")
    if dp["schedule_bearing_flag"] and d(a["planned_end"]) + dt.timedelta(days=dp["lag_days"]) >= d(b["planned_start"]): fail("V-DEP-09", f"{a['planning_label']}->{b['planning_label']}", "WARN")
g = defaultdict(list)
for dp in DEP:
    if dp["schedule_bearing_flag"] and dp["state_code"] != "REJECTED": g[dp["predecessor_commitment_id"]].append(dp["successor_commitment_id"])
state = {}
def dfs(n):
    state[n] = 1
    for m in g[n]:
        if state.get(m) == 1: fail("V-DEP-06", f"cycle at {n}->{m}"); return
        if state.get(m) is None: dfs(m)
    state[n] = 2
for n in list(g):
    if state.get(n) is None: dfs(n)
# handoffs
hb = defaultdict(list); [hb[h["dependency_id"]].append(h) for h in by("handoffs")]
for did, lst in hb.items():
    if len([h for h in lst if h["state_code"] in ("PROPOSED","AGREED")]) > 1: fail("V-HO-03", did)
    for h in lst:
        if h["previous_version_id"] is None and h["version_no"] != 1: fail("V-HO-01", h["handoff_id"])
        if h["previous_version_id"]:
            p = IDX["handoffs"][h["previous_version_id"]]
            if p["version_no"] + 1 != h["version_no"] or p["dependency_id"] != did: fail("V-HO-01", h["handoff_id"])
            if p["state_code"] not in ("CHANGED","RETIRED"): fail("V-HO-02", h["handoff_id"])
    dp = IDX["dependencies"][did]; succ = CM[dp["successor_commitment_id"]]
    if (succ["state_code"] in ("DELIVERED","CLOSED") or dp["state_code"] == "REJECTED") and any(h["state_code"] != "RETIRED" for h in lst): fail("V-HO-03", f"{did} successor delivered / dependency rejected but handoff not retired")
    if any(h["state_code"] == "CHANGED" for h in lst) and not any(h["state_code"] == "PROPOSED" and h["previous_version_id"] for h in lst) and not any(h["state_code"] == "AGREED" and h["previous_version_id"] for h in lst): fail("V-HO-03", f"{did} CHANGED without a successor version")
# progress updates
for i, lst in pus.items():
    lst.sort(key=lambda p: p["as_of"])
    c = CM[i]
    if c["state_code"] not in ("ACCEPTED","IN_PROGRESS","DELIVERED","CLOSED"): fail("V-PU-01", c["planning_label"])
    units = {p["measure_unit_code"] for p in lst}
    if len(units) > 1: fail("V-PU-03", f"{c['planning_label']} unit changed")
    for x, y in zip(lst, lst[1:]):
        if y["as_of"] <= x["as_of"]: fail("V-PU-02", y["progress_update_id"])
    for p in lst:
        if not (0 <= p["measure_done"] <= p["measure_total"]) or p["measure_total"] <= 0: fail("V-PU-03", p["progress_update_id"])
        if not p["forecast_completion_date"]: fail("V-PU-04", p["progress_update_id"])
        if p["reason_code"] == "OTHER" and not p["narrative"]: fail("V-REF-02", f"{p['progress_update_id']} OTHER w/o narrative")
        ra = IDX["role_assignments"][p["reported_by_role_assignment_id"]]
        if ra["role_code"] != "TEAM_MANAGER" or ra["team_id"] != c["owner_team_id"] or not active(ra, t(p["as_of"]).date()): fail("V-PU-05", p["progress_update_id"])
# impediments
for im in by("impediments"):
    c = CM[im["commitment_id"]]
    if im["kind_code"] == "BLOCKER" and im["state_code"] in ("OPEN","ESCALATED") and pus[c["commitment_id"]] and pus[c["commitment_id"]][-1]["reason_code"] == "ON_PLAN": fail("V-IMP-01", im["impediment_id"], "WARN")
    if im["caused_by_dependency_id"]:
        if IDX["dependencies"][im["caused_by_dependency_id"]]["successor_commitment_id"] != im["commitment_id"]: fail("V-IMP-02", im["impediment_id"])
        if im["blocking_team_id"]: fail("V-IMP-03", im["impediment_id"])
    if im["blocking_team_id"] == c["owner_team_id"]: fail("V-IMP-03", im["impediment_id"])
    if im["external_cause_flag"] and (im["caused_by_dependency_id"] or im["blocking_team_id"] or not any(get("assumptions", r["assumption_id"])["category_code"] == "EXTERNAL_INPUT" for r in by("record_assumptions") if r["target_record_id"] == im["impediment_id"])): fail("V-IMP-04", im["impediment_id"])
    if im["raised_in_update_id"]:
        pu_ = IDX["progress_updates"][im["raised_in_update_id"]]
        if pu_["commitment_id"] != im["commitment_id"]: fail("V-IMP-05", im["impediment_id"])
        if im["created_at"] < pu_["as_of"]: fail("V-IMP-05", f"{im['impediment_id']} created before the update that raised it")
    if im["target_resolution_date"] and d(im["target_resolution_date"]) < d(im["raised_on"]): fail("V-IMP-06", im["impediment_id"])
    if im["state_code"] == "ESCALATED" and not [a for a in apps[("IMPEDIMENT", im["impediment_id"])] if a["kind_code"] == "ESCALATION_DECISION"]: fail("V-IMP-07", im["impediment_id"])
    if im["likelihood_code"] or im["impact_code"]: fail("V-IMP-08", im["impediment_id"])
# approvals
ALLOWED = {"MILESTONE":{"GATE_OUTCOME","WAIVER","PHASE_WINDOW_EXCEPTION"},"COMMITMENT":{"COMMITMENT_ACCEPTANCE","WAIVER","PHASE_WINDOW_EXCEPTION","REBASELINE"},"LAUNCH_SCOPE":{"SCOPE_APPROVAL"},"CONSTRAINT":{"CONSTRAINT_APPROVAL","VISIBILITY_CHANGE","REBASELINE"},"DEPENDENCY":{"DEPENDENCY_CONFIRMATION"},"IMPEDIMENT":{"ESCALATION_DECISION"}}
RIGHT = {"GATE_OUTCOME":{"GATE_APPROVER","PROGRAM_MANAGER"},"COMMITMENT_ACCEPTANCE":{"PROGRAM_MANAGER"},"SCOPE_APPROVAL":{"LAUNCH_SCOPE_OWNER"},"CONSTRAINT_APPROVAL":{"LEADERSHIP","PROGRAM_MANAGER"},"VISIBILITY_CHANGE":{"PROGRAM_MANAGER"},"DEPENDENCY_CONFIRMATION":{"PROGRAM_MANAGER"},"ESCALATION_DECISION":{"PROGRAM_MANAGER","LEADERSHIP"},"WAIVER":{"PROGRAM_MANAGER"},"PHASE_WINDOW_EXCEPTION":{"PROGRAM_MANAGER"},"REBASELINE":{"LEADERSHIP"}}
for a in by("approvals"):
    if a["kind_code"] not in ALLOWED[a["target_entity_type"]]: fail("V-APR-01", a["approval_id"])
    ra = IDX["role_assignments"][a["approver_role_assignment_id"]]
    if ra["role_code"] not in RIGHT[a["kind_code"]]: fail("V-APR-02", f"{a['approval_id']} {ra['role_code']} for {a['kind_code']}")
    if a["kind_code"] == "GATE_OUTCOME" and ra["role_code"] == "GATE_APPROVER" and ra["milestone_id"] != a["target_record_id"]: fail("V-APR-03", a["approval_id"])
    if a["kind_code"] == "CONSTRAINT_APPROVAL" and IDX["constraints"][a["target_record_id"]]["kind_code"] == "HARD_STOP" and ra["role_code"] != "LEADERSHIP": fail("V-APR-02", a["approval_id"])
    if not active(ra, t(a["as_of"]).date()): fail("V-APR-03", f"{a['approval_id']} role not active")
    if a["outcome_code"] in ("REJECTED","QUALIFIED","WAIVED") and not a["rationale"]: fail("V-APR-04", a["approval_id"])
    if a["outcome_code"] == "PENDING" and a["kind_code"] != "ESCALATION_DECISION": fail("V-APR-04", a["approval_id"])
# status history
FIELDS = {INV_ET[e]: set(by(e)[0].keys()) for e in IDF if by(e)}
FIELDS["DATA_PACKAGE"] = set(PK.keys())
for h in by("status_history"):
    if h["field_name"] not in FIELDS.get(h["target_entity_type"], set()): fail("V-SH-01", f"{h['status_history_id']} field {h['field_name']} not on {h['target_entity_type']}")
for e, rule in (("record_sources","V-RSR-01"),("record_assumptions","V-RAS-01")):
    for r in by(e):
        if r["field_name"] and r["field_name"] not in FIELDS.get(r["target_entity_type"], set()): fail(rule, f"{r[IDF[e]]} field {r['field_name']} not on {r['target_entity_type']}")
ran("V-SH-01","V-RSR-01","V-RAS-01")
# V-PKG-05 no timestamp after snapshot
for e in IDF:
    for r in by(e):
        for k in ("created_at","updated_at","as_of","changed_at"):
            if r.get(k) and r[k] > SNAP: fail("V-PKG-05", f"{e}.{r[IDF[e]]}.{k}={r[k]} after snapshot {SNAP}")
ran("V-PKG-05")
# V-CC-03 DISPUTED only after DELIVERED/CLOSED; V-DEP-11 declared only after successor PROPOSED
firstprop = {}
for h in sorted(by("status_history"), key=lambda h: h["changed_at"]):
    if h["target_entity_type"] == "COMMITMENT" and h["new_value"] == "PROPOSED": firstprop.setdefault(h["target_record_id"], h["changed_at"])
for h in by("status_history"):
    if h["target_entity_type"] == "COMMITMENT_CONSUMER" and h["new_value"] == "DISPUTED":
        cc = IDX["commitment_consumers"][h["target_record_id"]]
        deliv = [x["changed_at"] for x in by("status_history") if x["target_record_id"] == cc["commitment_id"] and x["new_value"] == "DELIVERED"]
        if not deliv or min(deliv) > h["changed_at"]: fail("V-CC-03", f"{cc['commitment_consumer_id']} DISPUTED before the commitment was DELIVERED")
    if h["target_entity_type"] == "DEPENDENCY" and h["new_value"] == "DECLARED":
        dp_ = IDX["dependencies"][h["target_record_id"]]
        if h["changed_at"] < firstprop.get(dp_["successor_commitment_id"], "0"): fail("V-DEP-11", f"{dp_['dependency_id']} declared before its successor was PROPOSED")
ran("V-CC-03","V-DEP-11")
# V-PROV-09 prohibited terms (list held outside the package: tests/prohibited_terms.txt)
_pt = os.path.join(os.path.dirname(os.path.abspath(__file__)), "prohibited_terms.txt")
if os.path.exists(_pt):
    terms = [x.strip() for x in open(_pt) if x.strip() and not x.startswith("#")]
    def _scan(obj, path):
        if isinstance(obj, dict):
            for k, v in obj.items(): _scan(v, path + "." + k)
        elif isinstance(obj, list):
            for x in obj: _scan(x, path)
        elif isinstance(obj, str):
            if path.endswith("source_references.title") or path == "pkg.package.description": return
            for tm_ in terms:
                if tm_.lower() in obj.lower(): fail("V-PROV-09", f"{path} contains prohibited term")
    _scan(pkg, "pkg"); ran("V-PROV-09")
else: print("NOTE: tests/prohibited_terms.txt absent — V-PROV-09 not run")
prev = defaultdict(str)
for h in sorted(by("status_history"), key=lambda h: h["changed_at"]):
    if h["source_type_code"] == "DERIVED": fail("V-SH-04", h["status_history_id"])
    if h["field_name"] == "state_code" and h["source_type_code"] == "ENTERED" and not h["acting_role_assignment_id"]: fail("V-SH-02", h["status_history_id"])
    if h["acting_role_assignment_id"] and not active(IDX["role_assignments"][h["acting_role_assignment_id"]], t(h["changed_at"]).date()): fail("V-SH-02", f"{h['status_history_id']} role inactive")
    if h["changed_at"] < prev[h["target_record_id"]]: fail("V-SH-03", h["status_history_id"])
    prev[h["target_record_id"]] = h["changed_at"]
# V-SH-05 transitions produce one history row: check state models' current state reachable from history chain
for e in STATE_ENUM:
    for r in by(e):
        rows = [h for h in by("status_history") if h["target_record_id"] == r[IDF[e]] and h["field_name"] == "state_code"]
        if rows:
            rows.sort(key=lambda h: h["changed_at"])
            if rows[-1]["new_value"] != r["state_code"]: fail("V-SH-05", f"{e}.{r[IDF[e]]} history ends at {rows[-1]['new_value']} but state is {r['state_code']}")
            for x, y in zip(rows, rows[1:]):
                if x["new_value"] != y["old_value"]: fail("V-SH-05", f"{r[IDF[e]]} broken chain {x['new_value']}->{y['old_value']}")
# ---------- report
ran("V-KEY-01","V-KEY-02","V-KEY-03","V-POLY-01","V-POLY-02","V-REF-02","V-ENUM-01","V-PKG-02","V-PKG-04","V-PROV-01","V-PROV-02","V-PROV-04","V-PROV-05","V-PROV-06","V-SYS-01","V-SYS-02","V-TXT-01","V-LS-04","V-PH-01","V-PH-02","V-PH-03","V-MS-02","V-MS-04","V-MS-07","V-MS-08","V-CM-02","V-RQ-01","V-RQ-03","V-RQ-04","V-CN-02","V-CN-04","V-TM-01","V-TM-03","V-TM-04","V-USR-01","V-USR-03","V-RA-02","V-RA-03","V-RA-04","V-EFF-01","V-RS-01","V-RS-02","V-RS-03","V-AV-01","V-ASG-01","V-ASG-02","V-ASG-03","V-ASG-04","V-ASG-05","V-CMT-01","V-CMT-02","V-CMT-03","V-CMT-05","V-CMT-06","V-CMT-07","V-CMT-08","V-CMT-10","V-CMT-11","V-CMT-12","V-CMT-13","V-CMT-14","V-CC-01","V-AC-01","V-AC-02","V-AC-04","V-AC-05","V-DEP-01","V-DEP-03","V-DEP-04","V-DEP-05","V-DEP-06","V-DEP-08","V-DEP-09","V-HO-01","V-HO-02","V-HO-03","V-PU-01","V-PU-02","V-PU-03","V-PU-04","V-PU-05","V-IMP-01","V-IMP-02","V-IMP-03","V-IMP-04","V-IMP-05","V-IMP-06","V-IMP-07","V-IMP-08","V-APR-01","V-APR-02","V-APR-03","V-APR-04","V-SH-02","V-SH-03","V-SH-04","V-SH-05")
NOT_IMPLEMENTED = ["V-PKG-01","V-PKG-03","V-PROV-03","V-PROV-07","V-PROV-08","V-PRG-01","V-PRG-02","V-LI-01","V-LI-02","V-LS-02","V-LS-03","V-RQ-02","V-RQC-01","V-MS-01","V-MS-03","V-MS-05","V-MS-06","V-CM-01","V-TM-02","V-PR-01","V-PR-02","V-USR-02","V-RA-05","V-AV-02","V-AV-03","V-CMT-04","V-CMT-09","V-CC-02","V-AC-03","V-DEP-02","V-DEP-07","V-DEP-10","V-HO-04","V-HO-05","V-PU-06","V-CN-06","V-ASM-01","V-ASM-02","V-ASM-03","V-VR-01","V-VR-02","V-VR-03","V-VR-04","V-ARC-01..05"]
print(f"COVERAGE: {len(IMPLEMENTED)} rule ids implemented; NOT implemented (human review or Stage 8+): {', '.join(NOT_IMPLEMENTED)}")
sev = Counter(s for _, s, _ in F)
print(f"CHECKED {sum(len(v) for v in R.values()) + sum(len(v) for v in REF.values()) + 1} rows; FAIL={sev['FAIL']} WARN={sev['WARN']}")
for rule, s, msg in sorted(F): print(f"{s:4} {rule:11} {msg}")
NOT_MACHINE = ["V-LS-02","V-RQ-02","V-CMT-04","V-AC-03","V-HO-05","V-DEP-10","V-PROV-07 (schema-level)"]
print("NOT MACHINE-CHECKED (human review):", ", ".join(NOT_MACHINE))
sys.exit(1 if sev["FAIL"] else 0)
