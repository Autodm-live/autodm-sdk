#!/usr/bin/env bash
# Regenerates src/Generated from spec/openapi.json (via the 3.0 copy, see scripts/spec-3.0.mjs) with openapi-generator (models and serializer only).
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(cd ../.. && pwd)"
node "$root/scripts/spec-3.0.mjs" >/dev/null
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
docker run --rm --user "$(id -u):$(id -g)" -v "$root/spec:/spec:ro" -v "$work:/out" \
  openapitools/openapi-generator-cli:v7.14.0 generate \
  -i /spec/build/openapi-3.0.json -g php -o /out \
  --global-property models,supportingFiles=ObjectSerializer.php:ModelInterface.php:Configuration.php:FormDataProcessor.php,modelDocs=false,modelTests=false \
  --additional-properties invokerPackage='AutoDM\Generated',variableNamingConvention=camelCase,srcBasePath=src,hideGenerationTimestamp=true \
  >/dev/null
rm -rf src/Generated
mkdir -p src/Generated
cp -R "$work/src/." src/Generated/
echo "src/Generated: $(find src/Generated -name '*.php' | wc -l | tr -d ' ') files"
