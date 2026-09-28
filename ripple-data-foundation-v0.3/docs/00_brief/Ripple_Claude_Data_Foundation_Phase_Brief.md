# Ripple Data Foundation Phase Brief

**Project:** Ripple — W.W. Grainger / IU Kelley MSIS Capstone, Fall 2026  
**Phase:** Foundational data model, role-based personas, project dimensions and relationships, and synthetic data universe  
**Status:** Working phase brief for team review. It is not sponsor approval and does not supersede primary project evidence.  
**Primary use:** Upload this file to Claude Project Knowledge after the project-immersion pass. Use it as the durable brief for the next workstream.

---

## 1. Fixed direction for this phase

The team has made the following working decision:

- The primary modeled domain initiative is an **e-commerce product launch**.
- It is **not** a software feature launch.
- It is an internal, cross-functional initiative associated with launching products through an e-commerce channel.
- The modeled organization should use approximately **eight to ten internal, role-based teams**.
- The model must remain modular and must not hardcode one project, one team topology, one product type, or one dataset.
- No Grainger production data, historical data, system access, API keys, or system integrations will be used.
- External vendors and system integrators are outside the modeled delivery network for the POC.
- The unit of coordination must remain above individual Jira tasks. The current working unit is a **team commitment**, subject to validation during this phase.

One issue is intentionally unresolved: “product launch” could mean a single SKU, a product family, a category, or a launch assortment. Do not silently choose among those interpretations. Compare them and recommend the smallest interpretation that credibly requires eight to ten internal teams. The current working hypothesis is that a **product-family or launch-assortment introduction** will provide enough cross-functional breadth, but this requires team and sponsor validation.

---

## 2. Evidence-grounded reason for this phase

The sponsor record directs the team to start with role-based personas, then scenarios and use cases, and use those to define the project dimensions, fields, relationships, and synthetic data before deep development. The sponsors described the data model as one of the most difficult and foundational parts of the project. They authorized the team to construct a reasonable synthetic data universe, encouraged non-uniform data and edge cases, and offered to validate assumptions as the model develops.

The current proposed charter also places “what we model” before “what we compute.” It identifies project/program/portfolio structure, teams, phases, resources, seniority, dependencies, statuses, blockers, commitments, inter-team interface contracts, and a sponsor-validated synthetic dataset as the first substantive layer.

Therefore, the purpose of this phase is not to design screens or build an AI demo. It is to formalize the world that Ripple must represent.

---

## 3. Phase objective

Create a coherent, traceable, sponsor-reviewable foundation that answers five questions:

1. **Who uses Ripple, and what decisions do they make?**
2. **What does an e-commerce product launch look like at the program-management level?**
3. **What entities, dimensions, relationships, states, and rules are required to represent it?**
4. **What synthetic baseline data is needed to instantiate one credible launch without pretending it is Grainger data?**
5. **How will the team know that the model and data are structurally valid, semantically plausible, and extensible?**

The foundation must be strong enough that a later team can build persistence, calculations, scenario logic, AI input, visualizations, and evaluation without redefining the domain from scratch.

---

## 4. Explicitly out of scope for this phase

Do not design or implement the following yet:

- what-if event selection or scenario-event logic;
- downstream impact calculations;
- critical-path, resource-leveling, or mitigation algorithms;
- natural-language parsing or Claude API integration;
- AI-generated explanations or recommendations;
- scenario comparison;
- notifications;
- application UI;
- authentication or enterprise integration;
- production deployment;
- a graph database decision;
- a full budget-management module;
- individual task, story, ticket, or test-case tracking;
- real Grainger organizational structures, employee data, project data, or operational metrics.

Future extensibility may be considered, but future modules must not distort the current foundation or cause speculative entities to be treated as requirements.

---

## 5. Source discipline for Claude

Before beginning this phase, Claude must retrieve and reconcile at least the following sources:

### Primary sponsor evidence

- `FA26CAP_TeamGrainger_Meeting Transcribed-Part 1.docx`
- `FA26CAP_TeamGrainger_Meeting Transcribed-Part 2.docx`
- `[FA26CAP] Grainger Capstone Team - Introduction & Kickoff Meeting.vtt`
- `[FA26CAP] Grainger Capstone Team - Introduction & Kickoff Meeting (1).vtt`
- `transcript-grainger-2.docx`
- `FA26CAP_TeamGrainger_MeetingMinutes_1.docx`
- `Meeting_minute_Kickoff.docx`
- `FA26CAP_Grainger_Weekly_Sync_Meeting_Minutes_2026-09-04.docx`

