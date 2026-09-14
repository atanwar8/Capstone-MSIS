"""
Ripple Data Foundation — Stage 6 golden-baseline AUTHORING SCRIPT
=================================================================
Fixture tooling, not application code. Every content row below is a hand-authored
literal taken from 12_synthetic_universe_specification.md v0.1 (Stage 5). The only
rows this script *generates* are the mechanical ones the Stage 5 spec §15.2 permits:
RECORD_SOURCE / RECORD_ASSUMPTION defaults (rule R-PROV) and STATUS_HISTORY (rule
R-HIST), plus revision_no / updated_* which are defined by history (V-SYS-02).
Deterministic: no randomness is used anywhere; generation_seed is recorded for the
package but no rule draws from it in this baseline.
Outputs: data/golden/*.csv and data/golden/baseline_project.json
"""
import csv, json, os, datetime as dt
from collections import OrderedDict, defaultdict

D = dt.date
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "golden")
os.makedirs(OUT, exist_ok=True)

AUTHOR = "USR-000"
GEN_AT = "2027-01-11T08:00:00Z"          # plan rows created
SNAP = dt.datetime(2027, 3, 5, 18, 0)      # snapshot as-of (UTC) — Gate 7 amendment (R-04)
SNAP_S = "2027-03-05T18:00:00Z"
SYN = "SRC-0020"                           # SRC-SYN-01: Stage 5 spec

def ts(d, h=17, m=0):
    if isinstance(d, dt.datetime): return d.strftime("%Y-%m-%dT%H:%M:%SZ")
    return dt.datetime(d.year, d.month, d.day, h, m).strftime("%Y-%m-%dT%H:%M:%SZ")
def iso(d): return None if d is None else d.isoformat()
def wd_add(d, n, pattern="MON_FRI"):
    """add n working days (n may be 0) under a working-week pattern"""
    days = {"MON_FRI": {0,1,2,3,4}, "SUN_THU": {6,0,1,2,3}}[pattern]
    step = 1 if n >= 0 else -1
    cur = d
    while n != 0:
        cur += dt.timedelta(days=step)
        if cur.weekday() in days: n -= step
    return cur
def fridays(a, b):
    cur = a
    while cur.weekday() != 4: cur += dt.timedelta(days=1)
    while cur <= b:
        yield cur; cur += dt.timedelta(days=7)

T = OrderedDict()   # entity -> list of rows
def add(entity, **row):
    T.setdefault(entity, []).append(row); return row

def hdrG(rid_field, rid, name, desc=None):
    return dict([(rid_field, rid), ("display_name", name), ("description", desc), ("synthetic_flag", True),
                 ("created_by_user_id", AUTHOR), ("created_at", GEN_AT), ("updated_by_user_id", AUTHOR),
                 ("updated_at", GEN_AT), ("revision_no", 1), ("archived_at", None)])
def hdrL(rid_field, rid):
    return dict([(rid_field, rid), ("synthetic_flag", True), ("created_by_user_id", AUTHOR), ("created_at", GEN_AT),
                 ("updated_by_user_id", AUTHOR), ("updated_at", GEN_AT), ("revision_no", 1), ("archived_at", None)])
def hdrA(rid_field, rid, created_at):
    return dict([(rid_field, rid), ("synthetic_flag", True), ("created_by_user_id", AUTHOR), ("created_at", created_at)])

# ---------------------------------------------------------------- package
add("data_packages", package_id="PKG-0001", schema_version="ripple-logical-0.2", data_origin="SYNTHETIC",
    synthetic_flag=True, generated_at=GEN_AT, snapshot_at=SNAP_S, generation_seed=20270111,
    authoring_rule_set_ref="12_synthetic_universe_specification.md v0.1", parent_package_id=None,
    description="Golden baseline: one synthetic product-family launch (Family F on Channel W), ten synthetic teams, "
                "snapshot as of 2027-03-05. Contains no W.W. Grainger data, team, person, system, process or metric.")

# ---------------------------------------------------------------- reference data
for c,l,so in [("P1","Program Manager (Launch Coordinator)",1),("P2","Team Manager",2),("P3","Leadership Consumer",3)]:
    add("application_personas", code=c, label=l, description=None, sort_order=so, active_flag=True, list_kind="CLOSED")
ROLES=[("PROGRAM_MANAGER","Program Manager","P1","PROGRAM"),("TEAM_MANAGER","Team Manager","P2","TEAM"),
       ("LEADERSHIP","Leadership","P3","PROGRAM"),("LAUNCH_SCOPE_OWNER","Launch Scope Owner","P2","LAUNCH"),
       ("GATE_APPROVER","Gate Approver","P2","MILESTONE"),("CUTOVER_LEAD","Cutover Lead","P2","LAUNCH"),("REVIEWER","Reviewer (model validation only)","P3","PROGRAM")]
for i,(c,l,p,s) in enumerate(ROLES,1):
    add("project_roles", code=c, label=l, description=None, persona_code=p, scope_type_code=s, sort_order=i, active_flag=True, list_kind="CLOSED")
DOMAINS=["PRODUCT_DATA","CONTENT","PRICING","AVAILABILITY","SEARCH","EXPERIENCE","PLATFORM","QA","RELIABILITY","SECURITY","ANALYTICS"]
DOMLABEL={"PRODUCT_DATA":"Product data readiness","CONTENT":"Content and asset readiness","PRICING":"Pricing readiness","AVAILABILITY":"Availability and fulfilment readiness","SEARCH":"Discovery readiness","EXPERIENCE":"Experience readiness","PLATFORM":"Platform and integration readiness","QA":"Quality and release readiness","RELIABILITY":"Reliability and operational readiness","SECURITY":"Security and compliance readiness","ANALYTICS":"Launch measurement readiness"}
for i,c in enumerate(DOMAINS,1):
    add("readiness_domains", code=c, label=DOMLABEL[c], description=None, sort_order=i, active_flag=True, list_kind="OPEN")
SKILLS=["PRODUCT_DATA_GOVERNANCE","TAXONOMY_CLASSIFICATION","CHANNEL_ATTRIBUTE_STANDARD","CONTENT_AUTHORING","DIGITAL_ASSET_PRODUCTION","PRICING_CONFIGURATION","AVAILABILITY_CONFIGURATION","FULFILMENT_RULES","SEARCH_PLATFORM_CONFIG","MERCHANDISING_RULES","STOREFRONT_ENGINEERING","SERVICE_ENGINEERING","INTEGRATION_ENGINEERING","TEST_AUTOMATION","RELEASE_COORDINATION","PERFORMANCE_ENGINEERING","OBSERVABILITY","SECURITY_REVIEW","COMPLIANCE_REVIEW","LAUNCH_MEASUREMENT","FAMILY_F_DOMAIN_FAMILIARITY"]
SKID={s:f"SK-{i:04d}" for i,s in enumerate(SKILLS,1)}
for i,s in enumerate(SKILLS,1):
    add("skills", skill_id=SKID[s], code=s, label=s.replace("_"," ").title(), description=None, sort_order=i, active_flag=True, list_kind="OPEN")
ENUMS={
 "LAUNCH_STATE":["PLANNED","ACTIVE","LIVE","CLOSED","CANCELLED"],"SCOPE_STATE":["DRAFT","APPROVED"],
 "REQUIREMENT_STATE":["DEFINED","COMMITTED","SATISFIED","WAIVED"],"MILESTONE_KIND":["GATE","EVENT"],
 "GATE_STATE":["PLANNED","OPEN","PASSED","FAILED","WAIVED"],"EVENT_STATE":["PLANNED","REACHED"],
 "WORKING_WEEK_PATTERN":["MON_FRI","MON_SAT","SUN_THU","CUSTOM"],"PERSONA_CODE":["P1","P2","P3"],
 "ROLE_CODE":[r[0] for r in ROLES],"ROLE_SCOPE_TYPE":["PROGRAM","LAUNCH","TEAM","MILESTONE"],
 "SENIORITY":["JUNIOR","MID","SENIOR","LEAD"],"SKILL_LEVEL":["AWARE","WORKING","PROFICIENT","EXPERT"],
 "AVAILABILITY_REASON":["PTO","PARTIAL_ALLOCATION","LEAVE","TRAINING","ONBOARDING","OTHER"],
 "COMMITMENT_STATE":["DRAFT","PROPOSED","ACCEPTED","IN_PROGRESS","DELIVERED","CLOSED","CANCELLED"],
 "CONSUMER_ACK_STATE":["PENDING","ACKNOWLEDGED","RECEIVED","DISPUTED"],"CRITERION_STATE":["OPEN","MET","NOT_MET","WAIVED"],
 "DEPENDENCY_TYPE":["FINISH_TO_START","START_TO_START","FINISH_TO_FINISH"],
 "DEPENDENCY_STATE":["DECLARED","ACKNOWLEDGED","CONFIRMED","SATISFIED","REJECTED"],
 "HANDOFF_KIND":["ARTIFACT","READINESS_STATE","INTERFACE_CONTRACT"],"HANDOFF_STATE":["PROPOSED","AGREED","CHANGED","RETIRED"],
 "PROGRESS_REASON":["ON_PLAN","SCOPE_GREW","CAPACITY_LOST","DEPENDENCY_LATE","QUALITY_REWORK","EXTERNAL_INPUT_LATE","ESTIMATE_REVISED","OTHER"],
 "MEASURE_UNIT":["ITEM","ATTRIBUTE_GROUP","ASSET_SET","RULE","SERVICE","TEST_SUITE","CHECKLIST_ITEM","PERCENT","OTHER"],
 "IMPEDIMENT_KIND":["BLOCKER","RISK"],"IMPEDIMENT_STATE":["OPEN","ESCALATED","RESOLVED","ACCEPTED"],
 "LIKELIHOOD":["LOW","MEDIUM","HIGH"],"IMPACT":["LOW","MEDIUM","HIGH"],
 "APPROVAL_OBJECT_TYPE":["MILESTONE","COMMITMENT","LAUNCH_SCOPE","CONSTRAINT","DEPENDENCY","IMPEDIMENT"],
 "APPROVAL_KIND":["GATE_OUTCOME","COMMITMENT_ACCEPTANCE","SCOPE_APPROVAL","CONSTRAINT_APPROVAL","DEPENDENCY_CONFIRMATION","ESCALATION_DECISION","WAIVER","PHASE_WINDOW_EXCEPTION","VISIBILITY_CHANGE","REBASELINE"],
 "APPROVAL_OUTCOME":["PENDING","APPROVED","REJECTED","WAIVED","QUALIFIED"],
 "CONSTRAINT_KIND":["TARGET_DATE","HARD_STOP","BUFFER_POLICY","QA_NOT_SHORTER_THAN_BUILD","OTHER"],
 "CONSTRAINT_TARGET_TYPE":["LAUNCH_INITIATIVE","PHASE","COMMITMENT"],"VISIBILITY":["ALL","PRIVILEGED"],
 "SOURCE_TYPE":["SPONSOR_TRANSCRIPT","SPONSOR_MINUTES","SPONSOR_WRITTEN","CASE_DOCUMENT","TEAM_DECISION","TEAM_DESIGN_CHOICE","EXTERNAL_RESEARCH","SYNTHETIC_RULE"],
 "ASSUMPTION_CATEGORY":["SCOPE","DURATION","CAPACITY","DEPENDENCY","EXTERNAL_INPUT","DATA_AVAILABILITY","GOVERNANCE","OTHER"],
 "ASSUMPTION_STATE":["STATED","UNDER_REVIEW","VALIDATED","REJECTED","QUALIFIED","SUPERSEDED"],
 "VALIDATION_TARGET_TYPE":["ASSUMPTION","RECORD"],"VALIDATION_VERDICT":["VALIDATED","REJECTED","QUALIFIED"],
 "HISTORY_SOURCE_TYPE":["ENTERED","IMPORTED","DERIVED","SYSTEM"],"DATA_ORIGIN":["SYNTHETIC","SPONSOR_PROVIDED","MIXED"],
 "PROGRAM_STATE":["ACTIVE","CLOSED"],"EFFORT_UNIT":["PERSON_DAY","PERSON_WEEK"],"NUMERIC_UNIT":["PERCENT","RATIO","DAYS"],
 "ENTITY_TYPE":["DATA_PACKAGE","PROGRAM","LAUNCH_INITIATIVE","LAUNCH_SCOPE","PRODUCT_READINESS_REQUIREMENT","REQUIREMENT_COMMITMENT","PHASE","MILESTONE","TEAM","USER","ROLE_ASSIGNMENT","RESOURCE","RESOURCE_SKILL","AVAILABILITY_PERIOD","COMMITMENT","COMMITMENT_CONSUMER","COMMITMENT_MILESTONE","ACCEPTANCE_CRITERION","DEPENDENCY","HANDOFF","ASSIGNMENT","PROGRESS_UPDATE","IMPEDIMENT","APPROVAL","CONSTRAINT","SOURCE_REFERENCE","RECORD_SOURCE","ASSUMPTION","RECORD_ASSUMPTION","VALIDATION_RECORD","STATUS_HISTORY"],
}
for e,codes in ENUMS.items():
    for i,c in enumerate(codes,1):
        add("enumeration_values", enumeration=e, code=c, label=c.replace("_"," ").capitalize(), description=None, sort_order=i, active_flag=True, list_kind="CLOSED")

