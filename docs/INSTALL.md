# Installing from GitHub

The SDKs are distributed through this repository: every release has a GitHub Release with the package attached, or
(for Go and Rust) the release tag is all the tooling needs. No package registry, and no login for anything except
GitHub Packages. Replace the version with the one on the
[releases page](https://github.com/Autodm-live/autodm-sdk/releases).

## TypeScript / JavaScript

```sh
npm install https://github.com/Autodm-live/autodm-sdk/releases/download/typescript-v0.1.1/autodm-sdk-0.1.1.tgz
```

Works the same with pnpm, yarn and bun, and pins the exact version in your lockfile.

## Python

```sh
pip install https://github.com/Autodm-live/autodm-sdk/releases/download/python-v0.1.1/autodm_sdk-0.1.1-py3-none-any.whl
```

In `pyproject.toml`: `"autodm-sdk @ https://github.com/Autodm-live/autodm-sdk/releases/download/python-v0.1.1/autodm_sdk-0.1.1-py3-none-any.whl"`.

## Go

```sh
go get github.com/Autodm-live/autodm-sdk/sdks/go@v0.1.1
```

Go modules come straight from GitHub tags (`sdks/go/v0.1.1`); nothing else is needed.

## Rust

```toml
[dependencies]
autodm-sdk = { git = "https://github.com/Autodm-live/autodm-sdk", tag = "rust-v0.1.1" }
```

Cargo finds the crate inside the repository. The `.crate` file is also attached to each release.

## PHP

Add a package repository that points at the release zip, then require it:

```json
{
  "repositories": [
    {
      "type": "package",
      "package": {
        "name": "autodm/autodm-sdk",
        "version": "0.1.1",
        "dist": {
          "url": "https://github.com/Autodm-live/autodm-sdk/releases/download/php-v0.1.1/autodm-sdk-php-0.1.1.zip",
          "type": "zip"
        },
        "require": { "php": ">=8.2", "ext-json": "*", "guzzlehttp/guzzle": "^7.8", "psr/http-client": "^1.0" },
        "autoload": { "psr-4": { "AutoDM\\": "src/" } }
      }
    }
  ],
  "require": { "autodm/autodm-sdk": "0.1.1" }
}
```

## Java

From GitHub Packages (GitHub asks for a token with `read:packages`, even for public packages):

```kotlin
repositories {
    maven {
        url = uri("https://maven.pkg.github.com/Autodm-live/autodm-sdk")
        credentials {
            username = System.getenv("GITHUB_ACTOR")
            password = System.getenv("GITHUB_TOKEN")
        }
    }
}
dependencies { implementation("live.autodm:autodm-sdk:0.1.1") }
```

Without a token, download `autodm-sdk-0.1.1.jar` and its `.pom` from the
[release](https://github.com/Autodm-live/autodm-sdk/releases/tag/java-v0.1.1) and add Jackson 2.18
(`jackson-databind`, `jackson-datatype-jsr310`) and `org.openapitools:jackson-databind-nullable:0.2.6`.

## Later: package registries

Moving a language to its registry (npm, PyPI, crates.io, Packagist, Maven Central) only changes that SDK's job in
`.github/workflows/release.yml`; the code, tests and versions stay the same.
