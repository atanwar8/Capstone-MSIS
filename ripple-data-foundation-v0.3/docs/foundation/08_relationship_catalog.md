# 08_RELATIONSHIP_CATALOG — Ripple Data Foundation, Stage 3

**Document:** `08_relationship_catalog.md` · **Version:** v0.1 · **Issued:** 9 September 2026
**Approval state:** TEAM DRAFT for Gate 3 review. **Not sponsor-approved.**
**Depends on:** `06_domain_glossary.md` v0.1 (entities); `07_conceptual_data_model.md` v0.1 (ERD, invariants).

Cardinality notation: 1 = exactly one · 0..1 = optional one · 1..* = one or more · 0..* = zero or more. "Ownership" = which entity's owner controls the link. "Archive behaviour" is conceptual only (no cascade design here).

| # | Relationship (forward / reverse) | Cardinality | Optionality | Ownership | Archive behaviour (conceptual) | Invariant | Synthetic example |
|---|---|---|---|---|---|---|---|
| R01 | Program **contains** Launch Initiative / Launch Initiative **belongs to** Program | 1 : 1..* | Launch requires a Program | Program (P1) | Program cannot be archived while a Launch is ACTIVE | Every Launch has exactly one Program | "New-family onboarding program" contains "Launch of family F" |
| R02 | Program **may belong to** Portfolio / Portfolio **groups** Programs | 0..1 : 0..* | Optional; null in v1 | Program | n/a (RESERVE) | Portfolio reference is nullable; no v1 logic reads it | null |
| R03 | Launch Initiative **launches** Launch Scope / Launch Scope **is launched by** Launch Initiative | 1 : 1 | Both required | Launch Scope (LSO) | Archived together | One scope per launch in v1; scope holds no product attributes | Launch F ↔ Scope "Family F on channel W" |
| R04 | Launch Scope **requires** Product-Readiness Requirement / Requirement **applies to** Launch Scope | 1 : 1..* | ≥1 requirement | Launch Scope (LSO) | Requirements archive with the scope | Every requirement has a domain and exactly one responsible team | Scope F requires PRODUCT_DATA, CONTENT, PRICING … (11 domains) |
| R05 | Team **is responsible for** Requirement / Requirement **is owned by** Team | 1 : 0..* | Requirement must have a team | Requirement | Team cannot be archived with open requirements | No requirement without a responsible team (Stage 7 adversarial case) | T2 responsible for the PRODUCT_DATA requirement |
| R06 | Requirement **is satisfied by** Commitment / Commitment **satisfies** Requirement | 0..* : 0..* | A requirement needs ≥1 commitment to reach COMMITTED; a commitment may satisfy 0 requirements (e.g., C-24 test plan) | Commitment owner | Link archives with either end | A requirement's responsible team must equal the owning team of at least one satisfying commitment | PRODUCT_DATA requirement ← C-04, C-05, C-06 |
| R07 | Launch Initiative **contains** Phase / Phase **belongs to** Launch | 1 : 1..* | ≥1 phase | Launch (P1) | Phases archive with the launch | Phases are ordered; windows may overlap (parallel phases L2–L4) | Launch F contains L0–L9 |
| R08 | Phase **contains** Commitment / Commitment **belongs to** Phase | 1 : 0..* | Commitment must have a phase | Phase (P1) | Commitment cannot be orphaned by phase deletion | Commitment window must fall inside its phase window unless flagged as an approved exception | L2 contains C-04, C-05, C-06 |
| R09 | Phase **contains** Milestone / Milestone **belongs to** Phase | 1 : 0..* | Milestone must have a phase | Phase | As R08 | Gate milestones close a phase; event milestones need not | L7 contains G4 |
| R10 | Team **owns** Commitment / Commitment **is owned by** Team | 1 : 0..* | Commitment must have exactly one owner | Team manager (P2) | Team cannot be archived with non-terminal commitments | **Exactly one owning team** (Phase Brief §7.3); duplicate ownership is a Stage 7 failure | T2 owns C-05 |
| R11 | Commitment **is consumed by** Team via Commitment Consumer / Team **consumes** Commitment | 0..* : 0..* (link entity) | A commitment must have ≥1 consumer **or** feed ≥1 gate (R14) | Link created by owner or consumer; acknowledgement by consumer | Link archives with either end | Consumer ≠ owning team; each (commitment, team) pair at most once | C-05 consumed by T6, T7, T3 |
| R12 | Commitment **has** Acceptance Criterion / Criterion **belongs to** Commitment | 1 : 1..* | ≥1 criterion before ACCEPTED state | Commitment owner, counter-signed by P1 | With commitment | No commitment reaches ACCEPTED with zero criteria (Stage 7 adversarial case) | C-05: "100 % required attributes populated and validated" |
| R13 | Milestone (GATE) **has** Acceptance Criterion / Criterion **belongs to** Milestone | 0..1 : 0..* | Only GATE milestones carry criteria | P1 | With milestone | A criterion belongs to exactly one of {Commitment, Milestone}, never both, never neither | G4: "no open go-live blocker" |
| R14 | Commitment **feeds** Milestone / Milestone **depends on** Commitment | 0..* : 0..* | A GATE must have ≥1 feeding commitment | P1 | Link archives with either end | No milestone with zero readiness commitments (Stage 7 case) | G3a ← C-15, C-16, C-17, C-18 |
| R15 | Commitment **precedes** Commitment via Dependency / Commitment **succeeds** Commitment | 0..* : 0..* (link entity) | Optional | Declared by successor's owner; confirmed by P1 | Dependency archives if either end is CANCELLED | Predecessor ≠ successor; **no cycle** among schedule-bearing dependencies; predecessor's required state is a valid Commitment state | C-17 depends on C-05 (FINISH_TO_START) |
| R16 | Dependency **carries** Handoff / Handoff **is passed at** Dependency | 1 : 0..1 | Optional; most cross-team dependencies have one | From-team | With dependency | Handoff.from_team = predecessor owner; Handoff.to_team = successor owner | C-05→C-17 carries READINESS_STATE "classified attribute set" |
| R17 | Team **provides** Handoff / Handoff **is provided by** Team; Team **receives** Handoff / Handoff **is received by** Team | 1 : 0..* each side | Both required | Provider | With handoff | Provider ≠ receiver | T7 provides INTERFACE_CONTRACT to T9 |
| R18 | Commitment **has** Progress Update / Update **reports on** Commitment | 1 : 0..* | Optional until IN_PROGRESS | Owning team (P2) | Append-only; never deleted | Updates ordered by as-of; latest drives derived status; measure.done ≤ measure.total | C-05 update: 7 of 9 attributes groups done, forecast +3 days |
| R19 | Commitment **is affected by** Impediment / Impediment **affects** Commitment | 1 : 0..* | Optional | Owning team | With commitment | An Impediment of kind BLOCKER implies the latest Progress Update shows work stopped or slowed | BLOCKER on C-17 |
| R20 | Impediment **is caused by** Dependency / Dependency **causes** Impediment | 0..1 : 0..* | Optional | Impediment raiser | n/a | If set, the dependency's predecessor owner is the "blocking team" | C-17 blocker caused by dependency on C-05 |
| R21 | Progress Update **raises** Impediment / Impediment **was raised in** Progress Update | 0..1 : 0..1 | Optional | P2 | n/a | The engineer sponsor's shape: one update may carry one blocker | as above |
| R22 | Resource **is assigned to** Commitment via Assignment / Commitment **is staffed by** Resource | 0..* : 0..* (link) | Optional | Owning team manager | With commitment | Assignment period within commitment window; sum of effort fractions per resource per day ≤ availability (Stage 7 over-assignment case) | R-07 assigned 0.5 to C-19, weeks 5–8 |
| R23 | Team **has** Resource / Resource **belongs to** Team | 1 : 0..* | Resource needs a team | Team manager | Team cannot archive with active resources | A resource's assignments are only to commitments its team owns **(challenged — Q5)** | R-07 belongs to T7 |
| R24 | Resource **has** Availability Period / Period **applies to** Resource | 1 : 0..* | Optional | Team manager | Append-only | Periods for one resource do not overlap | R-07 PTO weeks 6–7, availability 0 |
| R25 | Resource **has** Skill via Resource Skill / Skill **is held by** Resource | 0..* : 0..* (link) | Optional | Team manager | With resource | Level from a controlled list | R-07: "search-platform configuration: proficient" |
| R26 | User **holds** Project Role via Role Assignment / Role **is held by** User | 0..* : 0..* (link) | A user must have ≥1 role assignment to act | P1 (program-scoped) or admin | Append-only with end date | TEAM_MANAGER role assignments are team-scoped and at most one active per team; LSO at most one per launch | User U-12 is TEAM_MANAGER of T2 and GATE_APPROVER of G2a |
| R27 | Role Assignment **is scoped to** Team / Team **scopes** Role Assignments | 0..1 : 0..* | Required for team-scoped roles | P1 | n/a | Role type determines whether team scope is required | as above |
| R28 | Application Persona **is implied by** Project Role / Project Role **maps to** Persona | 1 : 1..* | Required | Reference data | n/a | Every role maps to exactly one persona (P1, P2 or P3) | TEAM_MANAGER, GATE_APPROVER, LSO → P2 |
| R29 | User **may be** Resource / Resource **may be** User | 0..1 : 0..1 | Optional both ways | Team manager | Independent | A user without a resource link cannot be assigned work; a resource without a user cannot log in | Manager of T2 is also resource R-02 |
| R30 | Approval **governs** {Milestone, Commitment, Launch Scope, Constraint, Dependency} / object **is approved by** Approval | 1 : 0..* (per object type) | Optional | Approver's role assignment | Append-only | Approval.object_type ∈ allowed set; approver role must hold the right listed in Stage 1 decision-rights matrix | G4 approved by T10's GATE_APPROVER, QUALIFIED |
| R31 | Role Assignment **makes** Approval / Approval **is made under** Role Assignment | 1 : 0..* | Required | Approver | n/a | Approval recorded under an active role assignment at as-of | as above |
| R32 | Constraint **applies to** {Launch Initiative, Phase, Commitment} / object **is constrained by** Constraint | 1 : 0..* | Launch must have ≥1 TARGET_DATE and ≥1 HARD_STOP constraint | P1 (HARD_STOP privileged) | With object | HARD_STOP date ≥ TARGET_DATE date; a Constraint has exactly one target object | Launch F: TARGET_DATE 4 Dec, HARD_STOP 31 Dec |
| R33 | Assumption **supports** {any governed value or entity} / value **rests on** Assumption | 0..* : 0..* | Optional | Author | Append-only; superseded, never deleted | An assumption may support many values; a value may rest on many assumptions | Assumption A-14 "QA window = 1.2 × build" supports C-25's window |
| R34 | Assumption **supersedes** Assumption / Assumption **is superseded by** Assumption | 0..1 : 0..1 | Optional | Author | n/a | No cycles; superseded assumption keeps its validation records | A-14 supersedes A-09 |
| R35 | Validation Record **validates** Assumption / Assumption **has** Validation Records | 1 : 0..* | Optional | Validator's role assignment | Append-only | Latest record sets the assumption's state; QUALIFIED requires a note | Sponsor validates A-14 QUALIFIED "1.0–1.5× is realistic" |
| R36 | Source Reference **is cited by** {Assumption, Handoff, Constraint, any entered value} / entity **cites** Source Reference | 1 : 0..* | Every entered baseline value needs ≥1 source reference of type SYNTHETIC_RULE, TEAM_DESIGN_CHOICE or sponsor type | Author | Never deleted | A value whose only source is SPONSOR_* must carry a locator; a value with no source is a Stage 7 failure ("record whose source is ambiguous") | C-22 cites Pt2 38:27 (SPONSOR_TRANSCRIPT) |
| R37 | Status History **records change to** {any governed entity} / entity **has** Status History | 1 : 0..* | Every state transition writes one entry | System on behalf of user | Never deleted | Entry carries changed-by user and as-of; derived values write to history with source type DERIVED, never overwrite entered values | C-05 state ACCEPTED→IN_PROGRESS by U-12 |

