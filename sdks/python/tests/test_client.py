from __future__ import annotations

import time
from datetime import UTC, datetime, timedelta
from email.utils import format_datetime
from typing import Any

import httpx
import pytest

from autodm_sdk import (
    APIConnectionError,
    APIError,
    APIResponseValidationError,
    APITimeoutError,
    AuthenticationError,
    AutoDM,
    AutoDMError,
    BadRequestError,
    ConflictError,
    InternalServerError,
    NotFoundError,
    PermissionDeniedError,
    RateLimitError,
    UnprocessableEntityError,
    __version__,
    models,
)

from .conftest import AUTOMATION, TEMPLATE, json_response, with_id


def page(items: list[Any], number: int, total_pages: int, key: str = "automations") -> httpx.Response:
    return json_response(200, {key: items, "total": 3, "page": number, "limit": 2, "totalPages": total_pages})


def test_sends_key_sdk_headers_and_query(make_client: Any) -> None:
    client, rec = make_client(page([], 1, 1))
    client.automations.list(page=2, limit=50)
    call = rec.calls[0]
    assert str(call.url) == "https://api.test/public/v1/automations?page=2&limit=50"
    assert call.headers["authorization"] == "Bearer adpk_test"
    assert call.headers["x-autodm-sdk"] == f"python/{__version__}"
    assert call.headers["user-agent"] == f"autodm-sdk-python/{__version__}"
    assert "content-type" not in call.headers


def test_encodes_ids_and_sends_json(make_client: Any) -> None:
    client, rec = make_client(json_response(200, {"name": "Jane"}))
    client.whatsapp.contacts.update("a/b", {"name": "Jane"})
    assert rec.calls[0].url.raw_path == b"/public/v1/whatsapp/contacts/a%2Fb"
    assert rec.calls[0].method == "PATCH"
    assert rec.bodies()[0] == {"name": "Jane"}


def test_model_params_leave_out_unset_fields(make_client: Any) -> None:
    client, rec = make_client(json_response(200, {}))
    client.whatsapp.contacts.update("c1", models.WhatsAppContactUpdate(name=None))
    assert rec.bodies()[0] == {"name": None}


def test_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("AUTODM_API_KEY", "adpk_env")
    monkeypatch.setenv("AUTODM_BASE_URL", "https://env.test/v1")
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        return json_response(200, {"accounts": []})

    with AutoDM(http_client=httpx.Client(transport=httpx.MockTransport(handler))) as client:
        assert client.whatsapp.accounts.list() == []
    assert str(calls[0].url) == "https://env.test/v1/whatsapp/accounts"
    assert calls[0].headers["authorization"] == "Bearer adpk_env"


def test_missing_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("AUTODM_API_KEY", raising=False)
    with pytest.raises(AutoDMError, match="AUTODM_API_KEY"):
        AutoDM()


@pytest.mark.parametrize(
    ("status", "error_class"),
    [
        (400, BadRequestError),
        (401, AuthenticationError),
        (403, PermissionDeniedError),
        (404, NotFoundError),
        (409, ConflictError),
        (422, UnprocessableEntityError),
        (500, InternalServerError),
        (418, APIError),
    ],
)
def test_error_mapping(make_client: Any, status: int, error_class: type[APIError]) -> None:
    client, _ = make_client(json_response(status, {"message": ["name is required", "bad id"]}), max_retries=0)
    with pytest.raises(error_class) as info:
        client.automations.retrieve("x")
    assert type(info.value) is error_class
    assert info.value.status == status
    assert str(info.value) == f"{status}: name is required; bad id"


