# 04_PRODUCT_LAUNCH_SCOPE_AND_LIFECYCLE — Ripple Data Foundation, Stage 2

**Document:** `04_product_launch_scope_and_lifecycle.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Stage:** 2 — E-commerce product-launch reference lifecycle
**Approval state:** TEAM DRAFT for Gate 2 review. **Not sponsor-approved.** This is a **synthetic reference process**. Nothing in it describes Grainger's actual launch process, teams, systems or gates.
**Companion file:** `05_team_capability_map.md` (team topology, team profiles, team-to-phase matrix, commitments and handoffs, sponsor questions, Gate 2 checklist).

---

## 0. Preflight

### 0.1 Inherited decisions and their state

| Item | State found in the record on 9 Sep 2026 |
|---|---|
| Gate 0 — product-family launch onto an established channel, ~8–10 internal teams | TEAM DECISION recorded in `00_phase_scope_and_decisions.md` §2 |
| Gate 1 — personas P1/P2/P3; product manager = Launch Scope Owner (LSO) project role; Gate Approver (GA) role | `02_…` and `03_…` are in Project Knowledge **unchanged, still marked TEAM DRAFT**. No Gate 1 record has been written to `00_phase_scope_and_decisions.md` (checklist item G1.13 open). This stage proceeds on the workstream owner's instruction that the Stage 1 outputs are approved, and treats that as **TEAM DECISION by instruction, unrecorded** |
| Sponsor answers to Stage 1 questions Q1–Q12 | **None in the record.** In particular Q12 (delivery-shaped vs readiness-shaped launch) — the input Gate 1 said Stage 2 needs — is unanswered. The topology below is therefore built with a **switchable seam** (see `05_…` §2.3) rather than a bet |
| No sponsor communication of any kind | Still true (`03_INGESTION_AUDIT.md`) |

### 0.2 Sponsor evidence re-checked for this stage

| Evidence | Locator | Use in Stage 2 |
|---|---|---|
| The engineering-manager sponsor's product-page team walk: content team, header/footer, CDN, performance, reliability, resiliency, experience, 2–3 microservices, data team, monolith that "talks to the warehousing downstream" — "we're at 10 teams, and all I'm doing is changing something on one screen" | Pt2 37:07–38:07 | The delivery-shaped reading; the only sponsor list of teams. Collapsed into T7/T9 in the topology |
| The engineering-manager sponsor's earlier e-commerce example: "pricing teams, data warehousing teams, shipping teams, the teams that build the UI, the teams that build the services" | Pt2 14:29 | Supports pricing and inventory/shipping as distinct capabilities |
| Failure mode: ill-defined data contracts between services; one API change cascades across 6–7 teams to the CDN and reliability | Pt2 38:27–38:48 | Interface contract as a handoff artifact between engineering-shaped teams |
| Phases dev / QA / prod; QA window never shorter than dev; tenured engineers estimate from experience; teams that execute, test, "fact check", deliver, communicate; buffer in the middle | Pt2 18:04 (the engineer sponsor) | Phase structure and gate ordering; QA as a cross-team phase |
| Testing appears as one line but is per team; nobody sees whose testing is late | Pt2 39:53 (the engineer sponsor) | QA readiness must be a per-team commitment converging on one gate |
| Security "causes me problems" (the engineering-manager sponsor); testing is the cybersecurity sponsor's pain | Pt2 39:45–39:47 | Security is a gate with veto; testing visibility is the program manager's pain |
| Advertised target date vs internal hard stop | `transcript-grainger-2.docx` (the engineer sponsor) | Launch event carries both dates |
| External vendors and SIs excluded | Pt2 14:29 | No supplier/vendor phase |
| No hypercare/SIT expected **for the capstone POC** | Aug 28 minutes §5 | This is about the *engagement*, not the modeled launch; a short stabilisation phase in the reference lifecycle is not contradicted |

### 0.3 External research used (all accessed 9 Sep 2026; generic; never Grainger)

Carried from Gate 0: X-04 (stage-gate), X-05 (go-live readiness domain sets), X-06 (explicit go-live blockers, Adobe Commerce checklist), X-07 (launch coordination role with curated checklist, Google SRE), X-09/X-10 (GS1 layered attributes; manufacturer populates descriptive data), X-11 (PIM/ERP split, vendor-indicative).

Added this stage:

| # | Claim used | Source | Quality |
|---|---|---|---|
| X-15 | A "product readiness" checklist is completed before go-to-market with a sign-off row per responsible team (engineering, design, QA, operations, legal/compliance) | productschool.com | Practitioner guidance |
| X-16 | Enrichment target (required attributes) is defined **per channel**; content is validated against completeness thresholds and approved before publication | atropim.com | **Vendor — indicative only** |
| X-17 | B2B distributor content work includes taxonomy/category attribution and complex technical specs, not just copy and images | unilogcorp.com | Vendor |
| X-18 | Search facets, synonyms and merchandising rules are configured by admins **after** catalog data is shared and indexed; indexers must be running | experienceleague.adobe.com (Adobe Commerce Live Search) | Official product documentation |
| X-19 | Merchandising rules require product metadata mapped to facet-enabled fields **before** rules can be created | docs.coveo.com | Official product documentation |

**Dissent preserved:** X-08 (readiness should be continuous; checklists bloat) still stands against X-06/X-07/X-15. The reference lifecycle uses gates but keeps readiness *evidence* as continuously updated commitment state, which is closer to X-08 than to a one-time checklist.

**What the research does *not* support:** any specific ordering of pricing vs inventory readiness; any specific gate count; any claim that a B2B distributor's launch looks like the SMB "store launch" checklists that dominate search results (those were discarded as off-domain).

---

## 1. Scope restatement (from Gate 0, unchanged)

One internal, cross-functional initiative introduces **one new product family** to an **established** e-commerce channel. The family is represented only as a named launch scope plus a bounded set of **product-readiness requirements** (each with a responsible team, an acceptance condition and a state). No product attributes, SKUs, prices, stock, assets, taxonomy trees, supplier records or assortment decisions are modeled. Complexity comes from **readiness domains and approval hops**, not SKU count.

---

## 2. Lifecycle map

Nine phases; five are largely sequential, three run in parallel across the middle, and three disciplines are cross-cutting. Durations are deliberately absent — they are Stage 5 synthetic assumptions.

```mermaid
flowchart LR
    L0["L0 Launch initiation<br/>& scope"] --> L1["L1 Product & readiness<br/>definition"]
    L1 --> L2["L2 Product-data<br/>readiness"]
    L1 --> L3["L3 Content & asset<br/>readiness"]
    L1 --> L4["L4 Commercial &<br/>availability readiness"]
    L2 --> L5["L5 Discovery readiness<br/>(search, taxonomy placement,<br/>merchandising)"]
    L3 --> L5
    L2 --> L6["L6 Experience & platform<br/>change"]
    L4 --> L6
    L5 --> L7["L7 Integrated QA &<br/>release readiness"]
    L6 --> L7
    L7 --> L8[L8 Launch / cutover]
    L8 --> L9["L9 Stabilisation<br/>(short, optional)"]
    XC[Cross-cutting: Security & compliance · Reliability & operations · Program coordination]:::xc
    classDef xc fill:none,stroke-dasharray: 4 4