# ---------------------------------------------------------------- source references (authored)
SRC=[
 ("SRC-0001","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","14:29, SPONSOR-A","2026-08-28","8–10 teams; pricing/warehousing/shipping/UI/service teams; vendors and SIs out of scope","raw transcript; not sponsor-confirmed minutes"),
 ("SRC-0002","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","23:41–24:41, SPONSOR-B","2026-08-28","Commitment level above tasks; 'N of M by date + blocker' update shape","raw transcript"),
 ("SRC-0003","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","29:25, SPONSOR-B","2026-08-28","PTO / junior substitution as the canonical resource event","raw transcript"),
 ("SRC-0004","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","18:04, SPONSOR-B","2026-08-28","Dev/QA/prod phases; QA window never shorter than dev; buffer","raw transcript"),
 ("SRC-0005","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","32:56, SPONSOR-A / SPONSOR-B","2026-08-28","Seniority and domain knowledge drive duration; team managers enter dependencies; status derived from inputs","raw transcript"),
 ("SRC-0006","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","38:27–38:48, SPONSOR-A","2026-08-28","Interface-contract change cascading across 6–7 teams","raw transcript"),
 ("SRC-0007","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","39:53, SPONSOR-B","2026-08-28","Testing appears as one line; whose testing is late is invisible; no team letting the other know","raw transcript"),
 ("SRC-0008","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","3:59, SPONSOR-B","2026-08-28","Program manager hands scope sections and windows to teams; team decides staffing","raw transcript"),
 ("SRC-0009","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","37:07–38:07, SPONSOR-A","2026-08-28","Product-page team walk: ~10 teams for one screen change","raw transcript"),
 ("SRC-0010","SPONSOR_TRANSCRIPT","FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx","30:22, sponsors","2026-08-28","Access model delegated to the team","raw transcript"),
 ("SRC-0011","SPONSOR_TRANSCRIPT","transcript-grainger-2.docx","hard-stop passage, SPONSOR-B","2026-09-04","Communicated target date vs internal hard stop known to program/portfolio managers","raw transcript; unconfirmed"),
 ("SRC-0012","SPONSOR_MINUTES","FA26CAP_Grainger_Weekly_Sync_Meeting_Minutes_2026-09-04.docx","whole document","2026-09-04","Sponsors will validate assumptions; non-uniform data with edge cases","team-authored minutes; not sponsor-confirmed"),
 ("SRC-0013","SPONSOR_MINUTES","20260828_Grainger_Capstone_Kickoff_Meeting_Minutes_1.docx","§5","2026-08-28","Modular; load own teams/titles/scope; persistence and multi-user access; no hypercare for POC","team-authored minutes; not sponsor-confirmed"),
 ("SRC-0014","EXTERNAL_RESEARCH","GS1 Global Data Model (gs1.org)","Attribute layering; accessed 2026-09-09","2026-09-09","Attributes layered global/category/regional; generic","authoritative standard"),
 ("SRC-0015","EXTERNAL_RESEARCH","Adobe Commerce Live Search documentation (experienceleague.adobe.com)","Indexing prerequisites; accessed 2026-09-09","2026-09-09","Search configuration after catalog data indexed","official product documentation"),
 ("SRC-0016","EXTERNAL_RESEARCH","Coveo documentation (docs.coveo.com)","Facet mapping prerequisites; accessed 2026-09-09","2026-09-09","Merchandising rules need mapped metadata first","official product documentation"),
 ("SRC-0017","EXTERNAL_RESEARCH","Stage-gate overview (stage-gate.com; designorate.com)","Phase/gate structure; accessed 2026-09-09","2026-09-09","Stage-gate phases with go/no-go gates","secondary"),
 ("SRC-0018","EXTERNAL_RESEARCH","Google SRE Book, launch coordination chapter (sre.google)","Launch checklist role; accessed 2026-09-09","2026-09-09","Launch coordination with curated readiness checklist","book; generic"),
 ("SRC-0019","TEAM_DECISION","00_phase_scope_and_decisions.md v0.1","§2 Gate 0","2026-09-09","Product-family launch on an established channel, ~8–10 internal teams","team decision; not sponsor-approved"),
 ("SRC-0020","SYNTHETIC_RULE","12_synthetic_universe_specification.md v0.1","whole document (record-level default source for every synthetic row)","2026-09-09","Stage 5 universe specification — the authoring rule set of this package","team draft"),
 ("SRC-0021","SYNTHETIC_RULE","12_synthetic_universe_specification.md v0.1","§15.2 generation rules R-PROV, R-HIST","2026-09-09","Deterministic provenance and history generation","team draft"),
 ("SRC-0022","TEAM_DESIGN_CHOICE","05_team_capability_map.md v0.1","§2–§6 (teams, commitments, handoffs)","2026-09-09","Ten-team topology and commitment inventory C-01–C-33","team draft"),
 ("SRC-0023","TEAM_DESIGN_CHOICE","04_product_launch_scope_and_lifecycle.md v0.1","§3 phases and gates","2026-09-09","Reference lifecycle L0–L9, gates G0–G6","team draft"),
 ("SRC-0024","TEAM_DESIGN_CHOICE","03_decision_rights_and_information_flows.md v0.1","§2–§3 decision rights, CRUA","2026-09-09","Who approves what","team draft"),
 ("SRC-0025","TEAM_DESIGN_CHOICE","13_assumption_register.md v0.1","§1","2026-09-09","Assumption statements ASM-0001–ASM-0034","team draft"),
 ("SRC-0026","CASE_DOCUMENT","MSIS Fall 2026 Capstone Case (1).docx","case narrative","2026-08-24","Original sponsor ask (broad capability list)","original case"),
]
for sid,typ,title,loc,date,note,auth in SRC:
    r=hdrA("source_ref_id",sid,GEN_AT); r.update(source_type_code=typ,title=title,locator=loc,source_date=date,authority_note=auth,note=note); add("source_references",**r)

# ---------------------------------------------------------------- assumptions (from 13_)
ASM=[("SCOPE","Synthetic launch calendar placed in Jan–May 2027, disjoint from the capstone's own autumn-2026 plan","Prevents conflating fixture dates with the engagement's dates","All dates shift by a constant","L",["SRC-0025"]),
("SCOPE","The family is a generic MRO fastener family with no regulated-product complexity beyond one flagged member group","Needs data, content, price, availability and search work without hazardous-goods rules","T10 gains commitments; G4 gains a compliance criterion","M",["SRC-0025","SRC-0014"]),
("SCOPE","The family has ~40 orderable members; used only as a progress denominator","Gives N-of-M updates a plausible M without modeling members","Denominators change","L",["SRC-0025","SRC-0002"]),
("SCOPE","One member group carries a regulated-content flag stated in RQ-02's acceptance condition","Gives C-33b and IMP-05 a reason to exist","Remove C-33b","M",["SRC-0025"]),
("GOVERNANCE","The golden baseline is a mid-flight snapshot as of Fri 5 Mar 2027 17:00Z (week 8)","A plan-only baseline has nothing to test; plan-only is derivable","Move the snapshot; regenerate states","M",["SRC-0025","SRC-0012"]),
("GOVERNANCE","Sponsor validators are represented by one reserved reviewer user holding a REVIEWER role assignment (no approvals, no read of PRIVILEGED constraints)","Records validation without naming sponsors or adding a role","PROJECT_ROLE gains a REVIEWER code","L",["SRC-0025"]),
("DURATION","No public holidays fall inside the launch window","Keeps windows whole working weeks","Windows shift by ≤2 days","L",["SRC-0025"]),
("DURATION","Phase lengths: L0 1 wk, L1 2, L2 4, L3 6, L4 4, L5 3, L6 6, L7 4, L8 1, L9 2","Readiness phases sized by per-member effort; QA equals longest build; L9 short","Downstream phases re-date","H",["SRC-0025","SRC-0004","SRC-0017"]),
("DEPENDENCY","L2, L3, L4 run in parallel from 1 Feb; L6 starts 8 Feb; L5 starts 1 Mar after G2a","Different owners proceed concurrently once requirements exist; search needs indexed attributes","Serialising lengthens the launch ~8 weeks","H",["SRC-0025","SRC-0015","SRC-0016"]),
("GOVERNANCE","P3 is not a stored GATE_APPROVER for G5; its Agree right runs through REBASELINE/ESCALATION approvals","Avoids inventing a leadership sign-off step","Add a GATE_APPROVER row for USR-002","L",["SRC-0025","SRC-0024"]),
("CAPACITY","Team sizes 3–8, all seniority mixes different, T7 largest","Non-uniform data; T7 absorbs the sponsor's 6–10 service teams","Resize teams; re-author assignments","M",["SRC-0025","SRC-0009","SRC-0012"]),
("CAPACITY","T9 works SUN_THU","Exercises per-team calendars without a calendar entity","Set MON_FRI","L",["SRC-0025"]),
("CAPACITY","Seniority has four bands JUNIOR / MID / SENIOR / LEAD","Sponsors said seniority drives duration but gave no bands","Re-map bands (closed-list change)","M",["SRC-0025","SRC-0005"]),
("CAPACITY","A capacity unit (a 2-FTE contract copy pool in the content team) is modeled with base capacity 1.000 and effort interpreted as pool-days","Keeps fractions in [0,1] while representing a pool","V-RS-02 range changes","M",["SRC-0025"]),
("CAPACITY","Four resources are part-time at base capacity 0.500","Variation; tests compounding with availability","Set 1.000","L",["SRC-0025"]),
("CAPACITY","Skill levels follow seniority for the team's primary skill; ~30 % hold family familiarity; managers hold three skills","Retains familiarity for later phases","Re-level","L",["SRC-0025","SRC-0005"]),
("CAPACITY","Assignment fractions from {0.25, 0.5, 0.75, 1.0}; 1–3 assignments per accepted commitment; own-team only","Coarse fractions are authorable; I-15 default","Finer fractions or loans change rows/I-15","M",["SRC-0025","SRC-0008"]),
("CAPACITY","Standard day = 8.00 hours for every team","Single unit behind fractions","Cosmetic","L",["SRC-0025"]),
("CAPACITY","Eleven availability periods incl. one full PTO for a T7 senior during C-19","Sponsor's canonical event plus variation","Re-date; keep the substitution fixture","M",["SRC-0025","SRC-0003"]),
("DURATION","Effort in PERSON_WEEK = sum of assignment fractions × window weeks, rounded to 0.5","Consistent with staffing by construction","Drop or re-derive the field","L",["SRC-0025","SRC-0008"]),
("DURATION","QA window = 1.0 × the longest build it validates (C-25 4 wks vs C-21 4 wks); constraint ratio 1.000","Sponsors gave the rule without a multiplier; 1.0 sits on the boundary","L7 lengthens; L8/L9 shift","H",["SRC-0025","SRC-0004"]),
("DEPENDENCY","All dependencies FINISH_TO_START, lag 0; five informational; cutover sequencing and same-gate pairs expressed by milestone feeding","Register limited to cross-team handoffs a P1 tracks","Add dependencies/lags","M",["SRC-0025"]),
("EXTERNAL_INPUT","Inbound supply (29 Mar) and supplier descriptive data (3 Mar) arrive outside the modeled network on assumed dates","Vendors excluded; an assumption with a date is the honest representation","Supplier entity needed (scope change)","H",["SRC-0025","SRC-0001","SRC-0014"]),
("DURATION","Communicated target date = Fri 23 Apr 2027","Sum of phase lengths to M-Live","Re-date","M",["SRC-0025","SRC-0011"]),
("DURATION","An internal hard stop later than the communicated target date is set by LEADERSHIP and held PRIVILEGED; its date and its gap from the target live only in the constraint record and its S2-classed links","Two-date practice described by a sponsor; the gap is a synthetic choice recorded on the constraint, not here (Gate 7 R-02)","Gap and visibility change as row values","H",["SRC-0025","SRC-0011"]),
("DURATION","Buffer policy 10 % plus explicit buffers: 3 wd G4→G5, 15 wd target→hard stop, L9 ends a week before hard stop, C-20 ends a week before G3b","Buffer was stated; amount was not","Re-size buffers","M",["SRC-0025","SRC-0004"]),
("GOVERNANCE","Dependency confirmation by P1 is recorded as the CONFIRMED transition in STATUS_HISTORY, not as an APPROVAL row per dependency","41 identical approval rows add no decision content","Add 41 APPROVAL rows","L",["SRC-0025","SRC-0024"]),
("GOVERNANCE","Progress reason codes and units authored so every code except SCOPE_GREW appears at least once","Coverage for Stage 7","Cosmetic","L",["SRC-0025","SRC-0002"]),
("DURATION","Commitment windows were hand-authored in whole working weeks; the lead assignee's seniority informed each window qualitatively (junior-led work given longer windows) but no numeric factor was applied — sponsors are asked whether a factor should exist and what it is","Honest restatement (Gate 7 R-07): the earlier numeric-factor wording described a method that was not applied","Re-author windows","H",["SRC-0025","SRC-0005"]),
("GOVERNANCE","≈640 hand-authored rows is an acceptable initialisation burden for a program manager","Stage 8 item 11","Import/templating later; no model change","M",["SRC-0025","SRC-0013"]),
("DURATION","C-05 slips two weeks (planned end 26 Feb, forecast 10 Mar) because two of nine attribute groups await supplier data","One concrete, explainable slip","Change which commitment slips","M",["SRC-0025","SRC-0002"]),
("DATA_AVAILABILITY","Progress denominators: 9 attribute groups, 40 members, 3 services, rules 6, 14 checklist items, percent for builds","Units a team manager would count","Cosmetic","L",["SRC-0025","SRC-0002"]),
("GOVERNANCE","Users are managers and the program function only; non-manager resources have no USER","Delegated access decision defended in Stage 1","Add users","M",["SRC-0025","SRC-0010","SRC-0003"]),
("GOVERNANCE","Gate criteria are two generic readiness statements per gate rather than checklists","Keeps gates above checklist level","Add criteria","L",["SRC-0025","SRC-0018"]),
]
ASM_SRC={}
for i,(cat,stmt,rat,impact,pri,srcs) in enumerate(ASM,1):
    aid=f"ASM-{i:04d}"; r=hdrG("assumption_id",aid,stmt[:110]); r.update(statement=stmt,rationale=rat,category_code=cat,state_code="STATED",supersedes_assumption_id=None,impact_if_wrong=impact); add("assumptions",**r); ASM_SRC[aid]=srcs

