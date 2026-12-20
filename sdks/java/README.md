# AutoDM SDK for Java

The official Java SDK for the [AutoDM](https://autodm.live) public API and webhooks. It needs Java 11+, uses the JDK's
own HTTP client and Jackson, and retries safely.

```kotlin
repositories { maven("https://maven.pkg.github.com/Autodm-live/autodm-sdk") { credentials { /* GitHub token, read:packages */ } } }
dependencies { implementation("live.autodm:autodm-sdk:0.1.1") }
```

Published to GitHub Packages, with the jars also on each GitHub Release; see
[docs/INSTALL.md](../../docs/INSTALL.md#java).

## Usage

Create an API key in AutoDM **Developer settings**. Read keys can call GET endpoints; write keys can also create,
update and send.

List published WhatsApp Flows with either key. To send, use a write key and a recipient who messaged you within the last 24 hours. Keep the Flow ID as a string and reuse the request ID on retries.

```java
AutoDM autodm = AutoDM.builder().build(); // reads AUTODM_API_KEY

for (Automation automation : autodm.automations().listAll(ListParams.defaults())) {
    System.out.println(automation.getName() + " " + automation.getSentCount());
}

WhatsAppFlow flow = autodm.whatsapp().flows(accountId.toString()).stream()
        .filter(item -> item.getId().equals(selectedFlowId))
        .findFirst().orElseThrow();
WhatsAppMessage message = autodm.whatsapp().messages().send(new WhatsAppMessageSend()
        .accountId(accountId)
        .contactId(contactId)
        .flow(new WhatsAppFlowMessage().flowId(flow.getId()).body("How was your visit?").cta("Give feedback"))
        .idempotencyKey(requestId));
```

`send` sets a random idempotency key when you leave it empty, and every retry reuses it, so a message is never sent
twice. Fields you never set are left out of request bodies. Setting a nullable field to `null` sends `null`, which
clears it.

## Webhooks

Pass the raw body, not parsed JSON.

```java
AutoDM autodm = AutoDM.builder().webhookSecret(System.getenv("AUTODM_WEBHOOK_SECRET")).build();

// Spring: @PostMapping("/autodm") ResponseEntity<Void> hook(@RequestBody byte[] body, @RequestHeader HttpHeaders headers)
WebhookEvent event = autodm.webhooks().verify(body, headers);
event.as(LeadCapturedEvent.class).ifPresent(e -> saveLead(e.getData().getEmail()));
event.as(ShopOrderPaidEvent.class).ifPresent(e -> recordSale(e.getData().getOrder().getTotalMinor()));
```

`verify` throws `WebhookVerificationException` (`reason()` is the shared code) when the signature, timestamp or body is
wrong. An event type this SDK version doesn't know yet still verifies: `typed()` is empty, and `data()` holds the
payload. `id()` is the same on every retry.

## Errors and retries

Connection errors, timeouts, 408, 429 and 5xx responses are retried twice with backoff, honouring `Retry-After`.
Requests that could run twice (creating an automation, template or contact) are retried only on 429.

```java
try {
    autodm.automations().retrieve(id);
} catch (NotFoundException e) {
    // ...
} catch (RateLimitException e) {
    System.out.println(e.retryAfter() + " " + e.rateLimitRemaining());
}
```

All exceptions are unchecked and extend `AutoDMException`. API errors extend `ApiException` (`status()`, `body()`,
`headers()`). The others are `ApiConnectionException`, `ApiTimeoutException`, and `ApiResponseValidationException`
when a 2xx body doesn't match the models.

## Options

| Builder method | Default |
| --- | --- |
| `apiKey` | `AUTODM_API_KEY` |
| `baseUrl` | `AUTODM_BASE_URL`, then `https://api.autodm.live/public/v1` |
| `timeout` | 60 seconds per attempt |
| `maxRetries` | 2 |
| `webhookSecret` | `AUTODM_WEBHOOK_SECRET` |
| `httpClient`, `header` | your own `java.net.http.HttpClient`, extra headers |

List methods also take `RequestOptions.none().timeout(...).maxRetries(...).header(...)`. Models in
`live.autodm.sdk.model` are generated from the OpenAPI spec.
