"""Process isolation, review and publication for the loopback workbench."""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import uuid
from importlib.util import find_spec
from pathlib import Path
from typing import Any, Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field

from skillnet_ai.core.config import DEFAULT_SEARCH_URL, config_path, resolve_settings
from skillnet_ai.web.library import absolute_directory
from skillnet_ai.web.worker import child, inventory


class Action(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    id: str = Field(pattern=r"^[a-f0-9]{32}$")
    kind: Literal[
        "analyze", "evaluate", "create", "download", "validate", "poll", "cancel", "install"
    ]
    sourcePath: str = Field(default="", max_length=2048)
    skill: str = Field(default="", max_length=255)
    url: str = Field(default="", max_length=2048)
    text: str = Field(default="", max_length=131072)
    prompt: str = Field(default="", max_length=8192)
    confirmed: bool = False
    replace: bool = False


def catalog_url() -> str:
    url = resolve_settings().skillnet_api_url.rstrip("/")
    parts = urlsplit(url)
    if parts.username or parts.password or parts.query or parts.fragment or not parts.hostname:
        raise ValueError("Invalid catalog configuration")
    if parts.scheme != "https" and url != DEFAULT_SEARCH_URL:
        raise ValueError("Use an HTTPS catalog endpoint")
    return url


def capabilities() -> dict[str, Any]:
    try:
        s = resolve_settings()
        model = bool(s.api_key and s.base_url and s.model)
        embedding = bool(s.embedding_api_key and s.embedding_base_url and s.embedding_model)
    except ValueError:
        model = embedding = False
    try:
        transport = urlsplit(catalog_url()).scheme
    except ValueError:
        transport = "unavailable"
    return {
        "model": model,
        "embedding": embedding,
        "graph": find_spec("numpy") is not None,
        "transport": transport,
    }


def fingerprint(path: Path) -> str | None:
    if not path.exists():
        return None
    signature = hashlib.sha256()
    for file in inventory(path):
        signature.update(file.relative_to(path).as_posix().encode() + b"\0")
        signature.update(hashlib.sha256(file.read_bytes()).digest())
    return signature.hexdigest()


def publish(package: Path, root: Path, expected: str | None, replace: bool) -> dict[str, Any]:
    """Copy onto the target volume first. Never merge directories or delete old versions."""
    final = child(root, package.name)
    if expected is not None and not replace:
        raise FileExistsError("Explicit replacement required")
    backup = None
    with tempfile.TemporaryDirectory(dir=root, prefix=".skillnet-stage-") as scratch:
        ready = Path(scratch) / package.name
        shutil.copytree(package, ready)
        if fingerprint(ready) != fingerprint(package):
            raise ValueError("Incomplete copy")
        if fingerprint(child(root, package.name)) != expected:
            raise FileExistsError("Target changed since review")
        if expected is not None:
            backup = root / f".{package.name}.backup-{uuid.uuid4().hex}"
            final.rename(backup)
        try:
            ready.rename(final)
        except OSError:
            if backup is not None:
                try:
                    backup.rename(final)
                except OSError:
                    return {"state": "failed", "error": "restore", "backup": str(backup)}
            raise
    return {"state": "installed", "name": final.name, "backup": str(backup) if backup else None}


class Job:
    def __init__(self, action: Action, root: Path | None):
        self.root = root
        self.kind = action.kind
        self.temp = tempfile.TemporaryDirectory(prefix="skillnet-job-")
        self.path = Path(self.temp.name).resolve()
        self.created = time.monotonic()
        self.result: dict[str, Any] | None = None
        self.previous: dict[str, str | None] = {}
        self.reviewed: dict[str, str | None] = {}
        data = action.model_dump()
        data["sourcePath"] = str(root) if root else ""
        (self.path / "input.json").write_text(json.dumps(data), encoding="utf8")
        self.process = subprocess.Popen(
            [sys.executable, "-m", "skillnet_ai.web.worker", str(self.path)],
            cwd=self.path,
            env={**os.environ, "SKILLNET_CONFIG": str(config_path().absolute())},
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

    def stop(self) -> None:
        if self.process.poll() is None:
            self.process.kill()
        self.process.wait()
        self.temp.cleanup()

    def poll(self) -> dict[str, Any]:
        if self.result is not None:
            return self.result
        status = self.process.poll()
        if status is None:
            return {"state": "running"}
        if status:
            return {"state": "failed", "error": self.kind}
        data = json.loads((self.path / "result.json").read_text(encoding="utf8"))
        for package in data.get("packages", []):
            if self.root:
                name = package["name"]
                self.reviewed[name] = fingerprint(child(self.path / "files", name))
                try:
                    self.previous[name] = fingerprint(child(self.root, name))
                    package["conflict"] = self.previous[name] is not None
                except (ValueError, OSError):
                    package["blocked"] = True
        self.result = {"state": "ready" if data.get("packages") else "done", **data}
        return self.result

    def install(self, act: Action) -> dict[str, Any]:
        if not self.root or not act.confirmed or not self.result or self.result["state"] != "ready":
            raise ValueError("No reviewed package")
        item = next((p for p in self.result["packages"] if p["name"] == act.skill), None)
        if not item or item.get("blocked") or not item["validation"]["valid"]:
            raise ValueError("Invalid skill")
        if absolute_directory(str(self.root)) != self.root:
            raise ValueError("Library moved")
        package = child(self.path / "files", act.skill)
        if fingerprint(package) != self.reviewed[act.skill]:
            raise ValueError("Package changed")
        self.result = publish(package, self.root, self.previous[act.skill], act.replace)
        return self.result


class Workbench:
    def __init__(self) -> None:
        self.roots: set[Path] = set()
        self.jobs: dict[str, Job] = {}
        self.lock = threading.Lock()

    def expire(self, all_jobs: bool = False) -> None:
        with self.lock:
            for key, job in list(self.jobs.items()):
                if all_jobs or time.monotonic() - job.created > 1800:
                    job.stop()
                    del self.jobs[key]

    def handle(self, act: Action) -> dict[str, Any]:
        with self.lock:
            job = self.jobs.get(act.id)
            if job:
                if act.kind == "cancel":
                    job.stop()
                    del self.jobs[act.id]
                    return {"state": "cancelled"}
                if act.kind == "install" and job.result and job.result["state"] != "installed":
                    return job.install(act)
                return job.poll()
            if act.kind in ("poll", "install", "cancel"):
                return {"state": "failed", "error": "expired"}
            if len(self.jobs) >= 8 or any(j.process.poll() is None for j in self.jobs.values()):
                return {"state": "failed", "error": "busy"}
            root = absolute_directory(act.sourcePath) if act.sourcePath else None
            if root and root not in self.roots:
                raise ValueError("Connect this library first")
            if act.kind != "validate" and not act.confirmed:
                raise ValueError("Explicit confirmation required")
            if act.kind in ("evaluate", "analyze") and root is None:
                raise ValueError("Library required")
            if act.kind == "evaluate" and root:
                child(root, act.skill)
            if act.kind == "create" and not act.prompt.strip():
                raise ValueError("Missing prompt")
            if act.kind == "download":
                link = urlsplit(act.url)
                if (
                    link.scheme != "https"
                    or link.netloc != "github.com"
                    or not (
                        "/tree/" in link.path
                        or ("/blob/" in link.path and link.path.endswith("/SKILL.md"))
                    )
                    or link.query
                    or link.fragment
                ):
                    raise ValueError("Expected a GitHub folder URL")
            if act.kind in ("evaluate", "analyze", "create"):
                available = capabilities()
                if not available["model"] or (
                    act.kind == "analyze" and not (available["embedding"] and available["graph"])
                ):
                    return {"state": "failed", "error": "config"}
            self.jobs[act.id] = Job(act, root)
            return {"state": "running"}
