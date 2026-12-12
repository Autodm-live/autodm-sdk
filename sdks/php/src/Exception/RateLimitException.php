<?php

declare(strict_types=1);

namespace AutoDM\Exception;

use AutoDM\Internal\RetryAfter;

final class RateLimitException extends ApiException
{
    /** Seconds the API asked you to wait, from Retry-After. */
    public function retryAfterSeconds(): ?float
    {
        return RetryAfter::parse($this->header('Retry-After'));
    }
}
