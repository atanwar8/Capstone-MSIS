"""Where things are. Every path can be overridden by an environment variable so a
test or a second local environment uses its own database (D10: one database file
per environment; database files are never committed)."""
import os
import pathlib

BACKEND_DIR = pathlib.Path(__file__).resolve().parents[1]
REPO_DIR = BACKEND_DIR.parent
DATA_PACKAGE = pathlib.Path(os.environ.get(
    "RIPPLE_DATA_PACKAGE", REPO_DIR / "ripple-data-foundation-v0.3" / "data" / "baseline_project.json"))
SEEDS_DIR = BACKEND_DIR / "seeds"
DATABASE_URL = os.environ.get("RIPPLE_DATABASE_URL", f"sqlite:///{BACKEND_DIR / 'var' / 'ripple.db'}")
# Supabase and Vercel hand out postgres:// or postgresql:// addresses; SQLAlchemy
# needs the driver named (psycopg 3), so the address is accepted as given (15 Oct 2026).
for _prefix in ("postgres://", "postgresql://"):
    if DATABASE_URL.startswith(_prefix):
        DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL.removeprefix(_prefix)
# Demo mode: the persona switcher chooses who is acting (X-Ripple-Actor header).
# It is a local synthetic demonstration, not authentication (D11).
DEMO_MODE = os.environ.get("RIPPLE_DEMO_MODE", "1") == "1"
