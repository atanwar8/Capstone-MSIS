/*
 * allocations.js (ERD v2, step 1; 25 Sep 2026)
 *
 * Pure helpers over allocation rows, kept free of JSON imports so that Node
 * can test them directly (tests/allocations.test.mjs). A row is
 *   { person_id, project_id, hours_per_week, from, to, source, ... }
 * and means: this person gives this project hours_per_week every week from
 * `from` to `to` inclusive. The engineering-manager sponsor, 18 Sep, 36:37:
 * 40 hours is 100 %, divided against projects; an individual's hours
 * allocation against the project is all that is modelled. Everything here is
 * computed at read time; nothing is stored (I-13).
 */
export const WORKDAYS_PER_WEEK = 5;

// Rows of one person that cover a calendar day.
export function rowsCoveringDay(rows, personId, date) {
  return rows.filter((r) => r.person_id === personId && r.from <= date && r.to >= date);
}

// Hours a person is allocated on a calendar day, before availability and
// working days. hours_per_week / 5 equals the old effort_fraction * 8, so the
// baseline numbers do not move (tests/allocations.test.mjs, equality check).
export function hoursOnDay(rows, personId, date) {
  return rowsCoveringDay(rows, personId, date).reduce(
    (sum, r) => sum + r.hours_per_week / WORKDAYS_PER_WEEK,
    0,
  );
}

// Rows of one person that overlap a week (dates = the week's calendar days).
export function rowsInWeek(rows, personId, dates) {
  const first = dates[0],
    last = dates[dates.length - 1];
  return rows.filter((r) => r.person_id === personId && r.from <= last && r.to >= first);
}

// Hours one row contributes in a week, counted day by day: nothing on a
// non-working day, nothing on a day the person is fully away. Mirrors
// model.js assignmentHours for the deliverable-level rows.
export function allocationHours(row, person, dates, isWorkday, availabilityOn) {
  return dates.reduce((sum, d) => {
    if (isWorkday && !isWorkday(d)) return sum;
    if (row.from > d || row.to < d) return sum;
    const av = availabilityOn ? availabilityOn(person, d) : null;
    if (av && av.fraction === 0) return sum;
    return sum + row.hours_per_week / WORKDAYS_PER_WEEK;
  }, 0);
}

// Hours a person gives one project in a week, through allocationHours.
export function projectHours(rows, person, projectId, dates, isWorkday, availabilityOn) {
  return rowsInWeek(rows, person.id, dates)
    .filter((r) => r.project_id === projectId)
    .reduce((sum, r) => sum + allocationHours(r, person, dates, isWorkday, availabilityOn), 0);
}

// Distinct projects a person is allocated to in a week.
export function projectsOf(rows, personId, dates) {
  return [...new Set(rowsInWeek(rows, personId, dates).map((r) => r.project_id))];
}

// Concatenation with stable order; lists that are not arrays are skipped.
export function mergeRows(...lists) {
  return lists.filter(Array.isArray).flat();
}

/*
 * The allocation rows the app itself holds, from its projects and its
 * team-level allocations (model.js allocationRows adds the baseline rows in
 * front of these):
 *  PLAN rows: for each project and each team on its plan, one row per named
 *    person with their weekly hours, from the project's start to its target
 *    (the team manager plans "per resource per project", 18 Sep, 32:25);
 *  TEAM_LEVEL rows: the hours in allocationsMap["<projectId>:<teamId>"] for
 *    a project whose plan names nobody on that team ("Additional hours /
 *    week" on a team sheet, or a plan saved with hours only). A team with
 *    named people is represented by its PLAN rows alone, because
 *    createProject writes both the team hours and the named people for the
 *    same team; counting both would double the hours. person_id is null on
 *    a team-level row, so it never counts for a person.
 */
export function stateRows(projects, allocationsMap) {
  const plan = [],
    teamLevel = [],
    named = new Set(),
    byId = Object.fromEntries((projects || []).map((p) => [p.id, p]));
  for (const p of projects || []) {
    for (const [teamId, r] of Object.entries(p.plan || {})) {
      for (const [personId, h] of Object.entries(r?.people || {})) {
        if (!(Number(h) > 0)) continue;
        named.add(p.id + ":" + teamId);
        plan.push({
          allocation_id: `PLAN:${p.id}:${teamId}:${personId}`,
          person_id: personId,
          project_id: p.id,
          functional_team_id: teamId,
          hours_per_week: Number(h),
          from: p.start,
          to: p.target,
          source: "PLAN",
        });
      }
    }
  }
  for (const [key, v] of Object.entries(allocationsMap || {})) {
    if (named.has(key) || !(Number(v) > 0)) continue;
    const [projectId, teamId] = key.split(":"),
      p = byId[projectId];
    teamLevel.push({
      allocation_id: `TEAM:${key}`,
      person_id: null,
      project_id: projectId,
      functional_team_id: teamId,
      hours_per_week: Number(v),
      from: p?.start ?? null,
      to: p?.target ?? null,
      source: "TEAM_LEVEL",
    });
  }
  return mergeRows(plan, teamLevel);
}

// The standing hours of one functional team on the projects the app holds
// (PLAN and TEAM_LEVEL rows), regardless of dates: the figure the team
// capacity card adds to the baseline week (model.js capacity).
export function standingTeamHours(rows, functionalTeamId) {
  return rows
    .filter(
      (r) =>
        r.source !== "DERIVED_FROM_ASSIGNMENTS" &&
        r.functional_team_id === functionalTeamId,
    )
    .reduce((sum, r) => sum + r.hours_per_week, 0);
}

/*
 * Load of one person over a window of weeks, across the projects the app
 * holds (ERD v2 follow-up, 25 Sep 2026): the peak weekly rate of their
 * baseline-launch rows inside the window, plus every PLAN row on other
 * projects that overlaps it. Used to say, at the moment a team manager types
 * hours for a person on a project, whether that person is already spoken for
 * during that project. The engineering-manager sponsor, 18 Sep, 33:24: "If I
 * can tell I've got someone committed for the next four weeks at 40 hours,
 * I shouldn't staff them"; 21:04: flag it, do not refuse it. Row totals only
 * change at row boundaries, so the peak is read at those dates.
 */
export function standingLoad(rows, personId, window, weeklyCapacity, excludeProjectId) {
  const { from, to } = window;
  const mine = rows.filter(
    (r) =>
      r.person_id === personId &&
      r.project_id !== excludeProjectId &&
      r.from <= to &&
      r.to >= from,
  );
  const base = mine.filter((r) => r.source === "DERIVED_FROM_ASSIGNMENTS");
  const dates = new Set([from, ...base.map((r) => r.from)].filter((d) => d >= from && d <= to));
  let peak = 0;
  for (const d of dates) peak = Math.max(peak, hoursOnDay(base, personId, d) * WORKDAYS_PER_WEEK);
  const plans = mine
    .filter((r) => r.source === "PLAN")
    .reduce((sum, r) => sum + r.hours_per_week, 0);
  const assigned = peak + plans;
  return {
    capacity: weeklyCapacity,
    assigned,
    free: Math.max(0, weeklyCapacity - assigned),
    projects: [...new Set(mine.filter((r) => r.source !== "TEAM_LEVEL").map((r) => r.project_id))],
  };
}
