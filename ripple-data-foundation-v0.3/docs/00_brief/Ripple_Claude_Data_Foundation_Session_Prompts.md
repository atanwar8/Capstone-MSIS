# Ripple Foundational Data Phase — Stage Prompts

Use each prompt in a fresh Claude Project chat after the preceding gate has been approved. Save approved outputs into Project Knowledge or the controlled repository before opening the next chat.

---

## Stage 1 prompt — Role-based proto-personas and decision model

```text
Work only on Stage 1 of `Ripple_Claude_Data_Foundation_Phase_Brief.md`.

Before working, retrieve:
- the approved Gate 0 decision;
- the phase brief;
- the August 28 and September 4 sponsor evidence;
- the current charter and project plan;
- any sponsor response that changed the product-launch scope.

The domain initiative is an e-commerce product launch, not a software feature launch. The approved launch-scale interpretation from Gate 0 controls.

Develop evidence-based role proto-personas, not invented biographies. Distinguish application persona, project role, team, stakeholder, and resource.

Analyze at minimum:
- portfolio/program manager;
- project or product-launch manager;
- functional/team manager;
- executive sponsor/leadership consumer.

Merge or split only when decision rights, information needs, cadence, or data ownership justify it.

For each persona provide:
- evidence and confidence;
- goals and outcomes;
- decisions and questions;
- current workflow and pain points;
- triggers and frequency;
- data entered, consumed, owned, and approved;
- authority over launch scope, dates, gates, commitments, dependencies, approvals, and status;
- collaboration/handoffs;
- trust and explainability needs;
- access needs;
- failure consequences;
- assumptions for sponsor validation.

Also produce:
- persona comparison matrix;
- decision-rights matrix;
- create/read/update/approve matrix;
- information-flow map;
- check-in workflow;
- recommended smallest v1 persona set;
- questions for sponsor validation.

Do not create an ERD, data dictionary, synthetic records, what-if logic, UI, or code.

End with a Gate 1 checklist and stop.
```

---

## Stage 2 prompt — Product-launch lifecycle and team topology

```text
Work only on Stage 2 of `Ripple_Claude_Data_Foundation_Phase_Brief.md`.

Read the approved Gate 0 and Gate 1 outputs first. Recheck the sponsor evidence. Perform current external research on generic enterprise e-commerce product launches and product readiness, but never present public research as Grainger's process.

Build a generic reference lifecycle for the approved e-commerce product-launch scope. Determine phases, cross-cutting work, stage gates, acceptance evidence, and high-level handoffs.

Propose the smallest credible eight-to-ten-team internal topology. Consider product/category management, product data/PIM, content/assets, pricing, inventory/availability, search/merchandising, e-commerce experience, commerce platform/integration, QA/release, reliability/operations, analytics, and security/compliance. Merge capabilities where a separate team is not justified.

For each team identify:
- capability and purpose;
- phases in which it participates;
- program-level commitments it may own;
- inputs it requires;
- outputs/handoffs it supplies;
- likely consumers;
- readiness evidence;
- assumptions and uncertainty.

Produce:
- lifecycle map;
- phase/gate definitions;
- team-capability map;
- team-to-phase matrix;
- information/artifact flow;
- candidate commitments and handoffs;
- explicit boundary excluding task tracking and full product-catalog implementation;
- sponsor questions.

Do not create the final entity model, database schema, synthetic rows, what-if logic, or code.

End with a Gate 2 checklist and stop.
```

---

## Stage 3 prompt — Glossary and conceptual domain model

```text
Work only on Stage 3 of `Ripple_Claude_Data_Foundation_Phase_Brief.md`.

Read the approved Gate 0, Gate 1, and Gate 2 outputs. Use the sponsor evidence and approved product-launch lifecycle as the controlling context.

Create a business-first controlled glossary and conceptual model. Do not jump straight to tables. Challenge each candidate entity and include it only when it has a distinct business purpose.

For every concept define:
- business meaning;
- why Ripple needs it;
- what it is not;
- a synthetic launch example;
- evidence or rationale;
- status: CORE NOW, RESERVE FOR LATER, or EXCLUDE;
- lifecycle/state when relevant.

For every relationship define:
- verb in both directions;
- cardinality;
- optionality;
- ownership;
- invariant;
- example.

Explicitly test the commitment-centered model, multiple commitment consumers, inter-team handoffs, acceptance criteria, stage gates, resources/skills/calendars, product-readiness requirements, provenance, assumptions, and validation records.

Produce:
- glossary;
- entity inventory;
- relationship catalog;
- Mermaid ERD;
- state models where justified;
- invariants;
- core/later/excluded boundary;
- unresolved questions.

Do not select a database, write SQL, generate data, or design what-if/AI modules.

End with a Gate 3 checklist and stop.
```

