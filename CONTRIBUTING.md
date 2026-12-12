# Contributing

## Setup

Install the toolchains with [mise](https://mise.jdx.dev): `mise install`. Then `pnpm install` at the root.

## Common tasks

```
make spec          # pull the live spec, re-extract fixtures
make generate      # regenerate code in every SDK
make test          # run every SDK's tests
make typescript    # the full CI gate for one SDK (pnpm verify)
```

## Rules

- Never edit generated folders by hand. Change `spec/openapi.json` (by syncing from the API) and run `make generate`.
- Behaviour shared by all SDKs is defined in `docs/SDK_CONTRACT.md`. A change to it updates every built SDK in the same PR.
- Commit messages follow Conventional Commits with the SDK as the scope: `feat(python): add listAll to contacts`,
  `fix(go): retry on 504`. Use `spec` for spec syncs and `repo` for repository-wide changes. release-please reads these
  to decide version bumps and write changelogs.
- Every SDK must pass `fixtures/webhooks/signatures.json` and parse every file in `fixtures/webhooks/events/`.
