"""Official Python SDK for the AutoDM public API and webhooks."""

from ._client import DEFAULT_BASE_URL, AutoDM
from ._errors import (
    APIConnectionError,
    APIError,
    APIResponseValidationError,
    APITimeoutError,
    AuthenticationError,
    AutoDMError,
    BadRequestError,
    ConflictError,
    InternalServerError,
    NotFoundError,
    PermissionDeniedError,
    RateLimitError,
    RateLimitInfo,
    UnprocessableEntityError,
    WebhookVerificationError,
    WebhookVerificationErrorCode,
)
from ._generated import models
from ._http import RequestOptions
from ._types import GenericWebhookEvent, WhatsAppContactPage, WhatsAppMessagePage
from ._version import __version__
from ._webhooks import (
    DEFAULT_TOLERANCE_SECONDS,
    DELIVERY_HEADER,
    EVENT_HEADER,
    SIGNATURE_HEADER,
    Webhooks,
    signature_from_headers,
    verify_webhook,
)

__all__ = [
    "DEFAULT_BASE_URL",
    "DEFAULT_TOLERANCE_SECONDS",
    "DELIVERY_HEADER",
    "EVENT_HEADER",
    "SIGNATURE_HEADER",
    "APIConnectionError",
    "APIError",
    "APIResponseValidationError",
    "APITimeoutError",
    "AuthenticationError",
    "AutoDM",
    "AutoDMError",
    "BadRequestError",
    "ConflictError",
    "GenericWebhookEvent",
    "InternalServerError",
    "NotFoundError",
    "PermissionDeniedError",
    "RateLimitError",
    "RateLimitInfo",
    "RequestOptions",
    "UnprocessableEntityError",
    "WebhookVerificationError",
    "WebhookVerificationErrorCode",
    "Webhooks",
    "WhatsAppContactPage",
    "WhatsAppMessagePage",
    "__version__",
    "models",
    "signature_from_headers",
    "verify_webhook",
]