# ---------------------------------------------------------------- program / launch / scope
r=hdrG("program_id","PRG-0001","New-family onboarding program (synthetic)"); r.update(state_code="ACTIVE",portfolio_ref=None); add("programs",**r)
r=hdrG("launch_id","LI-0001","Launch of Family F on Channel W (synthetic)","Introduce one new synthetic product family to an established synthetic e-commerce channel, coordinated across ten synthetic teams."); r.update(program_id="PRG-0001",state_code="ACTIVE",planning_label="LAUNCH-F"); add("launch_initiatives",**r)
r=hdrG("launch_scope_id","LS-0001","Family F on Channel W"); r.update(launch_id="LI-0001",family_ref="FAM-F",family_display_name="Family F industrial fasteners (synthetic)",channel_ref="CHANNEL-W",state_code="APPROVED",launch_wave_ref=None,market_ref=None); add("launch_scopes",**r)

# ---------------------------------------------------------------- teams
TEAMS=[("TM-01","T1","Product & Category Management","Defines the family, readiness requirements and launch measurement","MON_FRI"),
("TM-02","T2","Product Data (Master Data)","Family/item setup, channel attribute completeness, classification","MON_FRI"),
("TM-03","T3","Content & Digital Assets","Copy, images, documents to channel standard","MON_FRI"),
("TM-04","T4","Pricing & Commercial Rules","Price setup and rule readiness","MON_FRI"),
("TM-05","T5","Inventory & Availability","Availability configuration, fulfilment eligibility, go-live stock position","MON_FRI"),
("TM-06","T6","Search & Merchandising","Placement, facets, synonyms, index inclusion, merchandising rules","MON_FRI"),
("TM-07","T7","Commerce Experience & Platform Engineering","Storefront, supporting services, downstream integration, tagging, cutover","MON_FRI"),
("TM-08","T8","Quality & Release Management","Integrated QA, test exit, release plan and cutover sequence","MON_FRI"),
("TM-09","T9","Reliability & Operations","Performance/resilience validation, capacity, monitoring, runbooks, stability watch","SUN_THU"),
("TM-10","T10","Security & Compliance","Security review of changes; compliance check of requirements and regulated content","MON_FRI")]
TPAT={}; LBL={t[0]:t[1] for t in TEAMS}
for tid,lbl,name,cap,pat in TEAMS:
    r=hdrG("team_id",tid,name); r.update(planning_label=lbl,capability_summary=cap,working_week_pattern_code=pat,standard_day_hours=8.00); add("teams",**r); TPAT[tid]=pat

# ---------------------------------------------------------------- users
USERS=[("USR-000","fixture.author","Fixture author (pseudo-user)",True),("USR-001","pm.launch","Program manager",False),("USR-002","lead.digital","Digital commerce leadership",False),("USR-003","reviewer.sponsor","Sponsor reviewer (reserved validator identity)",False)]
TMUSER={}
for i,(tid,lbl,name,_,_) in enumerate(TEAMS):
    uid=f"USR-{11+i:03d}"; USERS.append((uid,"tm."+lbl.lower(),f"Team manager, {name}",False)); TMUSER[tid]=uid
USERS.append(("USR-021","tm.t3.2","Team manager, Content & Digital Assets (from 22 Feb)",False))
for uid,acc,name,auth in USERS:
    r=hdrG("user_id",uid,name); r.update(account_ref=acc,active_flag=True,is_author_account_flag=auth); add("users",**r)

# ---------------------------------------------------------------- phases / milestones
PH=[("PH-00","L0","Launch initiation & scope",0,D(2027,1,11),D(2027,1,15)),("PH-01","L1","Product & readiness definition",1,D(2027,1,18),D(2027,1,29)),
("PH-02","L2","Product-data readiness",2,D(2027,2,1),D(2027,2,26)),("PH-03","L3","Content & asset readiness",3,D(2027,2,1),D(2027,3,12)),
("PH-04","L4","Commercial & availability readiness",4,D(2027,2,1),D(2027,2,26)),("PH-05","L5","Discovery readiness",5,D(2027,3,1),D(2027,3,19)),
("PH-06","L6","Experience & platform change",6,D(2027,2,8),D(2027,3,19)),("PH-07","L7","Integrated QA & release readiness",7,D(2027,3,22),D(2027,4,16)),
("PH-08","L8","Launch / cutover",8,D(2027,4,19),D(2027,4,23)),("PH-09","L9","Stabilisation",9,D(2027,4,26),D(2027,5,7))]
PHW={}
for pid,lbl,name,seq,s,e in PH:
    r=hdrG("phase_id",pid,name); r.update(launch_id="LI-0001",planning_label=lbl,sequence_no=seq,planned_start=iso(s),planned_end=iso(e)); add("phases",**r); PHW[pid]=(s,e)
MS=[("MS-G0","G0","Scope approved","PH-00","GATE",D(2027,1,15),"PASSED",True),("MS-G1","G1","Plan committed","PH-01","GATE",D(2027,1,29),"PASSED",True),
("MS-G2A","G2A","Product data ready","PH-02","GATE",D(2027,2,26),"OPEN",True),("MS-G2B","G2B","Content ready","PH-03","GATE",D(2027,3,12),"PLANNED",True),
("MS-G2C","G2C","Commercially ready","PH-04","GATE",D(2027,2,26),"PASSED",True),("MS-G3A","G3A","Discoverable","PH-05","GATE",D(2027,3,19),"PLANNED",True),
("MS-G3B","G3B","Build complete","PH-06","GATE",D(2027,3,19),"PLANNED",True),("MS-G4","G4","Release readiness","PH-07","GATE",D(2027,4,16),"PLANNED",True),
("MS-G5","G5","Go / No-go","PH-08","GATE",D(2027,4,21),"PLANNED",False),("MS-LIVE","MLIVE","Family F live on Channel W","PH-08","EVENT",D(2027,4,23),"PLANNED",False),
("MS-G6","G6","Launch closed","PH-09","GATE",D(2027,5,7),"PLANNED",True)]
MSD={}
for mid,lbl,name,ph,kind,d,st,closes in MS:
    r=hdrG("milestone_id",mid,name); r.update(phase_id=ph,planning_label=lbl,kind_code=kind,planned_date=iso(d),state_code=st,closes_phase_flag=closes); add("milestones",**r); MSD[mid]=(d,st,kind)
GATE_CRIT={"MS-G0":["Launch scope record approved by the Launch Scope Owner","Every readiness domain has a named responsible team"],
"MS-G1":["Every readiness requirement has at least one accepted commitment","Dependency register confirmed by the program manager"],
"MS-G2A":["100 % of channel-required attributes complete and validated for every family member","Taxonomy classification approved"],
"MS-G2B":["Content package complete to channel standard for every family member","Content approvals recorded"],
"MS-G2C":["100 % of the family priced in the source system with approved rules","Availability configured for every family member","Go-live stock position documented"],
"MS-G3A":["Family indexed in the pre-production search environment with facets resolving","Launch merchandising rules approved"],
"MS-G3B":["All experience, service and integration changes dev-complete with tests","Every interface contract agreed by all receiving teams"],
"MS-G4":["Test exit criteria met for every contributing team","No open go-live blocker across security, reliability and QA"],
"MS-G5":["Readiness state recorded for every domain at decision time","Release plan and cutover sequence approved"],
"MS-G6":["Monitoring stable for the agreed stabilisation window","Launch measurement baseline captured"]}

# ---------------------------------------------------------------- resources
RES_SPEC={"TM-01":["LEAD","SENIOR","MID"],"TM-02":["SENIOR","SENIOR","MID","MID","JUNIOR"],"TM-03":["SENIOR","MID","MID","JUNIOR"],
"TM-04":["LEAD","MID","JUNIOR"],"TM-05":["LEAD","MID","MID"],"TM-06":["SENIOR","MID","MID","JUNIOR"],
"TM-07":["LEAD","SENIOR","SENIOR","SENIOR","MID","MID","JUNIOR","JUNIOR"],"TM-08":["LEAD","SENIOR","MID","MID","JUNIOR"],
"TM-09":["LEAD","SENIOR","MID","JUNIOR"],"TM-10":["SENIOR","SENIOR","MID"]}
PRIMARY={"TM-01":"LAUNCH_MEASUREMENT","TM-02":"PRODUCT_DATA_GOVERNANCE","TM-03":"CONTENT_AUTHORING","TM-04":"PRICING_CONFIGURATION","TM-05":"AVAILABILITY_CONFIGURATION","TM-06":"SEARCH_PLATFORM_CONFIG","TM-07":"STOREFRONT_ENGINEERING","TM-08":"TEST_AUTOMATION","TM-09":"PERFORMANCE_ENGINEERING","TM-10":"SECURITY_REVIEW"}
SECOND={"TM-01":"PRODUCT_DATA_GOVERNANCE","TM-02":"TAXONOMY_CLASSIFICATION","TM-03":"DIGITAL_ASSET_PRODUCTION","TM-04":"CHANNEL_ATTRIBUTE_STANDARD","TM-05":"FULFILMENT_RULES","TM-06":"MERCHANDISING_RULES","TM-07":"SERVICE_ENGINEERING","TM-08":"RELEASE_COORDINATION","TM-09":"OBSERVABILITY","TM-10":"COMPLIANCE_REVIEW"}
MGR_IS_RES={"TM-02","TM-04","TM-06","TM-10"}; PART_TIME={"TM-01":2,"TM-04":2,"TM-08":4,"TM-10":2}  # index of part-time resource
LVL={"JUNIOR":"WORKING","MID":"PROFICIENT","SENIOR":"EXPERT","LEAD":"EXPERT"}
RS=defaultdict(list); n=0; rsk=0; k=0
for tid,_,_,_,_ in TEAMS:
    for j,sen in enumerate(RES_SPEC[tid]):
        n+=1; rid=f"RS-{n:04d}"; base=0.5 if PART_TIME.get(tid)==j else 1.0
        uid=TMUSER[tid] if (tid in MGR_IS_RES and j==0) else None
        r=hdrG("resource_id",rid,f"{LBL[tid]} {sen.lower()} {j+1}" + (" (team manager, hands-on)" if uid else "") + (" (part-time)" if base<1 else ""))
        r.update(team_id=tid,user_id=uid,seniority_code=sen,base_capacity_fraction=base,is_capacity_unit_flag=False); add("resources",**r); RS[tid].append((rid,sen,j))
        skills=[(PRIMARY[tid],LVL[sen])]
        if j%2==1: skills.append((SECOND[tid],"WORKING" if sen=="JUNIOR" else "PROFICIENT"))
        k+=1
        if k%3==0: skills.append(("FAMILY_F_DOMAIN_FAMILIARITY","WORKING" if sen in("SENIOR","LEAD") else "AWARE"))
        if uid: skills=[(PRIMARY[tid],"EXPERT"),(SECOND[tid],"PROFICIENT"),("FAMILY_F_DOMAIN_FAMILIARITY","WORKING")]
        for sk,lv in skills:
            rsk+=1; rr=hdrL("resource_skill_id",f"RSK-{rsk:04d}"); rr.update(resource_id=rid,skill_id=SKID[sk],level_code=lv); add("resource_skills",**rr)
r=hdrG("resource_id","RS-CU01","T3 contract copy pool (2-FTE capacity unit)"); r.update(team_id="TM-03",user_id=None,seniority_code="MID",base_capacity_fraction=1.0,is_capacity_unit_flag=True); add("resources",**r); RS["TM-03"].append(("RS-CU01","MID",99))
rsk+=1; rr=hdrL("resource_skill_id",f"RSK-{rsk:04d}"); rr.update(resource_id="RS-CU01",skill_id=SKID["CONTENT_AUTHORING"],level_code="PROFICIENT"); add("resource_skills",**rr)
def res(tid,sen,idx=0):
    c=[r for r in RS[tid] if r[1]==sen and r[2]!=99]; return c[idx][0]

# ---------------------------------------------------------------- availability
AV=[(res("TM-07","SENIOR",0),D(2027,3,8),D(2027,3,19),0.0,"PTO",None),(res("TM-02","MID",0),D(2027,2,15),D(2027,2,19),0.0,"PTO",None),
(res("TM-06","JUNIOR",0),D(2027,2,1),D(2027,2,12),0.5,"ONBOARDING",None),(res("TM-08","LEAD",0),D(2027,4,5),D(2027,4,9),0.0,"TRAINING",None),
(res("TM-09","SENIOR",0),D(2027,4,26),D(2027,5,7),0.0,"LEAVE",None),(res("TM-01","MID",0),D(2027,1,11),D(2027,5,7),0.5,"PARTIAL_ALLOCATION","Part-time resource also allocated half-time to another program"),
(res("TM-04","MID",0),D(2027,2,22),D(2027,2,26),0.0,"PTO",None),(res("TM-10","SENIOR",0),D(2027,3,29),D(2027,4,2),0.0,"PTO",None),
(res("TM-05","MID",0),D(2027,3,1),D(2027,3,5),0.5,"PARTIAL_ALLOCATION",None),(res("TM-07","JUNIOR",0),D(2027,2,22),D(2027,2,23),0.0,"OTHER","Jury service (synthetic)"),
("RS-CU01",D(2027,3,15),D(2027,3,19),0.5,"PARTIAL_ALLOCATION",None)]
for i,(rid,s,e,f,reason,desc) in enumerate(AV,1):
    r=hdrL("availability_period_id",f"AV-{i:04d}"); r.update(resource_id=rid,effective_from=iso(s),effective_to=iso(e),availability_fraction=f,reason_code=reason,description=desc); add("availability_periods",**r)

# ---------------------------------------------------------------- role assignments
RA=[]; ra_n=0
def ra(uid,role,launch=None,team=None,ms=None,frm=D(2027,1,11),to=None):
    global ra_n; ra_n+=1; rid=f"RA-{ra_n:04d}"
    r=hdrL("role_assignment_id",rid); r.update(user_id=uid,role_code=role,program_id="PRG-0001",launch_id=launch,team_id=team,milestone_id=ms,effective_from=iso(frm),effective_to=iso(to)); add("role_assignments",**r); RA.append((rid,uid,role,team,ms,frm,to)); return rid
