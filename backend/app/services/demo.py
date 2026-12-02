"""
Reset demo: put the workspace back to its starting point (19 Nov 2026).

WHY. Ripple is demonstrated live, and every run changes the data: a project is
built (the PHP security patch), time off and schedules are recorded, staffing is
approved, a what-if is applied, notifications are acknowledged. The next run has
to start from exactly the same place, or the screens show other numbers than the
script ("the numbers didn't match", 18 Nov client demo).

HOW IT IS RUN. Manually, from a terminal or by an AI agent asked to "reset the
demo": `python -m app.cli reset-demo --cloud` (docs/runbooks/reset-supabase.md,
Claude Code: /reset-supabase). On 19 Nov 2026 the app briefly had a "Reset demo"
button that called this over HTTP; the product owner removed it the same day so
that nobody on the live site can wipe a demo in progress. There is no endpoint.

WHAT. Everything entered since the seed is removed and the baseline is loaded
again, in ONE transaction: every table is emptied and the same seeder that built
the database (app/seed.py, golden rule D10: lossless, deterministic import) runs
again. If any step fails, nothing changes. The two baseline projects (the launch
and Search refresh) come back exactly as seeded; anything built or changed in a
demo is gone, whatever variation was run (other teams, other dates, more
projects). The schema and its version table are untouched, and on Postgres the
row-level security set on each table stays on (TRUNCATE keeps it).

WHO. Whoever holds the database address (backend/.env, never in Git); the CLI
asks for RESET unless --yes is given after a person said yes in the chat. The
data is synthetic (AGENTS.md), so the reset loses nothing real.

BROWSERS. Time-off and staffing requests are tables of the service since 1 Dec
2026 (services/timeoff.py, services/staffing_requests.py), so the reset puts the
seeded PTO request back to waiting and removes every staffing request. The
offline build keeps its own in the browser. The seed stamps a new import run, the
workspace reports its time as meta.seeded_at (services/workspace.py), and a
browser that sees a new value forgets its requests and layout on its next load
(ripple-ui/src/api/live.ts), so a reset needs no clicks in the app.
"""
from __future__ import annotations

from sqlalchemy import text
from sqlalchemy.orm import Session

from .. import models as m


def _empty_every_table(session: Session) -> None:
    tables = m.Base.metadata.sorted_tables
    bind = session.get_bind()
    if bind.dialect.name == "postgresql":
        names = ", ".join(f'public."{t.name}"' for t in tables)
        session.execute(text(f"TRUNCATE TABLE {names} RESTART IDENTITY CASCADE"))
    else:
        # SQLite enforces foreign keys here (db.py), so children go first.
        for t in reversed(tables):
            session.execute(t.delete())
    session.flush()
    # The rows loaded before (the acting person, their roles) are gone from the
    # database; forget them so the seeder's new rows with the same keys are not
    # mistaken for them (SQLAlchemy's identity map).
    session.expunge_all()


def reset_to_baseline(session: Session) -> dict:
    """Empty every table and seed again, in the caller's transaction. Returns the
    seeder's report with the row counts. The caller commits."""
    from ..seed import seed  # imported here: the seeder reads the package files only when asked
    _empty_every_table(session)
    report = seed(session)
    if report.get("skipped"):
        raise RuntimeError(f"The baseline was not loaded: {report.get('reason')}")
    session.flush()
    return report
