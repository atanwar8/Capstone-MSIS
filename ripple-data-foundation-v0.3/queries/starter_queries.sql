-- Starter queries for ripple_baseline.sqlite
-- Open the database in any SQLite client (VS Code SQLite extension, Cursor,
-- DBeaver, DB Browser for SQLite, or the sqlite3 command line) and run these.

-- 1. The launch at a glance: commitments by state.
SELECT state_code, COUNT(*) AS n
FROM commitments
GROUP BY state_code
ORDER BY n DESC;

-- 2. What each team owns (uses the shipped view).
SELECT * FROM v_team_commitment_load ORDER BY commitments DESC;

-- 3. The cross-team dependency graph, schedule-bearing edges only.
SELECT predecessor, predecessor_team, successor, successor_team, lag_days
FROM v_dependency_edges
WHERE schedule_bearing_flag = 1
ORDER BY predecessor;

-- 4. Where is the launch blocked right now? Open impediments with cause.
SELECT * FROM v_open_impediments ORDER BY raised_on;

-- 5. Commitments whose consumers have not all acknowledged.
SELECT c.planning_label, c.display_name, cc.consumer_team_id, cc.ack_state_code
FROM commitment_consumers cc
JOIN commitments c ON c.commitment_id = cc.commitment_id
WHERE cc.ack_state_code IN ('PENDING', 'DISPUTED')
ORDER BY c.planning_label;

-- 6. Milestone gates and the commitments tied to them.
SELECT m.planning_label AS milestone, m.display_name, m.planned_date,
       c.planning_label AS commitment, c.state_code
FROM commitment_milestones cm
JOIN milestones m ON m.milestone_id = cm.milestone_id
JOIN commitments c ON c.commitment_id = cm.commitment_id
ORDER BY m.planned_date, c.planning_label;

-- 7. Who is working on what: assignments with resource and team.
SELECT r.display_name AS resource, t.display_name AS team,
       c.planning_label AS commitment, a.effort_fraction,
       a.effective_from, a.effective_to
FROM assignments a
JOIN resources r ON r.resource_id = a.resource_id
JOIN teams t ON t.team_id = r.team_id
JOIN commitments c ON c.commitment_id = a.commitment_id
ORDER BY r.display_name, a.effective_from;

-- 8. Full audit trail for one commitment (change CMT-0005 to explore).
SELECT changed_at, field_name, old_value, new_value, source_type_code
FROM status_history
WHERE target_entity_type = 'COMMITMENT' AND target_record_id = 'CMT-0005'
ORDER BY changed_at;

-- 9. Every record's provenance: sources attached to one record.
SELECT rs.field_name, sr.title, sr.locator, sr.source_date
FROM record_sources rs
JOIN source_references sr ON sr.source_ref_id = rs.source_ref_id
WHERE rs.target_entity_type = 'COMMITMENT' AND rs.target_record_id = 'CMT-0005';

-- 10. Assumptions carried by a record.
SELECT ra.field_name, a.assumption_id, a.statement, a.category_code
FROM record_assumptions ra
JOIN assumptions a ON a.assumption_id = ra.assumption_id
WHERE ra.target_entity_type = 'COMMITMENT' AND ra.target_record_id = 'CMT-0005';
