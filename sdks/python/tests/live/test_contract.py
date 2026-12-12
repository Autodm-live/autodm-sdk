"""Calls the real API with a read-only key and checks every response against spec/openapi.json.

Runs only when AUTODM_LIVE_API_KEY is set: `uv run pytest tests/live -p no:cacheprovider`.
"""

from __future__ import annotations

import os
from typing import Any

import pytest
from jsonschema import Draft202012Validator
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012

from autodm_sdk import AuthenticationError, AutoDM, NotFoundError, PermissionDeniedError

from ..conftest import SPEC, read_json

API_KEY = os.environ.get("AUTODM_LIVE_API_KEY")
BASE_URL = os.environ.get("AUTODM_LIVE_BASE_URL")
pytestmark = pytest.mark.skipif(not API_KEY, reason="AUTODM_LIVE_API_KEY is not set")

_SPEC: dict[str, Any] = read_json(SPEC)
_REGISTRY = Registry().with_resource("spec", Resource.from_contents(_SPEC, default_specification=DRAFT202012))


def _pointer(part: str) -> str:
    return part.replace("~", "~0").replace("/", "~1")


def expect_matches(operation_id: str, body: Any, status: str = "200") -> None:
    for path, ops in _SPEC["paths"].items():
        for method, op in ops.items():
            if op["operationId"] == operation_id:
                ref = f"spec#/paths/{_pointer(path)}/{method}/responses/{status}/content/application~1json/schema"
                validator = Draft202012Validator({"$ref": ref}, registry=_REGISTRY)
                errors = [f"{list(e.path)}: {e.message}" for e in validator.iter_errors(body)]
                assert not errors, f"{operation_id} does not match the spec: {errors[:5]}"
                return
    raise AssertionError(f"{operation_id} is not in the spec")


@pytest.fixture(scope="module")
def raw() -> Any:
    client = AutoDM(api_key=API_KEY, base_url=BASE_URL, max_retries=3)
    yield client._http
    client.close()


@pytest.fixture(scope="module")
def sdk() -> Any:
    client = AutoDM(api_key=API_KEY, base_url=BASE_URL, max_retries=3)
    yield client
    client.close()


def get(raw: Any, path: str, **query: Any) -> Any:
    from autodm_sdk._http import RequestSpec

    return raw.request(RequestSpec("GET", path, idempotent=True, query=query))


def test_automations(raw: Any, sdk: AutoDM) -> None:
    page = get(raw, "/automations", limit=5)
    expect_matches("listAutomations", page)
    sdk.automations.list(limit=5)
    if page["automations"]:
        first = page["automations"][0]["id"]
        expect_matches("getAutomation", get(raw, f"/automations/{first}"))
        expect_matches("getAutomationStats", get(raw, f"/automations/{first}/stats"))
        sdk.automations.retrieve(first)
        sdk.automations.stats(first)


def test_templates(raw: Any, sdk: AutoDM) -> None:
    page = get(raw, "/templates", limit=5)
    expect_matches("listTemplates", page)
    sdk.templates.list(limit=5)
    if page["templates"]:
        first = page["templates"][0]["id"]
        expect_matches("getTemplate", get(raw, f"/templates/{first}"))
        sdk.templates.retrieve(first)


def test_whatsapp(raw: Any, sdk: AutoDM) -> None:
    try:
        accounts = get(raw, "/whatsapp/accounts")
    except PermissionDeniedError:
        pytest.skip("the key's plan does not include WhatsApp")
    expect_matches("listWhatsAppAccounts", accounts)
    sdk.whatsapp.accounts.list()
    if not accounts["accounts"]:
        return
    account_id = accounts["accounts"][0]["id"]
    expect_matches("listWhatsAppTemplates", get(raw, "/whatsapp/templates", accountId=account_id))
    contacts = get(raw, "/whatsapp/contacts", accountId=account_id, limit=5)
    expect_matches("listWhatsAppContacts", contacts)
    sdk.whatsapp.contacts.list(account_id=account_id, limit=5)
    messages = get(raw, "/whatsapp/messages", accountId=account_id, limit=5)
    expect_matches("listWhatsAppMessages", messages)
    sdk.whatsapp.messages.list(account_id=account_id, limit=5)


def test_missing_automation_is_not_found(sdk: AutoDM) -> None:
    with pytest.raises(NotFoundError) as info:
        sdk.automations.retrieve("00000000-0000-4000-8000-000000000000")
    expect_matches("getAutomation", info.value.body, "404")


def test_revoked_key_is_authentication_error() -> None:
    with AutoDM(api_key="adpk_invalid", base_url=BASE_URL, max_retries=0) as bad, pytest.raises(AuthenticationError):
        bad.automations.list()
