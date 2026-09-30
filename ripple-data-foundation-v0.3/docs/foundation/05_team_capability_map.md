# 05_TEAM_CAPABILITY_MAP — Ripple Data Foundation, Stage 2

**Document:** `05_team_capability_map.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Approval state:** TEAM DRAFT for Gate 2 review. **Not sponsor-approved.** All teams are **synthetic**; none is a Grainger team, and names are deliberately generic.
**Depends on:** `04_product_launch_scope_and_lifecycle.md` v0.1 (phases L0–L9, gates G0–G6); `02_…`/`03_…` v0.1 (personas P1–P3; LSO and GA roles).

---

## 1. Topology decision

### 1.1 Candidate capabilities considered (Phase Brief Stage 2 list) and disposition

| Candidate capability | Disposition | Reason |
|---|---|---|
| Product / Category Management | **Team T1** | Owns launch scope and readiness requirements; home of the LSO role. Without it the scope has no owner |
| Product Data / PIM | **Team T2** | Distinct system, distinct owner, multi-consumer output (X-09/X-11) |
| Content & Digital Assets | **Team T3** | Distinct approval workflow and standard (X-16); runs parallel to T2 |
| Pricing & Commercial Rules | **Team T4** | Named by the engineering-manager sponsor (Pt2 14:29); distinct system of record (X-11 ERP side) |
| Inventory & Availability | **Team T5** | "Shipping teams", "warehousing downstream" (Pt2 14:29, 38:07); distinct readiness evidence (stock position) |
| Search & Merchandising | **Team T6** | Distinct configuration work with hard dependency on T2/T3 (X-18/X-19) |
| E-commerce Experience | **Team T7 (merged)** | The engineering-manager sponsor's experience + services + monolith-integration teams collapsed into one engineering-shaped team. See §2.3 seam |
| Commerce Platform / Integration | **Merged into T7** | Splitting is justified only under the delivery-shaped weighting (Q12) |
| Quality / Release Management | **Team T8** | The testing-visibility pain (Pt2 39:53) requires a team that *converges* per-team test commitments |
| Reliability / Operations / Observability | **Team T9** | The engineering-manager sponsor's own domain (CDN/performance/reliability); Agree/veto at G4; owns post-launch watch |
| Security / Compliance | **Team T10** | Gate veto (the engineering-manager sponsor 39:45; the cybersecurity sponsor's role); different decision from T9, so not merged |
| Data & Analytics | **Role, not team** — split across T1 (measurement definition) and T7 (tagging implementation) | The engineering-manager sponsor listed "a data team" (37:07) but its launch-specific work is small; a tenth+ team with one commitment would trip the team-padding tripwire |

### 1.2 Recommended topology: **ten teams** (T1–T10), with a documented eight-team fallback

Ten is the top of the sponsor range (Pt2 14:29: "8 to 10"). It is chosen over eight because each of the ten owns at least two commitments and has at least one downstream consumer (§4), which is the padding test. The **eight-team fallback** (§2.2) is pre-defined so the count can be reduced without redesign.

### 1.3 Distinction from the personas
Each team has exactly one **Team Manager (P2)** user in the fixture. T1's manager also holds the **LSO** project role. Managers of T2, T3, T4, T5, T6, T8, T9, T10 hold the **Gate Approver** role for their domain gate. P1 and P3 belong to no team.

---

## 2. Team-capability map

> **v0.3 (PKG-0003, 28 Sep 2026):** the data now has **fourteen teams**. The ten-team map below is kept as the Stage 2 record; §9 is the current topology and supersedes §2.1 and the T6, T7, T8 and T10 profiles in §3. The eight-team fallback (§2.2) is withdrawn by that decision; the switchable seam (§2.3) was taken, and went further than T7 alone.

### 2.1 Summary

| ID | Team (synthetic name) | Capability | Shape | Primary phases | Gate role |
|---|---|---|---|---|---|
| T1 | Product & Category Management | Defines the family, readiness requirements, launch measurement | Business | L0, L1, L8, L9 | LSO decides G0 |
| T2 | Product Data (Master Data / PIM) | Item/family setup, attribute completeness, classification | Data | L2 | GA G2a |
| T3 | Content & Digital Assets | Copy, images, documents to channel standard | Content | L3 | GA G2b |
| T4 | Pricing & Commercial Rules | Price setup and rules readiness | Commercial/system | L4 | GA G2c (co) |
| T5 | Inventory & Availability | Stock positioning, availability config, fulfilment eligibility | Supply/system | L4, L7 | GA G2c (co) |
| T6 | Search & Merchandising | Taxonomy placement, facets, synonyms, index, merch rules | Digital | L5 | GA G3a |
| T7 | Commerce Experience & Platform Engineering | Storefront experience, supporting services, downstream integration, tagging | Engineering | L6, L8 | GA G3b |
| T8 | Quality & Release Management | Integrated QA, test exit, release plan, cutover sequencing | Engineering | L1 (planning), L7, L8 | Decides G4 test exit |
| T9 | Reliability & Operations | Performance/resilience validation, capacity, monitoring, runbooks | Engineering (cross-cutting) | L6–L9 | Agree/veto G4 |
| T10 | Security & Compliance | Security review of changes; compliance check on readiness requirements | Governance (cross-cutting) | L1–L8 | Agree/veto G4 |

### 2.2 Eight-team fallback (if sponsors say ten is too many or the family is small)
- Merge **T4 + T5 → "Commercial & Availability"** (one manager, one G2c signature).
- Merge **T9 into T7** as a reliability role (T7 manager signs operational readiness; T10 keeps the independent veto).
Everything else unchanged. Reversal: if sponsors say 8–10 was a floor, do not merge.

### 2.3 The switchable seam (Q12)
If sponsors weight the launch **delivery-shaped** (the engineering-manager sponsor's reading): split T7 into **T7a Experience** and **T7b Platform & Integration Services**, and merge T4 + T5 to stay at ten. The interface-contract handoff then becomes T7a↔T7b↔T9 and gains commitments. If sponsors weight it **readiness-shaped** (Gate 0 reading): keep T7 merged as above. The lifecycle and all other teams are unchanged either way — this is why Stage 2 could proceed without the Q12 answer.

---

## 3. Team profiles

Each profile: capability & purpose · phases · commitments it may own · inputs required · outputs/handoffs · likely consumers · readiness evidence · assumptions & uncertainty. Commitment IDs (C-xx) are catalogued in §4. Everything here is TEAM PROPOSAL unless a sponsor locator is given.

### T1 — Product & Category Management
- **Capability/purpose:** owns *what* is launched: the family definition, the readiness requirements per domain, the target customer outcome, launch measurement definition. Home of the LSO role.
- **Phases:** L0 (owner), L1, L8 (go/no-go input), L9 (measurement baseline).
- **May own:** C-01 launch scope approved; C-02 readiness-requirement set issued; C-03 launch measurement definition; C-28 post-launch review input.
- **Inputs required:** business request; channel attribute standard (from T2); commercial guardrails (from T4/T5); target date and hard stop (from P1/P3).
- **Outputs/handoffs:** launch scope record; readiness-requirement list with responsible teams; measurement spec.
- **Consumers:** every team (scope); T7 (measurement spec); P1.
- **Readiness evidence:** G0 approval record; requirement list complete (every domain has a responsible team).
- **Assumptions/uncertainty:** that a product/category function at a distributor owns launch scope (external research consistent; sponsors silent — Q6 from Stage 1 still open). That analytics definition sits here rather than in a separate team (A2.1 below).

### T2 — Product Data (Master Data / PIM)
- **Capability/purpose:** the family exists as complete, classified, channel-valid master data.
- **Phases:** L2 (owner); L1 (commit).
- **May own:** C-04 family/item setup complete; C-05 required-attribute completeness for channel; C-06 taxonomy classification approved.
- **Inputs required:** family definition (T1); channel attribute standard (own, per X-09/X-16); source data — *represented only as "available / not available"*, never modeled.
- **Outputs/handoffs:** classified attribute set (readiness state) → T6, T7, T3.
- **Consumers:** T6, T7, T3 — the fixture's primary **multi-consumer commitment**.
- **Readiness evidence:** completeness = 100 % of required attributes; classification approved; validation record.
- **Assumptions/uncertainty:** that descriptive data is largely supplier-sourced (X-10) — but suppliers are *outside* the modeled network (Pt2 14:29), so source-data availability is a **constraint/assumption**, not a dependency on a team. This is the model's cleanest example of an external constraint and should be kept.

### T3 — Content & Digital Assets
- **Capability/purpose:** channel-ready copy, images, documents for every family member.
- **Phases:** L3 (owner); L1.
- **May own:** C-07 content package complete to channel standard; C-08 content approvals recorded.
- **Inputs required:** family list (T1); spec data (T2); content standard (own).
- **Outputs/handoffs:** content package readiness → T6 (indexable text), T7 (rendering).
- **Consumers:** T6, T7.
- **Readiness evidence:** completeness against standard; approval workflow closed (X-16).
- **Assumptions/uncertainty:** that content can start before G2a and finish after (parallelism claim); whether legal/compliance review of content is T10's or T3's — Q4 below.

### T4 — Pricing & Commercial Rules
- **Capability/purpose:** the family can be priced on the channel.
- **Phases:** L4 (co-owner); L1.
- **May own:** C-09 price setup complete; C-10 pricing rules/eligibility configured; C-11 price service readiness confirmed to T7.
- **Inputs required:** family list; commercial guardrails (T1).
- **Outputs/handoffs:** price readiness state → T7; co-signature on G2c.
- **Consumers:** T7; T8 (test scope).
- **Readiness evidence:** 100 % of family priced in the source system; rules approved.
- **Assumptions/uncertainty:** pricing is a distinct team from inventory (the engineering-manager sponsor named "pricing teams" separately, Pt2 14:29 — CONFIRMED the word; that it is a *launch* participant is INFERENCE).

### T5 — Inventory & Availability
- **Capability/purpose:** the family can be shown as available and fulfilled.
- **Phases:** L4 (co-owner); L7 (go-live stock position); L1.
- **May own:** C-12 availability configuration complete; C-13 fulfilment eligibility confirmed; C-14 go-live stock position documented.
- **Inputs required:** family list; launch date; (external) inbound supply — an assumption, not a team.
- **Outputs/handoffs:** availability readiness → T7; go-live stock position → T9 (capacity/messaging assumptions).
- **Consumers:** T7, T9, T8.
- **Readiness evidence:** availability configured; documented go-live position; fulfilment path tested (via T8).
- **Assumptions/uncertainty:** that stock position is a *readiness state* Ripple can hold without any quantity — yes by Gate 0 §4 ("no stock quantities"); the state is "documented / not documented". Relationship to "warehousing downstream" (Pt2 38:07) is through T7's integration, not a direct T5→T7 system link — INFERENCE.

### T6 — Search & Merchandising
- **Capability/purpose:** customers can find the family.
- **Phases:** L5 (owner); L1.
- **May own:** C-15 taxonomy/navigation placement approved; C-16 facets/synonyms configured; C-17 family indexed in pre-prod; C-18 launch merchandising rules approved.
- **Inputs required:** classified attribute set (T2); content package (T3) — hard dependencies (X-18/X-19).
- **Outputs/handoffs:** search configuration → T8 (test scope); placement → T7.
- **Consumers:** T8, T7.
- **Readiness evidence:** indexed in pre-prod; facets resolve; rules approved.
- **Assumptions/uncertainty:** that search config is a separate team rather than a T7 role — kept separate because its dependency shape (needs T2 *and* T3) differs from T7's.

### T7 — Commerce Experience & Platform Engineering
- **Capability/purpose:** any storefront, service or downstream-integration change the family needs; launch analytics tagging; cutover execution.
- **Phases:** L6 (owner); L8 (executes); L1.
- **May own:** C-19 experience change dev-complete; C-20 supporting-service changes dev-complete; C-21 downstream integration change dev-complete; C-22 interface contracts agreed with consumers; C-23 measurement tagging implemented; C-26 cutover executed.
- **Inputs required:** attribute set (T2); content (T3); price/availability service readiness (T4/T5); placement (T6); measurement spec (T1).
- **Outputs/handoffs:** release candidate + contracts → T8; change record → T10; contract changes → T9.
- **Consumers:** T8, T9, T10.
- **Readiness evidence:** dev-complete with tests; contracts signed; tagging verified.
- **Assumptions/uncertainty:** **the largest uncertainty in the topology.** the engineering-manager sponsor's ten teams live here. Whether one merged team is credible depends on Q12. Interface contracts are provenance-flagged as team-originated (Gate 0).

### T8 — Quality & Release Management
- **Capability/purpose:** integrated QA and release coordination; converges per-team testing so "whose testing is late" is visible.
- **Phases:** L1 (test-scope planning), L7 (owner), L8 (release plan/sequence).
- **May own:** C-24 integrated test plan issued; C-25 test exit achieved (per-team sub-commitments roll up here); C-27 release plan and cutover sequence approved.
- **Inputs required:** release candidate (T7); search config (T6); commercial readiness (T4/T5); per-team test commitments (every team).
- **Outputs/handoffs:** release readiness → P1 go/no-go.
- **Consumers:** P1; all teams (release sequence).
- **Readiness evidence:** exit criteria met per team; QA window ≥ build window (Pt2 18:04 — CONFIRMED rule).
- **Assumptions/uncertainty:** that per-team testing is modeled as **consumer-side sub-commitments** feeding one T8 commitment (the structural answer to Pt2 39:53). This shape must be tested at Stage 3.

### T9 — Reliability & Operations
- **Capability/purpose:** the launch holds under load; monitoring and runbooks exist; post-launch watch.
- **Phases:** L6 (contracts), L7 (validation), L8, L9 (owner).
- **May own:** C-29 performance/resilience validation passed; C-30 operational readiness complete (monitoring, runbook, capacity); C-31 post-launch stability window met.
- **Inputs required:** contract changes (T7); go-live stock/traffic assumptions (T5/T1).
- **Outputs/handoffs:** Agree/veto at G4; stability sign-off at G6.
- **Consumers:** T8, P1.
- **Readiness evidence:** validation results; readiness checklist; stability window.
- **Assumptions/uncertainty:** that reliability is a launch participant for a *family* launch (clearly true for a feature launch per the engineering-manager sponsor 37:07; plausible but unconfirmed for a family launch) — the eight-team fallback merges it.

### T10 — Security & Compliance
- **Capability/purpose:** security review of platform change; compliance check on readiness requirements (e.g., regulated-content flags); independent veto.
- **Phases:** L1 (requirement check), L6–L7 (review), L8.
- **May own:** C-32 security review of launch changes closed; C-33 compliance check of readiness requirements complete.
- **Inputs required:** change record (T7); readiness-requirement list (T1); content package for regulated content (T3) — Q4.
- **Outputs/handoffs:** review outcome → T8; veto right at G4.
- **Consumers:** T8, P1.
- **Readiness evidence:** review closed with no open blocker.
- **Assumptions/uncertainty:** that security holds a veto rather than an advisory role (A2.4 from Stage 1). That compliance (product regulatory content) belongs here rather than in T1 — Q4.

---

## 4. Team-to-phase matrix

**O** owns the phase gate · **C** owns commitments in the phase · **I** provides input/evidence · **A** Agree/veto at the gate · — none.

| Team | L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7 | L8 | L9 |
|---|---|---|---|---|---|---|---|---|---|---|
| T1 Product & Category | O | C | I | I | I | — | I | — | I | C |
| T2 Product Data | I | C | O | I | — | I | I | I | — | — |
| T3 Content & Assets | I | C | I | O | — | I | I | I | — | — |
| T4 Pricing | I | C | — | — | O (co) | — | I | I | — | — |
| T5 Inventory & Availability | I | C | — | — | O (co) | — | I | C | I | I |
| T6 Search & Merchandising | — | C | I | I | — | O | I | I | — | — |
| T7 Experience & Platform | I | C | I | I | I | I | O | C | C | I |
| T8 Quality & Release | — | C | — | — | — | — | I | O | C | — |
| T9 Reliability & Ops | — | C | — | — | — | — | C | A | I | O |
| T10 Security & Compliance | — | C | — | I | — | — | C | A | I | — |
| P1 (persona, not team) | C | O | — | — | — | — | — | — | O | O |

Padding check: every team has ≥1 **O** or **C** beyond L1, and every team appears as **I** to at least one other team's phase.

---

## 5. Candidate program-level commitments (planning inventory, not synthetic data)

33 candidates — inside the Stage 5 planning range of 25–40. Each passes the Phase Brief §7.3 test (one owner, outcome, consumer, acceptance condition, window, state, dependencies, significance). Windows and states are **not** assigned here.

| ID | Commitment (outcome) | Owner | Consumers | Phase | Feeds gate | Notes |
|---|---|---|---|---|---|---|
| C-01 | Launch scope approved | T1 | all | L0 | G0 | LSO decides |
| C-02 | Readiness-requirement set issued (one per domain, responsible team named) | T1 | all | L0 | G0 | |
| C-03 | Launch measurement definition issued | T1 | T7 | L1 | G3b | analytics role |
| C-04 | Family/item setup complete | T2 | T6, T7, T3 | L2 | G2a | |
| C-05 | Required-attribute completeness for channel | T2 | T6, T7, T3 | L2 | G2a | **multi-consumer** |
| C-06 | Taxonomy classification approved | T2 | T6 | L2 | G2a | |
| C-07 | Content package complete to standard | T3 | T6, T7 | L3 | G2b | multi-consumer |
| C-08 | Content approvals recorded | T3 | T6, T7, T10? | L3 | G2b | Q4 |
| C-09 | Price setup complete | T4 | T7 | L4 | G2c | |
| C-10 | Pricing rules/eligibility configured | T4 | T7, T8 | L4 | G2c | |
| C-11 | Price service readiness confirmed | T4 | T7 | L4 | G2c | interface |
| C-12 | Availability configuration complete | T5 | T7 | L4 | G2c | |
| C-13 | Fulfilment eligibility confirmed | T5 | T7, T8 | L4 | G2c | |
| C-14 | Go-live stock position documented | T5 | T9, P1 | L7 | G4 | external-supply assumption |
| C-15 | Taxonomy/navigation placement approved | T6 | T7 | L5 | G3a | dep C-06 |
| C-16 | Facets and synonyms configured | T6 | T8 | L5 | G3a | dep C-05 (X-19) |
| C-17 | Family indexed in pre-prod | T6 | T8, T7 | L5 | G3a | dep C-05, C-07 (X-18) |
| C-18 | Launch merchandising rules approved | T6 | T8 | L5 | G3a | |
| C-19 | Experience change dev-complete | T7 | T8 | L6 | G3b | dep C-05, C-07, C-15 |
| C-20 | Supporting-service changes dev-complete | T7 | T8, T9 | L6 | G3b | dep C-11, C-12 |
| C-21 | Downstream integration change dev-complete | T7 | T8, T9 | L6 | G3b | "monolith → warehousing" (Pt2 38:07) |
| C-22 | Interface contracts agreed with consumers | T7 | T9, T8 | L6 | G3b | The engineering-manager sponsor 38:27 |
| C-23 | Measurement tagging implemented | T7 | T1, T8 | L6 | G3b | dep C-03 |
| C-24 | Integrated test plan issued | T8 | all | L1 | G1 | |
| C-25 | Test exit achieved (per-team sub-commitments roll up) | T8 | P1 | L7 | G4 | **QA ≥ build rule**; converges testing |
| C-26 | Cutover executed | T7 | T9, T1, P1 | L8 | M-Live | |
| C-27 | Release plan and cutover sequence approved | T8 | all | L7–L8 | G4/G5 | |
| C-28 | Post-launch review input | T1 | P1, P3 | L9 | G6 | |
| C-29 | Performance/resilience validation passed | T9 | T8 | L7 | G4 | dep C-20, C-21, C-14 |
| C-30 | Operational readiness complete (monitoring, runbook, capacity) | T9 | T8, P1 | L7 | G4 | |
| C-31 | Post-launch stability window met | T9 | P1 | L9 | G6 | |
| C-32 | Security review of launch changes closed | T10 | T8 | L7 | G4 | veto |
| C-33 | Compliance check of readiness requirements complete | T10 | T1, T8 | L1/L7 | G1/G4 | Q4 |

**Topology properties this inventory produces** (for Stage 5): parallel paths (C-04–C-06 ∥ C-07–C-08 ∥ C-09–C-13); converging paths (C-25 ← C-16..C-23, C-29, C-30, C-32); ≥2 multi-consumer commitments (C-05, C-07); a shared handoff (C-22); one external-constraint fixture (C-14); one hard-stop-sensitive chain (C-19/20/21 → C-25 → C-27 → C-26).

---

## 6. Candidate cross-team handoffs (interface points)

| Handoff | From → To | Artifact/state passed | Failure mode it represents | Sponsor evidence |
|---|---|---|---|---|
| H-1 Scope section | P1/T1 → each team | scope, planned window, expected LOE | Team learns relevance late (the engineer sponsor, Pt2 44:16) | CONFIRMED practice, Pt2 3:59 |
| H-2 Attribute set | T2 → T6, T7, T3 | classified attribute readiness | Search/experience built against incomplete data | X-18/X-19 (external) |
| H-3 Content package | T3 → T6, T7 | content readiness | Pages/indices without content | X-16 (vendor) |
| H-4 Commercial service readiness | T4/T5 → T7 | price/availability service state | Experience calls a service that is not ready | INFERENCE from Pt2 14:29 |
| H-5 Interface contract | T7 (sub-capabilities) ↔ T9 | agreed, versioned contract | One API change cascades across teams | **CONFIRMED pain**, Pt2 38:27–38:48 |
| H-6 Release candidate | T7 → T8 | build + tests | Testing starts late; QA squeezed | Pt2 18:04 |
| H-7 Per-team test status | every team → T8 | test sub-commitment state | "Whose testing is late" invisible | **CONFIRMED pain**, Pt2 39:53 |
| H-8 Security review | T7 → T10 → T8 | change record → outcome | Security found late | The engineering-manager sponsor 39:45 |
| H-9 Go-live stock position | T5 → T9 | documented position | Capacity/messaging assumptions wrong | INFERENCE |
| H-10 Release readiness | T8 → P1 | readiness state per domain | Go decision on curated status | Pt2 32:56 principle |

---

## 7. Sponsor questions (Stage 2)

Route via Client Manager; align to RAID dependency 3 (25 Sep). Q12 from Stage 1 remains the gating question.

| # | Question | What it decides |
|---|---|---|
| S2-Q1 | When a *product family* (not a feature) goes onto grainger.com, which of these domains are real, separately-owned work: product data, content/assets, pricing, availability, search/merchandising, experience/platform change, QA/release, reliability/ops, security/compliance? Which are typically a role inside another team? | Ten vs eight teams; §2.2 |
| S2-Q2 | Is one merged "experience & platform engineering" team a credible stand-in for the 6–10 service teams you described, or would you rather the fixture show two or three engineering-shaped teams and fewer readiness-shaped ones? | §2.3 seam (= Stage 1 Q12) |
| S2-Q3 | Do product data (attribute completeness), content and pricing each have their own sign-off before anything is built, or is there one combined "ready to build" gate? | G2a/b/c vs single G2 |
| S2-Q4 | Where does regulatory/compliance review of product content sit — with the content team, product management, or security/compliance? | C-08/C-33 ownership |
| S2-Q5 | Is there a formal release-readiness gate with named approvers, and who can veto (security? reliability? both)? | G4 approvers |
| S2-Q6 | After go-live, is there a defined stabilisation window that a team is accountable for, or is it just "run"? | L9 kept or dropped |
| S2-Q7 | Which of these handoffs, in your experience, actually goes wrong on a launch: attribute set → search/experience; content → experience; price/availability service → experience; interface contracts between services; per-team testing → integrated QA? (Rank, don't describe internals.) | Which edge conditions Stage 5 must fixture |
| S2-Q8 | Is "QA window not shorter than the build it validates" a rule you'd expect the fixture to enforce, or a rule of thumb? | Validation rule strength |
| S2-Q9 | Can supplier/source-data availability for a new family be represented purely as an assumption with a date, given vendors are out of scope? | C-14 and T2 source-data constraint |
| S2-Q10 | Does anything here read as "Grainger's process"? If so, tell us so we can relabel or remove it. | Boundary §6.3 of `04_…` |

---

## 8. Gate 2 checklist

Gate 2 (Phase Brief): *the lifecycle must be detailed enough to support commitments and dependencies, but not so detailed that it becomes task tracking or a product-catalog implementation.*

| # | Check | Status |
|---|---|---|
| G2.1 | Every phase L0–L9 has entry, work, gate, acceptance evidence and handoffs (`04_…` §3) | ☐ Team |
| G2.2 | Sequential, parallel and cross-cutting work are distinguished with a reason (`04_…` §2) | ☐ |
| G2.3 | Every team owns ≥2 candidate commitments and has ≥1 consumer (padding tripwire) (§4, §5) | ☐ Confirmed by author |
| G2.4 | Every candidate commitment passes the §7.3 commitment test and sits above task level (§5) | ☐ |
| G2.5 | No product attributes, SKUs, prices, quantities, assets or taxonomy trees appear as modeled objects (`04_…` §6.2) | ☐ Confirmed by author |
| G2.6 | The lifecycle is labelled a synthetic reference and never Grainger's process (`04_…` §6.3) | ☐ |
| G2.7 | The delivery-shaped vs readiness-shaped tension is carried as a switchable seam, not decided (§2.3) | ☐ |
| G2.8 | Eight-team fallback is defined so team count can change without redesign (§2.2) | ☐ |
| G2.9 | Sponsor pain points map to specific handoffs (H-5 contracts, H-7 testing, H-8 security) (§6) | ☐ |
| G2.10 | Multi-consumer commitments, converging paths and one external-constraint fixture are identified for Stage 5 (§5) | ☐ |
| G2.11 | External research is registered with quality notes; vendor sources marked indicative (`04_…` §0.3) | ☐ |
| G2.12 | No entity model, schema, synthetic rows, what-if logic or code produced | ☐ Confirmed by author |
| G2.13 | Gate 1 outcome recorded in `00_phase_scope_and_decisions.md` **before** Gate 2 is recorded (G1.13 still open) | ☐ Workstream owner |
| G2.14 | Gate 2 outcome, chosen team count (10 vs 8) and Q12 status recorded in `00_phase_scope_and_decisions.md` | ☐ After review |

**Stop.** Stage 3 (glossary and conceptual model) starts only after G2.1–G2.14 are checked or waived. Two items materially affect Stage 3 and should not be waived: G2.7 (the seam determines whether Interface Contract is an entity or a dependency attribute) and G2.10 (the per-team test sub-commitment shape under C-25 determines whether Commitment needs a parent/child relationship).

---

## 9. Fourteen-team topology (v0.3, PKG-0003)

**Status:** TEAM DECISION (workstream owner, 28 Sep 2026): the backend golden rule D05 (`docs/backend-w4-w5/decisions.md` in the repository), amended so that the data source itself has fourteen teams, modeled the way the ten were. **Not sponsor-approved.** Transform: `scripts/upgrade_pkg0002_to_pkg0003.py` (AM-26 to AM-30); ID mapping: `data/mappings/legacy_team_map.csv`; row-level report: `data/mappings/pkg0003_upgrade_report.json`.

### 9.1 Why fourteen

The application has shown fourteen functional teams since 17 Sep 2026, splitting four of the ten data teams by alternating member and assigning their commitments by ID. That split lived only in frontend code, so the data, the application and any backend disagreed about what a team is. D05 keeps the fourteen visible teams and makes them the data's own. §2.3 had already named the split this points to (T7 into experience and platform); the delivery-shaped reading the engineering-manager sponsor gave (Pt2 38:27) and the 18 Sep sponsor model of a project staffed team by team, each team manager staffing people (W4, 23:16, SPONSOR-A), both favour narrower teams with named managers.

### 9.2 What changed and what did not

- **Split:** T6 Search & Merchandising → **T6 Search** + **T11 Merchandising**; T7 Commerce Experience & Platform Engineering → **T7 Commerce Experience** + **T12 Platform Engineering**; T8 Quality & Release Management → **T8 Quality Assurance** + **T13 Release Management**; T10 Security & Compliance → **T10 Security** + **T14 Compliance**. The original team keeps its ID for its first half; the second half is a new team.
- **One manager, two teams:** each split pair keeps the v0.2 manager, now holding one TEAM_MANAGER role per team (USR-016, USR-017, USR-018, USR-020). No new managers were invented.
- **Membership and ownership:** exactly as the application has shown them since 17 Sep, now written as explicit tables in the transform instead of an array-position rule. Nine resources and nine commitments moved to the new teams.
- **Staffing across siblings (ASM-0036):** 15 of 68 assignments now reach a commitment of the sibling team under the same manager; a person's project allocation stays with their own team's plan. Assignment to an unrelated team is still a loan and still fails validation.
- **Requirement responsibility:** platform readiness (RQ-0007) moves to T12; every other requirement keeps its team.
- **Consumers (ASM-0038):** a consumer link on a split team names the half that owns the dependent successor work; outputs every team consumes (C-01, C-02, C-24, C-27) reach every other team; eight remaining links follow the output's use (AM-26 table in the transform). 5 links were re-pointed and 17 added, each added link carrying a copy of its source link's acknowledgement history under the consuming team's own manager role.
- **Handoffs (AM-27):** the Platform → Experience release-candidate handoffs HO-0020 and HO-0021, removed in PKG-0002 as same-team, are cross-team again and restored.
- **Corrected (AM-31):** the three T9 windows end on Thursdays (C-29 and C-30 on 15 Apr, C-31 on 6 May), because T9 works Sunday to Thursday; their six assignments end with them.
- **Cutover sequence (AM-32, AM-34):** C-27 → C-26 → C-31/C-28 are three dependencies, and each test exit C-25.1–C-25.5 → C-26 is one more (ASM-0040), so a slip upstream of the cutover, or a late test exit, reaches the launch forecast.
- **Unchanged:** every other commitment, dependency, date, window, state, progress update, approval, criterion and assignment row; resource attributes, skills and availability; the capacity unit in T3; T9's SUN_THU calendar; the four hands-on team managers (the Product Data, Pricing, Search and Security managers are each one of their team's engineers).

### 9.3 Summary

| ID | Label | Team | Capability | Manager (user) | Members | Owns | Readiness responsibility | Consumer links |
|---|---|---|---|---|---|---|---|---|
| TM-01 | T1 | Product & Category Management | Defines the family, readiness requirements and launch measurement | USR-011 | 3: Lead, Senior, Mid ½ | C-01, C-02, C-03, C-28 | analytics | 6 |
| TM-02 | T2 | Product Data (Master Data) | Family/item setup, channel attribute completeness, classification | USR-012 | 5: Senior, Senior, Mid, Mid, Junior | C-04, C-05, C-06 | product data | 4 |
| TM-03 | T3 | Content & Digital Assets | Copy, images, documents to channel standard | USR-021 | 5: Senior, Mid, Mid, Junior, unit | C-07, C-08, C-25.1 | content | 6 |
| TM-04 | T4 | Pricing & Commercial Rules | Price setup and rule readiness | USR-014 | 3: Lead, Mid, Junior ½ | C-09, C-10, C-11, C-25.2 | pricing | 4 |
| TM-05 | T5 | Inventory & Availability | Availability configuration, fulfilment eligibility, go-live stock position | USR-015 | 3: Lead, Mid, Mid | C-12, C-13, C-14, C-25.3 | availability | 4 |
| TM-06 | T6 | Search | Facets, synonyms and index inclusion for the family; search test exit | USR-016 (also TM-11) | 2: Senior, Mid | C-16, C-17, C-25.4 | search | 9 |
| TM-07 | T7 | Commerce Experience | Storefront experience change, launch measurement tagging, experience and platform test exit | USR-017 (also TM-12) | 4: Lead, Senior, Mid, Junior | C-19, C-23, C-25.5, C-34 | experience | 11 |
| TM-08 | T8 | Quality Assurance | Integrated test plan and integrated test exit | USR-018 (also TM-13) | 3: Lead, Mid, Junior ½ | C-24, C-25 | qa | 24 |
| TM-09 | T9 | Reliability & Operations | Performance/resilience validation, capacity, monitoring, runbooks, stability watch | USR-019 | 4: Lead, Senior, Mid, Junior | C-29, C-30, C-31 | reliability | 9 |
| TM-10 | T10 | Security | Security review of launch changes | USR-020 (also TM-14) | 2: Senior, Mid ½ | C-32 | security | 4 |
| TM-11 | T11 | Merchandising | Taxonomy and navigation placement; launch merchandising rules | USR-016 (also TM-06) | 2: Mid, Junior | C-15, C-18 | — | 5 |
| TM-12 | T12 | Platform Engineering | Supporting services, downstream integration, interface contracts and cutover execution | USR-017 (also TM-07) | 4: Senior, Senior, Mid, Junior | C-20, C-21, C-22, C-26 | platform | 9 |
| TM-13 | T13 | Release Management | Release plan and cutover sequence | USR-018 (also TM-08) | 2: Senior, Mid | C-27 | — | 3 |
| TM-14 | T14 | Compliance | Compliance check of readiness requirements and of regulated content | USR-020 (also TM-10) | 1: Senior | C-33a, C-33b | — | 4 |

Members show seniority (½ marks a part-time base capacity; *unit* is the contract capacity unit). Consumer links count the commitments each team consumes.

### 9.4 Profiles of the eight teams the split created or narrowed

Same shape as §3: capability & purpose · phases · owns · inputs · outputs/handoffs · consumers · readiness evidence · assumptions & uncertainty. Everything here is TEAM DECISION unless a sponsor locator is given.

#### T6 — Search (TM-06)
- **Capability/purpose:** the family is findable: facets, synonyms and index inclusion; the search test exit.
- **Phases:** L5 (owner), L7 (test exit).
- **Owns:** C-16 facets and synonyms configured; C-17 family indexed in pre-production; C-25.4 search test exit.
- **Inputs:** classified attribute set (T2, C-05 and C-06); content package (T3, C-07); launch merchandising rules into the search test exit (T11, C-18 → C-25.4).
- **Outputs/handoffs:** indexed, faceted family → T8 (test scope) and T7 (storefront search results).
- **Consumers:** T7, T8.
- **Readiness evidence:** indexed in pre-production; facets resolve; search test suite passed.
- **Assumptions/uncertainty:** that indexing and merchandising are separable team capabilities (they share one manager, USR-016, who is also one of the two search engineers).

#### T11 — Merchandising (TM-11)
- **Capability/purpose:** where the family sits and how it is promoted: taxonomy and navigation placement, launch merchandising rules.
- **Phases:** L5 (owner).
- **Owns:** C-15 taxonomy / navigation placement approved; C-18 launch merchandising rules approved.
- **Inputs:** taxonomy classification (T2, C-06).
- **Outputs/handoffs:** placement → T7 (C-15 → C-19, informational); merchandising rules → T6's search test exit (C-18 → C-25.4).
- **Consumers:** T7, T8.
- **Readiness evidence:** placement approved on its checklist; merchandising rules approved.
- **Assumptions/uncertainty:** a two-person team (mid, junior); C-15 is staffed partly by the senior search engineer, who is also the hands-on manager of both teams (sibling staffing, ASM-0036).

#### T7 — Commerce Experience (TM-07)
- **Capability/purpose:** the storefront renders the family; launch measurement tagging; the experience and platform test exit.
- **Phases:** L6 (owner), L7.
- **Owns:** C-19 experience change dev-complete; C-23 measurement tagging implemented; C-25.5 experience and platform test exit; C-34 legacy redirect (cancelled at G1).
- **Inputs:** measurement specification (T1, C-03); attribute set (T2); content package (T3, C-07, disputed at the snapshot); placement (T11); release candidates for services and integration (T12, C-20 and C-21 → C-25.5, with handoffs HO-0020 and HO-0021).
- **Outputs/handoffs:** release candidate → T8; change reviewed by T10 (C-19 → C-32, informational).
- **Consumers:** T1 (tagging), T8.
- **Readiness evidence:** dev-complete with tests; tagging verified; experience and platform test suites passed.
- **Assumptions/uncertainty:** C-19 carries the canonical PTO-and-substitution event (EC-04): the senior on leave and the junior covering are both Platform Engineering members staffed onto this Experience commitment by their shared manager.

#### T12 — Platform Engineering (TM-12)
- **Capability/purpose:** the services and integrations behind the storefront: supporting-service changes, downstream integration, interface contracts, and executing the cutover.
- **Phases:** L6 (owner), L8 (cutover).
- **Owns:** C-20 supporting-service changes dev-complete; C-21 downstream integration change dev-complete; C-22 interface contracts agreed with consumers; C-26 cutover executed.
- **Inputs:** price service readiness (T4, C-11); availability service readiness (T5, C-12).
- **Outputs/handoffs:** release candidates → T7's test exit (HO-0020, HO-0021); interface contracts → T9 (C-22 → C-29, the contract changed on 2 Mar and not re-agreed, EC-02); change record → T10 (C-21 → C-32).
- **Consumers:** T1, T8, T9.
- **Readiness evidence:** dev-complete with tests; every interface contract agreed by its receiver; cutover verified.
- **Assumptions/uncertainty:** the platform manager is also the cutover lead (the same person runs T7 and T12); the lead engineer of T7 staffs C-21, C-22 and C-26 across the sibling boundary.

#### T8 — Quality Assurance (TM-08)
- **Capability/purpose:** integrated QA: the test plan every team works to, and the converging test exit (Pt2 39:53, SPONSOR-B: whose testing is late must be visible).
- **Phases:** L1 (test plan), L7 (owner).
- **Owns:** C-24 integrated test plan issued; C-25 test exit achieved (parent of the five per-team test exits C-25.1 to C-25.5).
- **Inputs:** every team's test-exit sub-commitment; the test-ready states of search, experience and platform work.
- **Outputs/handoffs:** release readiness → the G4 decision; test plan → every team.
- **Consumers:** all thirteen other teams (C-24 is a broadcast).
- **Readiness evidence:** exit criteria met per team; QA window at least the longest build window (CN-0004).
- **Assumptions/uncertainty:** consumes most outputs in the launch (24 consumer links); its manager also runs T13 and signs G3A, G3B, G4 and G5.

#### T13 — Release Management (TM-13)
- **Capability/purpose:** the release plan and the cutover sequence every team acknowledges.
- **Phases:** L7 (owner), feeding G4 and G5.
- **Owns:** C-27 release plan and cutover sequence approved.
- **Inputs:** release readiness from T8; the cutover plan executed by T12.
- **Outputs/handoffs:** the approved sequence → every team (broadcast).
- **Consumers:** all thirteen other teams.
- **Readiness evidence:** release plan approved; cutover sequence acknowledged by every team.
- **Assumptions/uncertainty:** a two-person team whose senior also staffs C-24 and C-25 in QA (sibling staffing).

#### T10 — Security (TM-10)
- **Capability/purpose:** security review of the launch changes, with a veto at G4.
- **Phases:** L7 (owner).
- **Owns:** C-32 security review of launch changes closed.
- **Inputs:** change record from T12 (C-21 → C-32); experience change (T7, informational).
- **Outputs/handoffs:** review outcome → T8; approver on G3A, G3B, G4 and G5.
- **Consumers:** T8.
- **Readiness evidence:** review closed with no open blocking finding.
- **Assumptions/uncertainty:** the Security manager is a hands-on senior analyst (one of this team's two members) and also runs T14.

#### T14 — Compliance (TM-14)
- **Capability/purpose:** compliance check of the readiness requirements and of the regulated content in one member group.
- **Phases:** L1 (requirement check), L7 (regulated content).
- **Owns:** C-33a compliance check of readiness requirements complete; C-33b compliance review of regulated content complete.
- **Inputs:** readiness-requirement set (T1, C-02 → C-33a).
- **Outputs/handoffs:** compliance clearance → T1 and T8; the resolved compliance hold on the content package (IMP-0005 now names T14).
- **Consumers:** T1, T8.
- **Readiness evidence:** compliance clearance recorded for the flagged member group.
- **Assumptions/uncertainty:** a one-person team; both commitments are staffed by a part-time Security analyst under the shared manager (sibling staffing), which is the thinnest capacity in the launch.

### 9.5 Open for the sponsors

Whether these fourteen match how the sponsors' own teams divide (the ten were never confirmed either); whether sign-offs attach to each deploying deliverable or to the gate (asked in the 28 Sep follow-up); and whether a manager of two teams enters one resource plan or two (the data assumes two, one per team).
