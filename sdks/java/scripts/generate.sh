#!/usr/bin/env bash
# Regenerates the Jackson models from spec/openapi.json (via the 3.0 copy, see scripts/spec-3.0.mjs).
# The two "string or list" / "number or string" unions become JsonNode; the webhook union is hand-written.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(cd ../.. && pwd)"
node "$root/scripts/spec-3.0.mjs" >/dev/null
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
docker run --rm --user "$(id -u):$(id -g)" -v "$root/spec:/spec:ro" -v "$work:/out" \
  openapitools/openapi-generator-cli:v7.14.0 generate \
  -i /spec/build/openapi-3.0.json -g java -o /out \
  --global-property models,modelDocs=false,modelTests=false \
  --schema-mappings Error_message=com.fasterxml.jackson.databind.JsonNode,WhatsAppMessage_error_code=com.fasterxml.jackson.databind.JsonNode,WhatsAppMessageStatusData_error_code=com.fasterxml.jackson.databind.JsonNode,WebhookEvent=java.lang.Object \
  --additional-properties library=native,serializationLibrary=jackson,openApiNullable=true,supportUrlQuery=false,modelPackage=live.autodm.sdk.model,invokerPackage=live.autodm.sdk.internal,dateLibrary=java8,hideGenerationTimestamp=true,annotationLibrary=none,containerDefaultToNull=true \
  >/dev/null
rm -rf src/main/java/live/autodm/sdk/model
mkdir -p src/main/java/live/autodm/sdk
cp -R "$work/src/main/java/live/autodm/sdk/model" src/main/java/live/autodm/sdk/model
echo "model: $(ls src/main/java/live/autodm/sdk/model | wc -l | tr -d ' ') classes"
grep -l "live.autodm.sdk.internal" -r src/main/java/live/autodm/sdk/model && { echo "generated models still need generator runtime classes"; exit 1; } || true
