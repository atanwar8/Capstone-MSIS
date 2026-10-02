"""
Identifiers, the demo clock and the change log: the three things every write needs.

Every mutation in the services goes through here, inside the caller's single
transaction, so a change, its change-log rows and its notifications are
committed or rolled back together (implementation plan: "one transaction for a
mutation, audit and related notifications").

Identifiers. The package's IDs are kept (CMT-0005, RS-0019). New records get
the next number of their series from the `id_counters` table (PU-0037, APR-0051,
RS-0044 ...). Numbers are issued in write order, so a re-run of the same demo
steps on a fresh seed produces the same IDs.

The demo clock. All data is synthetic and dated around the package snapshot
(Friday 5 March 2027). Stamping app writes with today's wall-clock date (2026)
would put them before the seeded history and break the "latest update" order.
So the application keeps a synthetic clock: the first write is stamped one
second after the snapshot, the next one second later, and so on. Business
dates ("today" for health and capacity) stay on the snapshot date. Both values
live in `app_settings`, written once by the seed.
"""
from __future__ import annotations

import datetime as dt

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models as m

AS_OF_KEY = "as_of"
EPOCH_KEY = "clock.epoch"


# -- settings -----------------------------------------------------------------
def get_setting(session: Session, key: str) -> str | None:
    row = session.get(m.AppSetting, key)
    return row.value if row else None


def set_setting(session: Session, key: str, value: str) -> None:
    row = session.get(m.AppSetting, key)
    if row:
        row.value = value
    else:
        session.add(m.AppSetting(key=key, value=value))


def business_as_of(session: Session) -> dt.date | None:
    v = get_setting(session, AS_OF_KEY)
    return dt.date.fromisoformat(v) if v else None


# -- identifiers ----------------------------------------------------------------
def next_id(session: Session, series: str, width: int = 4) -> str:
    """The next ID of a series, e.g. next_id(s, "PU") -> "PU-0037"."""
    row = session.get(m.Counter, series)
    if row is None:
        row = m.Counter(series=series, next_value=1)
        session.add(row)
        session.flush()
    value = row.next_value
    row.next_value = value + 1
    return f"{series}-{value:0{width}d}"


def seed_counter(session: Session, series: str, existing_ids) -> None:
    """Start a series after the highest number already used (called by the seed)."""
    top = 0
    for x in existing_ids:
        tail = str(x).rsplit("-", 1)[-1]
        if tail.isdigit():
            top = max(top, int(tail))
    row = session.get(m.Counter, series)
    if row is None:
        session.add(m.Counter(series=series, next_value=top + 1))
    else:
        row.next_value = max(row.next_value, top + 1)


# -- the demo clock -------------------------------------------------------------
def now(session: Session) -> dt.datetime:
    """The synthetic clock: one second after the previous app write (see above)."""
    epoch = get_setting(session, EPOCH_KEY)
    base = dt.datetime.fromisoformat(epoch) if epoch else dt.datetime.now(dt.timezone.utc).replace(microsecond=0, tzinfo=None)
    row = session.get(m.Counter, "CLOCK")
    if row is None:
        row = m.Counter(series="CLOCK", next_value=1)
        session.add(row)
        session.flush()
    tick = row.next_value
    row.next_value = tick + 1
    return base + dt.timedelta(seconds=tick)


# -- the change log ---------------------------------------------------------------
def _text(value) -> str | None:
    if value is None:
        return None
    if isinstance(value, (dt.date, dt.datetime)):
        return value.isoformat()
    return str(value)


def log_change(session: Session, *, table: str, record_id: str, field: str | None, old, new,
               actor_user_id: str | None, acting_role_id: str | None, at: dt.datetime,
               note: str | None = None, source: str = "ENTERED", request_id: str | None = None) -> m.ChangeLog:
    """Append one change-log row (append-only; nothing here is ever updated)."""
    row = m.ChangeLog(log_id=next_id(session, "LOG", 6), table_name=table, record_id=record_id, field=field,
                      old_value=_text(old), new_value=_text(new), changed_by=actor_user_id,
                      acting_role_assignment_id=acting_role_id, changed_at=at, source=source, note=note,
                      request_id=request_id)
    session.add(row)
    return row


def set_field(session: Session, obj, field: str, value, *, table: str, record_id: str, actor, at: dt.datetime,
              note: str | None = None, role_id: str | None = None, request_id: str | None = None) -> bool:
    """Change one field and log it, only when the value actually changes."""
    old = getattr(obj, field)
    if old == value:
        return False
    setattr(obj, field, value)
    log_change(session, table=table, record_id=record_id, field=field, old=old, new=value,
               actor_user_id=getattr(actor, "user_id", None), acting_role_id=role_id or getattr(actor, "acting_role_id", None),
               at=at, note=note, request_id=request_id)
    return True


def bump_project(session: Session, project_id: str) -> int:
    """Increase the project's revision after any change a scenario could depend on,
    so a scenario computed against an older revision is refused as stale (D07)."""
    p = session.get(m.Project, project_id)
    p.revision = (p.revision or 1) + 1
    return p.revision


def all_ids(session: Session, model, column) -> list[str]:
    return list(session.scalars(select(column)))
