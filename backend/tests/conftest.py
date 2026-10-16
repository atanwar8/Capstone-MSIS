"""
Test fixtures. The seed runs once per test session into a template SQLite file;
every test gets its own copy of that file, so tests never share state and can
run in any order. Nothing here touches backend/var/ripple.db.

Postgres (15 Oct 2026, for the Supabase deployment): with
RIPPLE_TEST_POSTGRES_URL set to a throwaway server's admin database (for example
postgresql+psycopg://postgres:pw@127.0.0.1:55432/postgres), the seed runs once
into a template database and every test gets its own database cloned from it
(CREATE DATABASE ... TEMPLATE), so the same rules are proven on Postgres. Never
point it at Supabase: it creates and drops databases.
"""
from __future__ import annotations

import os
import pathlib
import shutil

import itertools

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

TEMPLATE_DIR = None
PG_ADMIN = os.environ.get("RIPPLE_TEST_POSTGRES_URL")
PG_TEMPLATE = "ripple_test_template"
_pg_ids = itertools.count()


def _pg_admin(sql: str) -> None:
    engine = create_engine(PG_ADMIN, isolation_level="AUTOCOMMIT", future=True)
    with engine.connect() as c:
        c.execute(text(sql))
    engine.dispose()


def _pg_url(name: str) -> str:
    return make_url(PG_ADMIN).set(database=name).render_as_string(hide_password=False)


@pytest.fixture(scope="session")
def template_db(tmp_path_factory) -> pathlib.Path | str:
    if PG_ADMIN:
        _pg_admin(f"DROP DATABASE IF EXISTS {PG_TEMPLATE} WITH (FORCE)")
        _pg_admin(f"CREATE DATABASE {PG_TEMPLATE}")
        url = _pg_url(PG_TEMPLATE)
        os.environ["RIPPLE_DATABASE_URL"] = url
        from app.cli import seed_database
        from app import db
        report = seed_database(url)
        assert not report.get("skipped"), report
        db.engine.dispose()
        # The seed's own engines keep pooled connections open; a database can be
        # cloned only when nobody is connected to it.
        _pg_admin(f"SELECT pg_terminate_backend(pid) FROM pg_stat_activity "
                  f"WHERE datname = '{PG_TEMPLATE}' AND pid <> pg_backend_pid()")
        return PG_TEMPLATE
    path = tmp_path_factory.mktemp("seed") / "template.db"
    url = f"sqlite:///{path}"
    os.environ["RIPPLE_DATABASE_URL"] = url
    from app.cli import seed_database
    report = seed_database(url)
    assert not report.get("skipped"), report
    return path


@pytest.fixture()
def db_url(template_db, tmp_path):
    if PG_ADMIN:
        name = f"ripple_test_{os.getpid()}_{next(_pg_ids)}"
        _pg_admin(f"CREATE DATABASE {name} TEMPLATE {PG_TEMPLATE}")
        yield _pg_url(name)
        _pg_admin(f"DROP DATABASE IF EXISTS {name} WITH (FORCE)")
        return
    path = tmp_path / "test.db"
    shutil.copy(template_db, path)
    yield f"sqlite:///{path}"


@pytest.fixture()
def factory(db_url):
    from app.db import make_engine
    engine = make_engine(db_url)
    yield sessionmaker(bind=engine, expire_on_commit=False, future=True)
    engine.dispose()


@pytest.fixture()
def session(factory):
    with factory() as s:
        yield s


@pytest.fixture()
def client(factory):
    from fastapi.testclient import TestClient
    from app.db import get_session
    from app.main import app

    def _session():
        with factory() as s:
            yield s

    app.dependency_overrides[get_session] = _session
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def as_(user: str) -> dict:
    return {"X-Ripple-Actor": user}


PM, LEADER, LEADER2, PORTFOLIO = "USR-001", "USR-002", "USR-031", "USR-030"
SEARCH_MGR = "USR-016"          # manages Search (TM-06) and Merchandising (TM-11); hands-on as RS-0019
EXP_MGR = "USR-017"             # manages Experience (TM-07) and Platform (TM-12)
QA_MGR, SEC_MGR = "USR-018", "USR-020"
CATEGORY_MGR = "USR-011"
PROJECT_MGR = "USR-032"          # project manager for Search and Merchandising on the launch