### Original ask and current project-control sources

- `MSIS Fall 2026 Capstone Case (1).docx`
- `FA26CAP_Grainger_ProjectCharter.docx`
- `FA26CAP_Grainger_ProjectPlan.xlsx`
- `FA26CAP_Grainger_RAIDLog.xlsx`

### Working proposals and interpretations

- `Ripple_Sponsor_Sync_4Sep2026_v2.pptx`
- `Grainger_Project_One_Pager_Working_Hypothesis.docx`

### Derivative audit/context sources

- `00_PROJECT_INDEX_DRAFT.md`
- `02_SOURCE_REGISTER_DRAFT.md`
- `03_INGESTION_AUDIT.md`
- `01_PROJECT_BRIEF_PRECONDITIONS.md`

Derivative audit documents may help Claude find conflicts, but they are not primary evidence. Any contested project claim must be checked against the source transcript, minutes, charter, plan, or sponsor case.

Claude must label conclusions as one of:

- **CONFIRMED SPONSOR GUIDANCE**
- **TEAM DECISION**
- **TEAM PROPOSAL**
- **WORKING HYPOTHESIS**
- **EXTERNAL RESEARCH**
- **OPEN DECISION**
- **INFERENCE**

---

## 6. Research boundary

Claude should perform current external research after grounding itself in the project evidence.

Research should cover:

- enterprise e-commerce product-launch lifecycles;
- product information and catalog readiness;
- pricing, availability, inventory, search, merchandising, content, digital experience, platform/integration, QA/release, reliability, analytics, security, and operational readiness;
- product data standards and product-identification concepts;
- role-based enterprise personas and decision rights;
- project/program data models at commitment and handoff level;
- synthetic relational data design and validation;
- data provenance, assumption management, and semantic data-quality controls.

Prefer authoritative sources such as GS1, current platform documentation, established service-design guidance, and official technical standards. Public research may inform a generic reference model but must never be described as Grainger’s internal process.

A critical modeling boundary is that Ripple is not becoming a product-information-management or commerce platform. Product attributes should be represented only to the extent needed to explain launch readiness, ownership, dependencies, and acceptance conditions.

---

## 7. Foundational modeling principles

### 7.1 Separate application personas from domain participants

Do not confuse:

- a **Ripple application persona** — a type of person who uses the system;
- a **project role** — a responsibility within a launch;
- a **functional team** — a group that owns commitments;
- a **resource** — an individual or capacity unit assigned to work;
- a **stakeholder** — someone affected by or governing the project.

The eight-to-ten-team synthetic project does not require eight-to-ten user personas.

### 7.2 Use role-based proto-personas

The existing evidence does not support richly fictionalized personas with names, ages, photos, or invented biographies. Create evidence-based, role-oriented **proto-personas** first. Each must expose the decisions, information, authority, cadence, pains, trust requirements, and data ownership relevant to Ripple. Mark all unvalidated elements as assumptions.

### 7.3 Keep commitment-level granularity

A commitment should be a meaningful delivery obligation that a program manager can discuss in a cross-team check-in. A candidate commitment should have:

- one owning team;
- a defined outcome or deliverable;
- one or more consumers or beneficiaries;
- acceptance conditions;
- a planned time window or due date;
- a state or progress measure;
- possible incoming and outgoing dependencies;
- enough significance to affect another team, a milestone, or a launch gate.

An individual developer task, user story, test case, or Jira ticket is below the intended level.

### 7.4 Separate entered, assumed, and derived information

Even before calculations are implemented, the model must distinguish:

- source-backed information;
- team-authored synthetic facts;
- modeling assumptions;
- sponsor-validated assumptions;
- future computed fields;
- future AI-generated text.

Do not store all of these as undifferentiated values.

### 7.5 Design a reusable model and a specific fixture

The domain model should be reusable across projects. The initial dataset may be specific to one e-commerce product launch. The fixture proves the model; it must not define the model’s limits.

### 7.6 Preserve future extension seams without building future modules

Use stable identifiers, provenance, timestamps, status history, effective dates where justified, and clear separation between baseline input and future derived results. Do not create speculative what-if, mitigation, or AI tables simply because they may exist later.

---

## 8. Execution stages

