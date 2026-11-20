"""The project assistant route (services/assistant.py): configuration, rights, and the
model call through an OpenAI-compatible endpoint. The model service is replaced by a
stand-in; no test contacts a real service or reads a real key."""
from app.services import assistant as svc
from conftest import EXP_MGR, PM, as_

Q = {"project_id": "LI-0001", "question": "Who could cover Xenia Popov's week of Mar 15?", "facts": "Over 1 FTE: ..."}


def unconfigured(monkeypatch):
    monkeypatch.setattr(svc, "_settings", lambda: {"base": "", "key": "", "model": "", "source": "server"})


def configured(monkeypatch, reply=None, error=None):
    monkeypatch.setattr(svc, "_settings", lambda: {"base": "https://llm.example/api", "key": "sk-test", "model": "m1",
                                                   "source": "server"})
    seen = {}

    def fake_call(method, url, key, body=None, timeout=90):
        seen.update(method=method, url=url, key=key, body=body)
        if error:
            raise svc.AssistantUnavailable(error)
        return {"choices": [{"message": {"content": reply or "Bruno Almeida has 40h free that week."}}]}

    monkeypatch.setattr(svc, "_call", fake_call)
    return seen


def test_status_reports_configuration_without_the_key(client, monkeypatch):
    configured(monkeypatch)
    out = client.get("/api/assistant/status", headers=as_(PM)).json()
    assert out == {"configured": True, "connected": True, "model": "m1", "base_url": "https://llm.example/api",
                   "problem": None, "source": "server"}
    assert "sk-test" not in str(out)


def test_status_explains_a_refused_key(client, monkeypatch):
    configured(monkeypatch, error="The model service refused the API key; create a new API key")
    monkeypatch.setattr(svc, "_settings", lambda: {"base": "https://llm.example/api", "key": "sk-x", "model": "",
                                                   "source": "server"})
    out = client.get("/api/assistant/status", headers=as_(PM)).json()
    assert out["configured"] and not out["connected"] and "refused the API key" in out["problem"]


def test_unconfigured_assistant_answers_503(client, monkeypatch):
    unconfigured(monkeypatch)
    r = client.post("/api/assistant", json=Q, headers=as_(PM))
    assert r.status_code == 503 and "not configured" in r.json()["detail"]


def test_only_the_program_manager_asks(client, monkeypatch):
    configured(monkeypatch)
    r = client.post("/api/assistant", json=Q, headers=as_(EXP_MGR))
    assert r.status_code == 403


def test_question_and_facts_reach_the_model(client, monkeypatch):
    seen = configured(monkeypatch)
    r = client.post("/api/assistant", json={**Q, "history": [{"role": "user", "text": "Hi"}]}, headers=as_(PM))
    assert r.status_code == 200 and r.json() == {"connected": True, "model": "m1",
                                                  "text": "Bruno Almeida has 40h free that week."}
    msgs = seen["body"]["messages"]
    assert seen["url"] == "https://llm.example/api/chat/completions" and seen["key"] == "sk-test"
    assert msgs[0]["role"] == "system" and "PROJECT FACTS" in msgs[1]["content"]
    assert msgs[-2] == {"role": "user", "content": "Hi"} and msgs[-1]["content"] == Q["question"]


def test_a_refused_key_is_explained(client, monkeypatch):
    configured(monkeypatch, error="The model service refused the API key; create a new API key")
    r = client.post("/api/assistant", json=Q, headers=as_(PM))
    assert r.status_code == 503 and "refused the API key" in r.json()["detail"]


def test_unknown_project_is_404(client, monkeypatch):
    configured(monkeypatch)
    assert client.post("/api/assistant", json={**Q, "project_id": "NOPE"}, headers=as_(PM)).status_code == 404


# -- bring your own key (15 Oct 2026) -------------------------------------------------
PUBLIC = "https://api.public-llm.example/v1"


def visitor(base=PUBLIC, model="free-model", key="sk-visitor") -> dict:
    return {"X-Ripple-LLM-Base": base, "X-Ripple-LLM-Model": model, "X-Ripple-LLM-Key": key}


def public_dns(monkeypatch, address="93.184.216.34"):
    """The assistant's own lookup of a visitor's address answers `address`. Every
    other lookup goes to the real resolver: on a Postgres run (Supabase, 19 Nov
    2026) the database driver resolves its own host through the same function,
    with more arguments, and must not get the fake answer."""
    real = svc.socket.getaddrinfo

    def fake(host, port, *args, **kwargs):
        if host and host.endswith(".example"):
            return [(None, None, None, "", (address, port))]
        return real(host, port, *args, **kwargs)
    monkeypatch.setattr(svc.socket, "getaddrinfo", fake)


def test_a_visitors_key_is_used_instead_of_the_servers_and_never_returned(client, monkeypatch):
    seen = configured(monkeypatch)
    public_dns(monkeypatch)
    out = client.get("/api/assistant/status", headers={**as_(PM), **visitor()}).json()
    assert out["source"] == "visitor" and out["base_url"] == PUBLIC and out["model"] == "free-model"
    assert "sk-visitor" not in str(out)
    r = client.post("/api/assistant", json=Q, headers={**as_(PM), **visitor()})
    assert r.status_code == 200 and "sk-visitor" not in r.text
    assert seen["key"] == "sk-visitor" and seen["url"] == PUBLIC + "/chat/completions"
    assert seen["body"]["model"] == "free-model"


def test_a_visitors_key_alone_works_when_the_server_has_none(client, monkeypatch):
    unconfigured(monkeypatch)
    public_dns(monkeypatch)
    seen = {}
    monkeypatch.setattr(svc, "_call", lambda m, url, key, body=None, timeout=90: seen.update(url=url, key=key) or
                        {"choices": [{"message": {"content": "ok"}}]})
    r = client.post("/api/assistant", json=Q, headers={**as_(PM), **visitor()})
    assert r.status_code == 200 and seen["key"] == "sk-visitor"


def test_a_visitors_address_must_be_https(client, monkeypatch):
    configured(monkeypatch)
    monkeypatch.setenv("VERCEL", "1")
    for base in ("http://api.public-llm.example/v1", "ftp://x.example", "http://localhost:8080/v1"):
        r = client.get("/api/assistant/status", headers={**as_(PM), **visitor(base=base)})
        assert r.status_code == 422 and "https://" in r.json()["detail"]


def test_a_visitors_address_cannot_reach_a_private_network(client, monkeypatch):
    seen = configured(monkeypatch)
    for address in ("127.0.0.1", "10.0.0.5", "169.254.169.254", "192.168.1.1", "::1"):
        public_dns(monkeypatch, address)
        r = client.post("/api/assistant", json=Q, headers={**as_(PM), **visitor()})
        assert r.status_code == 422 and "private network" in r.json()["detail"]
    assert "url" not in seen                       # no call left the server


def test_without_a_visitor_key_the_servers_settings_are_used(client, monkeypatch):
    seen = configured(monkeypatch)
    r = client.post("/api/assistant", json=Q, headers={**as_(PM), "X-Ripple-LLM-Base": "http://10.0.0.1"})
    assert r.status_code == 200 and seen["key"] == "sk-test"


def test_status_checks_the_key_even_when_a_model_is_named(client, monkeypatch):
    seen = configured(monkeypatch, error="The model service refused the API key; check the key")
    out = client.get("/api/assistant/status", headers=as_(PM)).json()
    assert not out["connected"] and "refused the API key" in out["problem"]
    assert seen["method"] == "GET" and seen["url"].endswith("/models")