## Relationships tested against the Phase Brief's required examples

| Required test | Covered by | Result |
|---|---|---|
| A project contains phases | R07 | 1 : 1..* |
| A phase contains commitments | R08 | 1 : 0..* |
| A commitment is owned by exactly one team | R10 | invariant stated |
| A commitment may have multiple consuming teams | R11 | link entity |
| A dependency connects predecessor to successor | R15 | link entity, no cycle |
| A milestone may depend on several commitments | R14 | 0..* : 0..* |
| A resource may be assigned to several commitments over time | R22 | link with period |
| An acceptance criterion belongs to a commitment, deliverable or gate | R12, R13 | exactly one parent; Deliverable is RESERVE so not a parent in v1 |
| An assumption may support several synthetic values | R33 | 0..* : 0..* |
| A validation record may approve, reject or qualify an assumption | R35 | verdict enumeration |

## Relationships deliberately absent

- **Team → Team "depends on":** dependencies are between commitments, not teams; a team-level view is derived through R10 + R15. Storing it directly would create a second, driftable truth.
- **Launch → Team "participates in":** derived from R10; a team with no commitment in a launch does not participate (padding tripwire).
- **User → Team "is member of":** replaced by R26/R27 (role assignment) and R29 (resource). Membership without a role or a resource record has no meaning in Ripple.
- **Commitment → Jira ticket / work item:** excluded by the granularity rule; no seam is provided on purpose.
