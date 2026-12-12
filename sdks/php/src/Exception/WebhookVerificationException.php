<?php

declare(strict_types=1);

namespace AutoDM\Exception;

/** A webhook delivery failed verification. */
final class WebhookVerificationException extends AutoDMException
{
    public const MALFORMED_HEADER = 'malformed_header';
    public const NO_MATCHING_SIGNATURE = 'no_matching_signature';
    public const TIMESTAMP_OUTSIDE_TOLERANCE = 'timestamp_outside_tolerance';
    public const INVALID_PAYLOAD = 'invalid_payload';

    /** @param self::* $reason */
    public function __construct(public readonly string $reason, string $message)
    {
        parent::__construct($message);
    }
}
