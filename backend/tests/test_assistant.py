"""The project assistant route (services/assistant.py): configuration, rights, and the
model call through an OpenAI-compatible endpoint. The model service is replaced by a
stand-in; no test contacts a real service or reads a real key."""
from app.services import assistant as svc
from conftest import EXP_MGR, PM, as_

Q = {"project_id": "LI-0001", "question": "Who could cover Xenia Popov's week of Mar 15?", "facts": "Over 1 FTE: ..."}


def unconfigured(monkeypatch):
    monkeypatch.setattr(svc, "_settings", lambda: {"base": "", "key": "", "model": ""})


def configured(monkeypatch, reply=None, error=None):
    monkeypatch.setattr(svc, "_settings", lambda: {"base": "https://llm.example/api", "key": "sk-test", "model": "m1"})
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
                   "problem": None}
    assert "sk-test" not in str(out)


def test_status_explains_a_refused_key(client, monkeypatch):
    configured(monkeypatch, error="The model service refused the API key; create a new API key")
    monkeypatch.setattr(svc, "_settings", lambda: {"base": "https://llm.example/api", "key": "sk-x", "model": ""})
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