RA_PM=ra("USR-001","PROGRAM_MANAGER"); RA_LEAD=ra("USR-002","LEADERSHIP"); RA_REV=ra("USR-003","REVIEWER")
RA_TM={}
for tid,_,_,_,_ in TEAMS:
    if tid=="TM-03": RA_TM[tid]=ra(TMUSER[tid],"TEAM_MANAGER","LI-0001",tid,frm=D(2027,1,11),to=D(2027,2,21)); RA_TM["TM-03b"]=ra("USR-021","TEAM_MANAGER","LI-0001",tid,frm=D(2027,2,22))
    else: RA_TM[tid]=ra(TMUSER[tid],"TEAM_MANAGER","LI-0001",tid)
RA_LSO=ra(TMUSER["TM-01"],"LAUNCH_SCOPE_OWNER","LI-0001"); RA_CUT=ra(TMUSER["TM-07"],"CUTOVER_LEAD","LI-0001")
RA_GA={}
GA=[("MS-G0",TMUSER["TM-01"]),("MS-G1","USR-001"),("MS-G2A",TMUSER["TM-02"]),("MS-G2C",TMUSER["TM-04"]),("MS-G2C",TMUSER["TM-05"]),("MS-G3A",TMUSER["TM-06"]),("MS-G3B",TMUSER["TM-07"]),("MS-G4",TMUSER["TM-08"]),("MS-G4",TMUSER["TM-09"]),("MS-G4",TMUSER["TM-10"]),("MS-G5","USR-001"),("MS-G6","USR-001")]
for ms,uid in GA: RA_GA[(ms,uid)]=ra(uid,"GATE_APPROVER","LI-0001",None,ms)
RA_GA[("MS-G2B",TMUSER["TM-03"])]=ra(TMUSER["TM-03"],"GATE_APPROVER","LI-0001",None,"MS-G2B",to=D(2027,2,21))
RA_GA[("MS-G2B","USR-021")]=ra("USR-021","GATE_APPROVER","LI-0001",None,"MS-G2B",frm=D(2027,2,22))
def tm_ra(tid,d):
    if tid=="TM-03": return RA_TM["TM-03"] if d<=D(2027,2,21) else RA_TM["TM-03b"]
    return RA_TM[tid]
def tm_user(tid,d):
    if tid=="TM-03" and d>D(2027,2,21): return "USR-021"
    return TMUSER[tid]

# ---------------------------------------------------------------- requirements
RQ=[("PRODUCT_DATA","TM-02","Every family member exists as complete, classified, channel-valid master data","COMMITTED",["C-04","C-05","C-06"]),
("CONTENT","TM-03","Every family member has channel-standard copy, images and documents, approved; the regulated-content member group carries its compliance statement","COMMITTED",["C-07","C-08"]),
("PRICING","TM-04","Every family member is priced in the source system with approved commercial rules","SATISFIED",["C-09","C-10","C-11"]),
("AVAILABILITY","TM-05","Every family member shows availability and is fulfilment-eligible; a go-live stock position is documented","COMMITTED",["C-12","C-13","C-14"]),
("SEARCH","TM-06","The family is findable on the channel: placed, faceted, indexed and merchandised","COMMITTED",["C-15","C-16","C-17","C-18"]),
("EXPERIENCE","TM-07","The storefront renders the family correctly on every relevant page type","COMMITTED",["C-19"]),
("PLATFORM","TM-07","Supporting services and downstream integration support the family under agreed interface contracts","COMMITTED",["C-20","C-21","C-22"]),
("QA","TM-08","The family works end-to-end and may be released","COMMITTED",["C-24","C-25","C-27"]),
("RELIABILITY","TM-09","The launch holds under expected load and is operable with monitoring and runbooks","COMMITTED",["C-29","C-30","C-31"]),
("SECURITY","TM-10","Launch changes are security-reviewed; regulated content is compliance-cleared","COMMITTED",["C-32","C-33a","C-33b"]),
("ANALYTICS","TM-01","Launch outcome is measurable from day one","COMMITTED",["C-03","C-23"])]
RQC=[]
for i,(dom,tid,cond,st,cs) in enumerate(RQ,1):
    rid=f"RQ-{i:04d}"; r=hdrG("requirement_id",rid,f"{DOMLABEL[dom]} — Family F"); r.update(launch_scope_id="LS-0001",domain_code=dom,responsible_team_id=tid,acceptance_condition=cond,state_code=st); add("product_readiness_requirements",**r)
    for c in cs: RQC.append((rid,c))

# ---------------------------------------------------------------- commitments (hand-authored, 12_ §9.2 corrected)
# label, owner, phase, start, end, effort, state, outcome, [criteria], consumers
ALL9=lambda t:[x for x,_,_,_,_ in TEAMS if x!=t]
CM=[
("C-01","TM-01","PH-00",D(2027,1,11),D(2027,1,15),1.0,"CLOSED","Launch scope approved","The launch scope record for Family F on Channel W is approved by the Launch Scope Owner and visible to every team.",["Scope record state APPROVED with an approval by the Launch Scope Owner"],ALL9("TM-01")),
("C-02","TM-01","PH-00",D(2027,1,11),D(2027,1,15),1.0,"CLOSED","Readiness-requirement set issued","One product-readiness requirement per readiness domain is issued, each naming a responsible team and an acceptance condition.",["Eleven requirements exist, each with a responsible team","No domain in the launch is without a requirement"],ALL9("TM-01")),
("C-03","TM-01","PH-01",D(2027,1,18),D(2027,1,29),1.5,"CLOSED","Launch measurement definition issued","The measures by which launch success will be judged, and the events to be tagged, are defined and handed to engineering.",["Measurement specification accepted by the experience and platform team as tagging input"],["TM-07"]),
("C-04","TM-02","PH-02",D(2027,2,1),D(2027,2,5),1.5,"DELIVERED","Family/item setup complete","Every family member exists as an item in the product-data source system with its family relationship set.",["40 of 40 members exist with family relationship set"],["TM-06","TM-07","TM-03"]),
("C-05","TM-02","PH-02",D(2027,2,8),D(2027,2,26),7.5,"IN_PROGRESS","Required-attribute completeness for channel","Every family member carries 100 % of the channel-required attribute set, validated and approved in the product-data source system.",["100 % of required channel attributes populated and validated for every member","Validation record present in the source system"],["TM-06","TM-07","TM-03"]),
("C-06","TM-02","PH-02",D(2027,2,15),D(2027,2,26),2.0,"DELIVERED","Taxonomy classification approved","Every family member is classified into the channel taxonomy and the classification is approved.",["Classification approved for 40 of 40 members"],["TM-06"]),
("C-07","TM-03","PH-03",D(2027,2,1),D(2027,3,5),10.0,"DELIVERED","Content package complete to standard","Every family member has copy, images and documents meeting the channel content standard, ready for approval.",["Copy, images and documents present for 40 of 40 members","Regulated-content member group carries its compliance statement"],["TM-06","TM-07"]),
("C-08","TM-03","PH-03",D(2027,3,8),D(2027,3,12),2.0,"ACCEPTED","Content approvals recorded","Content approval workflow is closed for every family member.",["Approval recorded for 40 of 40 members"],["TM-06","TM-07"]),
("C-09","TM-04","PH-04",D(2027,2,1),D(2027,2,12),3.0,"CLOSED","Price setup complete","Every family member has a live price record in the pricing source system.",["Price record live for 40 of 40 members"],["TM-07"]),
("C-10","TM-04","PH-04",D(2027,2,15),D(2027,2,19),2.0,"DELIVERED","Pricing rules / eligibility configured","Commercial rules and customer eligibility for the family are configured and approved.",["Six pricing rules configured and approved"],["TM-07","TM-08"]),
("C-11","TM-04","PH-04",D(2027,2,22),D(2027,2,26),1.0,"DELIVERED","Price service readiness confirmed","The price service returns valid prices for the family in the pre-production environment, confirmed to engineering.",["Price service readiness state confirmed to the experience and platform team"],["TM-07"]),
("C-12","TM-05","PH-04",D(2027,2,1),D(2027,2,12),3.0,"CLOSED","Availability configuration complete","Availability messaging and inventory positioning are configured for every family member.",["Availability configured for 40 of 40 members"],["TM-07"]),
("C-13","TM-05","PH-04",D(2027,2,15),D(2027,2,26),2.0,"DELIVERED","Fulfilment eligibility confirmed","Every family member is confirmed eligible for the channel's fulfilment paths.",["Fulfilment eligibility confirmed for 40 of 40 members"],["TM-07","TM-08"]),
("C-14","TM-05","PH-07",D(2027,3,15),D(2027,4,2),1.5,"ACCEPTED","Go-live stock position documented","A documented go-live stock position exists for the family, based on the assumed inbound supply date.",["Go-live position document exists and is accepted by the reliability team"],["TM-09"]),
("C-15","TM-06","PH-05",D(2027,3,1),D(2027,3,12),2.0,"IN_PROGRESS","Taxonomy / navigation placement approved","The family's placement in channel navigation is approved.",["Placement approved on the 14-item placement checklist"],["TM-07"]),
("C-16","TM-06","PH-05",D(2027,3,1),D(2027,3,12),2.5,"ACCEPTED","Facets and synonyms configured","Facets and synonyms for the family are configured against the classified attribute set.",["Facet and synonym rules configured for the family"],["TM-08"]),
("C-17","TM-06","PH-05",D(2027,3,8),D(2027,3,19),3.0,"ACCEPTED","Family indexed in pre-production","The family is indexed in the pre-production search environment and facets resolve.",["Family indexed in pre-production; facets resolve"],["TM-08","TM-07"]),
("C-18","TM-06","PH-05",D(2027,3,8),D(2027,3,19),2.0,"ACCEPTED","Launch merchandising rules approved","Merchandising rules for the launch are configured and approved.",["Eight launch merchandising rules approved"],["TM-08"]),
("C-19","TM-07","PH-06",D(2027,3,1),D(2027,3,19),9.0,"IN_PROGRESS","Experience change dev-complete","Storefront changes needed to present the family are dev-complete with unit and integration tests.",["Experience change dev-complete with passing tests","Rendering verified against the content package in pre-production"],["TM-08"]),
("C-20","TM-07","PH-06",D(2027,3,1),D(2027,3,12),6.0,"IN_PROGRESS","Supporting-service changes dev-complete","Changes to the three supporting services are dev-complete with tests.",["Three service changes dev-complete with passing tests"],["TM-08","TM-09"]),
("C-21","TM-07","PH-06",D(2027,2,22),D(2027,3,19),8.0,"IN_PROGRESS","Downstream integration change dev-complete","The integration change to downstream fulfilment systems is dev-complete with tests.",["Integration change dev-complete with passing tests","Change record issued to the security team"],["TM-08","TM-09"]),
("C-22","TM-07","PH-06",D(2027,2,8),D(2027,2,19),3.0,"DELIVERED","Interface contracts agreed with consumers","Interface contracts for the changed services are agreed and versioned with every receiving team.",["Every interface contract in state AGREED by its receiver"],["TM-09","TM-08"]),
("C-23","TM-07","PH-06",D(2027,3,1),D(2027,3,19),3.0,"IN_PROGRESS","Measurement tagging implemented","Launch measurement tagging per the measurement definition is implemented and verified.",["Tagging implemented per specification and verified in pre-production"],["TM-01","TM-08"]),
("C-24","TM-08","PH-01",D(2027,1,18),D(2027,1,29),2.0,"CLOSED","Integrated test plan issued","The integrated test plan, naming each team's test exit obligation, is issued.",["Test plan issued with a test-exit obligation per contributing team"],ALL9("TM-08")),
("C-25","TM-08","PH-07",D(2027,3,22),D(2027,4,16),6.0,"ACCEPTED","Test exit achieved","Integrated test exit is achieved: every contributing team's test exit sub-commitment is delivered and integrated defects are closed.",["Every per-team test-exit sub-commitment DELIVERED","No open integrated defect above the agreed severity"],[]),
("C-26","TM-07","PH-08",D(2027,4,19),D(2027,4,23),2.0,"ACCEPTED","Cutover executed","The cutover sequence is executed and the family is live on the channel.",["Family live and post-publish verification complete"],["TM-09","TM-01"]),
("C-27","TM-08","PH-07",D(2027,4,5),D(2027,4,16),2.0,"ACCEPTED","Release plan and cutover sequence approved","The release plan and cutover sequence are approved by every team in the sequence.",["Release plan approved; cutover sequence acknowledged by every team"],ALL9("TM-08")),
("C-28","TM-01","PH-09",D(2027,4,26),D(2027,5,7),1.0,"ACCEPTED","Post-launch review input","Post-launch review input, including the measurement baseline, is issued.",["Measurement baseline captured and review input issued"],[]),
("C-29","TM-09","PH-07",D(2027,4,5),D(2027,4,16),3.0,"ACCEPTED","Performance / resilience validation passed","Performance and resilience validation of the changed services and integration passes under the go-live traffic and stock assumptions.",["Validation results within agreed thresholds"],["TM-08"]),
("C-30","TM-09","PH-07",D(2027,3,29),D(2027,4,16),3.0,"ACCEPTED","Operational readiness complete","Monitoring, runbooks and capacity are in place for the launch.",["Operational readiness checklist complete"],["TM-08"]),
("C-31","TM-09","PH-09",D(2027,4,26),D(2027,5,7),2.0,"ACCEPTED","Post-launch stability window met","The agreed post-launch stability window is met without a severity-1 incident.",["Stability window met"],[]),
("C-32","TM-10","PH-07",D(2027,3,22),D(2027,4,9),3.0,"ACCEPTED","Security review of launch changes closed","Security review of the platform and integration changes is closed with no open blocker.",["Security review closed; no open blocking finding"],["TM-08"]),
("C-33a","TM-10","PH-01",D(2027,1,18),D(2027,1,29),1.0,"CLOSED","Compliance check of readiness requirements complete","Each readiness requirement is checked for compliance implications and any regulated-content flag is recorded.",["Compliance check recorded for all eleven requirements"],["TM-01","TM-08"]),
("C-33b","TM-10","PH-07",D(2027,3,22),D(2027,4,2),1.5,"ACCEPTED","Compliance review of regulated content complete","Regulated content for the flagged member group is compliance-reviewed and cleared.",["Compliance clearance recorded for the flagged member group"],["TM-01","TM-08"]),
("C-25.1","TM-03","PH-07",D(2027,3,22),D(2027,4,9),1.0,"ACCEPTED","Content test exit (T3)","Content rendering and approval-state tests for the family pass in the integrated environment.",["Content test suite passed"],["TM-08"]),
("C-25.2","TM-04","PH-07",D(2027,3,22),D(2027,4,9),1.0,"ACCEPTED","Pricing test exit (T4)","Price and eligibility tests for the family pass in the integrated environment.",["Pricing test suite passed"],["TM-08"]),
("C-25.3","TM-05","PH-07",D(2027,3,22),D(2027,4,9),1.0,"ACCEPTED","Availability test exit (T5)","Availability and fulfilment-path tests for the family pass in the integrated environment.",["Availability test suite passed"],["TM-08"]),
("C-25.4","TM-06","PH-07",D(2027,3,22),D(2027,4,9),2.0,"ACCEPTED","Search test exit (T6)","Search, facet and merchandising tests for the family pass in the integrated environment.",["Search test suite passed"],["TM-08"]),
("C-25.5","TM-07","PH-07",D(2027,3,22),D(2027,4,9),4.0,"ACCEPTED","Experience and platform test exit (T7)","Experience, service, integration and tagging tests for the family pass in the integrated environment.",["Experience and platform test suites passed"],["TM-08"]),
("C-34","TM-07","PH-06",D(2027,2,8),D(2027,3,5),2.0,"CANCELLED","Legacy category-page redirect built","Redirects from the legacy category page to the new family page are built. Cancelled at G1 as a scope cut.",["Redirects in place for the legacy category page"],["TM-08"]),
]
CID={};
for i,c in enumerate(CM):
    lbl=c[0]
    if lbl.startswith("C-25."): CID[lbl]=f"CMT-{34+int(lbl[-1]):04d}"
    elif lbl=="C-34": CID[lbl]="CMT-0040"
    elif lbl=="C-33a": CID[lbl]="CMT-0033"
    elif lbl=="C-33b": CID[lbl]="CMT-0034"
    else: CID[lbl]=f"CMT-{int(lbl[2:]):04d}"
