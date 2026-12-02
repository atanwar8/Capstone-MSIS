"""
Request dependencies: the database session, the facts snapshot and the acting person.

The acting person comes from the X-Ripple-Actor header (a user ID such as USR-001,
or a person ID). That is the synthetic demo's persona switcher (D11): it is not
authentication, and every right is still checked by the services (D06). Before
any shared deployment a real sign-in replaces this header (D11).
"""
from __future__ import annotations

from collections.abc import Callable

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .. import config
from ..db import get_session
from ..services.data import Data
from ..services.rights import Actor, Forbidden, actor_for
from ..services.timeoff import Requester, requester_for


def get_data(session: Session = Depends(get_session)) -> Data:
    return Data(session)


def get_actor(x_ripple_actor: str | None = Header(default=None), data: Data = Depends(get_data)) -> Actor:
    if not config.DEMO_MODE:
        raise HTTPException(status_code=501, detail="Sign-in is not configured; this backend runs in synthetic demo mode only")
    if not x_ripple_actor:
        raise HTTPException(status_code=401, detail="Choose who is acting (X-Ripple-Actor header, synthetic demo mode)")
    try:
        return actor_for(data, x_ripple_actor)
    except Forbidden as e:
        raise HTTPException(status_code=403, detail=str(e))


def get_requester(x_ripple_actor: str | None = Header(default=None), data: Data = Depends(get_data)) -> Requester:
    """Like get_actor, but an engineer without a login (D05) is accepted too: the
    time-off endpoints let them act for themselves only (services/timeoff.py)."""
    if not config.DEMO_MODE:
        raise HTTPException(status_code=501, detail="Sign-in is not configured; this backend runs in synthetic demo mode only")
    if not x_ripple_actor:
        raise HTTPException(status_code=401, detail="Choose who is acting (X-Ripple-Actor header, synthetic demo mode)")
    try:
        return requester_for(data, x_ripple_actor)
    except Forbidden as e:
        raise HTTPException(status_code=403, detail=str(e))


def write(session: Session, fn: Callable, *args, **kwargs):
    """Run one mutation in one transaction: commit on success, roll back on any error."""
    try:
        out = fn(*args, **kwargs)
        session.commit()
        return out
    except Exception:
        session.rollback()
        raise