---

## Stage 4 prompt — Logical model and data dictionary

```text
Work only on Stage 4 of `Ripple_Claude_Data_Foundation_Phase_Brief.md`.

Read the approved conceptual model and all prior gate decisions. Translate the model into a technology-neutral normalized logical model.

For every field provide:
- logical name;
- definition;
- type;
- required/optional;
- allowed values;
- identifier/reference behavior;
- owner/steward;
- entered/imported/assumed/future-derived classification;
- provenance requirement;
- validation rule;
- sensitivity;
- synthetic example;
- null behavior;
- history/effective-date requirement;
- sponsor-validation need.

Produce:
- logical entity model;
- data dictionary;
- primary/reference key strategy;
- enumeration catalog;
- stewardship matrix;
- provenance/assumption model;
- field-level validation catalog;
- proposed CSV and canonical JSON interchange structure.

Do not write physical DDL, migrations, application code, what-if tables, AI tables, or bulk data.

End with a Gate 4 checklist and stop.
```

---

## Stage 5 prompt — Synthetic universe specification

```text
Work only on Stage 5 of `Ripple_Claude_Data_Foundation_Phase_Brief.md`.

Read all approved gate outputs and the logical model. Design the synthetic universe before generating rows.

Specify:
- project narrative and launch scope;
- target size and counts for every entity;
- eight-to-ten-team topology;
- phases and gates;
- commitment inventory plan;
- dependency topology;
- resource and skill profile plan;
- calendars and availability;
- product-readiness requirements;
- target date and internal hard-stop representation;
- blocker/risk/approval variety;
- deliberate buffer;
- edge-condition catalog;
- reference data;
- generation parameters and fixed seed;
- assumption register;
- sponsor-validation checklist;
- structural, relational, semantic, and extensibility quality scorecard.

Do not claim statistical similarity to Grainger data. No Grainger source dataset exists. The goal is fitness for use, internal coherence, plausible variation, and traceability.

Do not generate the full dataset yet.

End with a Gate 5 checklist and stop.
```

---

## Stage 6 prompt — Golden baseline dataset

```text
Work only on Stage 6 of `Ripple_Claude_Data_Foundation_Phase_Brief.md`.

Read the approved logical model and synthetic-universe specification. Generate one small hand-authored golden baseline in both human-readable and machine-readable forms.

Requirements:
- all identifiers stable and deterministic;
- every value synthetic or source-backed;
- every assumption referenced;
- all references resolve;
- every commitment has one owner, a meaningful outcome, acceptance criteria, dates, and any consumers/dependencies;
- no individual Jira tasks;
- no confidential or real Grainger data;
- one canonical JSON package plus normalized CSV files;
- a narrative walkthrough tracing the launch from scope through milestones, commitments, teams, and readiness gates.

Do not build scenario events, calculations, AI, UI, API, or production database code.

Validate the fixture against the approved rules and report every failure. Stop at Gate 6.
```

---

## Stage 7 prompt — Independent red-team validation

```text
Act as an independent adversarial reviewer. Do not edit the approved model or data during the review.

Read `Ripple_Claude_Data_Foundation_Phase_Brief.md`, all gate decisions, the conceptual/logical model, the data dictionary, business rules, synthetic-universe specification, and golden baseline.

Attempt to break the foundation using all structural, relational, semantic, and extensibility checks in Stage 7. Add additional tests where appropriate.

For every finding provide:
- severity;
- violated rule;
- affected entity/record;
- evidence;
- impact on future Ripple implementation;
- smallest defensible correction;
- regression test required.

Also identify:
- task-level Jira duplication;
- product-catalog scope creep;
- invented Grainger facts;
- unsupported numeric assumptions;
- free-text fields hiding relationships;
- persona/data-ownership conflicts;
- hardcoding to the first product launch;
- entered, assumed, and future-derived data mixed together.

End with GO or NO-GO for sponsor validation and list all blockers.
```
