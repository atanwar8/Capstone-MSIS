-- proposed_schema_additions.sql
--
-- PROPOSAL ONLY. Not applied to any database in this repository and not part
-- of ripple-data-foundation-*. For Aneesh (data foundation owner) to accept,
-- change or reject.
--
-- Why: the team manager's "Add member" form (ripple-ui/src/roles/AddMember.tsx)
-- collects details a person needs that PKG-0003's schema.sql has no column
-- for. Everything else the form collects already maps to existing tables:
--   resources             display_name, description, team_id, seniority_code,
--                         base_capacity_fraction, is_capacity_unit_flag
--   resource_skills       skill_id, level_code
--   availability_periods  effective_from, effective_to, availability_fraction,
--                         reason_code, description
-- The frontend sends the extra details as one `resource_profile` object per
-- person (ripple-ui/src/roles/api.ts, ResourceProfileRow). This table stores it.

CREATE TABLE resource_profiles (
  resource_id               TEXT PRIMARY KEY,
  synthetic_flag            INTEGER CHECK (synthetic_flag IN (0, 1)),
  created_by_user_id        TEXT,
  created_at                TEXT,
  updated_by_user_id        TEXT,
  updated_at                TEXT,
  revision_no               INTEGER,
  archived_at               INTEGER CHECK (archived_at IN (0, 1)),
  job_title                 TEXT NOT NULL,
  work_email                TEXT NOT NULL,
  location                  TEXT,
  start_date                TEXT NOT NULL,               -- ISO date; hours count from here
  employment_type_code      TEXT CHECK (employment_type_code IN ('EMPLOYEE', 'CONTRACTOR')),
  -- Per-person override of teams.working_week_pattern_code / standard_day_hours.
  working_week_pattern_code TEXT CHECK (working_week_pattern_code IN ('CUSTOM', 'MON_FRI', 'MON_SAT', 'SUN_THU')),
  standard_day_hours        REAL CHECK (standard_day_hours > 0 AND standard_day_hours <= 12),
  day_start_time            TEXT,                        -- 'HH:MM', local to the team
  -- The line manager. Today the frontend derives the reporting line from
  -- role_assignments (team manager → portfolio manager → leadership); this
  -- column makes it a record.
  reports_to_user_id        TEXT,
  functional_team_code      TEXT,                        -- frontend team code, e.g. 'merch'
  FOREIGN KEY (resource_id)        REFERENCES resources(resource_id),
  FOREIGN KEY (reports_to_user_id) REFERENCES users(user_id),
  FOREIGN KEY (created_by_user_id) REFERENCES users(user_id),
  FOREIGN KEY (updated_by_user_id) REFERENCES users(user_id)
);

CREATE UNIQUE INDEX ux_resource_profiles_email ON resource_profiles (work_email);

-- Example: the rows one "Add member" submission produces (synthetic).
-- INSERT INTO resources (resource_id, display_name, description, synthetic_flag, created_by_user_id, created_at,
--   updated_by_user_id, updated_at, revision_no, archived_at, team_id, user_id, seniority_code,
--   base_capacity_fraction, is_capacity_unit_flag)
-- VALUES ('RS-N0001', 'Jordan Ellis', NULL, 1, 'USR-016', '2026-09-29T12:00:00Z',
--   'USR-016', '2026-09-29T12:00:00Z', 1, NULL, 'TM-11', NULL, 'JUNIOR', 1.0, 0);
-- INSERT INTO resource_skills (resource_skill_id, synthetic_flag, created_by_user_id, created_at, resource_id,
--   skill_id, level_code) VALUES ('RSK-N0001-1', 1, 'USR-016', '2026-09-29T12:00:00Z', 'RS-N0001', 'SK-0010', 'WORKING');
-- INSERT INTO availability_periods (availability_period_id, synthetic_flag, created_by_user_id, created_at,
--   resource_id, effective_from, effective_to, availability_fraction, reason_code, description)
-- VALUES ('AV-N0001-1', 1, 'USR-016', '2026-09-29T12:00:00Z', 'RS-N0001', '2027-03-15', '2027-03-19', 0.0, 'PTO', NULL);
-- INSERT INTO resource_profiles (resource_id, synthetic_flag, created_by_user_id, created_at, job_title,
--   work_email, location, start_date, employment_type_code, working_week_pattern_code, standard_day_hours,
--   day_start_time, reports_to_user_id, functional_team_code)
-- VALUES ('RS-N0001', 1, 'USR-016', '2026-09-29T12:00:00Z', 'Merchandising Analyst', 'jordan.ellis@example.com',
--   'Chicago', '2027-03-08', 'EMPLOYEE', 'MON_FRI', 8, '09:00', 'USR-016', 'merch');
