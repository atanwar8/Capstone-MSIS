-- Integrity checks for the pieces SQL foreign keys cannot express.
-- Every query here should return ZERO rows on a healthy database.
-- These complement PRAGMA foreign_key_check (run automatically at build time)
-- and the full rule validator in verification/verify_baseline.py.

-- A. Polymorphic references: target_record_id must exist in the table named
--    by target_entity_type. One block per referencing table.
WITH targets AS (
  SELECT 'PROGRAM' AS et, program_id AS id FROM programs
  UNION ALL SELECT 'LAUNCH_INITIATIVE', launch_id FROM launch_initiatives
  UNION ALL SELECT 'LAUNCH_SCOPE', launch_scope_id FROM launch_scopes
  UNION ALL SELECT 'PRODUCT_READINESS_REQUIREMENT', requirement_id FROM product_readiness_requirements
  UNION ALL SELECT 'REQUIREMENT_COMMITMENT', requirement_commitment_id FROM requirement_commitments
  UNION ALL SELECT 'PHASE', phase_id FROM phases
  UNION ALL SELECT 'MILESTONE', milestone_id FROM milestones
  UNION ALL SELECT 'TEAM', team_id FROM teams
  UNION ALL SELECT 'USER', user_id FROM users
  UNION ALL SELECT 'ROLE_ASSIGNMENT', role_assignment_id FROM role_assignments
  UNION ALL SELECT 'RESOURCE', resource_id FROM resources
  UNION ALL SELECT 'RESOURCE_SKILL', resource_skill_id FROM resource_skills
  UNION ALL SELECT 'AVAILABILITY_PERIOD', availability_period_id FROM availability_periods
  UNION ALL SELECT 'COMMITMENT', commitment_id FROM commitments
  UNION ALL SELECT 'COMMITMENT_CONSUMER', commitment_consumer_id FROM commitment_consumers
  UNION ALL SELECT 'COMMITMENT_MILESTONE', commitment_milestone_id FROM commitment_milestones
  UNION ALL SELECT 'ACCEPTANCE_CRITERION', criterion_id FROM acceptance_criteria
  UNION ALL SELECT 'DEPENDENCY', dependency_id FROM dependencies
  UNION ALL SELECT 'HANDOFF', handoff_id FROM handoffs
  UNION ALL SELECT 'ASSIGNMENT', assignment_id FROM assignments
  UNION ALL SELECT 'PROGRESS_UPDATE', progress_update_id FROM progress_updates
  UNION ALL SELECT 'IMPEDIMENT', impediment_id FROM impediments
  UNION ALL SELECT 'APPROVAL', approval_id FROM approvals
  UNION ALL SELECT 'CONSTRAINT', constraint_id FROM constraints
  UNION ALL SELECT 'SOURCE_REFERENCE', source_ref_id FROM source_references
  UNION ALL SELECT 'ASSUMPTION', assumption_id FROM assumptions
  UNION ALL SELECT 'DATA_PACKAGE', package_id FROM data_package
),
poly AS (
  SELECT 'record_sources' AS src, record_source_id AS rid, target_entity_type AS et, target_record_id AS id FROM record_sources
  UNION ALL SELECT 'record_assumptions', record_assumption_id, target_entity_type, target_record_id FROM record_assumptions
  UNION ALL SELECT 'status_history', status_history_id, target_entity_type, target_record_id FROM status_history
  UNION ALL SELECT 'approvals', approval_id, target_entity_type, target_record_id FROM approvals
  UNION ALL SELECT 'constraints', constraint_id, target_entity_type, target_record_id FROM constraints
)
SELECT p.* FROM poly p LEFT JOIN targets t ON t.et = p.et AND t.id = p.id
WHERE t.id IS NULL;

-- B. Every row is synthetic (I-01 family).
SELECT 'commitments' AS tbl, commitment_id AS id FROM commitments WHERE synthetic_flag != 1
UNION ALL SELECT 'teams', team_id FROM teams WHERE synthetic_flag != 1
UNION ALL SELECT 'dependencies', dependency_id FROM dependencies WHERE synthetic_flag != 1;

-- C. No dependency points a commitment at itself.
SELECT dependency_id FROM dependencies
WHERE predecessor_commitment_id = successor_commitment_id;

-- D. Planned windows are ordered.
SELECT commitment_id FROM commitments
WHERE planned_start IS NOT NULL AND planned_end IS NOT NULL
  AND planned_end < planned_start;

-- E. Assignment windows are ordered and fractions are sane.
SELECT assignment_id FROM assignments
WHERE effective_to < effective_from
   OR effort_fraction <= 0 OR effort_fraction > 1;

-- F. No timestamps after the package snapshot.
SELECT 'commitments' AS tbl, commitment_id AS id, updated_at AS ts
FROM commitments, data_package
WHERE updated_at > snapshot_at;
