from __future__ import annotations

import uuid
from collections.abc import Iterator, Mapping
from typing import Any

from .._generated.models import (
    WhatsAppAccount,
    WhatsAppContact,
    WhatsAppContactCreate,
    WhatsAppContactUpdate,
    WhatsAppFlow,
    WhatsAppMessage,
    WhatsAppMessageSend,
    WhatsAppTemplate,
)
from .._http import HttpClient, RequestOptions, RequestSpec, encode_path
from .._pagination import paginate
from .._serialize import parse, to_body
from .._types import WhatsAppContactPage, WhatsAppMessagePage


class WhatsAppAccounts:
    def __init__(self, http: HttpClient) -> None:
        self._http = http

    def list(self, *, request_options: RequestOptions | None = None) -> list[WhatsAppAccount]:
        """Connected WhatsApp numbers."""
        data = self._http.request(RequestSpec("GET", "/whatsapp/accounts", idempotent=True), request_options)
        return [parse(WhatsAppAccount, item) for item in data["accounts"]]


class WhatsAppTemplates:
    def __init__(self, http: HttpClient) -> None:
        self._http = http

    def list(self, *, account_id: str, request_options: RequestOptions | None = None) -> list[WhatsAppTemplate]:
        """Approved message templates for one number."""
        data = self._http.request(
            RequestSpec("GET", "/whatsapp/templates", idempotent=True, query={"accountId": account_id}),
            request_options,
        )
        return [parse(WhatsAppTemplate, item) for item in data["templates"]]


class WhatsAppFlows:
    def __init__(self, http: HttpClient) -> None:
        self._http = http

    def list(self, *, account_id: str, request_options: RequestOptions | None = None) -> list[WhatsAppFlow]:
        """Published native Flows for one number."""
        data = self._http.request(
            RequestSpec("GET", "/whatsapp/flows", idempotent=True, query={"accountId": account_id}),
            request_options,
        )
        return [parse(WhatsAppFlow, item) for item in data["flows"]]


class WhatsAppContacts:
    def __init__(self, http: HttpClient) -> None:
        self._http = http

    def list(
        self,
        *,
        account_id: str,
        search: str | None = None,
        tag: str | None = None,
        consent: str | None = None,
        page: int | None = None,
        limit: int | None = None,
        request_options: RequestOptions | None = None,
    ) -> WhatsAppContactPage:
        query = {
            "accountId": account_id,
            "search": search,
            "tag": tag,
            "consent": consent,
            "page": page,
            "limit": limit,
        }
        data = self._http.request(
            RequestSpec("GET", "/whatsapp/contacts", idempotent=True, query=query), request_options
        )
        return parse(WhatsAppContactPage, data)

    def list_all(
        self,
        *,
        account_id: str,
        search: str | None = None,
        tag: str | None = None,
        consent: str | None = None,
        page: int | None = None,
        limit: int | None = None,
        request_options: RequestOptions | None = None,
    ) -> Iterator[WhatsAppContact]:
        return paginate(
            lambda p: self.list(
                account_id=account_id,
                search=search,
                tag=tag,
                consent=consent,
                page=p,
                limit=limit,
                request_options=request_options,
            ),
            lambda r: r.contacts,
            page or 1,
        )

    def create(
        self, params: WhatsAppContactCreate | Mapping[str, Any], *, request_options: RequestOptions | None = None
    ) -> WhatsAppContact:
        data = self._http.request(
            RequestSpec("POST", "/whatsapp/contacts", idempotent=False, body=to_body(params)), request_options
        )
        return parse(WhatsAppContact, data)

    def retrieve(self, id: str, *, request_options: RequestOptions | None = None) -> WhatsAppContact:
        data = self._http.request(
            RequestSpec("GET", f"/whatsapp/contacts/{encode_path(id)}", idempotent=True), request_options
        )
        return parse(WhatsAppContact, data)

    def update(
        self,
        id: str,
        params: WhatsAppContactUpdate | Mapping[str, Any],
        *,
        request_options: RequestOptions | None = None,
    ) -> WhatsAppContact:
        """Fields you pass replace the stored ones. ``tags`` and ``customFields`` are replaced as a whole."""
        data = self._http.request(
            RequestSpec("PATCH", f"/whatsapp/contacts/{encode_path(id)}", idempotent=True, body=to_body(params)),
            request_options,
        )
        return parse(WhatsAppContact, data)

    def delete(self, id: str, *, request_options: RequestOptions | None = None) -> bool:
        data = self._http.request(
            RequestSpec("DELETE", f"/whatsapp/contacts/{encode_path(id)}", idempotent=True), request_options
        )
        return bool(isinstance(data, dict) and data.get("deleted"))


class WhatsAppMessages:
    def __init__(self, http: HttpClient) -> None:
        self._http = http

    def send(
        self, params: WhatsAppMessageSend | Mapping[str, Any], *, request_options: RequestOptions | None = None
    ) -> WhatsAppMessage:
        """Sends a template, text, product or Flow message.

        An ``idempotencyKey`` is added when you leave it out, so a retried request never sends twice.
        """
        body = to_body(params)
        if not body.get("idempotencyKey"):
            body["idempotencyKey"] = str(uuid.uuid4())
        data = self._http.request(
            RequestSpec("POST", "/whatsapp/messages", idempotent=True, body=body), request_options
        )
        return parse(WhatsAppMessage, data)

    def list(
        self,
        *,
        account_id: str | None = None,
        status: str | None = None,
        page: int | None = None,
        limit: int | None = None,
        request_options: RequestOptions | None = None,
    ) -> WhatsAppMessagePage:
        query = {"accountId": account_id, "status": status, "page": page, "limit": limit}
        data = self._http.request(
            RequestSpec("GET", "/whatsapp/messages", idempotent=True, query=query), request_options
        )
        return parse(WhatsAppMessagePage, data)

    def list_all(
        self,
        *,
        account_id: str | None = None,
        status: str | None = None,
        page: int | None = None,
        limit: int | None = None,
        request_options: RequestOptions | None = None,
    ) -> Iterator[WhatsAppMessage]:
        return paginate(
            lambda p: self.list(
                account_id=account_id, status=status, page=p, limit=limit, request_options=request_options
            ),
            lambda r: r.messages,
            page or 1,
        )

    def retrieve(self, id: str, *, request_options: RequestOptions | None = None) -> WhatsAppMessage:
        data = self._http.request(
            RequestSpec("GET", f"/whatsapp/messages/{encode_path(id)}", idempotent=True), request_options
        )
        return parse(WhatsAppMessage, data)


class WhatsApp:
    def __init__(self, http: HttpClient) -> None:
        self.accounts = WhatsAppAccounts(http)
        self.templates = WhatsAppTemplates(http)
        self.flows = WhatsAppFlows(http)
        self.contacts = WhatsAppContacts(http)
        self.messages = WhatsAppMessages(http)
