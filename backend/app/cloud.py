"""
Reset the cloud database to the baseline (15 Oct 2026).

The live app (Vercel) reads and writes the Supabase Postgres database. Every
edit made on the site is kept there. This module puts that database back to
exactly the state it had on the first day: the same synthetic baseline the
local SQLite database is built from (`ripple-data-foundation-v0.3/` plus
`backend/seeds/`, which nothing in the app ever writes to).

    python -m app.cli reset-cloud          # asks you to type RESET first
    python -m app.cli reset-cloud --yes    # no question (an agent, after the person agreed)

What it does, in order:
  1. Finds the cloud address: RIPPLE_CLOUD_DATABASE_URL in the environment, or
     the same name in backend/.env (git-ignored). Refuses anything that is not
     Postgres, so it can never touch the local SQLite file.
  2. Drops every table in the public schema (Ripple's tables and Alembic's
     version table; the schema has no views, types or functions of its own).
  3. Runs the same migrate-and-seed as `python -m app.cli seed`, so the data is
     row for row the baseline (3640 rows in 45 tables on 15 Oct 2026).
  4. Turns Row Level Security back on for every table, so Supabase's public REST
     API stays closed and the backend's rights (D06) remain the only way in.
  5. Checks the result and prints a summary. The password is never printed.

What it does not reset: things kept only in a visitor's browser (pending
time-off and staffing requests, layout, theme). See docs/runbooks/reset-supabase.md.
"""
from __future__ import annotations

import os
import re

from sqlalchemy import text

from . import config, db

ENV_NAMES = ("RIPPLE_CLOUD_DATABASE_URL", "RIPPLE_SUPABASE_URL_FOR_SEEDING")   # the second is the 15 Oct name


def mask(url: str) -> str:
    """The address with its password replaced, safe to print."""
    return re.sub(r"(://[^:/@]+:)[^@]+@", r"\1********@", url)


def cloud_url() -> str:
    """The cloud database address from the environment or backend/.env."""
    found = ""
    for name in ENV_NAMES:
        found = os.environ.get(name, "")
        if found:
            break
    if not found:
        path = config.BACKEND_DIR / ".env"
        if path.exists():
            values = dict(line.split("=", 1) for line in path.read_text().splitlines()
                          if "=" in line and not line.lstrip().startswith("#"))
            for name in ENV_NAMES:
                found = values.get(name, "").strip()
                if found:
                    break
    if not found:
        raise SystemExit("No cloud database address: set RIPPLE_CLOUD_DATABASE_URL in backend/.env "
                         "(Supabase → Connect → Transaction pooler; docs/deployment.md)")
    if not found.startswith(("postgres://", "postgresql://", "postgresql+psycopg://")):
        raise SystemExit("reset-cloud only resets a Postgres (Supabase) database; use `python -m app.cli reset` locally")
    return "postgresql+psycopg://" + found.split("://", 1)[1]


def _tables(conn) -> list[str]:
    return [r[0] for r in conn.execute(text("select tablename from pg_tables where schemaname = 'public' order by 1"))]


def reset_cloud(url: str | None = None) -> dict:
    """Drop, reseed and lock the cloud database; return a summary (no password)."""
    from .cli import seed_database
    url = url or cloud_url()
    engine = db.make_engine(url)
    with engine.begin() as conn:
        before = _tables(conn)
        for t in before:
            conn.execute(text(f'drop table if exists public."{t}" cascade'))
    engine.dispose()

    report = seed_database(url)
    if report.get("skipped"):
        raise SystemExit(f"Seed did not run: {report.get('reason')}")

    engine = db.make_engine(url)
    with engine.begin() as conn:
        tables = _tables(conn)
        for t in tables:
            conn.execute(text(f'alter table public."{t}" enable row level security'))
        rls_on = conn.execute(text("select count(*) from pg_tables where schemaname = 'public' and rowsecurity")).scalar()
        projects = conn.execute(text("select count(*) from projects")).scalar()
    engine.dispose()

    rows = sum(report["row_counts"].values())
    summary = {"database": mask(url), "tables_dropped": len(before), "tables_now": len(tables),
               "rows_seeded": rows, "seeded_tables": len(report["row_counts"]), "rls_on": rls_on,
               "projects": projects, "package_id": report.get("package_id")}
    summary["ok"] = bool(rls_on == len(tables) and projects == 2 and rows > 0)
    return summary
