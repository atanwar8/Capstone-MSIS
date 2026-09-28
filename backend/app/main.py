"""
The Ripple API (golden rule D11: FastAPI over SQLite with SQLAlchemy and Alembic).

Run from backend/ (see README):
    uvicorn app.main:app --reload --port 8000

The React app calls it through the Vite dev proxy (/api). Errors map to status
codes in one place, and their messages never carry a restricted value (D06):
    Forbidden -> 403, LookupError -> 404, Conflict -> 409, ValueError -> 422.
"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api.routes import router
from .services.errors import Conflict
from .services.rights import Forbidden

app = FastAPI(title="Ripple API (synthetic demo)", version="0.1.0",
              description="Cross-team launch decision support. Synthetic data only; the X-Ripple-Actor header is "
                          "the demo persona switcher, not authentication.")
app.add_middleware(CORSMiddleware, allow_origins=["http://127.0.0.1:5174", "http://localhost:5174"],
                   allow_methods=["*"], allow_headers=["*"])
app.include_router(router)


def _error(status: int, exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=status, content={"detail": str(exc) or exc.__class__.__name__})


@app.exception_handler(Forbidden)
async def forbidden(_: Request, exc: Forbidden):
    return _error(403, exc)


@app.exception_handler(LookupError)
async def not_found(_: Request, exc: LookupError):
    if isinstance(exc, KeyError):         # a KeyError is a defect, not a missing record
        return JSONResponse(status_code=500, content={"detail": "Internal error"})
    return _error(404, exc)


@app.exception_handler(Conflict)
async def conflict(_: Request, exc: Conflict):
    return _error(409, exc)


@app.exception_handler(ValueError)
async def invalid(_: Request, exc: ValueError):
    return _error(422, exc)
