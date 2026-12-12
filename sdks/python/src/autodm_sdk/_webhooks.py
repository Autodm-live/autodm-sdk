from __future__ import annotations

import hashlib
import hmac
import json
import re
import time
from collections.abc import Mapping, Sequence
from typing import Any, TypeAlias

from pydantic import TypeAdapter, ValidationError

from ._errors import WebhookVerificationError
from ._generated.models import WebhookEvent as _WebhookEventRoot
from ._types import GenericWebhookEvent

SIGNATURE_HEADER = "autodm-signature"
EVENT_HEADER = "autodm-event"
DELIVERY_HEADER = "autodm-delivery"
DEFAULT_TOLERANCE_SECONDS = 300

_HEX_SHA256 = re.compile(r"[0-9a-f]{64}")
_KNOWN_EVENT = TypeAdapter(_WebhookEventRoot)

TypedWebhookEvent: TypeAlias = Any
"""One of the generated ``*Event`` models, for example ``ContactCreatedEvent``."""

HeaderValue: TypeAlias = str | Sequence[str] | None


def _parse_header(header: str | None) -> tuple[int, list[str]]:
    timestamp: int | None = None
    signatures: list[str] = []
    for part in (header or "").split(","):
        key, sep, value = part.partition("=")
        if not sep or not key.strip():
            continue
        key, value = key.strip(), value.strip()
        if key == "t":
            timestamp = int(value) if value.isdigit() else None
        elif key == "v1":
            signatures.append(value)
    if timestamp is None or not signatures:
        raise WebhookVerificationError("malformed_header", "The AutoDM-Signature header is missing or malformed.")
    return timestamp, signatures


def _to_event(raw: dict[str, Any]) -> Any:
    try:
        return _KNOWN_EVENT.validate_python(raw).root
    except ValidationError:
        return GenericWebhookEvent.model_validate(raw)


def verify_webhook(
    payload: bytes | str,
    signature: str | None,
    secret: str,
    *,
    tolerance_seconds: int = DEFAULT_TOLERANCE_SECONDS,
    now: float | None = None,
) -> Any:
    """Checks the AutoDM-Signature header against the raw request body and returns the event.

    Pass the body exactly as received. Parsing and re-serialising the JSON changes the bytes and fails the check.
    Returns the typed model for the event (``LeadCapturedEvent`` ...), or ``GenericWebhookEvent`` for an event
    this SDK version does not know yet, so new event types never break your handler.
    """
    if not secret:
        raise ValueError("A webhook secret is required.")
    timestamp, signatures = _parse_header(signature)
    body = payload.encode("utf-8") if isinstance(payload, str) else bytes(payload)

    expected = hmac.new(secret.encode("utf-8"), f"{timestamp}.".encode() + body, hashlib.sha256).hexdigest()
    if not any(_HEX_SHA256.fullmatch(c) and hmac.compare_digest(c, expected) for c in signatures):
        raise WebhookVerificationError("no_matching_signature", "No signature matches the payload and secret.")

    current = time.time() if now is None else now
    if abs(current - timestamp) > tolerance_seconds:
        raise WebhookVerificationError(
            "timestamp_outside_tolerance", f"The signature timestamp is more than {tolerance_seconds} seconds from now."
        )

    try:
        raw = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as exc:
        raise WebhookVerificationError("invalid_payload", "The signed payload is not valid JSON.") from exc
    if not isinstance(raw, dict):
        raise WebhookVerificationError("invalid_payload", "The signed payload is not a JSON object.")
    return _to_event(raw)


def signature_from_headers(headers: Mapping[str, HeaderValue]) -> str | None:
    """Reads AutoDM-Signature from any headers mapping (Flask, Django, FastAPI, plain dicts), ignoring case."""
    for name, value in headers.items():
        if name.lower() == SIGNATURE_HEADER:
            if value is None or isinstance(value, str):
                return value
            return value[0] if value else None
    return None


class Webhooks:
    def __init__(self, secret: str | None) -> None:
        self._secret = secret

    def verify(
        self,
        payload: bytes | str,
        headers: Mapping[str, HeaderValue] | str | None,
        *,
        secret: str | None = None,
        tolerance_seconds: int = DEFAULT_TOLERANCE_SECONDS,
        now: float | None = None,
    ) -> Any:
        """Verifies a delivery. ``headers`` is the request's headers or the AutoDM-Signature value itself."""
        key = secret or self._secret
        if not key:
            raise ValueError("Pass a webhook secret, set webhook_secret on the client, or set AUTODM_WEBHOOK_SECRET.")
        signature = headers if headers is None or isinstance(headers, str) else signature_from_headers(headers)
        return verify_webhook(payload, signature, key, tolerance_seconds=tolerance_seconds, now=now)
