"""The project assistant's model call (9 Oct 2026).

The program manager's Assistant tab sends a question and a summary of the
project's facts, computed by the app's own rules (who is above 1 FTE, the
recommended cover, phases, dates, dependencies, time off). This service passes
both to an OpenAI-compatible chat endpoint (REALLMS, IU's Open WebUI service)
and returns the answer. The model explains the facts it is given; it does not
invent figures, and it only proposes (D12): nothing here writes a record.

Configuration, read from the environment or from backend/.env (git-ignored,
never committed; the key never reaches the browser):
    RIPPLE_LLM_BASE_URL   REALLMS's API (LiteLLM): https://reallms.rescloud.iu.edu/direct/v1
                          (not the chat site's /api, which takes Open WebUI's own keys)
    RIPPLE_LLM_API_KEY    the REALLMS API key (sk- and 22 characters)
    RIPPLE_LLM_MODEL      a model id from GET {base}/models; gpt-oss-120b was chosen on
                          9 Oct 2026 (clear and fast on the project questions); if empty,
                          the first chat model listed
No new dependency: the call uses the standard library.

Bring your own key (15 Oct 2026, for the public deployment): a visitor can enter
their own OpenAI-compatible address, model and API key in the Assistant tab. The
browser keeps them for that tab only (sessionStorage) and sends them with each
request in headers (X-Ripple-LLM-Base, -Model, -Key); this service uses them for
that one call and never stores, logs or returns the key. A visitor's key always
wins over the server's. Because a visitor names the address the server will
call, the address is checked first (_check_base): HTTPS only, a public host only
(no loopback, private, link-local or reserved address, so the server cannot be
pointed at its own network), and redirects are never followed. Plain HTTP to
localhost is allowed only on a developer's machine (not on Vercel), for a local
stand-in model server.
"""
from __future__ import annotations

import ipaddress
import json
import os
import socket
import urllib.error
import urllib.parse
import urllib.request

from .. import config

SYSTEM = (
    "You are the project assistant in Ripple, a launch-planning tool, answering a program manager. "
    "All data is synthetic. Answer only from the PROJECT FACTS given; if a fact you need is not there, say "
    "what is missing instead of guessing. Use the names, labels and dates from the facts exactly: a phase "
    "label has no hyphen (C4, D, A1) and a deliverable code has one (C-17, B-04); never write a phase as "
    "'C-4'. Write dates like 'Mar 15'. For staffing questions, recommend from the 'Recommended cover' "
    "lists (those people stay within 1 FTE) and remind the reader that 'Request person' sends the request to "
    "the person's team manager. For what-if questions (time off, a slip), trace the effect through the "
    "listed dependencies: which deliverables move, which phases and gates, whether the launch target is at "
    "risk, and who is affected; say that the What-if scenario button gives the computed dates. You only "
    "propose; you never say a change has been made. Be concise and plain: short paragraphs, or a short list "
    "with one '- ' item per line. Use **bold** at most for a key name. No headings, no tables, no marketing "
    "tone."
)

MAX_FACTS = 20000
MAX_TURNS = 8


DEFAULT_BASE = "https://reallms.rescloud.iu.edu/direct/v1"


class AssistantUnavailable(Exception):
    """The assistant is not configured, or the model service refused or failed."""


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """A redirect could send the call (and the key) to an address that was never
    checked, so none is followed; an OpenAI-compatible API does not redirect."""

    def redirect_request(self, *args, **kwargs):
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def _check_base(url: str) -> str:
    """The visitor's model address, refused unless it is HTTPS to a public host."""
    url = (url or "").strip().rstrip("/")
    parts = urllib.parse.urlsplit(url)
    host = parts.hostname or ""
    local_dev = host in ("localhost", "127.0.0.1") and not os.environ.get("VERCEL")
    if parts.scheme != "https" and not (parts.scheme == "http" and local_dev):
        raise AssistantUnavailable("The model address must start with https://")
    if not host or parts.username or parts.password:
        raise AssistantUnavailable("The model address is not a valid web address")
    if local_dev:
        return url
    try:
        addresses = {info[4][0] for info in socket.getaddrinfo(host, parts.port or 443)}
    except OSError:
        raise AssistantUnavailable(f"The model address could not be found ({host})")
    for a in addresses:
        ip = ipaddress.ip_address(a.split("%")[0])
        if not ip.is_global:
            raise AssistantUnavailable("The model address must be a public service, not a private network address")
    return url


