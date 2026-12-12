from __future__ import annotations

from collections.abc import Iterator, Mapping
from typing import Any

from .._generated.models import Automation, AutomationCreate, AutomationPage, AutomationStats
from .._http import HttpClient, RequestOptions, RequestSpec, encode_path
from .._pagination import paginate
from .._serialize import parse, to_body


class Automations:
    def __init__(self, http: HttpClient) -> None:
        self._http = http

    def list(
        self, *, page: int | None = None, limit: int | None = None, request_options: RequestOptions | None = None
    ) -> AutomationPage:
        """One page of automations."""
        data = self._http.request(
            RequestSpec("GET", "/automations", idempotent=True, query={"page": page, "limit": limit}), request_options
        )
        return parse(AutomationPage, data)

    def list_all(
        self, *, page: int | None = None, limit: int | None = None, request_options: RequestOptions | None = None
    ) -> Iterator[Automation]:
        """Every automation, fetching pages as you iterate."""
        return paginate(
            lambda p: self.list(page=p, limit=limit, request_options=request_options),
            lambda r: r.automations,
            page or 1,
        )

    def create(
        self, params: AutomationCreate | Mapping[str, Any], *, request_options: RequestOptions | None = None
    ) -> Automation:
        data = self._http.request(
            RequestSpec("POST", "/automations", idempotent=False, body=to_body(params)), request_options
        )
        return parse(Automation, data)

    def retrieve(self, id: str, *, request_options: RequestOptions | None = None) -> Automation:
        data = self._http.request(
            RequestSpec("GET", f"/automations/{encode_path(id)}", idempotent=True), request_options
        )
        return parse(Automation, data)

    def pause(self, id: str, *, request_options: RequestOptions | None = None) -> Automation:
        data = self._http.request(
            RequestSpec("POST", f"/automations/{encode_path(id)}/pause", idempotent=True), request_options
        )
        return parse(Automation, data)

    def resume(self, id: str, *, request_options: RequestOptions | None = None) -> Automation:
        data = self._http.request(
            RequestSpec("POST", f"/automations/{encode_path(id)}/resume", idempotent=True), request_options
        )
        return parse(Automation, data)

    def stats(self, id: str, *, request_options: RequestOptions | None = None) -> AutomationStats:
        data = self._http.request(
            RequestSpec("GET", f"/automations/{encode_path(id)}/stats", idempotent=True), request_options
        )
        return parse(AutomationStats, data)
