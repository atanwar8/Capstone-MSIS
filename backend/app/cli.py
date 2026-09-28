"""
Local commands (run from backend/ with the virtual environment active):

    python -m app.cli migrate      # bring the database schema up to date (Alembic)
    python -m app.cli seed         # migrate, then seed an empty database (a seeded one is left alone)
    python -m app.cli reset        # DELETE the local database file, migrate and seed again
    python -m app.cli report       # print the import report of the current database
    python -m app.cli dictionary   # print the data dictionary (tables, columns, keys) as Markdown

`reset` is the only destructive command and only touches the SQLite file named
by RIPPLE_DATABASE_URL (default backend/var/ripple.db). Database files are never
committed (D10).
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys

from alembic import command
from alembic.config import Config
from sqlalchemy import select

from . import config, db
from . import models as m


def alembic_config(url: str | None = None) -> Config:
    cfg = Config(str(config.BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(config.BACKEND_DIR / "migrations"))
    cfg.set_main_option("sqlalchemy.url", url or config.DATABASE_URL)
    return cfg


def migrate(url: str | None = None) -> None:
    command.upgrade(alembic_config(url), "head")


def seed_database(url: str | None = None) -> dict:
    from .seed import seed
    migrate(url)
    engine = db.make_engine(url) if url else db.engine
    from sqlalchemy.orm import sessionmaker
    factory = sessionmaker(bind=engine, expire_on_commit=False, future=True)
    with db.session_scope(factory) as session:
        return seed(session)


def reset(url: str | None = None) -> dict:
    url = url or config.DATABASE_URL
    if not url.startswith("sqlite:///"):
        raise SystemExit("reset only deletes a local SQLite file; drop other databases by hand")
    path = pathlib.Path(url.removeprefix("sqlite:///"))
    db.engine.dispose()
    for suffix in ("", "-wal", "-shm", "-journal"):
        p = pathlib.Path(str(path) + suffix)
        if p.exists():
            p.unlink()
    return seed_database(url)


def dictionary() -> str:
    """The data dictionary, generated from the model so it never drifts from it."""
    lines = ["# Ripple database dictionary", "",
             "Generated from `backend/app/models.py` by `python -m app.cli dictionary`. Do not edit by hand.", ""]
    for table in m.Base.metadata.sorted_tables:
        model = next((c for c in m.Base.__subclasses__() if c.__tablename__ == table.name), None)
        doc = " ".join((model.__doc__ or "").split()) if model else ""
        lines += [f"## {table.name}", "", doc, "", "| Column | Type | Key | Required | References |", "|---|---|---|---|---|"]
        for col in table.columns:
            refs = ", ".join(f"{fk.column.table.name}.{fk.column.name}" for fk in col.foreign_keys)
            lines.append(f"| {col.name} | {col.type} | {'PK' if col.primary_key else ('unique' if col.unique else '')} | "
                         f"{'yes' if not col.nullable else 'no'} | {refs} |")
        checks = [c for c in table.constraints if c.__class__.__name__ in ("CheckConstraint", "UniqueConstraint") and c.name]
        if checks:
            lines += ["", "Constraints: " + "; ".join(
                f"`{c.name}`" + (f" ({c.sqltext})" if hasattr(c, "sqltext") else f" ({', '.join(x.name for x in c.columns)})")
                for c in checks)]
        lines.append("")
    return "\n".join(lines)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m app.cli", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["migrate", "seed", "reset", "report", "dictionary"])
    args = ap.parse_args(argv)
    if args.command == "migrate":
        migrate()
        print("Schema is up to date:", config.DATABASE_URL)
    elif args.command in ("seed", "reset"):
        report = reset() if args.command == "reset" else seed_database()
        if report.get("skipped"):
            print(report["reason"])
        else:
            print(json.dumps({k: report[k] for k in ("package_id", "hashes", "warnings", "allocation_parity")}, indent=2))
            print("Rows:", sum(report["row_counts"].values()), "in", len(report["row_counts"]), "tables")
    elif args.command == "report":
        with db.SessionLocal() as s:
            run = s.scalars(select(m.ImportRun)).first()
            print(json.dumps(run.report if run else {"seeded": False}, indent=2, default=str))
    elif args.command == "dictionary":
        print(dictionary())
    return 0


if __name__ == "__main__":
    sys.exit(main())