```

**Sequential vs parallel vs cross-cutting**

| Type | Phases | Rationale |
|---|---|---|
| Sequential | L0 → L1; L7 → L8 → L9 | Scope must exist before readiness work; release readiness precedes cutover (the engineer sponsor, Pt2 18:04) |
| Parallel after L1 | L2, L3, L4 | Product data, content and commercial setup have different owners and can proceed concurrently once the family and its readiness requirements are defined (X-16: per-channel enrichment target; X-11: PIM/ERP split) |
| Converging | L5 and L6 both need L2 (attributes) — L5 also needs L3 (content for indexing); L6 also needs L4 (price/availability services) | X-18/X-19: search configuration depends on indexed attributes and mapped metadata |
| Cross-cutting | Security & compliance; reliability & operations; program coordination | The engineering-manager sponsor 39:45 (security), 37:07 (CDN/reliability/resiliency); P1 persona |

**Delivery-shaped vs readiness-shaped.** Under the engineering-manager sponsor's reading the heavy phase is L6 and the risk is interface contracts between services. Under the Gate 0 reading the heavy phases are L2–L5 and the risk is incomplete readiness evidence. The lifecycle holds both; the *weighting* (how many commitments and teams sit in L6 vs L2–L5) is the Gate 2 open decision (Q12), settled only by the sponsors.

---

## 3. Phase and gate definitions

Each phase: purpose · entry · main work (commitment-level) · exit gate · acceptance evidence · main handoffs. "Evidence" means the artifact or state a gate approver would look at, not a document Ripple stores in full.

### L0 — Launch initiation and scope
- **Purpose:** decide *what* is being launched and *by when*.
- **Entry:** business request for a new family on the channel.
- **Work:** LSO defines the family as a launch scope; enumerates readiness requirements per domain; P1 sets phases, target date; leadership sets hard stop (recorded by P1).
- **Gate G0 — Scope approved.** Approver: LSO (Decide), P3 (Agree on dates).
- **Evidence:** approved launch scope record; readiness-requirement list with responsible teams; target date and hard stop both recorded with provenance.
- **Handoffs:** scope sections + planned windows to every team (P1 → each P2, per Pt2 3:59).

### L1 — Product and readiness definition
- **Purpose:** turn the scope into acceptance conditions each team can commit to.
- **Entry:** G0.
- **Work:** each team converts its readiness requirement(s) into commitments with acceptance conditions; dependencies declared and acknowledged; capacity statements given.
- **Gate G1 — Plan committed.** Approver: P1.
- **Evidence:** every readiness requirement has ≥1 owning commitment; every commitment has an accepted window; dependency register confirmed; no team without a commitment (team-padding tripwire).
- **Handoffs:** commitment register to all teams; interface-contract *needs* raised by consuming teams.

### L2 — Product-data readiness
- **Purpose:** the family exists as complete, classified, channel-valid product master data.
- **Entry:** G1; family definition from L0.
- **Work:** item/family setup; required-attribute completeness for the channel (X-09, X-16); taxonomy classification (X-17); data validation/approval state.
- **Gate G2a — Product data ready.** Approver: Product Data team manager (as GA for this domain).
- **Evidence:** completeness against the channel attribute set = 100 % of required; classification approved; validation record.
- **Handoffs:** classified attribute set → Search & Merchandising (L5), Experience/Platform (L6), Content (L3, for spec-driven copy).

### L3 — Content and digital-asset readiness
- **Purpose:** every family member has channel-ready content and assets.
- **Entry:** G1; may start on the scope list before G2a and finish after.
- **Work:** copy, images, documents per channel standard; approval workflow (X-16).
- **Gate G2b — Content ready.** Approver: Content team manager.
- **Evidence:** asset/copy completeness against channel standard; approvals recorded.
- **Handoffs:** content package → Search & Merchandising (indexable text), Experience (page rendering QA).

### L4 — Commercial and availability readiness
- **Purpose:** the family can be priced and fulfilled on the channel.
- **Entry:** G1; family definition.
- **Work:** price setup and rules; inventory positioning / availability-messaging setup; fulfilment eligibility. (What each of these *contains* is out of scope — only their readiness state.)
- **Gate G2c — Commercially ready.** Approvers: Pricing manager and Inventory/Availability manager (two GA signatures).
- **Evidence:** price records live in the source system for 100 % of family; availability configured; a documented go-live availability position.
- **Handoffs:** price and availability service readiness → Experience/Platform (L6); go-live stock position → Reliability/Ops (L7 capacity assumptions).

### L5 — Discovery readiness
- **Purpose:** customers can find the family.
- **Entry:** G2a; G2b for content-dependent indexing.
- **Work:** taxonomy/navigation placement; facet and synonym configuration; index inclusion; merchandising rules for the launch (X-18, X-19).
- **Gate G3a — Discoverable.** Approver: Search & Merchandising manager.
- **Evidence:** family indexed in a pre-production environment; facets resolve; merchandising rules approved.
- **Handoffs:** search configuration → QA (L7 test scope).

### L6 — Experience and platform change
- **Purpose:** any change the family needs in the storefront experience, supporting services, or integration to downstream systems is built.
- **Entry:** G1; consumes G2a (attributes), G2c (price/availability services).
- **Work:** bounded experience/service/integration changes; interface contracts agreed and versioned between the engineering-shaped teams (the engineering-manager sponsor, Pt2 38:27); analytics tagging for launch measurement.
- **Gate G3b — Build complete.** Approver: Experience & Platform manager.
- **Evidence:** dev-complete with unit/integration tests; interface contracts signed by consumers; tagging spec implemented.
- **Handoffs:** release candidate → QA & Release (L7); contract changes → Reliability/Ops; change record → Security.

### L7 — Integrated QA and release readiness
- **Purpose:** prove the family works end-to-end and may be released.
- **Entry:** G3a and G3b.
- **Work:** integrated QA across teams (per-team test commitments converging on one gate — the fix for the engineer sponsor's "testing is one line", Pt2 39:53); performance/resilience validation; security/compliance review; operational readiness (runbooks, monitoring, capacity); release plan. QA window ≥ build window by rule (Pt2 18:04).
- **Gate G4 — Release readiness.** Approvers: QA & Release (Decide on test exit), Security (Agree/veto), Reliability & Ops (Agree/veto).
- **Evidence:** test exit criteria met per team; security review closed with no open blocker; operational readiness checklist complete; go-live blockers list empty (X-06).
- **Handoffs:** release package + runbook → cutover; residual risks → P1/P3.

### L8 — Launch / cutover
- **Purpose:** make the family live on the channel by the target date, never past the hard stop.
- **Entry:** G4 and a go decision.
- **Work:** cutover sequence; go/no-go; publish; verify.
- **Gate G5 — Go / No-go**, then **Milestone M-Live**. Approver: P1 (Decide), P3 (Agree if a hard-stop question is live).
- **Evidence:** go/no-go record with each domain's readiness state at decision time; post-publish verification.
- **Handoffs:** live status → Reliability/Ops, Analytics; closure → P3.

### L9 — Stabilisation (short, optional)
- **Purpose:** confirm the launch holds; hand to run.
- **Why optional and short:** Phase Brief permits it "only if needed". It is kept because Reliability/Ops and Analytics otherwise own no post-launch commitment and would fail the team-padding tripwire.
- **Gate G6 — Launch closed.** Approver: P1.
- **Evidence:** monitoring stable for the agreed window; launch measurement baseline captured.

**Gate count:** seven gates (G0, G1, G2a/b/c, G3a/b, G4, G5, G6 — nine if the sub-gates are counted separately) plus at least one milestone (M-Live). Within the Phase Brief Stage 5 range of 8–12 milestones/gates. — TEAM PROPOSAL.

---

## 4. Cross-cutting work (not phases)

| Discipline | Runs across | Owns | Why not a phase |
|---|---|---|---|
| Security & compliance | L1–L8 | Review of platform change; compliance check on product-readiness requirements (e.g., regulated-content flags); veto at G4 | Its work is triggered by other teams' outputs; it has a gate role, not a phase of its own |
| Reliability & operations | L6–L9 | Performance/resilience validation; capacity assumptions; monitoring; runbook; post-launch watch | Same |
| Program coordination (P1) | L0–L9 | Plan, dependency register, check-ins, escalations, go/no-go | Persona, not a team |
| Quality & release | L1 (test-scope planning), L7 (owner) | Integrated test exit; release plan | Owns L7 but starts earlier |

---

## 5. Information and artifact flow (high level)

Flows are readiness *states and packages*, not documents Ripple stores in full. Arrows are handoffs; each is a candidate Dependency in Stage 3.

```mermaid
flowchart TD
    LSO["Product & Category Mgmt<br/>(LSO)"] -->|launch scope, readiness requirements| PD[Product Data]
    LSO --> CT[Content & Assets]
    LSO --> PR[Pricing]
    LSO --> IA[Inventory & Availability]
    LSO --> EX[Experience & Platform Eng]
    PD -->|classified attribute set| SM[Search & Merchandising]
    PD -->|attribute set| EX
    PD -->|spec data| CT
    CT -->|content package| SM
    CT -->|content package| EX
    PR -->|price service readiness| EX
    IA -->|availability readiness| EX
    IA -->|go-live stock position| RO[Reliability & Ops]
    SM -->|search config| QA[Quality & Release]
    EX -->|release candidate, interface contracts| QA
    EX -->|change record| SEC[Security & Compliance]
    EX -->|contract changes| RO
    SEC -->|review outcome| QA
    RO -->|operational readiness| QA
    QA -->|release readiness| PM[P1 go/no-go]
    PM -->|go| EX
    EX -->|live| RO
    EX -->|live| AN[Analytics role]