CMD={}
for lbl,tid,ph,s,e,eff,st,name,outcome,crits,cons in CM:
    r=hdrG("commitment_id",CID[lbl],name); r.update(planning_label=lbl,phase_id=ph,owner_team_id=tid,parent_commitment_id=CID["C-25"] if lbl.startswith("C-25.") else None,outcome_description=outcome,planned_start=iso(s),planned_end=iso(e),planned_effort_value=eff,planned_effort_unit_code="PERSON_WEEK",state_code=st); add("commitments",**r)
    CMD[lbl]=dict(id=CID[lbl],team=tid,ph=ph,s=s,e=e,st=st,cons=cons,crits=crits)

# ---------------------------------------------------------------- requirement_commitment, consumers, milestones links, criteria
for i,(rq,c) in enumerate(RQC,1):
    r=hdrL("requirement_commitment_id",f"RQC-{i:04d}"); r.update(requirement_id=rq,commitment_id=CID[c]); add("requirement_commitments",**r)
PENDING_CC={("C-30","TM-08"),("C-32","TM-08"),("C-33b","TM-01")}
DELIV_DATE={}  # filled later from PU series; approximations for ack timing
cc_n=0; CCL=[]
for lbl,c in CMD.items():
    for t in c["cons"]:
        cc_n+=1; st=c["st"]
        if (lbl,t) in PENDING_CC: ack="PENDING"
        elif lbl=="C-07" and t=="TM-07": ack="DISPUTED"
        elif st=="CLOSED": ack="RECEIVED"
        elif lbl=="C-04" and t in("TM-06","TM-07"): ack="RECEIVED"
        else: ack="ACKNOWLEDGED"
        purpose={"C-05":"Attribute set needed for indexing / rendering / spec-driven copy","C-07":"Content package for indexing and rendering","C-22":"Agreed interface contracts for validation and testing"}.get(lbl)
        r=hdrL("commitment_consumer_id",f"CC-{cc_n:04d}"); r.update(commitment_id=c["id"],consumer_team_id=t,purpose=purpose,ack_state_code=ack); add("commitment_consumers",**r); CCL.append((r["commitment_consumer_id"],lbl,t,ack))
FEED={"MS-G0":["C-01","C-02"],"MS-G1":["C-03","C-24","C-33a"],"MS-G2A":["C-04","C-05","C-06"],"MS-G2B":["C-07","C-08"],"MS-G2C":["C-09","C-10","C-11","C-12","C-13"],"MS-G3A":["C-15","C-16","C-17","C-18"],"MS-G3B":["C-19","C-20","C-21","C-22","C-23"],"MS-G4":["C-14","C-25","C-25.1","C-25.2","C-25.3","C-25.4","C-25.5","C-27","C-29","C-30","C-32","C-33b"],"MS-G5":["C-27"],"MS-LIVE":["C-26"],"MS-G6":["C-28","C-31"]}
cm_n=0
for ms,cs in FEED.items():
    for c in cs:
        cm_n+=1; r=hdrL("commitment_milestone_id",f"CM-{cm_n:04d}"); r.update(commitment_id=CID[c],milestone_id=ms); add("commitment_milestones",**r)
ac_n=0
GATE_EVID={("MS-G0",0):("C-01","Approved scope record"),("MS-G0",1):("C-02","Issued requirement list with responsible teams"),("MS-G1",1):("C-24","Confirmed dependency register and test plan"),
("MS-G2A",0):("C-05","Completeness report from the product-data system"),("MS-G2A",1):("C-06","Classification approval record"),("MS-G2B",0):("C-07","Content completeness report"),("MS-G2B",1):("C-08","Approval workflow status"),
("MS-G2C",0):("C-09","Price records live in the pricing system"),("MS-G2C",1):("C-12","Availability configuration report"),("MS-G2C",2):("C-14","Documented go-live stock position"),
("MS-G3A",0):("C-17","Pre-production index and facet check"),("MS-G3A",1):("C-18","Merchandising rule approval"),("MS-G3B",0):("C-21","Dev-complete build with test results"),("MS-G3B",1):("C-22","Contract agreement states"),
("MS-G4",0):("C-25","Per-team test-exit states"),("MS-G4",1):("C-32","Open blocker list across security, reliability and QA"),("MS-G5",0):("C-27","Domain readiness states at decision time"),("MS-G5",1):("C-27","Approved release plan"),
("MS-G6",0):("C-31","Monitoring report for the stabilisation window"),("MS-G6",1):("C-28","Measurement baseline")}
WAIVED_CRIT=None
for lbl,c in CMD.items():
    for txt in c["crits"]:
        ac_n+=1; st="MET" if c["st"] in("DELIVERED","CLOSED") else "OPEN"
        r=hdrG("criterion_id",f"AC-{ac_n:04d}",txt[:110]); r.update(commitment_id=c["id"],milestone_id=None,condition_text=txt,evidence_expected=None,evidence_commitment_id=None,state_code=st); add("acceptance_criteria",**r)
for ms,txts in GATE_CRIT.items():
    for j,txt in enumerate(txts):
        ac_n+=1; ev=GATE_EVID.get((ms,j)); evc=CID[ev[0]] if ev else None
        st="MET" if MSD[ms][1]=="PASSED" else "OPEN"
        if ms=="MS-G2C" and j==2: st="WAIVED"
        r=hdrG("criterion_id",f"AC-{ac_n:04d}",txt[:110]); r.update(commitment_id=None,milestone_id=ms,condition_text=txt,evidence_expected=ev[1] if ev else None,evidence_commitment_id=evc,state_code=st); add("acceptance_criteria",**r)
        if st=="WAIVED": WAIVED_CRIT=r["criterion_id"]

# ---------------------------------------------------------------- dependencies (12_ §10.1 corrected)
DEP=[("C-02","C-04",True,"SATISFIED","READINESS_STATE","Scope section, planned window and expected effort for product data"),("C-02","C-07",True,"SATISFIED","READINESS_STATE","Scope section, planned window and expected effort for content"),
("C-02","C-09",True,"SATISFIED","READINESS_STATE","Scope section for pricing"),("C-02","C-12",True,"SATISFIED","READINESS_STATE","Scope section for availability"),("C-02","C-33a",True,"SATISFIED",None,None),
("C-03","C-23",True,"SATISFIED","ARTIFACT","Launch measurement specification"),("C-04","C-05",True,"SATISFIED",None,None),("C-04","C-06",True,"SATISFIED",None,None),
("C-05","C-17",True,"CONFIRMED","READINESS_STATE","Classified attribute set, complete to channel standard, for indexing"),("C-05","C-16",True,"CONFIRMED","READINESS_STATE","Classified attribute set for facet mapping"),
("C-05","C-19",False,"CONFIRMED",None,None),("C-05","C-07",False,"CONFIRMED",None,None),("C-06","C-15",True,"SATISFIED",None,None),("C-06","C-16",True,"SATISFIED",None,None),
("C-07","C-08",True,"SATISFIED",None,None),("C-07","C-17",True,"SATISFIED","READINESS_STATE","Content package readiness for indexable text"),("C-07","C-19",False,"SATISFIED","READINESS_STATE","Content package for rendering QA"),
("C-09","C-10",True,"SATISFIED",None,None),("C-10","C-11",True,"SATISFIED",None,None),("C-11","C-20",True,"SATISFIED","READINESS_STATE","Price service readiness state"),("C-12","C-13",True,"SATISFIED",None,None),
("C-12","C-20",True,"SATISFIED","READINESS_STATE","Availability service readiness state"),("C-13","C-14",True,"SATISFIED",None,None),("C-15","C-19",False,"CONFIRMED",None,None),
("C-22","C-20",True,"SATISFIED","INTERFACE_CONTRACT","Service interface contract v1 for the three supporting services"),("C-22","C-21",True,"SATISFIED","INTERFACE_CONTRACT","Integration interface contract v1 for downstream systems"),
("C-22","C-29",True,"SATISFIED","INTERFACE_CONTRACT","Service and integration interface contracts as the basis for performance validation"),("C-24","C-25",True,"SATISFIED","ARTIFACT","Integrated test plan"),
("C-16","C-25.4",True,"CONFIRMED","READINESS_STATE","Facet configuration test-ready state"),("C-17","C-25.4",True,"CONFIRMED","READINESS_STATE","Indexed family test-ready state"),("C-18","C-25.4",True,"CONFIRMED",None,None),
("C-19","C-25.5",True,"CONFIRMED","ARTIFACT","Release candidate — experience change"),("C-20","C-25.5",True,"CONFIRMED","ARTIFACT","Release candidate — service changes"),("C-21","C-25.5",True,"CONFIRMED","ARTIFACT","Release candidate — integration change"),
("C-23","C-25.5",True,"CONFIRMED",None,None),("C-08","C-25.1",True,"CONFIRMED",None,None),("C-11","C-25.2",True,"SATISFIED",None,None),("C-13","C-25.3",True,"SATISFIED",None,None),
("C-14","C-29",True,"CONFIRMED","READINESS_STATE","Documented go-live stock position"),("C-21","C-32",True,"CONFIRMED","ARTIFACT","Change record for security review"),("C-19","C-32",False,"ACKNOWLEDGED",None,None)]
DEPID={}; ho_n=0
for i,(a,b,sb,st,hk,hdesc) in enumerate(DEP,1):
    did=f"DEP-{i:04d}"; DEPID[(a,b)]=did
    r=hdrG("dependency_id",did,f"{a} → {b}"); r.update(predecessor_commitment_id=CID[a],successor_commitment_id=CID[b],type_code="FINISH_TO_START",required_predecessor_state_code="DELIVERED",lag_days=0,schedule_bearing_flag=sb,state_code=st,rationale=None); add("dependencies",**r)
    if hk:
        ho_n+=1; hst="RETIRED" if CMD[b]["st"] in ("DELIVERED","CLOSED") else "AGREED"
        if (a,b)==("C-22","C-29"): hst="CHANGED"
        h=hdrG("handoff_id",f"HO-{ho_n:04d}",f"{hk.replace('_',' ').title()} at {a} → {b}"); h.update(dependency_id=did,kind_code=hk,version_no=1,previous_version_id=None,terms_summary=hdesc,state_code=hst); add("handoffs",**h)
        if (a,b)==("C-22","C-29"):
            prev=h["handoff_id"]; ho_n+=1
            h2=hdrG("handoff_id",f"HO-{ho_n:04d}",f"Interface Contract v2 at {a} → {b}"); h2.update(dependency_id=did,kind_code=hk,version_no=2,previous_version_id=prev,terms_summary="Service and integration interface contracts, version 2: response shape of one supporting service changed for the family; the receiving reliability team has not re-agreed",state_code="PROPOSED"); add("handoffs",**h2)
            h2["created_at"]="2027-03-02T10:00:00Z"; h2["updated_at"]="2027-03-02T10:00:00Z"

