from __future__ import annotations

import time
from dataclasses import dataclass
from email.utils import parsedate_to_datetime
from typing import Any, Literal

import httpx

WebhookVerificationErrorCode = Literal[
    "malformed_header",
    "no_matching_signature",
    "timestamp_outside_tolerance",
    "invalid_payload",
]


class AutoDMError(Exception):
    """Base class for every error raised by the SDK."""


@dataclass(frozen=True)
class RateLimitInfo:
    limit: int | None
    remaining: int | None
    reset_seconds: int | None


def _int_header(headers: httpx.Headers, name: str) -> int | None:
    raw = headers.get(name)
    if raw is None or not raw.strip():
        return None
    try:
        return int(float(raw))
    except ValueError:
        return None


def parse_rate_limit(headers: httpx.Headers) -> RateLimitInfo:
    return RateLimitInfo(
        limit=_int_header(headers, "ratelimit-limit"),
        remaining=_int_header(headers, "ratelimit-remaining"),
        reset_seconds=_int_header(headers, "ratelimit-reset"),
    )


def parse_retry_after(headers: httpx.Headers) -> float | None:
    raw = headers.get("retry-after")
    if not raw:
        return None
    try:
        return max(0.0, float(raw))
    except ValueError:
        pass
    try:
        when = parsedate_to_datetime(raw)
    except (TypeError, ValueError):
        return None
    return max(0.0, when.timestamp() - time.time())


def _message_from(status: int, body: Any) -> str:
    if isinstance(body, dict):
        message = body.get("message")
        if isinstance(message, list):
            return f"{status}: " + "; ".join(str(m) for m in message)
        if isinstance(message, str):
            return f"{status}: {message}"
    if isinstance(body, str) and body:
        return f"{status}: {body[:500]}"
    return f"{status}: request failed"


class APIError(AutoDMError):
    """The API answered with a status outside 2xx."""

    def __init__(self, status: int, body: Any, headers: httpx.Headers, message: str | None = None) -> None:
        super().__init__(message or _message_from(status, body))
        self.status = status
        self.body = body
        self.headers = headers
        self.rate_limit = parse_rate_limit(headers)

    @classmethod
    def from_response(cls, status: int, body: Any, headers: httpx.Headers) -> APIError:
        error_class: type[APIError] = _STATUS_ERRORS.get(status) or (InternalServerError if status >= 500 else APIError)
        return error_class(status, body, headers)


class BadRequestError(APIError):
    pass


class AuthenticationError(APIError):
    pass


class PermissionDeniedError(APIError):
    pass


class NotFoundError(APIError):
    pass


class ConflictError(APIError):
    pass


class UnprocessableEntityError(APIError):
    pass


class InternalServerError(APIError):
    pass


class RateLimitError(APIError):
    @property
    def retry_after_seconds(self) -> float | None:
        return parse_retry_after(self.headers)


_STATUS_ERRORS: dict[int, type[APIError]] = {
    400: BadRequestError,
    401: AuthenticationError,
    403: PermissionDeniedError,
    404: NotFoundError,
    409: ConflictError,
    422: UnprocessableEntityError,
    429: RateLimitError,
}


class APIResponseValidationError(AutoDMError):
    """The API answered 2xx, but the body does not match this SDK's models.

    ``body`` holds the parsed JSON, so you can keep working while you upgrade the SDK.
    """

    def __init__(self, model: str, body: Any, detail: str) -> None:
        super().__init__(f"The response does not match {model}: {detail}")
        self.model = model
        self.body = body


class APIConnectionError(AutoDMError):
    def __init__(self, message: str = "Could not connect to the AutoDM API.") -> None:
        super().__init__(message)


class APITimeoutError(APIConnectionError):
    def __init__(self, timeout: float) -> None:
        super().__init__(f"The request timed out after {timeout:g} seconds.")


class WebhookVerificationError(AutoDMError):
    def __init__(self, code: WebhookVerificationErrorCode, message: str) -> None:
        super().__init__(message)
        self.code: WebhookVerificationErrorCode = code