def visitor_settings(base: str | None, model: str | None, key: str | None) -> dict | None:
    """The settings a visitor sent with the request, or None to use the server's.
    With a key but no address, the server's address (or REALLMS) is used."""
    if not (key or "").strip():
        return None
    base = (base or "").strip() or _settings()["base"] or DEFAULT_BASE
    return {"base": _check_base(base), "key": key.strip(), "model": (model or "").strip(), "source": "visitor"}


def _settings() -> dict:
    env = {}
    path = config.BACKEND_DIR / ".env"
    if path.exists():
        for line in path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip()
    get = lambda k: os.environ.get(k) or env.get(k, "")  # noqa: E731
    return {"base": get("RIPPLE_LLM_BASE_URL").rstrip("/"), "key": get("RIPPLE_LLM_API_KEY"),
            "model": get("RIPPLE_LLM_MODEL"), "source": "server"}


def _call(method: str, url: str, key: str, body: dict | None = None, timeout: int = 90) -> dict:
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    try:
        with _opener.open(req, timeout=timeout) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        detail = e.read()[:300].decode(errors="replace")
        if e.code in (401, 403):
            raise AssistantUnavailable("The model service refused the API key; check the key (and that it belongs "
                                       "to this address), or create a new one") from e
        if 300 <= e.code < 400:
            raise AssistantUnavailable("The model address redirects elsewhere; use the service's API address") from e
        raise AssistantUnavailable(f"The model service answered {e.code}: {detail}") from e
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise AssistantUnavailable(f"The model service could not be reached ({getattr(e, 'reason', e)}); "
                                   "check the address and the network (REALLMS may need the IU network)") from e


def status(override: dict | None = None) -> dict:
    """Configured (settings present) and connected (the service accepted the key
    and listed its models). `source` says whose key: "visitor" (sent by this
    browser) or "server" (backend/.env or the deployment's settings). Never
    returns the key."""
    s = override or _settings()
    out = {"configured": bool(s["base"] and s["key"]), "connected": False, "model": s["model"] or None,
           "base_url": s["base"] or None, "problem": None, "source": s.get("source", "server")}
    if not out["configured"]:
        out["problem"] = "Not connected: enter an API key under Model settings to ask questions"
        return out
    try:
        # Always list the models, even when one is named: that is what proves the
        # key is accepted (a named model alone would report a wrong key as connected).
        out["model"] = _model(s, verify=True)
        out["connected"] = True
    except AssistantUnavailable as e:
        out["problem"] = str(e)
    return out


def _model(s: dict, verify: bool = False) -> str:
    if s["model"] and not verify:
        return s["model"]
    models = [m.get("id") for m in _call("GET", f"{s['base']}/models", s["key"], timeout=20).get("data", [])]
    if s["model"]:
        return s["model"]
    # Skip models that do not chat (embeddings, rerankers, speech, images, documents).
    models = [m for m in models if m and not any(w in m.lower() for w in
                                                  ("embed", "rerank", "whisper", "asr", "image", "docling"))]
    if not models:
        raise AssistantUnavailable("The model service lists no models; set RIPPLE_LLM_MODEL")
    return models[0]


def ask(question: str, facts: str, history: list[dict], override: dict | None = None) -> dict:
    s = override or _settings()
    if not (s["base"] and s["key"]):
        raise AssistantUnavailable("The assistant is not configured: enter an API key under Model settings "
                                   "(or set RIPPLE_LLM_BASE_URL and RIPPLE_LLM_API_KEY on the server)")
    model = _model(s)
    messages = [{"role": "system", "content": SYSTEM},
                {"role": "system", "content": "PROJECT FACTS\n" + facts[:MAX_FACTS]}]
    for turn in history[-MAX_TURNS:]:
        if turn.get("role") in ("user", "assistant") and turn.get("text"):
            messages.append({"role": turn["role"], "content": str(turn["text"])[:4000]})
    messages.append({"role": "user", "content": question[:4000]})
    out = _call("POST", f"{s['base']}/chat/completions", s["key"],
                {"model": model, "messages": messages, "temperature": 0.2, "stream": False})
    try:
        text = out["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as e:
        raise AssistantUnavailable("The model service returned an answer in an unexpected shape") from e
    return {"connected": True, "model": model, "text": (text or "").strip()}
