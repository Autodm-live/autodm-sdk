# AutoDM SDKs

Official client libraries for the [AutoDM](https://autodm.live) public API and webhooks.

| Language   | Package                                                | Min version |
| ---------- | ------------------------------------------------------ | ----------- |
| TypeScript | [`autodm-sdk`](sdks/typescript)                        | Node 22     |
| Python     | [`autodm-sdk`](sdks/python)                            | Python 3.11 |
| Go         | [`github.com/Autodm-live/autodm-sdk/sdks/go`](sdks/go) | Go 1.24     |
| PHP        | [`autodm/autodm-sdk`](sdks/php)                        | PHP 8.2     |
| Rust       | [`autodm-sdk`](sdks/rust)                              | Rust 1.85   |
| Java       | [`live.autodm:autodm-sdk`](sdks/java)                  | Java 11     |

All six install straight from GitHub; see [docs/INSTALL.md](docs/INSTALL.md).

## What every SDK does

- Typed client for automations, templates, and WhatsApp accounts, templates, published Flows, contacts and messages.
- API keys from `AUTODM_API_KEY`, automatic retries with backoff, typed errors, auto-pagination.
- `webhooks.verify()` checks the `AutoDM-Signature` header and returns a typed event for all 16 event types.

## Native WhatsApp Flows

Use the connected number's account ID to list published Flows. Keep the selected Flow ID as a string.

| Language | List published Flows |
| --- | --- |
| TypeScript | `await client.whatsapp.flows.list({ accountId })` |
| Python | `client.whatsapp.flows.list(account_id=account_id)` |
| Go | `client.WhatsApp.Flows.List(ctx, accountID)` |
| PHP | `$client->whatsapp->flows->list($accountId)` |
| Rust | `client.whatsapp().flows(account_id).await?` |
| Java | `client.whatsapp().flows(accountId)` |

Send through the existing WhatsApp messages resource with a write key and an open 24-hour reply window.
See the [Flow send example](sdks/typescript/README.md#send-a-whatsapp-flow) for the request fields.

## Repository

- [`spec/openapi.json`](spec/openapi.json): the OpenAPI 3.1 document every SDK is generated from.
- [`docs/SDK_CONTRACT.md`](docs/SDK_CONTRACT.md): behaviour every SDK must match.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): layout and code generation.
- [`docs/RELEASING.md`](docs/RELEASING.md): automatic releases and regression guards.
- [`AGENTS.md`](AGENTS.md): rules and playbooks for AI agents and contributors.
- [`fixtures/`](fixtures): shared test data used by every SDK's tests.

API reference: [docs.autodm.live](https://docs.autodm.live). Report security issues as described in
[SECURITY.md](SECURITY.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