def test_text_and_empty_error_bodies(make_client: Any) -> None:
    client, _ = make_client(httpx.Response(418, text="teapot", headers={"content-type": "text/plain"}), max_retries=0)
    with pytest.raises(APIError, match="418: teapot"):
        client.templates.list()
    client2, _ = make_client(httpx.Response(418), max_retries=0)
    with pytest.raises(APIError, match="418: request failed"):
        client2.templates.list()
    client3, _ = make_client(
        httpx.Response(418, text="{oops", headers={"content-type": "application/json"}), max_retries=0
    )
    with pytest.raises(APIError) as info:
        client3.templates.list()
    assert info.value.body == "{oops"
    client4, _ = make_client(json_response(418, {"message": "plain"}), max_retries=0)
    with pytest.raises(APIError, match="418: plain"):
        client4.templates.list()
    client5, _ = make_client(json_response(418, {"other": 1}), max_retries=0)
    with pytest.raises(APIError, match="418: request failed"):
        client5.templates.list()


def test_rate_limit_details(make_client: Any) -> None:
    headers = {"retry-after": "42", "ratelimit-remaining": "0", "ratelimit-limit": "60", "ratelimit-reset": "x"}
    client, _ = make_client(json_response(429, {"message": "Too many"}, headers), max_retries=0)
    with pytest.raises(RateLimitError) as info:
        client.automations.list()
    assert info.value.retry_after_seconds == 42
    assert info.value.rate_limit.limit == 60
    assert info.value.rate_limit.remaining == 0
    assert info.value.rate_limit.reset_seconds is None


def test_retry_after_as_date_and_junk() -> None:
    later = format_datetime(datetime.now(UTC) + timedelta(seconds=30), usegmt=True)
    assert RateLimitError(429, {}, httpx.Headers({"retry-after": later})).retry_after_seconds > 25  # type: ignore[operator]
    assert RateLimitError(429, {}, httpx.Headers({"retry-after": "soon"})).retry_after_seconds is None
    assert RateLimitError(429, {}, httpx.Headers({})).retry_after_seconds is None


def test_retries_get_on_503_and_429(make_client: Any) -> None:
    client, rec = make_client(
        json_response(503, {}, {"retry-after": "0"}),
        json_response(429, {}, {"retry-after": "0"}),
        json_response(200, {"accounts": []}),
    )
    assert client.whatsapp.accounts.list() == []
    assert [c.headers["x-autodm-retry-count"] for c in rec.calls] == ["0", "1", "2"]


def test_long_retry_after_falls_back_to_backoff(make_client: Any) -> None:
    waits: list[float] = []
    client, _ = make_client(
        json_response(503, {}, {"retry-after": "3600"}), json_response(200, {"accounts": []}), _sleep=waits.append
    )
    client.whatsapp.accounts.list()
    assert 0 < waits[0] <= 0.5


def test_gives_up_after_max_retries(make_client: Any) -> None:
    client, rec = make_client(json_response(503, {}, {"retry-after": "0"}), max_retries=1)
    with pytest.raises(InternalServerError):
        client.automations.list()
    assert len(rec.calls) == 2


def test_no_retry_for_non_idempotent_post(make_client: Any) -> None:
    client, rec = make_client(json_response(500, {}, {"retry-after": "0"}))
    with pytest.raises(InternalServerError):
        client.automations.create({"name": "x"})
    assert len(rec.calls) == 1

    client2, rec2 = make_client(httpx.ConnectError("down"))
    with pytest.raises(APIConnectionError):
        client2.templates.create({"name": "x"})
    assert len(rec2.calls) == 1

    client3, rec3 = make_client(httpx.ReadTimeout("slow"))
    with pytest.raises(APITimeoutError):
        client3.whatsapp.contacts.create({"phone": "1"})
    assert len(rec3.calls) == 1


def test_post_retried_on_429(make_client: Any) -> None:
    client, rec = make_client(json_response(429, {}, {"retry-after": "0"}), json_response(201, AUTOMATION))
    assert client.automations.create({"name": "x"}).name == "Free guide"
    assert len(rec.calls) == 2


