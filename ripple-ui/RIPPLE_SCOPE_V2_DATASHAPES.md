# Ripple v2 scope — proposed data shapes (budget · capacity · multi-project)

Author: Orion (data). Status: **PROPOSAL for Juno to canonicalize.** The golden
baseline (PKG-0001) stays untouched — this is a *derived / extension* layer that
computes from existing records plus one new small input (seniority rates).
All numbers illustrative + synthetic. Grounded in the real baseline:
43 resources (LEAD 6 · SENIOR 12 · MID 17 · JUNIOR 8 + 1 capacity unit),
base_capacity_fraction ∈ {1.0×39, 0.5×4}, assignments effort_fraction ∈ {1.0, 0.5, 0.25},
headcount per team TM-01..10 = 3,5,5,3,3,4,8,5,4,3.

---

## 1. BUDGET — derived, never entered (sponsor: Kolton)
Model: `headcount × seniority hourly rate × hours` → team cost → aggregate program budget.

### 1a. New input: seniority rate table (the "plop in some numbers")
```
ref_seniority_rates:  // synthetic USD/hr — the only NEW hand-entered input
  LEAD:          150
  SENIOR:        120
  MID:            90
  JUNIOR:         60
  CAPACITY_UNIT: 100   // the 1 contract capacity unit (RS-CU-01)
```

### 1b. Derivation (all computed, I-13-style — no stored cost field)
```
weekly_hours(team)      = team.standard_day_hours × days_in(working_week_pattern_code)   // MON_FRI & SUN_THU = 5
resource_weekly_cost(r) = r.base_capacity_fraction × weekly_hours(r.team) × rate[r.seniority]
assignment_cost(a)      = a.effort_fraction × weekly_hours(team) × rate[seniority] × weeks_in(effective_from..effective_to)
team_cost(t)            = Σ assignment_cost over t's assignments        // "committed" spend
team_plan_cost(t)       = Σ resource_weekly_cost × plan_weeks           // "capacity" spend
program_budget          = Σ team_cost over all teams
```
### 1c. Surfacing
- **Budget KPI** on P1 (aggregate) and P3 (aggregate, sign-off). A TM sees only *their* team_cost.
- **What-if budget delta** in Impact Studio: alongside every date impact show `Δcost`.
  Kolton's case: a resource 20→30 hrs/wk ⇒ `Δcost = (+10/weekly_hours) × rate × weeks`;
  the freed "10 hrs to give elsewhere" = a reallocation suggestion.
- Label everything **computed / synthetic**; nothing sponsor-approved.

## 2. CAPACITY & OVER-ALLOCATION "SIREN" (sponsor: exec — high delight)
```
resource_utilization(r) = Σ effort_fraction of r's ACTIVE assignments (across ALL projects, in window)
                          / r.base_capacity_fraction
  → OVER-ALLOCATED when > 1.0   (raise the siren)
team_utilization(t)     = Σ assigned effort / Σ member base_capacity   // 0..1+; >1 = over-committed
```
- Computed per resource and per team; over-committed = a distinct warning state (own semantic color, not the accent).
- Single-project baseline rarely trips it; the siren becomes meaningful under multi-project (§3) —
  e.g. a 3-person team already on 3 projects taking a 4th.
- Composer must show, per team card, current utilization + whether capacity is free before spin-up.

## 3. MULTI-PROJECT — shared team/resource pool (sponsor: PM "happens all the time")
Ripple is NOT one launch. Proposed top-level:
```
projects: [
  { id:"PRJ-A", name:"Family F → Channel W launch", state:"ACTIVE",
    launch_id:"LI-0001", team_ids:[TM-01..TM-10], is_baseline:true },   // = today's 40-commitment graph
  // Project B..N: created via the Composer, drawing on the SAME resources[] pool
]
assignments[].project_id      // stamp every assignment with its project
resources[]                   // ONE shared pool; utilization (§2) sums across projects
```
- Baseline = PRJ-A unchanged. `connectTeams()` composer → drafts **PRJ-B** (clearly DRAFT), asks TMs for a resource plan, and the siren fires if the draft pushes any shared resource >100%.
- Keep the **10 teams** (do not re-team — the graph binds to them); projects are new instances over the same pool.

## 4. RBAC as EDIT-RIGHTS (sponsor: sharpened) — rolls up TM → PM → Leadership
| Object | Team Manager (P2) | Program Manager (P1) | Leadership (P3) |
|---|---|---|---|
| Team capacity / headcount / resource plan / assignments | **OWNS (edit)** | view (cannot change a team's headcount) | view |
| Weekly facts / progress updates / deadlines-contribute | **OWNS (edit)** | view | view |
| Deadlines / dates | contribute | **CAN change** | view |
| Aggregate resource plan + aggregate (derived) budget | view own team | **OWNS (edit)** | view |
| Budget + execution sign-off / approvals | — | propose | **OWNS (approve)** |
- Enforce as edit-rights, not just visibility. Hard-stop (CN-0002) visibility rule unchanged: P1+P3 only.

## 5. What I can build next (say the word)
- A reference compute module `ripple.scope-v2.js` (window.RippleScope): `programBudget()`,
  `teamCost(id)`, `whatIfBudget()`, `utilization(resourceId|teamId)`, `overAllocated()` — computed
  from RIPPLE_DATA + the rate table, mirroring RippleLogic's pure-function style, for Atlas to bind to.
- Juno owns canonicalization; I'll align shapes to whatever you fold into RIPPLE_DATA so we keep one engine.
