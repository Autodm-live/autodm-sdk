# AutoDM SDKs

Official client libraries for the [AutoDM](https://autodm.live) public API and webhooks.

| Language   | Package                                                    | Install                                             | Min version |
| ---------- | ---------------------------------------------------------- | --------------------------------------------------- | ----------- |
| TypeScript | [`autodm-sdk`](sdks/typescript)                            | `npm install autodm-sdk`                            | Node 22     |
| Python     | [`autodm-sdk`](sdks/python)                                | `pip install autodm-sdk`                            | Python 3.11 |
| Go         | [`github.com/Autodm-live/autodm-sdk/sdks/go`](sdks/go)     | `go get github.com/Autodm-live/autodm-sdk/sdks/go`  | Go 1.24     |
| PHP        | [`autodm/autodm-sdk`](sdks/php)                            | `composer require autodm/autodm-sdk`                | PHP 8.2     |
| Rust       | [`autodm-sdk`](sdks/rust)                                  | `cargo add autodm-sdk`                              | Rust 1.85   |
| Java       | [`live.autodm:autodm-sdk`](sdks/java)                      | Maven / Gradle                                      | Java 11     |

All six are built and tested; they are published by the release pipeline once its one-time setup is done
(see [docs/RELEASING.md](docs/RELEASING.md)).

## What every SDK does

- Typed client for automations, templates, and WhatsApp accounts, templates, contacts and messages.
- API keys from `AUTODM_API_KEY`, automatic retries with backoff, typed errors, auto-pagination.
- `webhooks.verify()` checks the `AutoDM-Signature` header and returns a typed event for all 16 event types.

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
