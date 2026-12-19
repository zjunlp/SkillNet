"""One cancellable local UI operation. Only the parent can publish skill folders."""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path, PureWindowsPath
from typing import Any

from skillnet_ai.core.validation import (
    DIMENSIONS,
    parse_frontmatter,
    validate_evaluation,
    validate_skill,
)
from skillnet_ai.downloader import SkillDownloader
from skillnet_ai.interfaces.client import SkillNetClient

MAX_FILES = 512
MAX_BYTES = 32 * 1024 * 1024


def child(root: Path, name: str) -> Path:
    if (
        not name
        or name.startswith(".")
        or name.endswith((" ", "."))
        or re.search(r'[<>:"/\\|?*\x00-\x1f]', name)
        or PureWindowsPath(name).is_reserved()
    ):
        raise ValueError("Invalid folder name")
    path = root / name
    if path.is_symlink() or path.resolve() != path:
        raise ValueError("Linked directories are not supported")
    return path


def inventory(folder: Path) -> list[Path]:
    files = []
    total = 0
    count = 0

    def unreadable(exc: OSError) -> None:
        raise exc

    for base, folders, names in os.walk(folder, onerror=unreadable):
        for name in folders + names:
            path = Path(base) / name
            count += 1
            if count > MAX_FILES or path.is_symlink() or path.resolve() != path:
                raise ValueError("Too many files or unsafe link")
            if name in names:
                if not path.is_file():
                    raise ValueError("Unsupported file")
                total += path.stat().st_size
                if total > MAX_BYTES:
                    raise ValueError("Package is too large")
                files.append(path)
    if folder / "SKILL.md" not in files:
        raise ValueError("Missing instructions")
    return sorted(files)


def preview(package: Path) -> dict[str, Any]:
    files = inventory(package)
    doc = package / "SKILL.md"
    if doc.stat().st_size > 512 * 1024:
        raise ValueError("Instructions exceed the preview limit")
    return {
        "name": package.name,
        "files": [p.relative_to(package).as_posix() for p in files],
        "document": doc.read_text(encoding="utf-8-sig"),
        "validation": validate_skill(package),
    }


def run(job: dict[str, str], temp: Path) -> dict[str, Any]:
    kind = job["kind"]
    root = Path(job["sourcePath"])
    staging = temp / "files"
    staging.mkdir()
    if kind == "analyze":
        # Only build the standard index of the connected library. An imported
        # snapshot cannot grant access to a different path.
        index = root / ".skillnet"
        if index.is_symlink() or index.resolve() != index:
            raise ValueError("Unsafe index directory")
        for item in [index / "cache.sqlite", index / "CURRENT"]:
            if item.is_symlink():
                raise ValueError("Unsafe index file")
        for doc in root.glob("*/SKILL.md"):
            if doc.parent.name.startswith("."):
                continue
            if doc.is_symlink() or doc.resolve() != doc or not doc.is_file():
                raise ValueError("Not a local skill")
        result = SkillNetClient().analyze(root)
        return {"count": result.skill_count, "relations": sum(result.relation_counts.values())}
    if kind == "evaluate":
        skill = child(root, job["skill"])
        inventory(skill)
        report = validate_evaluation(
            SkillNetClient().evaluate(str(skill), cache_dir=temp / "evaluation")
        )
        return {
            "ratings": {
                dim: {"level": report[dim]["level"], "reason": report[dim]["reason"][:4096]}
                for dim in DIMENSIONS
            }
        }
    if kind == "validate":
        text = job["text"].lstrip("\ufeff")
        name = parse_frontmatter(text).get("name")
        if not isinstance(name, str) or not re.fullmatch(r"[a-z0-9-]{1,64}", name):
            return {
                "validation": {"valid": False, "errors": ["Invalid skill name."], "warnings": []}
            }
        draft = child(staging, name)
        draft.mkdir()
        (draft / "SKILL.md").write_text(text, encoding="utf-8")
    elif kind == "create":
        SkillNetClient().create(prompt=job["prompt"], output_dir=staging)
    elif kind == "download":
        # A public search result must never get access to private GitHub
        # credentials or a mirror configured for use by the CLI.
        downloader = SkillDownloader(
            timeout=12, max_retries=2, max_entries=MAX_FILES, max_bytes=MAX_BYTES
        )
        downloader.api_token = None
        downloader.mirror_url = None
        downloader.session.trust_env = False
        with downloader.session:
            downloader.download(job["url"], str(staging))
    else:
        raise ValueError("Unknown operation")
    packages = [f for f in staging.iterdir() if f.is_dir()]
    if not 1 <= len(packages) <= 8:
        raise ValueError("Expected one to eight packages")
    return {"packages": [preview(child(staging, package.name)) for package in sorted(packages)]}


if __name__ == "__main__":
    workspace = Path(sys.argv[1]).resolve()
    task = json.loads((workspace / "input.json").read_text(encoding="utf8"))
    result = run(task, workspace)
    (workspace / "result.json").write_text(json.dumps(result, ensure_ascii=False), encoding="utf8")
