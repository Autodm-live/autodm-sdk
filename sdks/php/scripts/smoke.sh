#!/usr/bin/env bash
# Installs the package from this folder into a fresh Composer project and uses it like a customer would.
set -euo pipefail
cd "$(dirname "$0")/.."
work="$(mktemp -d "${TMPDIR:-/tmp}/autodm-php-smoke.XXXXXX")"
trap 'rm -rf "$work"' EXIT
cp ../../fixtures/webhooks/signatures.json "$work/vectors.json"
cat > "$work/composer.json" <<JSON
{
  "require": { "autodm/autodm-sdk": "*@dev" },
  "repositories": [{ "type": "path", "url": "$PWD", "options": { "symlink": false } }],
  "minimum-stability": "dev",
  "prefer-stable": true
}
JSON
cat > "$work/smoke.php" <<'PHP'
<?php
require __DIR__ . '/vendor/autoload.php';
$v = json_decode(file_get_contents(__DIR__ . '/vectors.json'), true);
$c = $v['cases'][0];
$event = AutoDM\Webhooks::verifySignature($c['payload'], $c['header'], $v['secret'], 300, $c['now']);
if (!$event instanceof AutoDM\Generated\Model\ContactCreatedEvent) { throw new RuntimeException('wrong event class'); }
$client = new AutoDM\AutoDM(['apiKey' => 'k']);
echo 'package ok ', AutoDM\Version::VERSION, PHP_EOL;
PHP
(cd "$work" && composer install --no-interaction --no-progress --quiet && php smoke.php)