```

**Multi-consumer commitments** (Phase Brief Stage 5 requires at least one): the Product Data attribute set (consumed by Search, Experience, Content) and the Content package (Search, Experience). **Converging paths:** QA & Release receives from Search, Experience, Security, Reliability. **Shared handoff:** interface contracts between Experience/Platform sub-capabilities and Reliability.

---

## 6. Explicit boundary — what this lifecycle does not become

### 6.1 Not task tracking
Ripple records, per team, *one commitment per readiness requirement or per bounded change*, with a progress measure and forecast date. It does not record: individual attribute edits; individual assets; individual test cases (the engineer sponsor, Pt2 23:41); individual tickets, stories or PRs; individual price rows; individual index jobs. A commitment such as "Product data ready for family F" is reported as "N of M members complete, done by date, blocker: X" — the engineer sponsor's shape (Pt2 24:00).

### 6.2 Not a product catalog / PIM / commerce platform
Ripple stores the *readiness state* of product data, content, price, availability, search and experience, never the product data itself. Concretely excluded (reaffirming Gate 0 §4): attribute layers or values; variants/SKUs as records; price values or rules; stock quantities or DC allocation; images/assets; taxonomy or navigation trees; supplier records; assortment decisions. A readiness requirement is modeled as {domain, responsible team, acceptance condition, state}. If Stage 3 finds itself defining an attribute schema, the PIM-creep tripwire has fired.

### 6.3 Not Grainger's process
Every phase, gate, team and handoff above is a synthetic reference constructed from generic sources (X-04–X-19) and shaped by sponsor *pain points*, not sponsor *process descriptions*. The sponsors have never described how a product family is launched on grainger.com; the engineering-manager sponsor described how a product *page* is served (Pt2 37:07). Any sponsor-facing artifact must say "reference lifecycle" and never "Grainger's lifecycle".

### 6.4 Not the engagement's own lifecycle
The capstone's phases, gates and feature freeze (Charter v2.0) are unrelated to L0–L9 and must not be conflated in any deck.

---

## 7. Session handoff

- **Completed:** lifecycle map; nine phases with entry/work/gate/evidence/handoffs; cross-cutting disciplines; artifact-flow map; boundary statement; research register extended (X-15–X-19).
- **Changed in the record:** nothing; new artifact. Gate 1 remains unrecorded in `00_phase_scope_and_decisions.md`.
- **Open:** Q12 weighting; all sponsor questions in `05_…` §7; Gate 2 checklist `05_…` §8.
- **Not created:** entity model, schema, synthetic rows, what-if logic, code.
