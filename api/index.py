"""
Vercel entry point for the Ripple API (15 Oct 2026).

On Vercel the React app (ripple-ui/dist) is served as static files and every
request to /api/... is rewritten to this function (vercel.json). It only puts
backend/ on the import path and exposes the existing FastAPI app, so the routes,
rules and permission checks (D06) are exactly the ones that run locally.

The database is Supabase Postgres, named by RIPPLE_DATABASE_URL in the Vercel
project's environment variables (never committed); backend/app/db.py pools
nothing itself and goes through Supabase's transaction pooler. Locally, run the
API with uvicorn from backend/ instead (backend/README.md).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "backend"))

from app.main import app  # noqa: E402,F401  (Vercel serves the ASGI `app`)
