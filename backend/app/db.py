"""Engine and sessions. SQLite enforces foreign keys only when asked, on every
connection, so the pragma is set in a connect listener (implementation plan)."""
from contextlib import contextmanager
import pathlib

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from . import config


def make_engine(url: str | None = None) -> Engine:
    url = url or config.DATABASE_URL
    if url.startswith("sqlite:///"):
        pathlib.Path(url.removeprefix("sqlite:///")).parent.mkdir(parents=True, exist_ok=True)
    if url.startswith("postgresql"):
        # Postgres (15 Oct 2026): the cloud deployment runs as Vercel functions
        # against Supabase. Each function instance is short-lived, so connections
        # are not pooled here (NullPool) but by Supabase's pooler (Supavisor); in
        # its transaction mode (port 6543) a connection is shared between clients
        # between transactions, so psycopg must not prepare statements on it.
        from sqlalchemy.pool import NullPool
        return create_engine(url, future=True, poolclass=NullPool, connect_args={"prepare_threshold": None})
    engine = create_engine(url, future=True, connect_args={"check_same_thread": False} if url.startswith("sqlite") else {})
    if url.startswith("sqlite"):
        @event.listens_for(engine, "connect")
        def _fk_on(dbapi_connection, _record):
            cur = dbapi_connection.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()
    return engine


engine = make_engine()
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False, future=True)


def get_session():
    """FastAPI dependency: one session per request."""
    with SessionLocal() as session:
        yield session


@contextmanager
def session_scope(factory=None) -> Session:
    """One transaction: commit on success, roll back on any error (a change, its
    audit rows and its notifications succeed or fail together)."""
    session = (factory or SessionLocal)()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
