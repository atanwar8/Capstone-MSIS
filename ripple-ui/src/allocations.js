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
