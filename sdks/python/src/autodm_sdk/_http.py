from __future__ import annotations

import random
import time
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Any, Literal, TypedDict
from urllib.parse import quote

import httpx

from ._errors import APIConnectionError, APIError, APITimeoutError, parse_retry_after
from ._version import __version__

HttpMethod = Literal["GET", "POST", "PATCH", "DELETE"]

RETRYABLE_STATUS = frozenset({408, 429, 500, 502, 503, 504})
MAX_RETRY_AFTER_SECONDS = 60.0


class RequestOptions(TypedDict, total=False):
    """Per-request overrides."""

    timeout: float
    max_retries: int
    extra_headers: Mapping[str, str]


@dataclass(frozen=True)
class RequestSpec:
    method: HttpMethod
    path: str
    idempotent: bool
    query: Mapping[str, Any] | None = None
    body: Any = None


def encode_path(value: str) -> str:
    return quote(str(value), safe="")


def _query_value(value: Any) -> str:
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def _backoff_seconds(attempt: int) -> float:
    base = min(0.5 * 2.0**attempt, 8.0)
    return base * (0.75 + random.random() * 0.25)  # noqa: S311


def _read_body(response: httpx.Response) -> Any:
    if not response.content:
        return None
    if "json" in response.headers.get("content-type", ""):
        try:
            return response.json()
        except ValueError:
            return response.text
    return response.text


class HttpClient:
    def __init__(
        self,
        *,
        api_key: str,
        base_url: str,
        timeout: float,
        max_retries: int,
        default_headers: Mapping[str, str],
        client: httpx.Client,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout
        self._max_retries = max_retries
        self._default_headers = dict(default_headers)
        self._client = client
        self._sleep = sleep

    def close(self) -> None:
        self._client.close()

    def request(self, spec: RequestSpec, options: RequestOptions | None = None) -> Any:
        options = options or {}
        max_retries = options.get("max_retries", self._max_retries)
        timeout = options.get("timeout", self._timeout)
        query = {k: _query_value(v) for k, v in (spec.query or {}).items() if v is not None}
        url = self._base_url + spec.path

        attempt = 0
        while True:
            headers = {
                "Accept": "application/json",
                "Authorization": f"Bearer {self._api_key}",
                "User-Agent": f"autodm-sdk-python/{__version__}",
                "X-AutoDM-SDK": f"python/{__version__}",
                "X-AutoDM-Retry-Count": str(attempt),
                **self._default_headers,
                **dict(options.get("extra_headers") or {}),
            }
            try:
                response = self._client.request(
                    spec.method,
                    url,
                    params=query,
                    json=spec.body,
                    headers=headers,
                    timeout=timeout,
                )
            except httpx.TimeoutException as exc:
                error: APIConnectionError = APITimeoutError(timeout)
                if spec.idempotent and attempt < max_retries:
                    self._sleep(_backoff_seconds(attempt))
                    attempt += 1
                    continue
                raise error from exc
            except httpx.TransportError as exc:
                if spec.idempotent and attempt < max_retries:
                    self._sleep(_backoff_seconds(attempt))
                    attempt += 1
                    continue
                raise APIConnectionError() from exc

            if response.is_success:
                return _read_body(response)

            body = _read_body(response)
            retryable = response.status_code in RETRYABLE_STATUS and (spec.idempotent or response.status_code == 429)
            if retryable and attempt < max_retries:
                retry_after = parse_retry_after(response.headers)
                wait = (
                    retry_after
                    if retry_after is not None and retry_after <= MAX_RETRY_AFTER_SECONDS
                    else _backoff_seconds(attempt)
                )
                self._sleep(wait)
                attempt += 1
                continue
            raise APIError.from_response(response.status_code, body, response.headers)