def test_get_retried_on_connection_errors_and_timeouts(make_client: Any) -> None:
    client, rec = make_client(
        httpx.ConnectError("down"), httpx.ReadTimeout("slow"), json_response(200, {"accounts": []})
    )
    assert client.whatsapp.accounts.list() == []
    assert len(rec.calls) == 3


def test_idempotency_key_added_once_and_kept(make_client: Any) -> None:
    client, rec = make_client(json_response(503, {}, {"retry-after": "0"}), json_response(201, {"status": "ACCEPTED"}))
    client.whatsapp.messages.send({"accountId": "acc", "to": "15551234567", "text": {"body": "Hi"}})
    keys = [b["idempotencyKey"] for b in rec.bodies()]
    assert len(keys[0]) == 36
    assert keys[0] == keys[1]

    client2, rec2 = make_client(json_response(201, {}))
    client2.whatsapp.messages.send({"accountId": "acc", "idempotencyKey": "order-42"})
    assert rec2.bodies()[0]["idempotencyKey"] == "order-42"


def test_request_options(make_client: Any) -> None:
    client, rec = make_client(json_response(503, {}), default_headers={"X-Team": "growth"})
    with pytest.raises(InternalServerError):
        client.whatsapp.templates.list(
            account_id="a", request_options={"max_retries": 0, "timeout": 5, "extra_headers": {"X-Trace": "1"}}
        )
    assert len(rec.calls) == 1
    assert rec.calls[0].headers["x-team"] == "growth"
    assert rec.calls[0].headers["x-trace"] == "1"
    assert rec.calls[0].url.params["accountId"] == "a"


def test_booleans_in_query_are_lowercase(make_client: Any) -> None:
    from autodm_sdk._http import _query_value

    assert _query_value(True) == "true"
    assert _query_value(False) == "false"
    assert _query_value(3) == "3"


@pytest.mark.parametrize(
    ("key", "iterate"),
    [
        ("automations", lambda c: c.automations.list_all(limit=2)),
        ("templates", lambda c: c.templates.list_all(limit=2)),
        ("contacts", lambda c: c.whatsapp.contacts.list_all(account_id="a", limit=2)),
        ("messages", lambda c: c.whatsapp.messages.list_all(limit=2)),
    ],
)
def test_list_all_walks_pages(make_client: Any, key: str, iterate: Any) -> None:
    item = {"automations": AUTOMATION, "templates": TEMPLATE}.get(key, {})
    first = [with_id(item, 1), with_id(item, 2)]
    client, rec = make_client(page(first, 1, 2, key), page([with_id(item, 3)], 2, 2, key))
    ids = [str(x.id)[-1] for x in iterate(client)]
    assert ids == ["1", "2", "3"]
    assert [c.url.params["page"] for c in rec.calls] == ["1", "2"]


def test_list_all_starts_at_page_and_stops_on_empty(make_client: Any) -> None:
    client, rec = make_client(page([], 3, 9))
    assert list(client.automations.list_all(page=3)) == []
    assert rec.calls[0].url.params["page"] == "3"


def test_delete_returns_bool(make_client: Any) -> None:
    client, _ = make_client(json_response(200, {"deleted": True}))
    assert client.whatsapp.contacts.delete("c1") is True
    client2, _ = make_client(httpx.Response(204))
    assert client2.whatsapp.contacts.delete("c1") is False


def test_responses_are_models(make_client: Any) -> None:
    client, _ = make_client(json_response(200, {"templates": [{"name": "order_update", "variables": []}]}))
    templates = client.whatsapp.templates.list(account_id="a")
    assert isinstance(templates[0], models.WhatsAppTemplate)
    assert time.time() > 0


def test_response_that_breaks_the_model_raises_with_the_body(make_client: Any) -> None:
    client, _ = make_client(json_response(200, {"id": "not-a-uuid", "name": "x"}))
    with pytest.raises(APIResponseValidationError) as info:
        client.automations.retrieve("x")
    assert info.value.model == "Automation"
    assert info.value.body == {"id": "not-a-uuid", "name": "x"}
