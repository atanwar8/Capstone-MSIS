"""
Local commands (run from backend/ with the virtual environment active):

    python -m app.cli migrate      # bring the database schema up to date (Alembic)
    python -m app.cli seed         # migrate, then seed an empty database (a seeded one is left alone)
    python -m app.cli reset        # DELETE the local database file, migrate and seed again
    python -m app.cli report       # print the import report of the current database
    python -m app.cli dictionary   # print the data dictionary (tables, columns, keys) as Markdown
    python -m app.cli api-docs     # print the API reference (every endpoint) as Markdown
    python -m app.cli reset-cloud  # put the CLOUD (Supabase) database back to the baseline (app/cloud.py)
    python -m app.cli reset-demo [--cloud]  # the demo reset: empty and re-seed in one transaction
                                             # (services/demo.py), locally or on the CLOUD database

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
from sqlalchemy import func, select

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


def api_docs() -> str:
    """The API reference, generated from the running app so it never drifts from it:
    every endpoint from FastAPI's OpenAPI schema (method, path, parameters, request
    body), and the service function each route calls with that function's docstring
    (read from the route's source). docs/api-reference.md is this output."""
    import inspect
    import re as _re
    from .api import routes as R
    from .main import app
    spec = app.openapi()
    schemas = spec.get("components", {}).get("schemas", {})
    endpoint = {(route.path, method.lower()): route.endpoint
                for route in app.routes if hasattr(route, "methods") for method in route.methods}

    def type_of(prop: dict) -> str:
        if "$ref" in prop:
            return prop["$ref"].split("/")[-1]
        if "anyOf" in prop:
            return " or ".join(type_of(x) for x in prop["anyOf"] if x.get("type") != "null") + " (optional)"
        if prop.get("type") == "array":
            return f"list of {type_of(prop.get('items', {}))}"
        if "enum" in prop:
            return " · ".join(str(v) for v in prop["enum"])
        return prop.get("format") or prop.get("type") or "any"

    def services_called(fn) -> list[str]:
        src = inspect.getsource(fn)
        names = []
        for mod, attr in _re.findall(r"\b([a-z_]+)\.([a-z_]+)\b", src):   # called, or passed to write()
            target = getattr(getattr(R, mod, None), attr, None)
            if callable(target) and getattr(target, "__module__", "").startswith("app.services") and f"{mod}.{attr}" not in names:
                names.append(f"{mod}.{attr}")
        for name in ("project_cost", "can"):
            if _re.search(rf"\b{name}\(", src) and name not in names:
                names.append(name)
        return names

    def first_para(doc: str | None) -> str:
        return " ".join((doc or "").strip().split("\n\n")[0].split())

    lines = ["# Ripple API reference", "",
             "Generated from the running app by `python -m app.cli api-docs` (FastAPI's OpenAPI schema and the route",
             "sources). Do not edit by hand; regenerate after changing an endpoint. The interactive version is at",
             "`http://127.0.0.1:8000/docs` while the API runs.", "",
             "Every endpoint except `/api/health` and `/api/personas` needs the `X-Ripple-Actor` header: the acting user",
             "in the synthetic demo (a persona switcher, not authentication; golden rules D06, D11). Errors: 401 no actor,",
             "403 not allowed, 404 no such record, 409 conflicts with the current state, 422 invalid input, each with a",
             "`detail` sentence. Rights are checked by the services named below (`services/rights.py`).", ""]
    tag_order = []
    for path, ops in spec["paths"].items():
        for op in ops.values():
            for t in op.get("tags", ["other"]):
                if t not in tag_order:
                    tag_order.append(t)
    lines += ["| Group | Endpoints |", "|---|---|"]
    for tag in tag_order:
        n = sum(1 for ops in spec["paths"].values() for op in ops.values() if tag in op.get("tags", ["other"]))
        lines.append(f"| [{tag}](#{tag}) | {n} |")
    lines.append("")
    for tag in tag_order:
        lines += [f"## {tag}", ""]
        for path, ops in spec["paths"].items():
            for method, op in ops.items():
                if tag not in op.get("tags", ["other"]):
                    continue
                lines += [f"### `{method.upper()} {path}`", ""]
                doc = first_para(op.get("description"))
                fn = endpoint.get((path, method))
                called = services_called(fn) if fn else []
                if doc:
                    lines += [doc, ""]
                for name in called:
                    mod, _, attr = name.rpartition(".")
                    target = getattr(getattr(R, mod, None), attr, None) if mod else None
                    sdoc = first_para(getattr(target, "__doc__", None)) if target else ""
                    lines.append(f"- Calls `services/{mod}.py` `{attr}`" + (f": {sdoc}" if sdoc else "") if mod
                                 else f"- Calls `{name}`")
                params = [x for x in op.get("parameters", []) if x.get("in") != "header"]
                if params:
                    lines.append("- Parameters: " + "; ".join(
                        f"`{x['name']}` ({x['in']}, {type_of(x.get('schema', {}))}{', required' if x.get('required') else ''})"
                        for x in params))
                body = op.get("requestBody", {}).get("content", {}).get("application/json", {}).get("schema")
                if body:
                    name = type_of(body)
                    sch = schemas.get(name, {})
                    req = set(sch.get("required", []))
                    fields = "; ".join(f"`{k}` ({type_of(v)}{', required' if k in req else ''})"
                                       for k, v in sch.get("properties", {}).items())
                    lines.append(f"- Body `{name}`: {fields}" if fields else f"- Body `{name}`")
                lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m app.cli", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["migrate", "seed", "reset", "report", "dictionary", "api-docs", "reset-cloud",
                                        "reset-demo"])
    ap.add_argument("--yes", action="store_true", help="reset-cloud / reset-demo: do not ask for confirmation")
    ap.add_argument("--cloud", action="store_true", help="reset-demo: the cloud database (RIPPLE_CLOUD_DATABASE_URL)")
    args = ap.parse_args(argv)
    if args.command == "migrate":
        migrate()
        from .cloud import mask
        print("Schema is up to date:", mask(config.DATABASE_URL))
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
    elif args.command == "api-docs":
        sys.stdout.write(api_docs())
    elif args.command == "reset-cloud":
        from . import cloud
        url = cloud.cloud_url()
        print("This deletes every change made on the live site and restores the baseline in", cloud.mask(url))
        if not args.yes:
            try:
                answer = input("Type RESET to continue: ").strip()
            except EOFError:                     # no keyboard (a script or an agent without --yes)
                answer = ""
            if answer != "RESET":
                print("Nothing changed. (Run with --yes to skip this question.)")
                return 1
        summary = cloud.reset_cloud(url)
        print(json.dumps(summary, indent=2))
        return 0 if summary["ok"] else 2
    elif args.command == "reset-demo":
        # 19 Nov 2026: the manual demo reset (services/demo.py). There is no button or
        # endpoint for it: an agent or a person with the database address runs it,
        # after a yes in the chat (docs/runbooks/reset-supabase.md).
        import time
        from sqlalchemy.orm import sessionmaker
        from .cloud import cloud_url, mask
        from .services.demo import reset_to_baseline
        url = cloud_url() if args.cloud else config.DATABASE_URL
        print("Reset demo: every change since the seed is removed in", mask(url))
        if args.cloud and not args.yes:
            try:
                answer = input("Type RESET to continue: ").strip()
            except EOFError:
                answer = ""
            if answer != "RESET":
                print("Nothing changed. (Run with --yes to skip this question.)")
                return 1
        engine = db.make_engine(url)
        started = time.monotonic()
        # Row Level Security per table, before and after (Postgres only): the reset
        # must leave it exactly as it was (on Supabase: on for all 47 tables).
        rls_sql = ("select count(*), count(*) filter (where rowsecurity) from pg_tables "
                   "where schemaname = 'public'")
        rls_before = None
        if engine.dialect.name == "postgresql":
            from sqlalchemy import text
            with engine.connect() as c:
                rls_before = tuple(c.execute(text(rls_sql)).one())
        with sessionmaker(bind=engine, expire_on_commit=False, future=True)() as s:
            try:
                report = reset_to_baseline(s)
                s.commit()
            except Exception:
                s.rollback()
                raise
            projects = s.scalar(select(func.count()).select_from(m.Project))
            out = {"projects": projects, "rows": sum(report["row_counts"].values())}
            if rls_before is not None:
                out["tables"], out["rls_on"] = s.execute(text(rls_sql)).one()
        engine.dispose()
        ok = projects == 2 and (rls_before is None or (out["tables"], out["rls_on"]) == rls_before)
        print(json.dumps({"ok": ok, **out, "seconds": round(time.monotonic() - started, 1)}, indent=2))
        return 0 if ok else 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
