from __future__ import annotations

import hashlib
import hmac
import json
import time
from typing import Any

import pytest

from autodm_sdk import (
    AutoDM,
    GenericWebhookEvent,
    WebhookVerificationError,
    models,
    signature_from_headers,
    verify_webhook,
)

from .conftest import FIXTURES, read_json

VECTORS: dict[str, Any] = read_json(FIXTURES / "webhooks" / "signatures.json")
EVENT_TYPES: list[str] = read_json(FIXTURES / "webhooks" / "events" / "index.json")


def sign(body: str, t: int, secret: str) -> str:
    return f"t={t},v1=" + hmac.new(secret.encode(), f"{t}.{body}".encode(), hashlib.sha256).hexdigest()


@pytest.mark.parametrize("case", VECTORS["cases"], ids=[c["name"] for c in VECTORS["cases"]])
def test_shared_signature_vectors(case: dict[str, Any]) -> None:
    def run() -> Any:
        return verify_webhook(
            case["payload"],
            case["header"],
            VECTORS["secret"],
            tolerance_seconds=VECTORS["toleranceSeconds"],
            now=case["now"],
        )

    if case["expect"] == "ok":
        event = run()
        expected = json.loads(case["payload"])
        assert (event.id, event.type) == (expected["id"], expected["type"])
        assert event.data.contact.username == expected["data"]["contact"]["username"]
    else:
        with pytest.raises(WebhookVerificationError) as info:
            run()
        assert info.value.code == case["expect"]["error"]


def test_accepts_bytes() -> None:
    case = VECTORS["cases"][0]
    event = verify_webhook(case["payload"].encode(), case["header"], VECTORS["secret"], now=case["now"])
    assert isinstance(event, models.ContactCreatedEvent)


@pytest.mark.parametrize("event_type", EVENT_TYPES)
def test_every_event_fixture_parses_into_its_model(event_type: str) -> None:
    raw = read_json(FIXTURES / "webhooks" / "events" / f"{event_type}.json")
    body = json.dumps(raw)
    now = int(time.time())
    event = verify_webhook(body, sign(body, now, "whsec_fixture"), "whsec_fixture")
    expected_class = "".join(
        "WhatsApp" if part == "whatsapp" else part.capitalize() for part in event_type.replace("_", ".").split(".")
    )
    assert type(event).__name__ == f"{expected_class}Event"
    assert event.type == event_type
    assert event.id.startswith("evt_")


def test_unknown_event_type_is_generic_not_an_error() -> None:
    body = json.dumps({"id": "evt_1", "type": "brand.new", "createdAt": "2026-12-12T00:00:00Z", "data": {"x": 1}})
    now = int(time.time())
    event = verify_webhook(body, sign(body, now, "s"), "s")
    assert isinstance(event, GenericWebhookEvent)
    assert event.data == {"x": 1}


def test_signed_json_that_is_not_an_object_is_invalid() -> None:
    now = int(time.time())
    with pytest.raises(WebhookVerificationError) as info:
        verify_webhook("[1]", sign("[1]", now, "s"), "s")
    assert info.value.code == "invalid_payload"


def test_headers_lookup_and_client_verify() -> None:
    case = VECTORS["cases"][0]
    assert signature_from_headers({"AutoDM-Signature": case["header"]}) == case["header"]
    assert signature_from_headers({"autodm-signature": [case["header"]]}) == case["header"]
    assert signature_from_headers({"autodm-signature": []}) is None
    assert signature_from_headers({"other": "x"}) is None
    client = AutoDM(api_key="k", webhook_secret=VECTORS["secret"])
    event = client.webhooks.verify(case["payload"], {"AutoDM-Signature": case["header"]}, now=case["now"])
    assert event.type == "contact.created"
    assert client.webhooks.verify(case["payload"], case["header"], now=case["now"]).type == "contact.created"
    client.close()


def test_secret_is_required(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("AUTODM_WEBHOOK_SECRET", raising=False)
    client = AutoDM(api_key="k")
    with pytest.raises(ValueError, match="webhook secret"):
        client.webhooks.verify("{}", "t=1,v1=" + "0" * 64)
    with pytest.raises(ValueError, match="required"):
        verify_webhook("{}", "t=1,v1=" + "0" * 64, "")
    client.close()
