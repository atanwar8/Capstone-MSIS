/*
 * phases.js — how phases are labelled on screen (7 Oct 2026).
 *
 * A letter is a workstream stage: phases that run at the same time share a
 * letter and are numbered (C1, C2, C3); a phase that runs on its own is just
 * its letter (A); the next stage takes the next letter. "At the same time"
 * means the planned windows overlap, directly or through a chain of
 * overlapping phases, so the label follows the plan's dates and is never
 * typed. Within a letter, phases are numbered by start date, then end date.
 *
 * The data package's own labels (L0…L9, B1…B4) are kept on each phase as
 * `source_label`; only what the screens show changes. Deliverables carry
 * their phase's label as `phase_label`, so they are relabelled too.
 *
 * Pure and idempotent: labelling the same data twice gives the same labels.
 */

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** { [phaseId]: label } for a list of phases with planned_start / planned_end. */
export function phaseLabels(phases) {
  const order = (phases || [])
    .map((ph, i) => ({ ph, i }))
    .filter(({ ph }) => ph.planned_start && ph.planned_end)
    .sort(
      (a, b) =>
        a.ph.planned_start.localeCompare(b.ph.planned_start) ||
        a.ph.planned_end.localeCompare(b.ph.planned_end) ||
        a.i - b.i,
    )
    .map(({ ph }) => ph);
  // Group phases whose windows overlap (a new group starts after the
  // latest end seen so far).
  const groups = [];
  let end = "";
  for (const ph of order) {
    if (!groups.length || ph.planned_start > end) {
      groups.push([ph]);
      end = ph.planned_end;
    } else {
      groups[groups.length - 1].push(ph);
      if (ph.planned_end > end) end = ph.planned_end;
    }
  }
  const out = {};
  groups.forEach((g, gi) => {
    const letter = LETTERS[gi] || `Z${gi - LETTERS.length + 1}`;
    g.forEach((ph, i) => (out[ph.id] = g.length > 1 ? `${letter}${i + 1}` : letter));
  });
  return out;
}

/** Relabels a project's phases and its deliverables' phase labels in place. */
export function relabelPhases(data) {
  if (!data?.phases?.length) return data;
  const labels = phaseLabels(data.phases);
  for (const ph of data.phases) {
    if (ph.source_label === undefined) ph.source_label = ph.label;
    if (labels[ph.id]) ph.label = labels[ph.id];
  }
  for (const c of data.commitments || [])
    if (labels[c.phase_id]) c.phase_label = labels[c.phase_id];
  return data;
}
