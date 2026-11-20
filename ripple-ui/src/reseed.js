/*
 * After a manual demo reset, every browser starts clean by itself (19 Nov 2026).
 *
 * The product owner removed the app's "Reset demo" button so that nobody on the
 * live site can wipe a demo in progress; the demo is now reset manually on the
 * database (python -m app.cli reset-demo --cloud, docs/runbooks/reset-supabase.md).
 * That reset cannot reach what each browser keeps for itself: pending time-off
 * requests (timeoff.ts, "ripple.timeoff.v3"), staffing requests (staffing.ts,
 * "ripple.staffing.v2") and the viewer's layout ("ripple.api.v1"). Left behind,
 * an old request would show again after the reset (an approved PTO, a staffing
 * card for a project that no longer exists) and the demo would not match its
 * script.
 *
 * So the service reports when its data was last seeded (GET /api/workspace,
 * meta.seeded_at, from the newest import run; backend/app/services/workspace.py).
 * The browser remembers the value it last saw. When the value changes, the data
 * was seeded again, and api/live.ts clears the browser's own copies before the
 * screens read them. A browser that has never seen a value (its first visit, or
 * the first visit after this change) starts clean as well.
 *
 * D10 ("do not auto-reset" browser storage) concerns the offline build's own
 * keys ("ripple.react.v4", "ripple.frontend.v3", "ripple.team.v1"): they are
 * never touched here. What is cleared is the connected app's working copy of
 * requests about data that the reset has just replaced.
 *
 * Pure apart from the storage passed in, so tests/demo.test.mjs can check it.
 */
export const SEED_KEY = "ripple.seed.v1";

/**
 * True when the data was seeded again since this browser last looked, and
 * remembers the new value. False when nothing changed, when the service sent no
 * value (the offline build) or when storage is unavailable.
 */
export function reseeded(storage, seededAt) {
  if (!seededAt || !storage) return false;
  try {
    if (storage.getItem(SEED_KEY) === seededAt) return false;
    storage.setItem(SEED_KEY, seededAt);
    return true;
  } catch {
    return false;
  }
}
