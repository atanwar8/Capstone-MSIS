"""Synthetic data only, and every persona's workspace builds (CLAUDE.md; charter N9).

The prohibited names are held outside the repository; the data package keeps
their SHA-256 hashes (ripple-data-foundation-v0.3/verification). Every word of
the backend's seed data and of every persona's workspace is hashed and checked,
so no real person's name can enter the data without failing this test."""
import hashlib
import json
import pathlib
import re

from sqlalchemy import select

from app import config, models as m
from conftest import as_

HASHES = {l.strip() for l in (config.REPO_DIR / "ripple-data-foundation-v0.3" / "verification" / "prohibited_terms.sha256")
          .read_text().splitlines() if l.strip() and not l.startswith("#")}


def prohibited_words(text: str) -> list[str]:
    # Words are also split at case changes, so a name inside a file name
    # ("TeamXxxx_Meeting.docx") is found too (PKG-0003 AM-33, 30 Sep 2026).
    words = set(re.findall(r"[A-Za-z]+", text)) | set(re.findall(r"[A-Z]?[a-z]+|[A-Z]+(?![a-z])", text))
    return sorted(w[0] + "*" * (len(w) - 1) for w in words if hashlib.sha256(w.lower().encode()).hexdigest() in HASHES)


def test_seed_files_contain_no_prohibited_names():
    for f in sorted((config.BACKEND_DIR / "seeds").glob("*.json")):
        assert prohibited_words(f.read_text()) == [], f.name


def test_import_report_contains_no_prohibited_names(session):
    run = session.scalars(select(m.ImportRun)).one()
    assert prohibited_words(json.dumps(run.report)) == []


def test_every_persona_workspace_builds_and_is_clean(client):
    personas = client.get("/api/personas").json()
    assert len(personas) >= 12
    for p in personas:
        r = client.get("/api/workspace", headers=as_(p["user_id"]))
        assert r.status_code == 200, p["name"]
        text = r.text
        assert prohibited_words(text) == [], p["name"]
        assert json.loads(text)["meta"]["synthetic"] is True
        if not p["privileged"]:
            assert "HARD_STOP" not in text and '"cost"' not in text and "hourly_rate" not in text, p["name"]
