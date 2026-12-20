# autodm-sdk for Rust

The official async Rust SDK for the [AutoDM](https://autodm.live) public API and webhooks. It needs Rust 1.85+
(edition 2024), runs on tokio, and retries safely.

```toml
[dependencies]
autodm-sdk = { git = "https://github.com/Autodm-live/autodm-sdk", tag = "rust-v0.1.1" }
```

TLS uses rustls by default. Use `default-features = false, features = ["native-tls"]` for the system TLS library.

## Usage

Create an API key in AutoDM **Developer settings**. Read keys can call GET endpoints; write keys can also create,
update and send.

List published WhatsApp Flows with either key. To send, use a write key and a recipient who messaged you within the last 24 hours. Keep the Flow ID as a string and reuse the request ID on retries.

```rust,no_run
use autodm_sdk::{Client, ListParams, models::{WhatsAppFlowMessage, WhatsAppMessageSend}};
use futures_util::StreamExt;

# async fn run(account_id: autodm_sdk::uuid::Uuid, contact_id: autodm_sdk::uuid::Uuid, selected_flow_id: &str, request_id: String) -> Result<(), autodm_sdk::Error> {
let client = Client::new()?; // reads AUTODM_API_KEY

let mut automations = std::pin::pin!(client.automations().list_all(ListParams::default()));
while let Some(automation) = automations.next().await {
    let automation = automation?;
    println!("{} {}", automation.name, automation.sent_count);
}

let flows = client.whatsapp().flows(&account_id.to_string()).await?;
let Some(flow) = flows.into_iter().find(|f| f.id == selected_flow_id) else {
    eprintln!("Choose a published Flow for this number");
    return Ok(());
};
let message = client
    .whatsapp()
    .messages()
    .send(&WhatsAppMessageSend {
        account_id,
        contact_id: Some(contact_id),
        flow: Some(WhatsAppFlowMessage::new(
            flow.id, "How was your visit?".into(), "Give feedback".into(),
        )),
        idempotency_key: Some(request_id),
        ..Default::default()
    })
    .await?;
# Ok(()) }
```

`send` sets a random `idempotency_key` when you leave it empty, and every retry reuses it, so a message is never sent
twice. `Client` is cheap to clone. `client.with_timeout(..)` and `client.with_max_retries(..)` give a copy with
different settings for one call.

## Webhooks

```rust,no_run
use autodm_sdk::{Client, WebhookEvent};

# fn handle(client: &Client, body: &[u8], headers: &reqwest::header::HeaderMap) {
match client.webhooks().verify(body, headers) {
    Ok(WebhookEvent::LeadCaptured(event)) => println!("lead {:?}", event.data.email),
    Ok(WebhookEvent::ShopOrderPaid(event)) => println!("paid {}", event.data.order.total_minor),
    Ok(other) => println!("{} {}", other.event_type(), other.id()),
    Err(error) => eprintln!("rejected: {}", error.code()),
}
# }
```

Verify the raw body (in axum, take `Bytes`). `WebhookEvent::Unknown` holds event types newer than this SDK version,
so they never break your handler. `event.id()` is the same on every retry.

## Errors and retries

Connection errors, timeouts, 408, 429 and 5xx responses are retried twice with backoff, honouring `Retry-After`.
Requests that could run twice (creating an automation, template or contact) are retried only on 429.

```rust,no_run
# async fn run(client: autodm_sdk::Client) {
use autodm_sdk::ApiErrorKind;
match client.automations().retrieve("id").await {
    Err(err) if err.api().map(|e| e.kind()) == Some(ApiErrorKind::NotFound) => {}
    Err(err) => {
        if let Some(api) = err.api() {
            println!("{:?} {:?}", api.retry_after(), api.rate_limit.remaining);
        }
    }
    Ok(automation) => println!("{}", automation.name),
}
# }
```

`autodm_sdk::Error` is `Api`, `Connection`, `Timeout`, `Decode` (a 2xx body that doesn't match the models, with the
raw text) or `Config`.

## Options

| Builder method | Default |
| --- | --- |
| `api_key` | `AUTODM_API_KEY` |
| `base_url` | `AUTODM_BASE_URL`, then `https://api.autodm.live/public/v1` |
| `timeout` | 60 seconds per attempt |
| `max_retries` | 2 |
| `webhook_secret` | `AUTODM_WEBHOOK_SECRET` |
| `http_client`, `header` | your own `reqwest::Client`, extra headers |

Models in `autodm_sdk::models` are generated from the OpenAPI spec.
