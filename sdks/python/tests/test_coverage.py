from __future__ import annotations

from typing import Any
from urllib.parse import unquote

import httpx

from autodm_sdk import AutoDM

from .conftest import AUTOMATION, SPEC, read_json

IGNORED = {"getOpenApi"}

ANY_SHAPE = {
    **AUTOMATION,
    "format": "TEXT",
    "accounts": [],
    "templates": [],
    "flows": [],
    "automations": [],
    "contacts": [],
    "messages": [],
    "total": 0,
    "page": 1,
    "limit": 25,
    "totalPages": 1,
}


def test_every_spec_operation_has_a_method_and_nothing_else() -> None:
    spec = read_json(SPEC)
    expected = {
        f"{method.upper()} {path}"
        for path, ops in spec["paths"].items()
        for method, op in ops.items()
        if op["operationId"] not in IGNORED
    }
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        if request.url.path.startswith("/whatsapp/messages"):
            return httpx.Response(200, json={**ANY_SHAPE, "status": "ACCEPTED"})
        return httpx.Response(200, json=ANY_SHAPE)

    def call_everything(sdk: AutoDM) -> None:
        i = "{id}"
        sdk.automations.list()
        sdk.automations.create({})
        sdk.automations.retrieve(i)
        sdk.automations.pause(i)
        sdk.automations.resume(i)
        sdk.automations.stats(i)
        sdk.templates.list()
        sdk.templates.create({})
        sdk.templates.retrieve(i)
        sdk.whatsapp.accounts.list()
        sdk.whatsapp.templates.list(account_id="a")
        sdk.whatsapp.flows.list(account_id="a")
        sdk.whatsapp.contacts.list(account_id="a")
        sdk.whatsapp.contacts.create({})
        sdk.whatsapp.contacts.retrieve(i)
        sdk.whatsapp.contacts.update(i, {})
        sdk.whatsapp.contacts.delete(i)
        sdk.whatsapp.messages.send({})
        sdk.whatsapp.messages.list()
        sdk.whatsapp.messages.retrieve(i)

    try:
        with AutoDM(
            api_key="k", base_url="https://x.test", http_client=httpx.Client(transport=httpx.MockTransport(handler))
        ) as sdk:
            call_everything(sdk)
    except Exception as exc:
        raise AssertionError(f"a resource method failed on a generic response: {exc}") from exc

    called = {f"{c.method} {unquote(c.url.path)}" for c in calls}
    assert sorted(called) == sorted(expected)


def _unused(_: Any) -> None:
    return None
