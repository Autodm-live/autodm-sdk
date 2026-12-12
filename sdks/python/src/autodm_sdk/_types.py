from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict

from ._generated.models import WhatsAppContact, WhatsAppMessage


class WhatsAppContactPage(BaseModel):
    model_config = ConfigDict(extra="allow")
    contacts: list[WhatsAppContact]
    total: int
    page: int
    limit: int
    totalPages: int


class WhatsAppMessagePage(BaseModel):
    model_config = ConfigDict(extra="allow")
    messages: list[WhatsAppMessage]
    total: int
    page: int
    limit: int
    totalPages: int


class GenericWebhookEvent(BaseModel):
    """An event this SDK version does not have a model for yet, or whose payload no longer matches it.

    Upgrading the SDK gives you the typed model. ``data`` holds the payload as sent.
    """

    model_config = ConfigDict(extra="allow")
    id: str
    type: str
    createdAt: str
    test: bool | None = None
    data: dict[str, Any]