# ---------------------------------------------------------------- constraints
CN=[("CN-0001","Communicated target date","TARGET_DATE",D(2027,4,23),None,None,"ALL","Communicated go-live date for Family F on Channel W (synthetic)"),
("CN-0002","Internal hard stop","HARD_STOP",D(2027,5,14),None,None,"PRIVILEGED","Internal hard stop set by leadership after the communicated target date (synthetic)"),
("CN-0003","Schedule buffer policy","BUFFER_POLICY",None,10.0,"PERCENT","ALL","Ten percent schedule buffer policy for the launch (synthetic)"),
("CN-0004","QA window not shorter than build","QA_NOT_SHORTER_THAN_BUILD",None,1.0,"RATIO","ALL","Integrated QA window must be at least 1.0 × the longest build window it validates")]
for cid,name,kind,dv,nv,nu,vis,rat in CN:
    r=hdrG("constraint_id",cid,name); r.update(kind_code=kind,target_entity_type="LAUNCH_INITIATIVE",target_record_id="LI-0001",date_value=iso(dv),numeric_value=nv,numeric_unit_code=nu,visibility_code=vis,rationale=rat,effective_from="2027-01-15"); add("constraints",**r)

# ---------------------------------------------------------------- assignments
asg_n=0
def asg(lbl,rid,s,e,f):
    global asg_n; asg_n+=1; r=hdrL("assignment_id",f"ASG-{asg_n:04d}"); r.update(resource_id=rid,commitment_id=CID[lbl],effective_from=iso(s),effective_to=iso(e),effort_fraction=f); add("assignments",**r)
LOAD=defaultdict(float)  # (rid) -> running max fraction guard (coarse: one resource never >1.0 across overlapping windows — enforced by plan)
PLAN={ # lbl: [(team,sen,idx,frac)]  chosen so that no resource exceeds availability on any day
"C-01":[("TM-01","LEAD",0,0.5)],"C-02":[("TM-01","LEAD",0,0.5),("TM-01","SENIOR",0,0.5)],"C-03":[("TM-01","SENIOR",0,0.5),("TM-01","MID",0,0.25)],
"C-04":[("TM-02","MID",0,0.5),("TM-02","JUNIOR",0,1.0)],"C-05":[("TM-02","SENIOR",0,0.5),("TM-02","SENIOR",1,1.0),("TM-02","JUNIOR",0,1.0)],"C-06":[("TM-02","MID",1,1.0)],
"C-07":[("TM-03","SENIOR",0,1.0),("TM-03","MID",0,1.0),("RS-CU01",None,None,1.0)],"C-08":[("TM-03","MID",1,1.0),("TM-03","JUNIOR",0,0.5)],
"C-09":[("TM-04","LEAD",0,0.5),("TM-04","JUNIOR",0,0.5)],"C-10":[("TM-04","LEAD",0,0.5),("TM-04","JUNIOR",0,0.5)],"C-11":[("TM-04","LEAD",0,0.5)],
"C-12":[("TM-05","LEAD",0,0.5),("TM-05","MID",0,1.0)],"C-13":[("TM-05","MID",1,1.0)],"C-14":[("TM-05","LEAD",0,0.25)],
"C-15":[("TM-06","SENIOR",0,0.5),("TM-06","MID",0,0.5)],"C-16":[("TM-06","MID",1,1.0)],"C-17":[("TM-06","SENIOR",0,0.5),("TM-06","JUNIOR",0,1.0)],"C-18":[("TM-06","MID",0,0.5)],
"C-19":[("TM-07","SENIOR",0,1.0,"until_pto"),("TM-07","JUNIOR",1,1.0,"from_pto"),("TM-07","MID",0,1.0)],"C-20":[("TM-07","SENIOR",1,1.0),("TM-07","MID",1,1.0)],"C-21":[("TM-07","LEAD",0,0.5),("TM-07","SENIOR",2,1.0)],
"C-22":[("TM-07","LEAD",0,0.5),("TM-07","SENIOR",1,0.5)],"C-23":[("TM-07","JUNIOR",0,1.0)],"C-24":[("TM-08","LEAD",0,0.5),("TM-08","SENIOR",0,0.5)],
"C-25":[("TM-08","LEAD",0,0.5,"lead_split_a"),("TM-08","LEAD",0,0.5,"lead_split_b"),("TM-08","SENIOR",0,1.0),("TM-08","MID",0,1.0)],"C-26":[("TM-07","LEAD",0,1.0),("TM-07","SENIOR",0,1.0)],"C-27":[("TM-08","MID",1,1.0)],
"C-28":[("TM-01","SENIOR",0,0.5)],"C-29":[("TM-09","LEAD",0,0.5),("TM-09","SENIOR",0,1.0)],"C-30":[("TM-09","MID",0,1.0),("TM-09","JUNIOR",0,0.5)],"C-31":[("TM-09","LEAD",0,0.5),("TM-09","MID",0,0.5)],
"C-32":[("TM-10","SENIOR",0,1.0,"sec_split_a"),("TM-10","SENIOR",0,1.0,"sec_split_b"),("TM-10","SENIOR",1,0.5)],"C-33a":[("TM-10","MID",0,0.5)],"C-33b":[("TM-10","MID",0,0.5)],
"C-25.1":[("TM-03","JUNIOR",0,0.5)],"C-25.2":[("TM-04","MID",0,0.5)],"C-25.3":[("TM-05","MID",0,0.5)],"C-25.4":[("TM-06","MID",0,1.0)],"C-25.5":[("TM-07","MID",0,1.0),("TM-07","JUNIOR",0,1.0)],
}
for lbl,rows in PLAN.items():
    c=CMD[lbl]
    for row in rows:
        team,sen,idx,f=row[:4]; tag=row[4] if len(row)>4 else None
        rid="RS-CU01" if team=="RS-CU01" else res(team,sen,idx)
        s,e=c["s"],c["e"]
        if tag=="until_pto": e=D(2027,3,5)
        if tag=="from_pto": s=D(2027,3,8)
        if tag=="lead_split_a": e=D(2027,4,2)
        if tag=="lead_split_b": s=D(2027,4,12)
        if tag=="sec_split_a": e=D(2027,3,26)
        if tag=="sec_split_b": s=D(2027,4,5)
        asg(lbl,rid,s,e,f)

# B-6 (Gate 7 R-06): planned_effort_value derived from assignments per ASM-0020
def _wk(a,b): return ((dt.date.fromisoformat(b)-dt.date.fromisoformat(a)).days+1)/7
_eff=defaultdict(float)
for a in T["assignments"]: _eff[a["commitment_id"]]+=a["effort_fraction"]*_wk(a["effective_from"],a["effective_to"])
for c in T["commitments"]:
    if c["state_code"]=="CANCELLED": c["planned_effort_value"]=None; c["planned_effort_unit_code"]=None
    else: c["planned_effort_value"]=round(_eff[c["commitment_id"]]*2)/2
# ---------------------------------------------------------------- progress updates (authored series)
PU=[]  # (lbl, date, done, total, unit, reason, forecast, narrative)
def series(lbl,total,unit,points):
    for d,done,reason,fc,narr in points: PU.append((lbl,d,done,total,unit,reason,fc,narr))
series("C-01",1,"CHECKLIST_ITEM",[(D(2027,1,15),1,"ON_PLAN",D(2027,1,15),None)])
series("C-02",11,"ITEM",[(D(2027,1,15),11,"ON_PLAN",D(2027,1,15),None)])
series("C-03",1,"ITEM",[(D(2027,1,22),0,"ON_PLAN",D(2027,1,29),None),(D(2027,1,29),1,"ON_PLAN",D(2027,1,29),None)])
series("C-24",1,"ITEM",[(D(2027,1,22),0,"ON_PLAN",D(2027,1,29),None),(D(2027,1,29),1,"ON_PLAN",D(2027,1,29),None)])
series("C-33a",11,"ITEM",[(D(2027,1,22),5,"ON_PLAN",D(2027,1,29),None),(D(2027,1,29),11,"ON_PLAN",D(2027,1,29),None)])
series("C-04",40,"ITEM",[(D(2027,2,5),40,"ON_PLAN",D(2027,2,5),None)])
series("C-05",9,"ATTRIBUTE_GROUP",[(D(2027,2,12),2,"ON_PLAN",D(2027,2,26),None),(D(2027,2,19),4,"CAPACITY_LOST",D(2027,3,1),"One mid-level resource on leave this week"),(D(2027,2,26),6,"EXTERNAL_INPUT_LATE",D(2027,3,8),"Two attribute groups await supplier-sourced descriptive data (external-input assumption linked)"),(D(2027,3,5),7,"EXTERNAL_INPUT_LATE",D(2027,3,10),"Supplier data received 3 Mar; two groups in validation")])
series("C-06",40,"ITEM",[(D(2027,2,19),22,"ON_PLAN",D(2027,2,26),None),(D(2027,2,26),40,"ON_PLAN",D(2027,2,26),None)])
series("C-07",40,"ITEM",[(D(2027,2,5),6,"ON_PLAN",D(2027,3,5),None),(D(2027,2,12),14,"ON_PLAN",D(2027,3,5),None),(D(2027,2,19),22,"ON_PLAN",D(2027,3,5),None),(D(2027,2,26),28,"QUALITY_REWORK",D(2027,3,5),"Regulated-content statement for one member group returned for rework; blocker raised to the compliance team"),(D(2027,3,5),40,"ON_PLAN",D(2027,3,5),None)])
series("C-09",40,"ITEM",[(D(2027,2,5),18,"ON_PLAN",D(2027,2,12),None),(D(2027,2,12),40,"ON_PLAN",D(2027,2,12),None)])
series("C-10",6,"RULE",[(D(2027,2,19),6,"ON_PLAN",D(2027,2,19),None)])
series("C-11",1,"SERVICE",[(D(2027,2,26),1,"ON_PLAN",D(2027,2,26),None)])
series("C-12",40,"ITEM",[(D(2027,2,5),20,"ON_PLAN",D(2027,2,12),None),(D(2027,2,12),40,"ON_PLAN",D(2027,2,12),None)])
series("C-13",40,"ITEM",[(D(2027,2,19),16,"ON_PLAN",D(2027,2,26),None),(D(2027,2,26),40,"ON_PLAN",D(2027,2,26),None)])
series("C-15",14,"CHECKLIST_ITEM",[(D(2027,3,5),6,"DEPENDENCY_LATE",D(2027,3,12),"Placement on track; noting C-16/C-17 exposure to C-05 slip for the G3A gate")])
series("C-19",100,"PERCENT",[(D(2027,3,5),20,"CAPACITY_LOST",D(2027,3,24),"Senior storefront engineer on leave 8–19 Mar; junior substituted at full allocation; forecast slips three working days")])
series("C-20",3,"SERVICE",[(D(2027,3,5),1,"ON_PLAN",D(2027,3,12),None)])
series("C-21",100,"PERCENT",[(D(2027,2,26),15,"ON_PLAN",D(2027,3,19),None),(D(2027,3,5),30,"ESTIMATE_REVISED",D(2027,3,19),"Integration mapping larger than estimated; absorbed within window by lead pairing")])
series("C-22",2,"ITEM",[(D(2027,2,12),1,"ON_PLAN",D(2027,2,19),None),(D(2027,2,19),2,"ON_PLAN",D(2027,2,19),None)])
series("C-23",100,"PERCENT",[(D(2027,3,5),25,"OTHER",D(2027,3,19),"Tagging library upgrade pulled forward; no schedule effect")])
pu_n=0; PUID={}; FIRST_PU={}; LAST_PU={}
for lbl,d,done,total,unit,reason,fc,narr in PU:
    pu_n+=1; pid=f"PU-{pu_n:04d}"; c=CMD[lbl]
    r=hdrA("progress_update_id",pid,ts(d)); r.update(commitment_id=c["id"],as_of=ts(d),measure_done=done,measure_total=total,measure_unit_code=unit,forecast_completion_date=iso(fc),reason_code=reason,narrative=narr,reported_by_role_assignment_id=tm_ra(c["team"],d),corrects_record_id=None); add("progress_updates",**r)
    PUID[(lbl,d)]=pid; FIRST_PU.setdefault(lbl,d); LAST_PU[lbl]=(d,done==total)

# ---------------------------------------------------------------- impediments
IMP=[("IMP-0001","C-17","BLOCKER","OPEN","Indexing cannot start: attribute completeness late",DEPID[("C-05","C-17")],None,False,None,D(2027,3,5),D(2027,3,11),"Index job requires the complete classified attribute set; the attribute-completeness forecast (10 Mar) is after the planned start (8 Mar)"),
("IMP-0002","C-14","RISK","ESCALATED","Inbound supply date for go-live stock position unconfirmed",None,None,True,None,D(2027,3,4),D(2027,3,26),"Assumed inbound supply date has no confirmation from outside the modeled network; escalated to the program manager"),
("IMP-0003","C-19","RISK","OPEN","Senior storefront engineer on leave; junior substituted",None,None,False,("C-19",D(2027,3,5)),D(2027,3,5),D(2027,3,24),"Junior substitution during 8–19 Mar; forecast slip of three working days"),
("IMP-0004","C-29","RISK","OPEN","Interface contract v2 not re-agreed by reliability",DEPID[("C-22","C-29")],None,False,None,D(2027,3,2),D(2027,3,12),"Contract changed 2 Mar; performance validation basis unclear until the reliability team re-agrees"),
("IMP-0005","C-07","BLOCKER","RESOLVED","Regulated-content statement wording held by compliance",None,"TM-10",False,None,D(2027,2,26),D(2027,3,2),"Compliance wording question held the package for three working days; resolved 2 Mar"),
("IMP-0006","C-32","RISK","OPEN","One medium security finding likely on the integration change",None,None,False,None,D(2027,3,3),D(2027,4,9),"Early review of the change record suggests one medium finding; may lead to a qualified G4 approval"),
("IMP-0007","C-16","BLOCKER","OPEN","Facet configuration cannot start: attribute completeness late",DEPID[("C-05","C-16")],None,False,None,D(2027,3,1),D(2027,3,11),"Planned start 1 Mar passed; facet mapping needs the classified attribute set (forecast 10 Mar)")]
for iid,lbl,kind,st,name,dep,bt,ext,raised_in,ron,trd,desc in IMP:
    hh=17 if raised_in else 9; mm=5 if raised_in else 0
    r=hdrG("impediment_id",iid,name,desc); r.update(commitment_id=CID[lbl],kind_code=kind,caused_by_dependency_id=dep,blocking_team_id=bt,external_cause_flag=ext,raised_in_update_id=PUID[raised_in] if raised_in else None,raised_on=iso(ron),target_resolution_date=iso(trd),state_code=st,likelihood_code=None,impact_code=None); r["created_at"]=ts(ron,hh,mm); r["updated_at"]=ts(ron,hh,mm); add("impediments",**r)

