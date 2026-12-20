# SDK contract

Every SDK in `sdks/` behaves the same way. TypeScript (`sdks/typescript`) is the reference implementation; when this
document and the TypeScript code disagree, fix one of them in the same PR.

## Configuration

| Option          | Env var                 | Default                              |
| --------------- | ----------------------- | ------------------------------------ |
| `apiKey`        | `AUTODM_API_KEY`        | required, fail at construction       |
| `baseUrl`       | `AUTODM_BASE_URL`       | `https://api.autodm.live/public/v1`  |
| `timeout`       |                         | 60 seconds per attempt               |
| `maxRetries`    |                         | 2                                    |
| `webhookSecret` | `AUTODM_WEBHOOK_SECRET` | none, only needed for webhooks       |

Option names follow each language's conventions (`api_key` in Python and Rust, `APIKey` in Go, and so on).

## Requests

- `Authorization: Bearer <apiKey>`, `Accept: application/json`, `Content-Type: application/json` only when there is a body.
- `User-Agent: autodm-sdk-<language>/<version>` where the runtime allows it, plus `X-AutoDM-SDK: <language>/<version>`
  and `X-AutoDM-Retry-Count: <attempt>` (0 for the first try).
- Path parameters are percent-encoded. Query parameters that are null or unset are left out.

## Resources

Method names follow the language, the shape does not change:

```
automations.list(page?, limit?)       automations.listAll(...)   -> iterator of Automation
automations.create(body)              automations.retrieve(id)
automations.pause(id)                 automations.resume(id)     automations.stats(id)
templates.list / listAll / create / retrieve
whatsapp.accounts.list()                          -> list of WhatsAppAccount (unwrapped)
whatsapp.templates.list(accountId)                -> list of WhatsAppTemplate (unwrapped)
whatsapp.flows.list(accountId)                    -> list of WhatsAppFlow (unwrapped)
whatsapp.contacts.list / listAll / create / retrieve / update / delete
whatsapp.messages.send / list / listAll / retrieve
```

Every SDK has a coverage test that checks this list against `spec/openapi.json`, so a new operation in the spec fails
CI until each SDK adds it.

A Flow list contains only published native Flows for that number. Send one with
`whatsapp.messages.send`, passing `flow: { flowId, body, cta }` and exactly one recipient.
Flow IDs are strings. Messages return `type: "flow"` and `flowId`. The API owns the launch token.
Only the dashboard can create, preview, edit or publish Flows and register keys.

## Retries

- Retry on connection errors, timeouts, and HTTP 408, 429, 500, 502, 503, 504.
- Only idempotent requests are retried on anything other than 429. Idempotent means GET, PATCH, DELETE, pause and resume,
  and `whatsapp.messages.send`. A 429 is refused before the request runs, so it is safe to retry for every method.
- `whatsapp.messages.send` fills in `idempotencyKey` with a random UUID when the caller leaves it out, and reuses the
  same key on every retry.
- Wait: `Retry-After` seconds when present and no more than 60; otherwise `min(0.5s * 2^attempt, 8s)` with 25% jitter.

## Errors

| Condition              | Error                      |
| ---------------------- | -------------------------- |
| 400                    | `BadRequestError`          |
| 401                    | `AuthenticationError`      |
| 403                    | `PermissionDeniedError`    |
| 404                    | `NotFoundError`            |
| 409                    | `ConflictError`            |
| 422                    | `UnprocessableEntityError` |
| 429                    | `RateLimitError` (with `retryAfterSeconds`) |
| 5xx                    | `InternalServerError`      |
| any other non-2xx      | `APIError`                 |
| network failure        | `APIConnectionError`       |
| timeout                | `APITimeoutError` (subclass of the connection error) |

All of them share one base error (`AutoDMError`). API errors carry `status`, the parsed `body`, the response headers,
and `rateLimit` (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`). The message is
`<status>: <body.message>`, with array messages joined by `; `.

## Webhooks

`verify(payload, signatureHeader, secret, tolerance = 300s) -> WebhookEvent`

1. Parse `AutoDM-Signature`: comma-separated `key=value` parts, trimmed. `t` must be all digits. Collect every `v1`.
   Unknown keys are ignored. No `t` or no `v1` -> `malformed_header`.
2. Compute HMAC-SHA256 over the UTF-8 bytes of `"<t>." + raw body`, keyed with the UTF-8 bytes of the full secret
   (including `whsec_`). Compare against each `v1` in constant time. Only lowercase hex matches.
   No match -> `no_matching_signature`.
3. `|now - t| > tolerance` -> `timestamp_outside_tolerance`.
4. Parse the body as JSON. Failure -> `invalid_payload`.

Errors are `WebhookVerificationError` with a `code` holding one of the four strings above.
`fixtures/webhooks/signatures.json` holds the shared test vectors, and every SDK must pass all of them.
`fixtures/webhooks/events/*.json` has one sample per event type, and every SDK must parse each one into its typed event.