Claude must execute the phase in stages and stop at each review gate. Do not generate the complete model and dataset in one uncontrolled pass.

## Stage 0 — Orientation, evidence, and product-launch boundary

### Work

1. Reconstruct the sponsor-supported reasons for starting with personas and data.
2. Confirm the fixed decision: e-commerce product launch, not feature launch.
3. Compare three possible product-launch scopes:
   - single product/SKU;
   - product family or line;
   - category or launch assortment.
4. Recommend one scope for the POC based on:
   - ability to credibly engage eight to ten teams;
   - business understandability;
   - dependency richness;
   - data-model complexity;
   - synthetic-data credibility;
   - risk of drifting into a commerce-platform implementation.
5. Build an evidence matrix separating sponsor evidence, team decisions, assumptions, and external research.
6. Identify the smallest set of unanswered questions that blocks persona and domain modeling.

### Output

- phase orientation;
- product-launch boundary recommendation;
- evidence/status matrix;
- open-decision list;
- proposed research plan.

### Gate 0

Do not proceed until the team approves the exact interpretation of “e-commerce product launch.”

---

## Stage 1 — Role-based persona and decision model

### Starting hypothesis

Analyze, merge, or refine these candidate application-persona groups:

1. **Portfolio or Program Manager** — cross-project or cross-team oversight, targets, constraints, escalation, and scenario authority.
2. **Project or Product Launch Manager** — owns the launch plan, scope, milestones, readiness, and cross-functional coordination.
3. **Functional Team Manager** — owns team commitments, staffing/capacity statements, progress, blockers, and handoffs. Engineering, security, business-systems, pricing, content, inventory, or analytics managers may be specializations rather than distinct personas.
4. **Executive Sponsor or Leadership Consumer** — consumes derived launch health and decision context, normally without detailed editing.

Do not accept this grouping automatically. Compare it with the sponsor evidence and external role research.

### Required profile for each proto-persona

- role name and scope;
- evidence supporting the role;
- goals and desired outcomes;
- decisions the role makes;
- questions the role must answer;
- current information sources and current workflow;
- information the role enters;
- information the role consumes;
- records the role owns or stewards;
- authority over project scope, target dates, hard stops, commitments, dependencies, approvals, and status;
- frequency and trigger of use;
- collaboration and handoff relationships;
- pain points and failure consequences;
- trust and explainability needs;
- expected level of detail;
- access/permission needs;
- assumptions requiring sponsor validation.

### Required cross-persona artifacts

- persona comparison matrix;
- decision-rights matrix;
- create/read/update/approve matrix for core data;
- information-flow map;
- meeting/check-in workflow map;
- list of differences between program manager, project manager, product manager, and team manager that matter to Ripple;
- recommendation for the smallest v1 persona set.

### Gate 1

The team must be able to explain why each persona is distinct and how the persona affects the data model. No persona may exist only to fill a presentation slide.

---

## Stage 2 — E-commerce product-launch reference lifecycle

### Work

Develop a generic, research-supported lifecycle for an internal e-commerce product launch. It must be presented as a synthetic reference process, not as Grainger’s actual process.

Compare and rationalize candidate phases such as:

- launch initiation and business scope;
- product and assortment definition;
- product master/data readiness;
- content and digital-asset readiness;
- pricing and commercial readiness;
- inventory, availability, and fulfillment readiness;
- search, taxonomy, and merchandising readiness;
- digital experience and product-page readiness;
- commerce platform and integration readiness;
- security/compliance readiness;
- integrated QA and release readiness;
- launch/cutover;
- post-launch monitoring or stabilization, only if needed.

Determine which phases are sequential, overlapping, or cross-cutting. Identify stage gates and acceptance evidence.

### Synthetic team-topology work

Propose eight to ten internal functional teams. Candidate capabilities include:

- Product/Category Management;
- Product Data or PIM;
- Content and Digital Assets;
- Pricing and Commercial Rules;
- Inventory and Availability;
- Search and Merchandising;
- E-commerce Experience;
- Commerce Platform or Integration;
- Quality/Release Management;
- Reliability/Operations/Observability;
- Data and Analytics;
- Security/Compliance.

The final set should be the smallest credible set for the approved product-launch scope. Some capabilities may be represented as roles within a team rather than separate teams.

### Required output

- launch-lifecycle map;
- phase and gate definitions;
- team-capability map;
- team-to-phase participation matrix;
- high-level information and artifact flows;
- candidate cross-team handoffs;
- candidate program-level commitments;
- explicit list of product-domain details intentionally excluded from Ripple.

