from __future__ import annotations

import os
import time
from collections.abc import Callable, Mapping
from types import TracebackType

import httpx

from ._errors import AutoDMError
from ._http import HttpClient
from ._webhooks import Webhooks
from .resources.automations import Automations
from .resources.templates import Templates
from .resources.whatsapp import WhatsApp

DEFAULT_BASE_URL = "https://api.autodm.live/public/v1"


def _env(name: str) -> str | None:
    value = os.environ.get(name, "").strip()
    return value or None


class AutoDM:
    """Client for the AutoDM public API.

    >>> client = AutoDM()  # reads AUTODM_API_KEY
    >>> for automation in client.automations.list_all():
    ...     print(automation.name)
    """

    def __init__(
        self,
        *,
        api_key: str | None = None,
        base_url: str | None = None,
        timeout: float = 60.0,
        max_retries: int = 2,
        webhook_secret: str | None = None,
        default_headers: Mapping[str, str] | None = None,
        http_client: httpx.Client | None = None,
        _sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        key = api_key or _env("AUTODM_API_KEY")
        if not key:
            raise AutoDMError("Missing API key. Pass api_key or set the AUTODM_API_KEY environment variable.")
        self._http = HttpClient(
            api_key=key,
            base_url=base_url or _env("AUTODM_BASE_URL") or DEFAULT_BASE_URL,
            timeout=timeout,
            max_retries=max_retries,
            default_headers=default_headers or {},
            client=http_client or httpx.Client(follow_redirects=False),
            sleep=_sleep,
        )
        self.automations = Automations(self._http)
        self.templates = Templates(self._http)
        self.whatsapp = WhatsApp(self._http)
        self.webhooks = Webhooks(webhook_secret or _env("AUTODM_WEBHOOK_SECRET"))

    def close(self) -> None:
        self._http.close()

    def __enter__(self) -> AutoDM:
        return self

    def __exit__(
        self, exc_type: type[BaseException] | None, exc: BaseException | None, tb: TracebackType | None
    ) -> None:
        self.close()
