from __future__ import annotations

import json
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

import httpx
import pytest

from autodm_sdk import AutoDM

ROOT = Path(__file__).resolve().parents[3]
FIXTURES = ROOT / "fixtures"
SPEC = ROOT / "spec" / "openapi.json"


def read_json(path: Path) -> Any:
    return json.loads(path.read_text("utf-8"))


def json_response(status: int, body: Any, headers: dict[str, str] | None = None) -> httpx.Response:
    return httpx.Response(status, json=body, headers=headers or {})


Reply = httpx.Response | Exception | Callable[[httpx.Request], httpx.Response]


class Recorder:
    def __init__(self, replies: list[Reply]) -> None:
        self.replies = replies
        self.calls: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.calls.append(request)
        reply = self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]
        if isinstance(reply, Exception):
            raise reply
        if callable(reply):
            return reply(request)
        return reply

    def bodies(self) -> list[Any]:
        return [json.loads(c.content) if c.content else None for c in self.calls]


@pytest.fixture
def make_client() -> Iterator[Callable[..., tuple[AutoDM, Recorder]]]:
    clients: list[AutoDM] = []

    def factory(*replies: Reply, **kwargs: Any) -> tuple[AutoDM, Recorder]:
        recorder = Recorder(list(replies))
        options: dict[str, Any] = {
            "api_key": "adpk_test",
            "base_url": "https://api.test/public/v1",
            "http_client": httpx.Client(transport=httpx.MockTransport(recorder)),
            "_sleep": lambda _s: None,
        }
        options.update(kwargs)
        client = AutoDM(**options)
        clients.append(client)
        return client, recorder

    yield factory
    for client in clients:
        client.close()


UUID_A = "5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e"

AUTOMATION = {
    "id": UUID_A,
    "name": "Free guide",
    "platform": "INSTAGRAM",
    "status": "ACTIVE",
    "triggerCount": 3,
    "sentCount": 3,
    "failCount": 0,
    "trigger": {"type": "COMMENT", "keyword": "GUIDE"},
    "action": {"message": "Here it is"},
}

TEMPLATE = {"id": UUID_A, "name": "Guide", "format": "TEXT", "messages": [{"content": "Hi"}]}


def with_id(item: dict[str, Any], n: int) -> dict[str, Any]:
    return {**item, "id": f"00000000-0000-4000-8000-00000000000{n}"}
