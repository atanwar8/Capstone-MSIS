"""The generated API reference stays in step with the code (AGENTS.md: documentation
travels with the change). docs/api-reference.md is the output of
`python -m app.cli api-docs`; regenerate it after changing an endpoint."""
import re

from app import config
from app.cli import api_docs

REFERENCE = config.REPO_DIR / "docs" / "api-reference.md"


def test_every_route_is_in_the_reference():
    routes = re.findall(r'@router\.(get|post|put|delete)\("([^"]+)"', (config.BACKEND_DIR / "app/api/routes.py").read_text())
    text = api_docs()
    assert routes and all(f"`{m.upper()} /api{p}`" in text for m, p in routes)


def test_the_committed_reference_is_current():
    assert REFERENCE.read_text() == api_docs(), "regenerate: python -m app.cli api-docs > ../docs/api-reference.md"
