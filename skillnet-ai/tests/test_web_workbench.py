"""Loopback workbench regressions. No personal settings, API keys or network needed."""

import json
import time
import uuid
from pathlib import Path

import pytest
import requests

from skillnet_ai.core.config import ENVIRONMENT
from skillnet_ai.web.jobs import Action, Job, fingerprint, publish
from skillnet_ai.web.worker import child

ORIGIN = "http://127.0.0.1:8765"
DRAFT = "---\nname: notes\ndescription: Summarize changes.\n---\nReview the release.\n"


@pytest.fixture(autouse=True)
def isolated(monkeypatch, tmp_path):
    for name in ENVIRONMENT.values():
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("SKILLNET_CONFIG", str(tmp_path / "empty.json"))
    monkeypatch.setenv("PYTHONPATH", str(Path(__file__).resolve().parents[1] / "src"))


@pytest.fixture
def client():
    pytest.importorskip("fastapi")
    pytest.importorskip("httpx")
    from fastapi.testclient import TestClient

    from skillnet_ai.web.server import create_app

    with TestClient(create_app(dev=True), base_url=ORIGIN, headers={"origin": ORIGIN}) as session:
        yield session


@pytest.fixture
def library(client, tmp_path):
    root = tmp_path / "library"
    root.mkdir()
    assert client.post("/api/local-library", json={"sourcePath": str(root)}).status_code == 200
    return root


def request(client, kind, key, **options):
    return client.post("/api/jobs", json=dict(id=key, kind=kind, **options))


def wait_for_preview(client, library, text=DRAFT):
    key = uuid.uuid4().hex
    start = request(client, "validate", key, sourcePath=str(library), text=text)
    assert start.json() == {"state": "running"}
    for _ in range(200):
        reply = request(client, "poll", key).json()
        if reply["state"] != "running":
            return key, reply
        time.sleep(0.1)
    pytest.fail("Local validation worker timed out")


def test_workbench_origin_host_and_body_limits(client, monkeypatch):
    monkeypatch.setenv("API_KEY", "test-only-value")
    response = client.get("/api/capabilities")
    assert response.json()["model"]
    assert "test-only-value" not in response.text
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-frame-options"] == "DENY"
    assert client.get("/api/config", headers={"host": "nonlocal.invalid"}).status_code == 403
    assert (
        client.post("/api/jobs", headers={"origin": "https://other.invalid"}, json={}).status_code
        == 403
    )
    assert client.post("/api/jobs", content="{}").status_code == 415
    assert client.post("/api/jobs", json={"text": "a" * 820000}).status_code == 413
    assert client.post("/api/public-search", json={"q": "test", "token": "x"}).status_code == 400


def test_search_consent_paging_and_transport(client, monkeypatch):
    calls = []

    def fake(session, url, **kw):
        assert not session.trust_env and not kw["allow_redirects"]
        calls.append((url, kw["params"]))
        r = requests.Response()
        r.status_code = 429 if len(calls) > 2 else 200
        r._content_consumed = True
        r._content = json.dumps(
            {
                "meta": {"total": 39},
                "success": True,
                "data": [
                    {
                        "skill_name": "review",
                        "evaluation": {"ignored": True},
                        "skill_url": "https://github.com/owner/tools/blob/ref/skills/review",
                    },
                    {
                        "skill_name": "file",
                        "skill_url": "https://github.com/owner/tools/blob/ref/sub/SKILL.md",
                    },
                    {"skill_name": "other", "skill_url": "https://other.invalid/tree/ref"},
                ],
            }
        ).encode()
        return r

    monkeypatch.setattr(requests.Session, "get", fake)
    url = "/api/public-search"
    assert client.post(url, json={"q": "review"}).status_code == 409
    assert not calls
    data = client.post(url, json={"q": "review", "page": 2, "allowHttp": True}).json()
    assert data["total"] == 39 and "evaluation" not in data["skills"][0]
    assert [s["skill_url"] for s in data["skills"]] == [
        "https://github.com/owner/tools/tree/ref/skills/review",
        "https://github.com/owner/tools/blob/ref/sub/SKILL.md",
        None,
    ]
    assert calls[-1][1]["page"] == 2 and "allowHttp" not in calls[-1][1]
    monkeypatch.setenv("SKILLNET_API_URL", "https://catalog.invalid")
    assert client.post(url, json={"q": "review", "mode": "vector"}).status_code == 200
    assert calls[-1] == (
        "https://catalog.invalid/v1/search",
        {"q": "review", "mode": "vector", "threshold": 0.7, "limit": 50},
    )
    assert client.post(url, json={"q": "review"}).status_code == 429
    monkeypatch.setenv("SKILLNET_API_URL", "http://untrusted.invalid")
    assert client.post(url, json={"q": "review", "allowHttp": True}).status_code == 502
    assert len(calls) == 3


