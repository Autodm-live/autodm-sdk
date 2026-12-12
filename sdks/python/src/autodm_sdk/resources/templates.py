from __future__ import annotations

from collections.abc import Iterator, Mapping
from typing import Any

from .._generated.models import Template, TemplateCreate, TemplatePage
from .._http import HttpClient, RequestOptions, RequestSpec, encode_path
from .._pagination import paginate
from .._serialize import parse, to_body


class Templates:
    def __init__(self, http: HttpClient) -> None:
        self._http = http

    def list(
        self, *, page: int | None = None, limit: int | None = None, request_options: RequestOptions | None = None
    ) -> TemplatePage:
        data = self._http.request(
            RequestSpec("GET", "/templates", idempotent=True, query={"page": page, "limit": limit}), request_options
        )
        return parse(TemplatePage, data)

    def list_all(
        self, *, page: int | None = None, limit: int | None = None, request_options: RequestOptions | None = None
    ) -> Iterator[Template]:
        return paginate(
            lambda p: self.list(page=p, limit=limit, request_options=request_options),
            lambda r: r.templates,
            page or 1,
        )

    def create(
        self, params: TemplateCreate | Mapping[str, Any], *, request_options: RequestOptions | None = None
    ) -> Template:
        data = self._http.request(
            RequestSpec("POST", "/templates", idempotent=False, body=to_body(params)), request_options
        )
        return parse(Template, data)

    def retrieve(self, id: str, *, request_options: RequestOptions | None = None) -> Template:
        data = self._http.request(RequestSpec("GET", f"/templates/{encode_path(id)}", idempotent=True), request_options)
        return parse(Template, data)