### Gate 2

The lifecycle must be detailed enough to support commitments and dependencies, but not so detailed that it becomes task tracking or a product-catalog implementation.

---

## Stage 3 — Domain glossary and conceptual model

### Work

Define the vocabulary and conceptual entities needed to represent the approved product launch. Start from business meaning before field names or database tables.

Claude must examine and justify at least these candidate concepts:

### Planning hierarchy

- Portfolio
- Program
- Project or Launch Initiative
- Launch Scope
- Phase
- Stage Gate
- Milestone

### Organization and access

- Organization Unit
- Team
- Application Persona
- Project Role
- User
- Resource
- Skill or Capability
- Calendar or Availability

### Delivery and handoff

- Commitment
- Commitment Consumer
- Deliverable
- Acceptance Criterion
- Dependency
- Handoff or Interface Contract
- Approval
- Constraint
- Progress Update
- Blocker
- Risk
- Issue

### Product-launch context

- Product Scope or Launch Assortment
- Product Family/Category reference
- Channel
- Market/Region, only if required
- Launch Wave, only if required
- Product-readiness requirement

### Governance and traceability

- Source Reference
- Assumption
- Validation Record
- Data Owner/Steward
- Status History
- Audit Metadata

For every concept, define:

- business definition;
- why Ripple needs it;
- what it is not;
- examples from the synthetic product launch;
- source or rationale;
- current status: core now, reserve for later, or exclude;
- lifecycle/state if applicable.

### Relationships

For every relationship, define:

- verb phrase in both directions;
- cardinality;
- optionality;
- ownership;
- deletion/archive behavior conceptually;
- business invariant;
- example.

Examples that must be tested include:

- a project contains phases;
- a phase contains commitments;
- a commitment is owned by exactly one team;
- a commitment may have multiple consuming teams;
- a dependency connects a predecessor commitment to a successor commitment;
- a milestone may depend on several commitments;
- a resource may be assigned to several commitments over time;
- an acceptance criterion belongs to a commitment, deliverable, or gate;
- an assumption may support several synthetic values;
- a validation record may approve, reject, or qualify an assumption.

### Required output

- controlled glossary;
- conceptual entity inventory;
- relationship catalog;
- Mermaid ER diagram or equivalent;
- lifecycle/state diagrams for project, phase, commitment, approval, and blocker if needed;
- model invariants;
- core-now versus later-extension boundary.

### Gate 3

Every entity must have a distinct business purpose. Every relationship must have a stated cardinality and rationale. The model must not rely on free-text blobs where a relationship is required.

---

## Stage 4 — Logical data model and data dictionary

### Work

Translate the approved conceptual model into a technology-neutral logical model. Do not choose a physical database merely to move faster.

For every entity and field, define:

- logical name;
- business definition;
- data type;
- required/optional;
- allowed values or reference list;
- identifier strategy;
- owning role/team;
- entered, imported, assumed, or future-derived classification;
- source/provenance requirement;
- validation rule;
- sensitivity classification;
- example synthetic value;
- null behavior;
- change-history requirement;
- whether sponsors must validate its meaning or range.

### Minimum cross-cutting fields

Evaluate a consistent set of metadata such as:

- stable ID;
- display name;
- description;
- status;
- source type;
- source reference;
- synthetic flag;
- assumption ID;
- validation status;
- validated by/at;
- created by/at;
- updated by/at;
- effective from/to where justified;
- version or revision.

### Required output

- normalized logical model;
- data dictionary;
- key/reference strategy;
- enumerations/reference-data catalog;
- ownership and stewardship matrix;
- provenance model;
- field-level validation catalog;
- candidate interchange representation in CSV/JSON, without application code.

### Gate 4

The model must allow a new project, different teams, and a different product launch to be loaded without schema changes. It must also prevent unsupported Grainger claims from being embedded as data.

---

## Stage 5 — Synthetic data universe specification

### Work

Design the synthetic universe before generating it.

The first universe should normally contain:

