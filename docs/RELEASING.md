# Releasing

Releases are automatic. Nobody bumps versions, edits changelogs, or runs `npm publish` by hand.

## The pipeline

```
API deploy (AutoDM repo) ──repository_dispatch──┐
nightly 03:17 UTC / manual ─────────────────────┤
                                                ▼
spec-sync.yml   pull live spec → regenerate fixtures, types, API report → oasdiff
                │
                ├─ breaking      → PR "feat(spec)!: ..."  label breaking   → waits for a human
                ├─ API changes   → PR "feat(spec): ..."                    → auto-merge when ci-ok passes
                └─ descriptions  → PR "docs(spec): ..."                    → auto-merge, no release
                                                ▼
ci.yml (required check: ci-ok)
                spec lint · fixtures in sync · per-SDK verify (generated code, lint, types, tests + coverage
                thresholds, build, API report, package exports, packed install) · semver guard
                                                ▼
main ── release.yml ── release-please PR per changed SDK ── auto-merge when ci-ok passes
                                                ▼
                tag (typescript-v1.2.0, python-v…, sdks/go/v…, php-v…, rust-v…, java-v…) → verify again → live contract
                test → publish to npm / PyPI / Go proxy / Packagist mirror / crates.io / Maven Central
                → install the published version back where the registry allows → any failure opens an issue
```

## What stops a regression

| Risk | Guard |
| ---- | ----- |
| The spec adds or removes an endpoint and the SDK doesn't follow | Coverage test fails, so `ci-ok` stays red and nothing merges |
| Hand-written code drifts from the generated types | `tsc` in `pnpm verify` |
| Generated code edited by hand, or stale | `check:generated` regenerates and diffs |
| A public method or type is renamed or removed | The API report (`sdks/typescript/etc/*.api.md`) changes, and the semver guard requires `!` |
| A breaking API change ships as a minor version | oasdiff in the semver guard and spec-sync, which require `!` and a human |
| Retries, errors, webhooks or pagination regress | Unit tests, shared signature vectors, coverage floors (90% lines, 85% branches) |
| Package broken for ESM, CJS or TypeScript consumers | publint, attw, and `smoke:pack` (installs the tarball, imports both ways, typechecks a consumer) |
| The API behaves differently from its spec | `live.yml` every 6 hours plus before each publish, with responses validated against the spec |
| The registry serves something different | The release installs the published version back from npm |

## Switches

Repository variables, both on unless set to `false`:

- `AUTO_MERGE_SPEC_SYNC`: auto-merge non-breaking spec-sync PRs.
- `AUTO_RELEASE`: auto-merge release-please PRs. Turn it off to approve each release by hand.

## One-time setup

1. Run `REPO=Autodm-live/autodm-sdk ./scripts/setup-github.sh`. It sets merge settings, labels, the `main` ruleset
   (requiring `ci-ok`) and the `npm` environment.
2. Create a GitHub App with Contents, Pull requests and Issues set to read and write, and install it on the repo. Set
   the variable `SDK_BOT_APP_ID` and the secret `SDK_BOT_PRIVATE_KEY`. This is needed because PRs opened with the
   default `GITHUB_TOKEN` don't trigger CI, so auto-merge would never fire.
3. Registries, each trusting this repo's `release.yml` (no long-lived tokens where the registry allows it):
   - **npm** `autodm-sdk`: trusted publishing, environment `npm`.
   - **PyPI** `autodm-sdk`: trusted publisher (pending publisher works before the first upload), environment `pypi`.
   - **crates.io** `autodm-sdk`: trusted publishing, environment `crates-io`. The very first publish has to be done by
     hand (`cargo publish`) before crates.io lets you add a trusted publisher.
   - **Maven Central** `live.autodm`: verify the namespace (DNS TXT on autodm.live) in the Central Portal, create a
     user token and a GPG key, then set `MAVEN_CENTRAL_USERNAME`, `MAVEN_CENTRAL_PASSWORD`, `MAVEN_SIGNING_KEY`,
     `MAVEN_SIGNING_PASSWORD` on the `maven-central` environment.
   - **Packagist** `autodm/autodm-sdk`: Packagist reads one package per git repo, so create the empty repo
     `Autodm-live/autodm-sdk-php`, install the GitHub App on it too, and submit it on packagist.org with the GitHub
     hook. Each PHP release pushes `sdks/php` there and tags `vX.Y.Z`.
   - **Go**: nothing to set up. The tag `sdks/go/vX.Y.Z` is the release; the job checks proxy.golang.org serves it.
4. Create a read-only API key and save it as the secret `AUTODM_LIVE_API_KEY`.
5. In the AutoDM API repo's deploy workflow, after a successful production deploy:

   ```yaml
   - name: Tell the SDK repo the API spec may have changed
     env:
       GH_TOKEN: ${{ secrets.SDK_DISPATCH_TOKEN }}   # fine-grained PAT or app token: Contents read/write on autodm-sdk
     run: gh api repos/Autodm-live/autodm-sdk/dispatches -f event_type=api-spec-updated
   ```

   Without this step the nightly sync still picks up changes, up to a day later.

## Manual release of a hand-written change

Merge a PR titled `fix(typescript): ...` or `feat(typescript): ...`. release-please does the rest.
