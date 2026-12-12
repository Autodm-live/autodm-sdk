<?php

declare(strict_types=1);

namespace AutoDM\Exception;

/** The API answered with a status outside 2xx. */
class ApiException extends AutoDMException
{
    /**
     * @param mixed $body the decoded JSON body, or the raw text when it is not JSON
     * @param array<string, string[]> $headers
     */
    public function __construct(
        public readonly int $status,
        public readonly mixed $body,
        public readonly array $headers,
        ?string $message = null,
    ) {
        parent::__construct($message ?? self::messageFrom($status, $body), $status);
    }

    public static function messageFrom(int $status, mixed $body): string
    {
        $message = is_array($body) ? ($body['message'] ?? null) : null;
        if (is_array($message)) {
            return $status . ': ' . implode('; ', array_map('strval', $message));
        }
        if (is_string($message)) {
            return $status . ': ' . $message;
        }
        if (is_string($body) && $body !== '') {
            return $status . ': ' . substr($body, 0, 500);
        }
        return $status . ': request failed';
    }

    /** @param array<string, string[]> $headers */
    public static function fromResponse(int $status, mixed $body, array $headers): self
    {
        $class = match (true) {
            $status === 400 => BadRequestException::class,
            $status === 401 => AuthenticationException::class,
            $status === 403 => PermissionDeniedException::class,
            $status === 404 => NotFoundException::class,
            $status === 409 => ConflictException::class,
            $status === 422 => UnprocessableEntityException::class,
            $status === 429 => RateLimitException::class,
            $status >= 500 => InternalServerException::class,
            default => self::class,
        };
        return new $class($status, $body, $headers);
    }

    public function header(string $name): ?string
    {
        foreach ($this->headers as $key => $values) {
            if (strcasecmp((string) $key, $name) === 0) {
                return $values[0] ?? null;
            }
        }
        return null;
    }

    /** @return array{limit: ?int, remaining: ?int, resetSeconds: ?int} */
    public function rateLimit(): array
    {
        $int = function (string $name): ?int {
            $raw = $this->header($name);
            return $raw !== null && is_numeric(trim($raw)) ? (int) trim($raw) : null;
        };
        return [
            'limit' => $int('RateLimit-Limit'),
            'remaining' => $int('RateLimit-Remaining'),
            'resetSeconds' => $int('RateLimit-Reset'),
        ];
    }
}