- one portfolio, if useful;
- one program;
- one e-commerce product-launch project;
- one approved launch scope;
- eight to ten internal teams;
- three to four application personas;
- a realistic set of role assignments and synthetic resources;
- approximately six to ten phases or stage groups;
- approximately eight to twelve milestones/gates;
- approximately twenty-five to forty program-level commitments;
- enough dependencies to include parallel paths, converging paths, shared handoffs, and at least one multi-consumer commitment;
- team calendars and resource availability sufficient for later capacity work;
- product-readiness requirements sufficient to ground acceptance criteria;
- target dates and an internal hard-stop concept, even though no what-if logic is being built now;
- blockers, risks, or approval dependencies sufficient to avoid an unrealistically uniform plan;
- deliberate schedule buffer;
- a development/validation relationship in which QA is not unrealistically shorter than the work being validated.

These are planning ranges, not sponsor facts. Claude must recommend final counts based on the selected scope and explain the trade-off between credibility and complexity.

### Synthetic generation principles

- Begin with a manually reasoned golden baseline, not bulk LLM generation.
- Make every value traceable to a rule, assumption, or explicit design choice.
- Use deterministic identifiers and, when generation begins, a fixed random seed.
- Separate reference data from project-instance data.
- Include normal variation; do not make every team, duration, seniority, skill, or dependency identical.
- Include named edge-condition fixtures deliberately rather than hoping random generation creates them.
- Do not imitate Grainger employee names, exact team names, confidential projects, or real operating metrics.
- Do not claim statistical realism because no Grainger source dataset exists.
- Evaluate fitness for the intended project-management use, structural validity, relationship validity, semantic plausibility, and coverage.

### Required output

- universe specification;
- table/entity population plan;
- assumption register;
- generation parameter catalog;
- reference-data lists;
- baseline narrative explaining the launch;
- commitment inventory plan;
- dependency topology plan;
- resource-profile plan;
- edge-condition catalog;
- sponsor-validation checklist.

### Gate 5

The universe specification must be reviewable without reading raw JSON. A sponsor or teammate should be able to understand what the synthetic launch represents and which assumptions matter.

---

## Stage 6 — Golden baseline dataset

Begin only after Stages 0–5 are approved.

### Work

Create one small, hand-authored, internally consistent baseline. It should be delivered in human-readable and machine-readable forms.

Recommended outputs:

- `baseline_launch_overview.md`
- `teams.csv`
- `roles.csv`
- `users_or_resources.csv`
- `skills.csv`
- `resource_skills.csv`
- `calendars.csv`
- `phases.csv`
- `milestones.csv`
- `commitments.csv`
- `commitment_consumers.csv`
- `acceptance_criteria.csv`
- `dependencies.csv`
- `assignments.csv`
- `constraints.csv`
- `status_updates.csv`
- `blockers.csv`
- `assumptions.csv`
- `validation_records.csv`
- one canonical `baseline_project.json` package.

The exact files must follow the approved logical model; do not create a table merely because it appears in this list.

### Gate 6

All team members must be able to trace a launch milestone backward through commitments, owning teams, dependencies, acceptance criteria, and assumptions.

---

## Stage 7 — Validation and adversarial review

### Structural checks

- identifiers are unique and stable;
- required fields are populated;
- allowed values are valid;
- every foreign-key/reference resolves;
- no unintended duplicate records exist;
- no external or confidential Grainger data appears;
- every record is marked synthetic where appropriate.

### Relationship checks

- every project has phases and milestones;
- every commitment has exactly one owner team;
- every commitment has a meaningful outcome and acceptance condition;
- every consumer link resolves;
- dependency endpoints are valid and distinct;
- no schedule-bearing dependency cycle exists;
- every milestone has a credible readiness basis;
- cardinalities match the conceptual model.

### Semantic checks

- the launch scope is clear and consistent;
- team involvement is plausible;
- commitments remain above individual task level;
- product data, price, inventory, content, search, digital experience, platform, testing, and launch readiness connect coherently;
- phases and dates are plausible;
- QA/validation assumptions are credible;
- deliberate buffer exists;
- target dates and hard stops are distinguishable;
- data ownership agrees with the persona/decision model;
- synthetic assumptions are visible and not presented as sponsor facts.

### Extensibility checks

- a different product family can be represented without schema change;
- a different team name or number can be loaded without code/schema change;
- one commitment can feed multiple teams;
- a team can own multiple commitments;
- the model can later attach computation outputs without overwriting baseline facts;
- history and provenance can be preserved.

### Adversarial cases

Test the model conceptually against:

