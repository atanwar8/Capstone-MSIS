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
"""
from __future__ import annotations

import json
import os
import urllib.error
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


class AssistantUnavailable(Exception):
    """The assistant is not configured, or the model service refused or failed."""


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
            "model": get("RIPPLE_LLM_MODEL")}


def _call(method: str, url: str, key: str, body: dict | None = None, timeout: int = 90) -> dict:
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        detail = e.read()[:300].decode(errors="replace")
        if e.code in (401, 403):
            raise AssistantUnavailable("The model service refused the API key; create a new API key and put it in "
                                       "backend/.env as RIPPLE_LLM_API_KEY") from e
        raise AssistantUnavailable(f"The model service answered {e.code}: {detail}") from e
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise AssistantUnavailable(f"The model service could not be reached ({getattr(e, 'reason', e)}); "
                                   "check the address and the network (IU VPN)") from e


def status() -> dict:
    """Configured (settings present) and connected (the service accepted the key
    and listed its models). Never returns the key."""
    s = _settings()
    out = {"configured": bool(s["base"] and s["key"]), "connected": False, "model": s["model"] or None,
           "base_url": s["base"] or None, "problem": None}
    if not out["configured"]:
        out["problem"] = "Not configured: set RIPPLE_LLM_BASE_URL and RIPPLE_LLM_API_KEY in backend/.env"
        return out
    try:
        out["model"] = _model(s)
        out["connected"] = True
    except AssistantUnavailable as e:
        out["problem"] = str(e)
    return out


def _model(s: dict) -> str:
    if s["model"]:
        return s["model"]
    models = [m.get("id") for m in _call("GET", f"{s['base']}/models", s["key"], timeout=20).get("data", [])]
    # Skip models that do not chat (embeddings, rerankers, speech, images, documents).
    models = [m for m in models if m and not any(w in m.lower() for w in
                                                  ("embed", "rerank", "whisper", "asr", "image", "docling"))]
    if not models:
        raise AssistantUnavailable("The model service lists no models; set RIPPLE_LLM_MODEL")
    return models[0]


def ask(question: str, facts: str, history: list[dict]) -> dict:
    s = _settings()
    if not (s["base"] and s["key"]):
        raise AssistantUnavailable("The assistant is not configured: set RIPPLE_LLM_BASE_URL and RIPPLE_LLM_API_KEY "
                                   "in backend/.env")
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
