"""The Vercel deployment (15 Oct 2026): the function's dependencies match the
backend's pins, the entry point exposes the same FastAPI app, and a Supabase-style
database address is accepted as given."""
import importlib
import pathlib
import runpy

ROOT = pathlib.Path(__file__).resolve().parents[2]


def pins(path: pathlib.Path) -> dict:
    out = {}
    for line in path.read_text().splitlines():
        if line and not line.startswith("#") and "==" in line:
            name, version = line.split("==")
            out[name.lower().replace("_", "-")] = version
    return out


def test_vercel_requirements_match_the_backends_pins():
    backend, function = pins(ROOT / "backend" / "requirements.txt"), pins(ROOT / "api" / "requirements.txt")
    assert function, "api/requirements.txt lists nothing"
    for name, version in function.items():
        assert backend.get(name) == version, f"{name}: api/ pins {version}, backend/ pins {backend.get(name)}"
    for needed in ("fastapi", "sqlalchemy", "pydantic", "psycopg", "psycopg-binary"):
        assert needed in function


def test_the_vercel_entry_point_serves_the_backend_app():
    from app.main import app
    assert runpy.run_path(str(ROOT / "api" / "index.py"))["app"] is app


def test_a_supabase_address_gets_the_psycopg_driver(monkeypatch):
    from app import config
    for given in ("postgres://u:p@db.example:6543/postgres", "postgresql://u:p@db.example:6543/postgres"):
        monkeypatch.setenv("RIPPLE_DATABASE_URL", given)
        assert importlib.reload(config).DATABASE_URL == "postgresql+psycopg://u:p@db.example:6543/postgres"
    monkeypatch.undo()                 # the test database's address again, for later tests
    importlib.reload(config)


# -- reset-cloud (15 Oct 2026): the safety checks; the reset itself needs a real Postgres ----
def test_reset_cloud_refuses_anything_but_postgres(monkeypatch):
    import pytest
    from app import cloud
    monkeypatch.setenv("RIPPLE_CLOUD_DATABASE_URL", "sqlite:///var/ripple.db")
    with pytest.raises(SystemExit, match="only resets a Postgres"):
        cloud.cloud_url()


def test_reset_cloud_without_an_address_explains_where_to_put_it(monkeypatch, tmp_path):
    import pytest
    from app import cloud, config
    for name in cloud.ENV_NAMES:
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(config, "BACKEND_DIR", tmp_path)          # no backend/.env there
    with pytest.raises(SystemExit, match="RIPPLE_CLOUD_DATABASE_URL"):
        cloud.cloud_url()


def test_reset_cloud_reads_backend_env_and_never_prints_the_password(monkeypatch, tmp_path):
    from app import cloud, config
    for name in cloud.ENV_NAMES:
        monkeypatch.delenv(name, raising=False)
    (tmp_path / ".env").write_text("# comment\nRIPPLE_CLOUD_DATABASE_URL=postgresql://u.ref:s3cretPW@pool.example:6543/postgres\n")
    monkeypatch.setattr(config, "BACKEND_DIR", tmp_path)
    url = cloud.cloud_url()
    assert url == "postgresql+psycopg://u.ref:s3cretPW@pool.example:6543/postgres"
    assert "s3cretPW" not in cloud.mask(url) and cloud.mask(url).endswith("@pool.example:6543/postgres")


def test_vercel_json_passes_vercels_own_limits_and_ships_the_seed_inputs():
    """19 Nov 2026: a preview deploy failed because functions.excludeFiles was
    longer than Vercel allows (256 characters). The seed inputs were made to ship
    for an in-app Reset demo; the reset is manual since the same day (the CLI,
    services/demo.py), and the deployed list is kept as it is, proven on Vercel."""
    import fnmatch
    import json
    cfg = json.loads((ROOT / "vercel.json").read_text())
    fn = cfg["functions"]["api/index.py"]
    assert len(fn["excludeFiles"]) <= 256
    assert fn["maxDuration"] >= 120
    patterns = fn["excludeFiles"].strip("{}").split(",")
    from app import config
    needed = [config.DATA_PACKAGE, config.SEEDS_DIR / "display_overlay.json", config.SEEDS_DIR / "backend_reference.json",
              config.SEEDS_DIR / "project_b.json"]
    for path in needed:
        rel = path.resolve().relative_to(ROOT).as_posix()
        assert path.exists(), rel
        assert not any(fnmatch.fnmatch(rel, p) for p in patterns), f"{rel} is excluded from the API function"