- a missing owner;
- an orphan dependency;
- a dependency cycle;
- contradictory phase dates;
- a milestone with no readiness commitments;
- duplicate ownership;
- one resource assigned beyond availability;
- a commitment with no acceptance criterion;
- a product-readiness requirement with no responsible team;
- a hard stop earlier than required predecessor completion;
- a single free-text field used instead of a necessary relationship;
- a record whose source is ambiguous;
- a team or entity hardcoded to the first fixture.

### Gate 7

Do not call the foundation complete until every failed check has either been corrected or documented as an intentional, approved limitation.

---

## Stage 8 — Sponsor validation packet

The final output of the phase should be a concise validation packet, not a polished final presentation.

It should ask sponsors to validate:

1. the chosen meaning and scale of “e-commerce product launch”;
2. the primary application personas and their decision rights;
3. the eight-to-ten-team capability topology;
4. the launch phases and readiness gates;
5. the definition and granularity of a commitment;
6. the most important handoffs and dependencies;
7. product, content, pricing, inventory, search, experience, platform, QA, reliability, security, and analytics coverage;
8. target-date and hard-stop concepts;
9. resource, seniority, skills, familiarity, availability, and calendar assumptions retained for later phases;
10. synthetic data realism and edge conditions;
11. the minimum input data needed to initialize a future Ripple project;
12. which assumptions are acceptable for the POC and which must be revised.

Record sponsor answers as validation evidence. Do not silently rewrite the model after the meeting; preserve the before/after change and rationale.

---

## 9. Recommended artifact structure

Store approved phase outputs in a private repository or controlled project folder:

```text
ripple/
  docs/
    foundation/
      00_phase_scope_and_decisions.md
      01_evidence_and_research_matrix.md
      02_role_based_proto_personas.md
      03_decision_rights_and_information_flows.md
      04_product_launch_scope_and_lifecycle.md
      05_team_capability_map.md
      06_domain_glossary.md
      07_conceptual_data_model.md
      08_relationship_catalog.md
      09_logical_data_model.md
      10_data_dictionary.md
      11_business_and_validation_rules.md
      12_synthetic_universe_specification.md
      13_assumption_register.md
      14_sponsor_validation_packet.md
      15_validation_findings.md
  schemas/
    baseline_project.schema.json
  data/
    golden/
    invalid/
    reference/
  tests/
    data/
```

Do not place raw transcripts, student personal details, sponsor contact information, or signed agreements in the implementation repository.

---

## 10. Definition of done for the foundational data phase

This phase is complete only when:

- the exact product-launch scope has been selected and labeled by approval state;
- the v1 application personas are distinct, evidence-based, and tied to decisions and data ownership;
- the difference among application persona, project role, functional team, stakeholder, and resource is explicit;
- a generic e-commerce product-launch lifecycle and an eight-to-ten-team synthetic topology are documented;
- the model stays at commitment level and excludes individual task tracking;
- a controlled glossary exists;
- every core entity has a business definition and rationale;
- every relationship has direction, cardinality, optionality, and an invariant;
- all candidate fields have data types, ownership, provenance, and validation rules;
- assumptions are separate from confirmed evidence;
- one golden synthetic baseline is internally coherent;
- relationship and semantic validation checks pass;
- the model supports a different project/team configuration without schema changes;
- every value is demonstrably synthetic or source-backed;
- all four team members can explain the model;
- the sponsors have reviewed a representative model slice and the highest-impact assumptions;
- unresolved decisions are explicitly carried forward rather than hidden.

No what-if engine, AI integration, or broad UI is required for this definition of done.

---

## 11. Claude operating rules for this phase

1. Work one stage at a time.
2. Begin each stage by naming the source evidence used and the open assumptions.
3. Do not invent Grainger roles, data, workflows, or numeric baselines.
4. Treat public e-commerce research as generic external context.
5. Challenge the proposed entity list; do not reproduce it mechanically.
6. Prefer explicit relationships over comma-separated or narrative fields.
7. Separate business ontology from physical implementation.
8. Explain every modeling trade-off.
9. Provide a small preflight before each major artifact.
10. Stop at every gate and wait for correction.
11. After approval, update the phase decision record and mark superseded assumptions.
12. End each session with a handoff that names exactly what was completed, what changed, what remains open, and the next stage.

---

## 12. First action after project immersion

Claude should execute **Stage 0 only**: orient to the evidence, research the product-launch interpretations, recommend the exact launch scope, identify open decisions, and stop for team approval. It should not generate the persona set, ERD, data dictionary, or synthetic records in the same response.
