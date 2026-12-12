<?php

declare(strict_types=1);

namespace AutoDM\Internal;

/** @internal */
final class RetryAfter
{
    public static function parse(?string $raw): ?float
    {
        $raw = $raw === null ? '' : trim($raw);
        if ($raw === '') {
            return null;
        }
        if (is_numeric($raw)) {
            return max(0.0, (float) $raw);
        }
        $when = strtotime($raw);
        return $when === false ? null : max(0.0, (float) ($when - time()));
    }
}