# ---------------------------------------------------------------- approvals
apr_n=0; ACC_DATE={}
def apr(tt,tid,kind,rid,outcome,rat,when):
    global apr_n; apr_n+=1; r=hdrA("approval_id",f"APR-{apr_n:04d}",ts(when) if not isinstance(when,str) else when); r.update(target_entity_type=tt,target_record_id=tid,kind_code=kind,approver_role_assignment_id=rid,outcome_code=outcome,rationale=rat,as_of=r["created_at"],corrects_record_id=None); add("approvals",**r); return r["approval_id"]
apr("LAUNCH_SCOPE","LS-0001","SCOPE_APPROVAL",RA_LSO,"APPROVED","Family F scope and eleven readiness requirements approved at G0",dt.datetime(2027,1,15,15))
apr("CONSTRAINT","CN-0002","CONSTRAINT_APPROVAL",RA_LEAD,"APPROVED","Internal hard stop set by leadership (synthetic); date held in the constraint record",dt.datetime(2027,1,15,16))
apr("MILESTONE","MS-G0","GATE_OUTCOME",RA_GA[("MS-G0",TMUSER["TM-01"])],"APPROVED","Scope approved; every domain has a responsible team",dt.datetime(2027,1,15,16,30))
# commitment acceptances 18–29 Jan, spread deterministically
order=list(CMD.keys()); acc_days=[D(2027,1,21),D(2027,1,22),D(2027,1,25),D(2027,1,26),D(2027,1,27),D(2027,1,28)]
for i,lbl in enumerate(order):
    d=acc_days[i%len(acc_days)]
    if CMD[lbl]["ph"]=="PH-00": d=D(2027,1,11)
    if CMD[lbl]["ph"]=="PH-01": d=D(2027,1,20)
    ACC_DATE[lbl]=d
    apr("COMMITMENT",CID[lbl],"COMMITMENT_ACCEPTANCE",RA_PM,"APPROVED",None,dt.datetime(d.year,d.month,d.day,14,(i*7)%60))
apr("COMMITMENT",CID["C-14"],"PHASE_WINDOW_EXCEPTION",RA_PM,"APPROVED","Go-live stock position work starts one week before L7 so the position is documented before performance validation",dt.datetime(2027,1,27,16))
apr("COMMITMENT",CID["C-34"],"REBASELINE",RA_LEAD,"APPROVED","Legacy category-page redirect removed from launch scope at G1 (scope cut)",dt.datetime(2027,1,29,11))
apr("MILESTONE","MS-G1","GATE_OUTCOME",RA_GA[("MS-G1","USR-001")],"APPROVED","Every requirement has an accepted commitment; dependency register confirmed",dt.datetime(2027,1,29,16))
apr("MILESTONE","MS-G2C","GATE_OUTCOME",RA_GA[("MS-G2C",TMUSER["TM-04"])],"APPROVED","Family priced with approved rules",dt.datetime(2027,2,26,15))
apr("MILESTONE","MS-G2C","GATE_OUTCOME",RA_GA[("MS-G2C",TMUSER["TM-05"])],"QUALIFIED","Availability configured; go-live stock position still pending C-14 and the external supply assumption",dt.datetime(2027,2,26,15,30))
apr("IMPEDIMENT","IMP-0002","ESCALATION_DECISION",RA_PM,"PENDING",None,dt.datetime(2027,3,4,17))
WAIVER_APR=apr("MILESTONE","MS-G2C","WAIVER",RA_PM,"WAIVED","Go-live stock position criterion waived at G2C and carried to G4 (evidence commitment not yet due; external supply assumption escalated)",dt.datetime(2027,2,26,15,40))

# ---------------------------------------------------------------- record_sources (authored field-level + rule default)
rsr_n=0
def rsr(tt,tid,src,field=None,note=None):
    global rsr_n; rsr_n+=1; r=hdrL("record_source_id",f"RSR-{rsr_n:04d}"); r.update(target_entity_type=tt,target_record_id=tid,field_name=field,source_ref_id=src,note=note); add("record_sources",**r)
AUTH_RSR=[("COMMITMENT",CID["C-22"],"SRC-0006","Sponsor pain point motivates the interface-contract commitment; values are synthetic"),
("COMMITMENT",CID["C-25"],"SRC-0007","Converging test shape motivated by sponsor pain point; values are synthetic"),
("AVAILABILITY_PERIOD","AV-0001","SRC-0003","Sponsor canonical PTO/substitution event; dates synthetic"),
("IMPEDIMENT","IMP-0004","SRC-0006","Contract-change cascade motivated by sponsor; content synthetic"),
("HANDOFF","HO-%04d"%[h["handoff_id"] for h in T["handoffs"] if h["version_no"]==2][0].__len__() if False else "HO-0000","SRC-0006",None),
("CONSTRAINT","CN-0002","SRC-0011","Concept of an internal hard stop from the 4 Sep passage (unconfirmed); date synthetic"),
("CONSTRAINT","CN-0001","SRC-0011","Concept of a communicated target date; date synthetic"),
("CONSTRAINT","CN-0004","SRC-0004","QA-not-shorter-than-build rule stated by sponsor; ratio synthetic"),
("CONSTRAINT","CN-0003","SRC-0004","Buffer concept stated by sponsor; value synthetic"),
("TEAM","TM-07","SRC-0009","Merged engineering-shaped team stands in for the sponsor's ~10 service teams"),
("TEAM","TM-04","SRC-0001","Pricing team named by sponsor as a distinct capability"),
("TEAM","TM-05","SRC-0001","Shipping/warehousing capability named by sponsor"),
("PROGRESS_UPDATE","PU-0001","SRC-0002","Update shape (N of M + forecast + blocker) from sponsor; values synthetic"),
("USER","USR-001","SRC-0010","Access model delegated to the team; managers and program function only"),
("LAUNCH_SCOPE","LS-0001","SRC-0019","Product-family launch scope decided at Gate 0"),
("PROGRAM","PRG-0001","SRC-0013","Program container required by the modularity guidance")]
AUTH_RSR=[x for x in AUTH_RSR if not x[1].startswith("HO-0000")]
v2=[h["handoff_id"] for h in T["handoffs"] if h["version_no"]==2][0]
AUTH_RSR.append(("HANDOFF",v2,"SRC-0006","Changed contract not re-agreed by receiver — the sponsor's failure mode, synthetic content"))
for tt,tid,src,note in AUTH_RSR: rsr(tt,tid,src,None,note)
for tt,tid in [("PHASE",p) for p,_,_,_,_,_ in PH]: rsr(tt,tid,"SRC-0023",None,"Phase from the reference lifecycle")
for m,_,_,_,_,_,_,_ in MS: rsr("MILESTONE",m,"SRC-0023",None,"Gate/event from the reference lifecycle")
for lbl,c in CMD.items():
    if lbl not in ("C-22","C-25"): rsr("COMMITMENT",c["id"],"SRC-0022" if lbl not in("C-33b","C-34") and not lbl.startswith("C-25.") else SYN,None,"Commitment from the Stage 2 inventory" if lbl not in("C-33b","C-34") and not lbl.startswith("C-25.") else "Added at Stage 5 (§0 / §9.2)")
for a in T["assumptions"]:
    for s in ASM_SRC[a["assumption_id"]]: rsr("ASSUMPTION",a["assumption_id"],s,None,None)
for t,_,_,_,_ in TEAMS:
    if t not in ("TM-07","TM-04","TM-05"): rsr("TEAM",t,"SRC-0022",None,"Team from the Stage 2 topology")

# ---------------------------------------------------------------- record_assumptions (authored + field map)
ras_n=0
def ras(tt,tid,asm,field=None):
    global ras_n; ras_n+=1; r=hdrL("record_assumption_id",f"RAS-{ras_n:04d}"); r.update(target_entity_type=tt,target_record_id=tid,field_name=field,assumption_id=asm); add("record_assumptions",**r)
for p,_,_,_,_,_ in PH:
    ras("PHASE",p,"ASM-0008","planned_start"); ras("PHASE",p,"ASM-0008","planned_end")
    if p in ("PH-02","PH-03","PH-04","PH-05","PH-06"): ras("PHASE",p,"ASM-0009","planned_start")
for m,_,_,_,_,_,_,_ in MS:
    ras("MILESTONE",m,"ASM-0024" if m=="MS-LIVE" else ("ASM-0026" if m=="MS-G5" else "ASM-0008"),"planned_date")
ras("TEAM","TM-09","ASM-0012","working_week_pattern_code")
for t,_,_,_,_ in TEAMS: ras("TEAM",t,"ASM-0018","standard_day_hours"); ras("TEAM",t,"ASM-0011",None)
for r in T["resources"]:
    ras("RESOURCE",r["resource_id"],"ASM-0013","seniority_code")
    if r["is_capacity_unit_flag"]: ras("RESOURCE",r["resource_id"],"ASM-0014","base_capacity_fraction")
    elif r["base_capacity_fraction"]<1: ras("RESOURCE",r["resource_id"],"ASM-0015","base_capacity_fraction")
for r in T["resource_skills"]: ras("RESOURCE_SKILL",r["resource_skill_id"],"ASM-0016","level_code")
for r in T["availability_periods"]:
    for f in ("effective_from","effective_to","availability_fraction"): ras("AVAILABILITY_PERIOD",r["availability_period_id"],"ASM-0019",f)
for lbl,c in CMD.items():
    a="ASM-0031" if lbl=="C-05" else ("ASM-0021" if lbl=="C-25" or lbl.startswith("C-25.") else ("ASM-0023" if lbl=="C-14" else "ASM-0029"))
    ras("COMMITMENT",c["id"],a,"planned_start"); ras("COMMITMENT",c["id"],a,"planned_end"); ras("COMMITMENT",c["id"],"ASM-0020","planned_effort_value"); ras("COMMITMENT",c["id"],"ASM-0020","planned_effort_unit_code")
for r in T["dependencies"]: ras("DEPENDENCY",r["dependency_id"],"ASM-0022","lag_days")
for r in T["assignments"]:
    for f in ("effective_from","effective_to","effort_fraction"): ras("ASSIGNMENT",r["assignment_id"],"ASM-0017",f)
ras("CONSTRAINT","CN-0001","ASM-0024","date_value"); ras("CONSTRAINT","CN-0002","ASM-0025","date_value"); ras("CONSTRAINT","CN-0002","ASM-0025","visibility_code"); ras("CONSTRAINT","CN-0003","ASM-0026","numeric_value"); ras("CONSTRAINT","CN-0004","ASM-0021","numeric_value")
for r in T["progress_updates"]: ras("PROGRESS_UPDATE",r["progress_update_id"],"ASM-0003" if r["commitment_id"]==CID["C-05"] else "ASM-0032","measure_total")
ras("IMPEDIMENT","IMP-0002","ASM-0023",None); ras("LAUNCH_SCOPE","LS-0001","ASM-0002",None); ras("LAUNCH_SCOPE","LS-0001","ASM-0003",None); ras("PRODUCT_READINESS_REQUIREMENT","RQ-0002","ASM-0004",None)
ras("DATA_PACKAGE","PKG-0001","ASM-0001",None); ras("DATA_PACKAGE","PKG-0001","ASM-0005",None); ras("DATA_PACKAGE","PKG-0001","ASM-0007",None); ras("DATA_PACKAGE","PKG-0001","ASM-0030",None)
ras("USER","USR-003","ASM-0006",None); ras("USER","USR-000","ASM-0033",None); ras("MILESTONE","MS-G5","ASM-0010",None)
for r in T["acceptance_criteria"]:
    if r["milestone_id"]: ras("ACCEPTANCE_CRITERION",r["criterion_id"],"ASM-0034",None)
ras("COMMITMENT",CID["C-34"],"ASM-0022",None)
ras("PROGRESS_UPDATE",PUID[("C-05",D(2027,2,26))],"ASM-0023",None); ras("PROGRESS_UPDATE",PUID[("C-05",D(2027,3,5))],"ASM-0023",None)
for r in T["dependencies"]:
    if r["state_code"] in ("CONFIRMED","SATISFIED"): ras("DEPENDENCY",r["dependency_id"],"ASM-0027","state_code")
for r in T["progress_updates"]: ras("PROGRESS_UPDATE",r["progress_update_id"],"ASM-0028","reason_code")
rsr("DATA_PACKAGE","PKG-0001","SRC-0020",None,"Authoring rule set"); rsr("DATA_PACKAGE","PKG-0001","SRC-0021",None,"Generation rules R-PROV / R-HIST")
rsr("LAUNCH_INITIATIVE","LI-0001","SRC-0026",None,"Original case ask motivates a cross-team launch; the launch itself is synthetic")

# ---------------------------------------------------------------- STATUS_HISTORY (rule R-HIST) --------------------------
SH=[]
def sh(tt,tid,field,old,new,when,user,ra_id=None,src="ENTERED",note=None):
    SH.append(dict(target_entity_type=tt,target_record_id=tid,field_name=field,old_value=old,new_value=new,changed_by_user_id=user,acting_role_assignment_id=ra_id,changed_at=when if isinstance(when,str) else ts(when),source_type_code=src,reason_note=note))
# launch & scope
sh("LAUNCH_SCOPE","LS-0001","state_code","DRAFT","APPROVED",dt.datetime(2027,1,15,15),TMUSER["TM-01"],RA_LSO,note="APR-0001")
sh("LAUNCH_INITIATIVE","LI-0001","state_code","PLANNED","ACTIVE",dt.datetime(2027,1,29,16,30),"USR-001",RA_PM,note="G1 PASSED")
# milestones
def gate_hist(ms,open_at,pass_at,user,ra_id,note):
    sh("MILESTONE",ms,"state_code","PLANNED","OPEN",open_at,user,ra_id,src="SYSTEM",note="planned date reached / feeders delivered")
    if pass_at: sh("MILESTONE",ms,"state_code","OPEN","PASSED",pass_at,user,ra_id,note=note)
