"""Alembic environment: migrations run against the URL in app/config.py (or the
one the caller set), with SQLite batch mode so later ALTERs work on SQLite."""
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app import config as app_config
from app.models import Base

cfg = context.config
if cfg.config_file_name is not None:
    fileConfig(cfg.config_file_name, disable_existing_loggers=False)
url = cfg.get_main_option("sqlalchemy.url")
if not url or url == "sqlite:///var/ripple.db":
    url = app_config.DATABASE_URL
target_metadata = Base.metadata


def run_offline() -> None:
    context.configure(url=url, target_metadata=target_metadata, literal_binds=True, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


def run_online() -> None:
    section = cfg.get_section(cfg.config_ini_section) or {}
    section["sqlalchemy.url"] = url
    connectable = engine_from_config(section, prefix="sqlalchemy.", poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata, render_as_batch=True)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_offline()
else:
    run_online()