def test_opt_in_registration_and_cancellation(client, library, tmp_path):
    key = uuid.uuid4().hex
    assert request(client, "analyze", key, sourcePath=str(library)).status_code == 400
    assert (
        request(client, "analyze", key, sourcePath=str(library), confirmed=True).json()["error"]
        == "config"
    )
    assert request(client, "validate", key, sourcePath=str(tmp_path), text=DRAFT).status_code == 400
    assert (
        request(
            client, "download", key, url="https://other.invalid/tree/x", confirmed=True
        ).status_code
        == 400
    )
    assert (
        request(client, "validate", key, sourcePath=str(library), text=DRAFT).json()["state"]
        == "running"
    )
    assert request(client, "cancel", key).json()["state"] == "cancelled"
    assert request(client, "poll", key).json()["error"] == "expired"
    assert list(library.iterdir()) == []


def test_draft_review_confirmation_and_idempotence(client, library):
    key, preview = wait_for_preview(client, library)
    package = preview["packages"][0]
    assert package["validation"]["valid"] and not package["conflict"]
    assert not list(library.iterdir())
    assert request(client, "install", key, skill="notes").status_code == 400
    assert request(client, "install", key, skill="../notes", confirmed=True).status_code == 400
    assert not list(library.iterdir())
    for _ in range(2):
        result = request(client, "install", key, skill="notes", confirmed=True)
        assert result.json() == {"state": "installed", "name": "notes", "backup": None}
    assert (library / "notes" / "SKILL.md").read_text() == DRAFT


def test_conflict_requires_new_review_and_preserves_extra_files(client, library):
    folder = library / "notes"
    folder.mkdir()
    (folder / "SKILL.md").write_text(DRAFT)
    extra = folder / "extra.txt"
    extra.write_text("old")
    key, preview = wait_for_preview(client, library)
    assert preview["packages"][0]["conflict"]
    assert request(client, "install", key, skill="notes", confirmed=True).status_code == 409
    extra.write_text("do not lose")
    assert (
        request(client, "install", key, skill="notes", confirmed=True, replace=True).status_code
        == 409
    )
    assert extra.read_text() == "do not lose"
    key, _ = wait_for_preview(client, library)
    installed = request(client, "install", key, skill="notes", confirmed=True, replace=True).json()
    assert installed["state"] == "installed"
    assert (Path(installed["backup"]) / "extra.txt").read_text() == "do not lose"
    assert not extra.exists()


def test_non_skill_directory_cannot_be_replaced(client, library):
    (library / "notes").mkdir()
    key, preview = wait_for_preview(client, library)
    assert preview["packages"][0]["blocked"]
    assert (
        request(client, "install", key, skill="notes", confirmed=True, replace=True).status_code
        == 400
    )
    assert not list((library / "notes").iterdir())


def test_changed_staging_cannot_be_installed(tmp_path):
    key = uuid.uuid4().hex
    job = Job(Action(id=key, kind="validate", text=DRAFT), tmp_path)
    try:
        job.process.wait(timeout=20)
        assert job.poll()["state"] == "ready"
        (job.path / "files" / "notes" / "extra.py").write_text("changed")
        with pytest.raises(ValueError, match="Package changed"):
            job.install(Action(id=key, kind="install", skill="notes", confirmed=True))
        assert not (tmp_path / "notes").exists()
    finally:
        job.stop()


@pytest.mark.parametrize("restore_ok", [True, False])
def test_publication_failure_keeps_old_skill(tmp_path, monkeypatch, restore_ok):
    source = tmp_path / "notes"
    lib = tmp_path / "lib"
    target = lib / "notes"
    source.mkdir()
    target.mkdir(parents=True)
    (source / "SKILL.md").write_text(DRAFT)
    (target / "SKILL.md").write_text("old")
    original = Path.rename

    def fail(self, to):
        if to == target and (self.name == "notes" or not restore_ok):
            raise OSError("simulated failure")
        return original(self, to)

    monkeypatch.setattr(Path, "rename", fail)
    if restore_ok:
        with pytest.raises(OSError, match="simulated failure"):
            publish(source, lib, fingerprint(target), True)
        assert (target / "SKILL.md").read_text() == "old"
    else:
        result = publish(source, lib, fingerprint(target), True)
        assert result["error"] == "restore"
        assert (Path(result["backup"]) / "SKILL.md").read_text() == "old"


@pytest.mark.parametrize("name", ["../escape", "a\\b", "a:b", ".hidden", "nul", "a."])
def test_unsafe_names(tmp_path, name):
    with pytest.raises(ValueError):
        child(tmp_path, name)


def test_startup_resolves_relative_library(tmp_path, monkeypatch):
    pytest.importorskip("fastapi")
    pytest.importorskip("httpx")
    from fastapi.testclient import TestClient

    from skillnet_ai.web.server import create_app

    monkeypatch.chdir(tmp_path)
    (tmp_path / "my_skills").mkdir()
    with TestClient(
        create_app(dev=True, skills_dir=Path("./my_skills")), base_url=ORIGIN
    ) as session:
        assert session.get("/api/config").json() == {"sourcePath": str(tmp_path / "my_skills")}
