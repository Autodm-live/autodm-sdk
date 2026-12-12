# AGENTS.md

Instructions for AI coding agents and people working in this repo. Read this before changing anything.

## What this repo is

Official AutoDM SDKs for the public API (`https://api.autodm.live/public/v1`) and webhooks, one folder per language
under `sdks/`. TypeScript (`sdks/typescript`) is the reference implementation. Every SDK must behave as described in
`docs/SDK_CONTRACT.md`. Releases are automatic: see `docs/RELEASING.md`.

## Map

| Path | What | Edit by hand? |
| ---- | ---- | ------------- |
| `spec/openapi.json` | OpenAPI 3.1 spec, synced from the API | **No**: `pnpm spec:sync` |
| `fixtures/webhooks/` | Shared signature vectors + one sample per event | **No**: `pnpm fixtures` |
| `sdks/typescript/src/generated/` | Types from the spec | **No**: `pnpm generate` |
| `sdks/typescript/etc/*.api.md` | Public API report | **No**: `pnpm api:update` |
| `sdks/typescript/src/` (everything else) | Client, retries, errors, pagination, webhooks, resources | Yes |
| `sdks/python/src/autodm_sdk/_generated/`, `sdks/go/types.gen.go`, `sdks/php/src/Generated/`, `sdks/rust/src/models/`, `sdks/java/src/main/java/live/autodm/sdk/model/` | Generated models | **No**: each SDK's `scripts/generate.sh` (Go: `go generate ./...`) |
| `spec/build/` | 3.0 copy for openapi-generator | **No**: `node scripts/spec-3.0.mjs` (not committed) |
| `sdks/*/CHANGELOG.md`, versions in `package.json` and `version.ts`, `.release-please-manifest.json` | Release metadata | **No**: release-please owns them |
| `docs/SDK_CONTRACT.md` | Cross-language behaviour | Yes, together with every built SDK |

The spec comes from the live API (`https://api.autodm.live/public/v1/openapi.json`). API contract changes are made in
the API itself and arrive here through spec-sync. Never "fix" `spec/openapi.json` here.

## Commands

Every SDK has the same gates: generated code matches the spec, lint and types, tests (shared webhook vectors, every
event fixture, spec coverage) with a 90% floor, and a packaged-artifact smoke test. PHP, Rust and Java tools run in
Docker locally (`./run-php.sh`, `./run-rust.sh`, the `gradle:8.14-jdk11` image); CI uses native toolchains.

| SDK | Full local gate |
| --- | --- |
| TypeScript | `cd sdks/typescript && pnpm verify` |
| Python | `cd sdks/python && uv run ruff format --check . && uv run ruff check . && uv run mypy && uv run pytest --cov && ./scripts/smoke_dist.sh` |
| Go | `cd sdks/go && go vet ./... && ./scripts/coverage.sh` |
| PHP | `cd sdks/php && ./run-php.sh vendor/bin/phpstan analyse && ./run-php.sh vendor/bin/phpunit --testsuite unit` |
| Rust | `cd sdks/rust && ./run-rust.sh sh -c 'cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test'` |
| Java | `cd sdks/java && gradle build` (or in `gradle:8.14-jdk11`) |

TypeScript details (run from `sdks/typescript`):

```
pnpm verify          # the full CI gate: generated code, lint, types, tests + coverage, build, API report, package, packed install
pnpm test            # unit tests only
pnpm test:live       # contract test against the real API; needs AUTODM_LIVE_API_KEY (read-only key)
pnpm generate        # regenerate types after the spec changes
pnpm api:update      # rebuild and refresh etc/autodm-sdk.api.md after an intended public API change
pnpm format          # biome auto-fix
# repo root:
pnpm spec:lint       pnpm fixtures       pnpm test:scripts
```

Run `pnpm verify` before saying a change is done. If it fails, the change isn't done.

## Playbooks

### The spec-sync PR is red

That means the spec gained, lost or changed an operation. Check out `bot/spec-sync` and do the following:

1. Read the PR body's changelog and breaking list.
2. New operation: add a method to the matching resource in `src/resources/`, following the existing methods. Pick
   `idempotent` carefully (see below). Add it to `test/coverage.test.ts`, add tests, and add any new type aliases to
   `src/types.ts`.
3. Removed operation: delete the method and its tests. This is breaking, so the title needs `!`.
4. Do the same in every SDK (`sdks/*`): each has its own coverage test listing the methods. A new webhook event also
   needs a line in the hand-written event lists (Rust `src/webhooks.rs` macro); the fixture tests fail until it has one.
5. Run every SDK's gate (table above), `pnpm api:update` for TypeScript, and push to the same branch. Leave the PR title alone unless the
   semver guard asks for `!`.

### Changing hand-written SDK code

- PR title: `fix(typescript): ...`, `feat(typescript): ...`, `perf(typescript): ...`. Add `!` (`feat(typescript)!:`)
  when existing user code could stop compiling or behave differently, and say what users must change in the body.
- If the public API changes on purpose, run `pnpm api:update` and commit the report. The semver guard fails if lines
  were removed or changed and the title has no `!`. Only a human may add the `not-breaking` label.
- Shared behaviour (retries, errors, webhooks, config) changes `docs/SDK_CONTRACT.md` in the same PR.

### Adding a language

Follow `docs/ARCHITECTURE.md`. A new SDK is done when it:

1. Generates models only (never an HTTP client) from `spec/openapi.json` into its `generated` folder, and CI checks
   for a regeneration diff.
2. Implements every row of `docs/SDK_CONTRACT.md`.
3. Passes every case in `fixtures/webhooks/signatures.json` and parses every file in `fixtures/webhooks/events/`.
4. Has a coverage test against the spec's operations, a live contract test, a public API surface check, and a
   packed-artifact install test.
5. Is wired into `ci.yml` (paths filter + job + `needs` of `ci-ok`), `release.yml` (publish job), `live.yml`,
   `release-please-config.json`, `.release-please-manifest.json` (start at `0.1.0`) and `dependabot.yml`.

## Rules

- Never edit generated files, release metadata or the spec by hand (see the map).
- Never lower coverage thresholds, delete or skip tests, loosen the semver guard, or add `not-breaking` yourself to
  make CI pass. Fix the code, or stop and ask.
- Never publish, tag or bump versions manually. Never push to `main`; everything goes through a PR.
- Retries must never repeat a side effect. A request may be marked `idempotent: true` only if sending it twice can't
  do anything twice (GET, PATCH, DELETE, pause/resume, or a send that carries an idempotency key).
- No runtime dependencies in the TypeScript SDK. Dev dependencies are pinned exactly and at least 14 days old.
- GitHub Actions are pinned to a full commit SHA with the tag in a comment.
- Never commit API keys (`adpk_...`) or webhook secrets (`whsec_...`). Tests use the fake values in `fixtures/`.
- Webhook verification follows `docs/SDK_CONTRACT.md` exactly: signature over the raw bytes, constant-time compare,
  300-second tolerance. Don't add a "skip verification" option.

## Definition of done

- [ ] `pnpm verify` passes (and `pnpm spec:lint`, `pnpm test:scripts` at the root if you touched them)
- [ ] Tests cover the change, including the failure path
- [ ] PR title is a Conventional Commit with the right scope, and `!` if it's breaking
- [ ] API report, `SDK_CONTRACT.md` and the README are updated when behaviour or the surface changed
