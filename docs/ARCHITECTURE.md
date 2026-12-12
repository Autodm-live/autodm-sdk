# Architecture

## Layout

```
spec/openapi.json            Source of truth, synced from the API (OpenAPI 3.1, paths + webhooks)
fixtures/webhooks/           Shared test data: signature vectors + one sample per event, extracted from the spec
scripts/                     sync-spec, extract-fixtures, make-signature-vectors (Node, no dependencies)
docs/SDK_CONTRACT.md         Behaviour every SDK must match
sdks/<language>/             One SDK per language, built with that language's own tools
.github/workflows/           One workflow per SDK, path-filtered, plus spec checks, spec sync and releases
```

## How a change flows

See [RELEASING.md](RELEASING.md) for the full pipeline: the API deploy (or a nightly job) triggers spec-sync, oasdiff
classifies the change, CI gates on `ci-ok`, and release-please tags and publishes each SDK that changed.

## Generated vs hand-written

Each SDK has a generated layer (models, and request/response types) and a hand-written layer (client, retries, errors,
pagination, webhooks). Generated code lives in its own folder, is committed, is marked `linguist-generated`, and CI
checks that regenerating it gives no diff.

| Language   | Generator (free, pinned)                                   | Generated into                             | Spec input |
| ---------- | ---------------------------------------------------------- | ------------------------------------------ | ---------- |
| TypeScript | openapi-typescript 7.13 (types only)                       | `src/generated/schema.ts`                  | 3.1        |
| Python     | datamodel-code-generator 0.104 (Pydantic v2 models)        | `src/autodm_sdk/_generated/models.py`      | 3.1        |
| Go         | oapi-codegen 2.8.2 (types only; runtime v1.8 keeps Go 1.24)| `types.gen.go`                             | 3.1        |
| PHP        | openapi-generator 7.14 `php` (models + serializer)         | `src/Generated/`                           | 3.0 copy   |
| Rust       | openapi-generator 7.14 `rust` (serde models)               | `src/models/`                              | 3.0 copy   |
| Java       | openapi-generator 7.14 `java` (Jackson models)             | `src/main/java/live/autodm/sdk/model/`     | 3.0 copy   |

openapi-generator's 3.1 support is incomplete (it drops nullability on maps, for example), so `scripts/spec-3.0.mjs`
writes `spec/build/openapi-3.0.json` for it. The webhook union is hand-written in PHP, Rust and Java, with a test
that every fixture decodes into its typed event.

Only models are generated, never the HTTP clients. That keeps retries, errors, auth and pagination identical across
languages (see `SDK_CONTRACT.md`) and avoids each generator's own HTTP stack. Generators that read only OpenAPI 3.0
are given a 3.0 copy made in CI (`spec/build/`, ignored by git).

## Supported versions

Every floor is still maintained upstream as of December 2026, except Java 11, which most vendors still support.
Rust is 1.85 (edition 2024) rather than 1.80: current reqwest and tokio need it, and the MSRV-aware resolver keeps
every dependency buildable on it.

| SDK        | Package                               | Minimum      | CI matrix           |
| ---------- | ------------------------------------- | ------------ | ------------------- |
| TypeScript | npm `autodm-sdk`                      | Node 22      | 22, 24              |
| Python     | PyPI `autodm-sdk`                     | Python 3.11  | 3.11, 3.12, 3.13    |
| Go         | `github.com/Autodm-live/autodm-sdk/sdks/go` | Go 1.24 | 1.24, stable  |
| Rust       | crates.io `autodm-sdk`                | Rust 1.85    | 1.85, stable        |
| Java       | Maven `live.autodm:autodm-sdk`        | Java 11      | 11, 17, 21          |
| PHP        | Packagist `autodm/autodm-sdk`         | PHP 8.2      | 8.2, 8.3, 8.4       |

## Releases

- Independent semver per SDK, driven by Conventional Commits scoped to the SDK (`feat(python): ...`).
- release-please (`release-please-config.json`) opens a release PR per SDK and writes its `CHANGELOG.md`.
- Distribution is GitHub only (see INSTALL.md): packages are attached to each SDK's GitHub Release, Java is also on
  GitHub Packages, Go reads the `sdks/go/vX.Y.Z` tag and Cargo reads the `rust-vX.Y.Z` tag. Moving a language to its
  registry later only changes that SDK's release job.

## Status

| SDK        | Tests (unit + shared vectors + every event + spec coverage) | Coverage floor | Public API check              |
| ---------- | ----------------------------------------------------------- | -------------- | ----------------------------- |
| TypeScript | 69                                                          | 90% lines      | API Extractor report          |
| Python     | 72                                                          | 90% lines      | griffe (CI)                   |
| Go         | race detector, examples                                     | 90% hand-written | none yet (apidiff planned)  |
| PHP        | 65, PHPStan level 8                                         | 90% lines      | none yet (roave BC check planned) |
| Rust       | 24 incl. README doctests, clippy -D warnings                | 90% lines (CI) | cargo-semver-checks (CI)      |
| Java       | 52, -Xlint -Werror on hand-written code                     | 90% lines      | none yet (japicmp planned)    |
