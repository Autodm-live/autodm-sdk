# autodm-sdk for Python

The official Python SDK for the [AutoDM](https://autodm.live) public API and webhooks. It needs Python 3.11+, is fully
typed (Pydantic v2 models), and retries safely.

```sh
pip install https://github.com/Autodm-live/autodm-sdk/releases/download/python-v0.1.1/autodm_sdk-0.1.1-py3-none-any.whl
```

The SDK is distributed through GitHub; see [docs/INSTALL.md](../../docs/INSTALL.md).

## Usage

Create an API key in AutoDM **Developer settings**. Read keys can call GET endpoints; write keys can also create,
update and send.

```python
from autodm_sdk import AutoDM

client = AutoDM()  # reads AUTODM_API_KEY

for automation in client.automations.list_all():
    print(automation.name, automation.sentCount)

message = client.whatsapp.messages.send(
    {
        "accountId": account_id,
        "to": "15551234567",
        "template": {"name": "order_update", "language": "en", "values": ["#1042"]},
        "idempotencyKey": "order-1042-shipped",
    }
)
print(message.status)
```

Request bodies can be plain dicts or the generated models in `autodm_sdk.models`. `whatsapp.messages.send` adds an
`idempotencyKey` when you leave it out, so a retried request never sends twice.

## Send a WhatsApp Flow

List published WhatsApp Flows with either key. To send, use a write key and a recipient who messaged you within the last 24 hours. Keep the Flow ID as a string and reuse the request ID on retries.

```python
flows = client.whatsapp.flows.list(account_id=account_id)
flow = next((item for item in flows if item.id == selected_flow_id), None)
if flow is None:
    raise ValueError("Choose a published Flow for this number.")
message = client.whatsapp.messages.send(
    {
        "accountId": account_id,
        "contactId": contact_id,
        "flow": {"flowId": flow.id, "body": "How was your visit?", "cta": "Give feedback"},
        "idempotencyKey": request_id,
    }
)
```

## Webhooks

Pass the raw body, not parsed JSON.

```python
from autodm_sdk import AutoDM, WebhookVerificationError, models

client = AutoDM(webhook_secret=os.environ["AUTODM_WEBHOOK_SECRET"])


@app.post("/autodm")  # FastAPI
async def autodm_webhook(request: Request):
    try:
        event = client.webhooks.verify(await request.body(), request.headers)
    except WebhookVerificationError as error:
        raise HTTPException(400, error.code)
    if isinstance(event, models.LeadCapturedEvent):
        save_lead(event.data.email)
    return Response(status_code=204)
```

In Flask use `request.get_data()` and `request.headers`; in Django, `request.body` and `request.headers`. Each event
is its typed model (`models.ShopOrderPaidEvent` ...). An event type this SDK version doesn't know yet comes back as
`GenericWebhookEvent` instead of raising, so new events never break your handler. Retries send the same `event.id`.

## Errors and retries

Connection errors, timeouts, 408, 429 and 5xx responses are retried twice with backoff, honouring `Retry-After`.
Requests that could run twice (creating an automation, template or contact) are retried only on 429.

```python
from autodm_sdk import NotFoundError, RateLimitError

try:
    client.automations.retrieve(automation_id)
except NotFoundError:
    ...
except RateLimitError as error:
    print(error.retry_after_seconds, error.rate_limit.remaining)
```

If a 2xx response doesn't match the models, you get `APIResponseValidationError`, with the parsed JSON in `.body`.

## Options

| Option | Default |
| --- | --- |
| `api_key` | `AUTODM_API_KEY` |
| `base_url` | `AUTODM_BASE_URL`, then `https://api.autodm.live/public/v1` |
| `timeout` | `60.0` seconds per attempt |
| `max_retries` | `2` |
| `webhook_secret` | `AUTODM_WEBHOOK_SECRET` |
| `http_client` | your own `httpx.Client` (proxies, mTLS, tests) |

Every method takes `request_options={"timeout": ..., "max_retries": ..., "extra_headers": {...}}`. Use the client as a
context manager, or call `close()`, to release connections.
