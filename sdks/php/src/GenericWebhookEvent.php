<?php

declare(strict_types=1);

namespace AutoDM;

/**
 * An event this SDK version has no model for yet. Upgrading the SDK gives you the typed model.
 */
final class GenericWebhookEvent
{
    /** @param array<string, mixed> $data */
    public function __construct(
        public readonly string $id,
        public readonly string $type,
        public readonly string $createdAt,
        public readonly array $data,
        public readonly bool $test = false,
    ) {
    }
}
