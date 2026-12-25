import hashlib
import json
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
import requests

from skillnet_ai.core.validation import validate_skill
from skillnet_ai.downloader import SkillDownloader, _safe_relative


def response(status, content=b""):
    value = requests.Response()
    value.status_code = status
    value._content = content
    value._content_consumed = True
    return value


@pytest.mark.parametrize("path", ["scripts/nul", "NUL.txt", "com1/run.py"])
def test_reserved_windows_names_are_rejected(path):
    with pytest.raises(ValueError, match="portable"):
        _safe_relative(path)


def test_downloader_retries_a_cut_response_body(monkeypatch):
    monkeypatch.setattr(
        "skillnet_ai.downloader.resolve_settings",
        lambda **values: SimpleNamespace(**values),
    )
    downloader = SkillDownloader(max_retries=2)
    get = Mock(side_effect=[requests.exceptions.ChunkedEncodingError(), response(200, b"complete")])
    monkeypatch.setattr(downloader.session, "get", get)

    result = downloader._request_with_retry(
        "https://raw.githubusercontent.com/owner/repo/ref/file", base_delay=0
    )

    assert result.content == b"complete"
    assert get.call_count == 2


def test_mirror_checks_pinned_html_resource_before_staging(tmp_path, monkeypatch):
    monkeypatch.setattr(
        "skillnet_ai.downloader.resolve_settings",
        lambda **values: SimpleNamespace(**values),
    )
    downloader = SkillDownloader(mirror_url="https://mirror.invalid")
    content = b"<!doctype html><title>Repository resource</title>"
    digest = hashlib.sha1(f"blob {len(content)}\0".encode() + content, usedforsecurity=False)
    file = {"path": "demo/file.html", "sha": digest.hexdigest()}
    get = Mock(side_effect=[response(404), response(200, b"<html>Gateway</html>")])
    monkeypatch.setattr(downloader.session, "get", get)

    with pytest.raises(ValueError, match="does not match the GitHub file"):
        downloader._download_single_file("owner", "repo", "ref", "demo", file, "demo", tmp_path)

    assert not (tmp_path / "demo").exists()
    get.side_effect = [response(404), response(200, content)]
    assert downloader._download_single_file("owner", "repo", "ref", "demo", file, "demo", tmp_path)
    assert (tmp_path / "demo" / "file.html").read_bytes() == content


def test_validate_skill_accepts_utf8_bom(tmp_path):
    folder = tmp_path / "bom-fixture"
    folder.mkdir()
    file = folder / "SKILL.md"
    contents = (
        b"\xef\xbb\xbf---\nname: bom-fixture\ndescription: Check encoding.\n---\n# Instructions\n"
    )
    file.write_bytes(contents)

    assert validate_skill(folder)["valid"]
    assert file.read_bytes() == contents


@pytest.mark.parametrize(("size", "max_entries", "calls"), [(25, 1, 1), (1, 1, 2), (1, 0, 1)])
def test_download_limits_cover_listing_and_actual_data(
    tmp_path, monkeypatch, size, max_entries, calls
):
    monkeypatch.setattr(
        "skillnet_ai.downloader.resolve_settings", lambda **values: SimpleNamespace(**values)
    )
    downloader = SkillDownloader(max_bytes=8, max_entries=max_entries)
    listing = response(
        200, json.dumps([{"type": "file", "path": "demo/SKILL.md", "size": size}]).encode()
    )
    get = Mock(side_effect=[listing, response(200, b"unexpectedly long")])
    monkeypatch.setattr(downloader.session, "get", get)
    with pytest.raises(ValueError, match="limit|Too many entries"):
        downloader.download("https://github.com/owner/repo/tree/main/demo", str(tmp_path))
    assert not list(tmp_path.iterdir())
    assert get.call_count == calls
