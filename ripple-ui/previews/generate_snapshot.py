"""Generate synthetic preview data using the unchanged backend and a temporary DB.

Run with the backend dependencies installed. No existing database is opened.
The preview contains no network writes; this snapshot is its starting state.
"""
import json
import os
from pathlib import Path
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

with tempfile.TemporaryDirectory(prefix="ripple-preview-seed-") as folder:
    os.environ["RIPPLE_DATABASE_URL"] = f"sqlite:///{folder}/preview.db"
    from app.cli import seed_database
    from app.main import app
    from fastapi.testclient import TestClient

    seed_database()
    with TestClient(app) as client:
        response = client.get("/api/workspace", headers={"X-Ripple-Actor": "USR-001"})
        response.raise_for_status()
        snapshot = response.json()
    out = Path(__file__).parent / "snapshot.json"
    out.write_text(json.dumps(snapshot, indent=2) + "\n")
    print(f"Wrote {out.name}: {len(snapshot['teams'])} teams, {len(snapshot['projects'])} projects")
