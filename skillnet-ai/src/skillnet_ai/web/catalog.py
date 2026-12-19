"""Read-only public skill search. No disk paths or host credentials."""

from typing import Any, Literal
from urllib.parse import urlsplit

import requests
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from skillnet_ai.core.models import SearchResponse
from skillnet_ai.web.jobs import catalog_url


class Query(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)
    allowHttp: bool = False
    q: str = Field(min_length=1, max_length=240)
    mode: Literal["keyword", "vector"] = "keyword"
    category: Literal[
        "Development", "AIGC", "Productivity", "Business", "Research", "Lifestyle", "Data", ""
    ] = ""
    page: int = Field(default=1, ge=1, le=1000)
    sort_by: Literal["relevance", "stars", "recent"] = "relevance"
    min_stars: int = Field(default=0, ge=0, le=10000000)
    threshold: float = Field(default=0.7, ge=0, le=1)


def search_public(query: Query) -> Any:
    try:
        endpoint = catalog_url()
        if endpoint.startswith("http:") and not query.allowHttp:
            return JSONResponse({"error": "transport"}, status_code=409)
        return _search(query, endpoint)
    except (requests.RequestException, ValueError):
        return JSONResponse({"error": "unavailable"}, status_code=502)


def catalog_link(url: str | None) -> str | None:
    """The public catalog also returns /blob/<revision>/<folder> links."""
    if not url:
        return None
    try:
        parsed = urlsplit(url)
    except ValueError:
        return None
    if parsed.scheme != "https" or parsed.netloc != "github.com":
        return None
    parts = parsed.path.split("/")
    if len(parts) >= 5 and parts[3] == "blob" and parts[-1] != "SKILL.md":
        parts[3] = "tree"
        return parsed._replace(path="/".join(parts)).geturl()
    return url


def _search(query: Query, endpoint: str) -> Any:
    fields = {"q", "mode", "category"}
    fields.update({"threshold"} if query.mode == "vector" else {"min_stars", "page", "sort_by"})
    if not query.category:
        fields.remove("category")
    params = query.model_dump(include=fields)
    params["limit"] = 50 if query.mode == "vector" else 18
    # Keep the SDK response metadata for paging. The list-only SDK method discards it.
    with requests.Session() as session:
        session.trust_env = False
        with session.get(
            endpoint + "/v1/search",
            params=params,
            timeout=(4, 12),
            allow_redirects=False,
            stream=True,
        ) as response:
            if response.status_code != 200:
                return JSONResponse(
                    {"error": "failed"}, status_code=429 if response.status_code == 429 else 502
                )
            payload = bytearray()
            for chunk in response.iter_content(32768):
                payload.extend(chunk)
                if len(payload) > 4_194_304:
                    raise ValueError("Response too large")
    result = SearchResponse.model_validate_json(payload)
    if not result.success:
        raise ValueError("Catalog unavailable")
    fields = {"skill_name", "skill_url", "skill_description", "stars", "category", "repo_name"}
    skills = [item.model_dump(include=fields) for item in result.data[: params["limit"]]]
    for item in skills:
        item["skill_url"] = catalog_link(item["skill_url"])
    return {
        "skills": skills,
        "total": result.meta.total,
        "mode": query.mode,
        "page": query.page,
        "limit": params["limit"],
    }
