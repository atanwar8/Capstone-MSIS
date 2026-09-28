"""
Test fixtures. The seed runs once per test session into a template SQLite file;
every test gets its own copy of that file, so tests never share state and can
run in any order. Nothing here touches backend/var/ripple.db.
"""
from __future__ import annotations

import os
import pathlib
import shutil

import pytest
from sqlalchemy.orm import sessionmaker

TEMPLATE_DIR = None


@pytest.fixture(scope="session")
def template_db(tmp_path_factory) -> pathlib.Path:
    path = tmp_path_factory.mktemp("seed") / "template.db"
    url = f"sqlite:///{path}"
    os.environ["RIPPLE_DATABASE_URL"] = url
    from app.cli import seed_database
    report = seed_database(url)
    assert not report.get("skipped"), report
    return path


@pytest.fixture()
def db_url(template_db, tmp_path) -> str:
    path = tmp_path / "test.db"
    shutil.copy(template_db, path)
    return f"sqlite:///{path}"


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