gate_hist("MS-G0",dt.datetime(2027,1,15,9),dt.datetime(2027,1,15,16,30),TMUSER["TM-01"],RA_GA[("MS-G0",TMUSER["TM-01"])],"APR-0003")
gate_hist("MS-G1",dt.datetime(2027,1,29,9),dt.datetime(2027,1,29,16),"USR-001",RA_GA[("MS-G1","USR-001")],"gate outcome approval")
gate_hist("MS-G2A",dt.datetime(2027,2,26,17,5),None,"USR-000",None,None)
gate_hist("MS-G2C",dt.datetime(2027,2,26,9),dt.datetime(2027,2,26,15,30),TMUSER["TM-05"],RA_GA[("MS-G2C",TMUSER["TM-05"])],"two gate outcome approvals (one QUALIFIED)")
# requirements
for i,(dom,tid,cond,st,cs) in enumerate(RQ,1):
    rid=f"RQ-{i:04d}"; sh("PRODUCT_READINESS_REQUIREMENT",rid,"state_code","DEFINED","COMMITTED",dt.datetime(2027,1,29,16,10),"USR-001",RA_PM,note="all satisfying commitments ACCEPTED at G1")
    if st=="SATISFIED": sh("PRODUCT_READINESS_REQUIREMENT",rid,"state_code","COMMITTED","SATISFIED",dt.datetime(2027,2,26,15,35),"USR-000",None,src="SYSTEM",note="G2C PASSED and all satisfying commitments delivered")
# commitments
DELIVERED_AT={}
for lbl,c in CMD.items():
    cid=c["id"]; tid=c["team"]; a=ACC_DATE[lbl]
    pd_=D(2027,1,11) if a<=D(2027,1,20) else D(2027,1,19)
    sh("COMMITMENT",cid,"state_code","DRAFT","PROPOSED",dt.datetime(pd_.year,pd_.month,pd_.day,10),tm_user(tid,pd_),tm_ra(tid,pd_),note="team stated window, criteria, consumers")
    sh("COMMITMENT",cid,"state_code","PROPOSED","ACCEPTED",dt.datetime(a.year,a.month,a.day,15),tm_user(tid,a),tm_ra(tid,a),note="COMMITMENT_ACCEPTANCE approval by P1")
    if c["st"]=="CANCELLED":
        sh("COMMITMENT",cid,"state_code","ACCEPTED","CANCELLED",dt.datetime(2027,1,29,11,5),"USR-001",RA_PM,note="scope cut at G1; REBASELINE approval by leadership"); continue
    if lbl in FIRST_PU:
        f=FIRST_PU[lbl]; sh("COMMITMENT",cid,"state_code","ACCEPTED","IN_PROGRESS",dt.datetime(f.year,f.month,f.day,17,1),tm_user(tid,f),tm_ra(tid,f),note=PUID[(lbl,f)])
    if c["st"] in ("DELIVERED","CLOSED"):
        d,_=LAST_PU[lbl]; DELIVERED_AT[lbl]=d
        sh("COMMITMENT",cid,"state_code","IN_PROGRESS","DELIVERED",dt.datetime(d.year,d.month,d.day,17,2),tm_user(tid,d),tm_ra(tid,d),note="all criteria MET")
    if c["st"]=="CLOSED":
        d=wd_add(DELIVERED_AT[lbl],2); sh("COMMITMENT",cid,"state_code","DELIVERED","CLOSED",dt.datetime(d.year,d.month,d.day,12),tm_user(tid,d),tm_ra(tid,d),note="all consumers RECEIVED")
# criteria
for r in T["acceptance_criteria"]:
    if r["state_code"]=="MET":
        if r["commitment_id"]:
            lbl=[l for l,c in CMD.items() if c["id"]==r["commitment_id"]][0]; d=DELIVERED_AT[lbl]; tid=CMD[lbl]["team"]
            sh("ACCEPTANCE_CRITERION",r["criterion_id"],"state_code","OPEN","MET",dt.datetime(d.year,d.month,d.day,16,50),tm_user(tid,d),tm_ra(tid,d))
        else:
            ms=r["milestone_id"]; d=MSD[ms][0]; ga=[k for k in RA_GA if k[0]==ms][0]
            sh("ACCEPTANCE_CRITERION",r["criterion_id"],"state_code","OPEN","MET",dt.datetime(d.year,d.month,d.day,14),ga[1],RA_GA[ga])
sh("ACCEPTANCE_CRITERION",WAIVED_CRIT,"state_code","OPEN","WAIVED",dt.datetime(2027,2,26,15,40),"USR-001",RA_PM,note=WAIVER_APR)
# consumers
for ccid,lbl,t,ack in CCL:
    a=ACC_DATE[lbl]; d1=wd_add(a,2)
    if ack=="PENDING": continue
    sh("COMMITMENT_CONSUMER",ccid,"ack_state_code","PENDING","ACKNOWLEDGED",dt.datetime(d1.year,d1.month,d1.day,11),tm_user(t,d1),tm_ra(t,d1))
    if ack=="RECEIVED":
        d2=wd_add(DELIVERED_AT[lbl],1); sh("COMMITMENT_CONSUMER",ccid,"ack_state_code","ACKNOWLEDGED","RECEIVED",dt.datetime(d2.year,d2.month,d2.day,11),tm_user(t,d2),tm_ra(t,d2))
    if ack=="DISPUTED":
        sh("COMMITMENT_CONSUMER",ccid,"ack_state_code","ACKNOWLEDGED","DISPUTED",dt.datetime(2027,3,5,17,30),tm_user(t,D(2027,3,5)),tm_ra(t,D(2027,3,5)),note="Spec-driven copy missing for two members; package not usable for rendering QA until corrected")
# dependencies
for (a,b),did in DEPID.items():
    st=[r for r in T["dependencies"] if r["dependency_id"]==did][0]["state_code"]; ta,tb=CMD[a]["team"],CMD[b]["team"]
    early=CMD[b]["ph"] in ("PH-00","PH-01")
    d0=D(2027,1,12) if early else D(2027,1,20); d1=D(2027,1,13) if early else D(2027,1,21); d2=D(2027,1,14) if early else D(2027,1,27)
    sh("DEPENDENCY",did,"state_code",None,"DECLARED",dt.datetime(d0.year,d0.month,d0.day,10),tm_user(tb,d0),tm_ra(tb,d0),note="declared by successor's team manager")
    sh("DEPENDENCY",did,"state_code","DECLARED","ACKNOWLEDGED",dt.datetime(d1.year,d1.month,d1.day,10),tm_user(ta,d1),tm_ra(ta,d1),note="acknowledged by predecessor's team manager")
    if st in ("CONFIRMED","SATISFIED"): sh("DEPENDENCY",did,"state_code","ACKNOWLEDGED","CONFIRMED",dt.datetime(d2.year,d2.month,d2.day,15),"USR-001",RA_PM,note="confirmed into the dependency register by P1 (ASM-0027)")
    if st=="SATISFIED":
        d=DELIVERED_AT[a]; sat=max(dt.datetime(d.year,d.month,d.day,17,3),dt.datetime(d2.year,d2.month,d2.day,15,1)); sh("DEPENDENCY",did,"state_code","CONFIRMED","SATISFIED",sat,"USR-000",None,src="SYSTEM",note="predecessor already DELIVERED at confirmation" if sat.date()==d2 else "predecessor reached DELIVERED")
# handoffs
for h in T["handoffs"]:
    dep=[r for r in T["dependencies"] if r["dependency_id"]==h["dependency_id"]][0]
    b=[l for l,c in CMD.items() if c["id"]==dep["successor_commitment_id"]][0]; a=[l for l,c in CMD.items() if c["id"]==dep["predecessor_commitment_id"]][0]; tb=CMD[b]["team"]; ta=CMD[a]["team"]
    if h["version_no"]==1:
        d=D(2027,1,14) if CMD[b]["ph"] in ("PH-00","PH-01") else D(2027,1,28); sh("HANDOFF",h["handoff_id"],"state_code","PROPOSED","AGREED",dt.datetime(d.year,d.month,d.day,11),tm_user(tb,d),tm_ra(tb,d),note="receiver agreed")
        if h["state_code"]=="RETIRED":
            dd=DELIVERED_AT[b]; sh("HANDOFF",h["handoff_id"],"state_code","AGREED","RETIRED",max(dt.datetime(dd.year,dd.month,dd.day,17,4),dt.datetime(d.year,d.month,d.day,11,1)),"USR-000",None,src="SYSTEM",note="successor DELIVERED")
        if h["state_code"]=="CHANGED":
            sh("HANDOFF",h["handoff_id"],"state_code","AGREED","CHANGED",dt.datetime(2027,3,2,10),tm_user(ta,D(2027,3,2)),tm_ra(ta,D(2027,3,2)),note="version 2 proposed; receiver has not re-agreed")
# impediments
for iid,lbl,kind,st,name,dep,bt,ext,raised_in,ron,trd,desc in IMP:
    tid=CMD[lbl]["team"]; sh("IMPEDIMENT",iid,"state_code",None,"OPEN",dt.datetime(ron.year,ron.month,ron.day,17 if raised_in else 9,10 if raised_in else 30),tm_user(tid,ron),tm_ra(tid,ron))
    if st=="ESCALATED": sh("IMPEDIMENT",iid,"state_code","OPEN","ESCALATED",dt.datetime(2027,3,4,17),"USR-001",RA_PM,note="ESCALATION_DECISION approval requested (PENDING)")
    if st=="RESOLVED": sh("IMPEDIMENT",iid,"state_code","OPEN","RESOLVED",dt.datetime(2027,3,2,14),tm_user(tid,D(2027,3,2)),tm_ra(tid,D(2027,3,2)),note="compliance wording agreed with TM-10")
# resource substitution note (assignment change) – assignments are created rows, no transition; record the event on the resource
# write history rows, then set revision/updated fields
SH.sort(key=lambda x:(x["changed_at"],x["target_record_id"]))
for i,h in enumerate(SH,1):
    r=hdrA("status_history_id",f"SH-{i:06d}",h["changed_at"]); r.update(**h); add("status_history",**r)
IDFIELD={e:list(rows[0].keys())[0] for e,rows in T.items()}
counts=defaultdict(int); last=defaultdict(lambda:(GEN_AT,AUTHOR))
for h in SH:
    if h["source_type_code"]!="SYSTEM": counts[h["target_record_id"]]+=1
    if h["changed_at"]>last[h["target_record_id"]][0]: last[h["target_record_id"]]=(h["changed_at"],h["changed_by_user_id"])
for e,rows in T.items():
    for r in rows:
        if "revision_no" in r:
            rid=r[IDFIELD[e]]; r["revision_no"]=1+counts[rid]
            if last[rid][0]>r["updated_at"]: r["updated_at"],r["updated_by_user_id"]=last[rid]
# rule R-PROV: default record-level source for every governed/link record lacking one
have=set((r["target_entity_type"],r["target_record_id"]) for r in T["record_sources"] if r["field_name"] is None)
ETYPE={"programs":"PROGRAM","launch_initiatives":"LAUNCH_INITIATIVE","launch_scopes":"LAUNCH_SCOPE","product_readiness_requirements":"PRODUCT_READINESS_REQUIREMENT","requirement_commitments":"REQUIREMENT_COMMITMENT","phases":"PHASE","milestones":"MILESTONE","teams":"TEAM","users":"USER","role_assignments":"ROLE_ASSIGNMENT","resources":"RESOURCE","resource_skills":"RESOURCE_SKILL","availability_periods":"AVAILABILITY_PERIOD","commitments":"COMMITMENT","commitment_consumers":"COMMITMENT_CONSUMER","commitment_milestones":"COMMITMENT_MILESTONE","acceptance_criteria":"ACCEPTANCE_CRITERION","dependencies":"DEPENDENCY","handoffs":"HANDOFF","assignments":"ASSIGNMENT","impediments":"IMPEDIMENT","constraints":"CONSTRAINT","assumptions":"ASSUMPTION","record_assumptions":"RECORD_ASSUMPTION"}
for e,tt in ETYPE.items():
    if e=="record_assumptions": continue
    for r in T[e]:
        rid=r[IDFIELD[e]]
        if (tt,rid) not in have: rsr(tt,rid,SYN,None,None)
# ---------------------------------------------------------------- write CSV + JSON
FILES={"data_packages":"data_package.csv","application_personas":"ref_application_personas.csv","project_roles":"ref_project_roles.csv","readiness_domains":"ref_readiness_domains.csv","skills":"ref_skills.csv","enumeration_values":"ref_enumeration_values.csv"}
def csvname(e): return FILES.get(e,e+".csv")
for e,rows in T.items():
    cols=list(rows[0].keys())
    with open(os.path.join(OUT,csvname(e)),"w",newline="",encoding="utf-8") as f:
        w=csv.DictWriter(f,fieldnames=cols); w.writeheader()
        for r in rows: w.writerow({k:("" if v is None else ("true" if v is True else "false" if v is False else v)) for k,v in r.items()})
pkg={"package":T["data_packages"][0],"reference_data":{k:T[k] for k in ["application_personas","project_roles","readiness_domains","skills","enumeration_values"]},
     "records":{k:v for k,v in T.items() if k not in ("data_packages","application_personas","project_roles","readiness_domains","skills","enumeration_values")}}
with open(os.path.join(OUT,"baseline_project.json"),"w",encoding="utf-8") as f: json.dump(pkg,f,indent=1,ensure_ascii=False)
print({e:len(r) for e,r in T.items()}); print("total rows",sum(len(r) for r in T.values()))
