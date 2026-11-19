"""
Reset demo: put the workspace back to its starting point (19 Nov 2026).

WHY. Ripple is demonstrated live, and every run changes the data: a project is
built (the PHP security patch), time off and schedules are recorded, staffing is
approved, a what-if is applied, notifications are acknowledged. The next run has
to start from exactly the same place, or the screens show other numbers than the
script ("the numbers didn't match", 18 Nov client demo). Until now that took a
command-line reset run by someone with the database password
(`python -m app.cli reset-cloud`). The product owner asked for the app's own
"Reset demo" to do it, so any presenter can start again in one click.

WHAT. Everything entered since the seed is removed and the baseline is loaded
again, in ONE transaction: every table is emptied and the same seeder that built
the database (app/seed.py, golden rule D10: lossless, deterministic import) runs
again. If any step fails, nothing changes. The two baseline projects (the launch
and Search refresh) come back exactly as seeded; anything built or changed in a
demo is gone, whatever variation was run (other teams, other dates, more
projects). The schema and its version table are untouched, and on Postgres the
row-level security set on each table stays on (TRUNCATE keeps it).

WHO. Only a program manager (D06; PM_ONLY right "reset_demo"), and the browser
asks for confirmation first. The data is synthetic (AGENTS.md), so the reset
loses nothing real.
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from .. import models as m
from .rights import Actor, require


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


def reset_demo(session: Session, actor: Actor) -> dict:
    """The program manager's Reset demo. Returns what the workspace holds now."""
    require(actor, "reset_demo")
    started = dt.datetime.now(dt.timezone.utc)
    report = reset_to_baseline(session)
    projects = session.scalar(select(func.count()).select_from(m.Project))
    return {
        "reset": True,
        "projects": projects,
        "rows": sum(report["row_counts"].values()),
        "seconds": round((dt.datetime.now(dt.timezone.utc) - started).total_seconds(), 1),
    }
