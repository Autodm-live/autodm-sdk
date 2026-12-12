<?php

declare(strict_types=1);

namespace AutoDM\Internal;

use AutoDM\Exception\ApiConnectionException;
use AutoDM\Exception\ApiException;
use AutoDM\Exception\ApiTimeoutException;
use AutoDM\Version;
use GuzzleHttp\ClientInterface as GuzzleClient;
use GuzzleHttp\Exception\ConnectException;
use GuzzleHttp\Psr7\Request;
use Psr\Http\Client\ClientInterface;
use Psr\Http\Client\NetworkExceptionInterface;
use Psr\Http\Message\ResponseInterface;

/** @internal */
final class Transport
{
    private const RETRYABLE = [408, 429, 500, 502, 503, 504];
    private const MAX_RETRY_AFTER = 60.0;

    /** @var callable(float): void */
    private $sleep;

    /**
     * @param array<string, string> $defaultHeaders
     * @param callable(float): void $sleep
     */
    public function __construct(
        private readonly string $apiKey,
        private readonly string $baseUrl,
        private readonly float $timeout,
        private readonly int $maxRetries,
        private readonly array $defaultHeaders,
        private readonly ClientInterface $client,
        callable $sleep,
    ) {
        $this->sleep = $sleep;
    }

    /**
     * @param array<string, scalar|null> $query
     * @param array{timeout?: float, maxRetries?: int, headers?: array<string, string>} $options
     */
    public function request(string $method, string $path, array $query, mixed $body, bool $idempotent, array $options): mixed
    {
        $maxRetries = $options['maxRetries'] ?? $this->maxRetries;
        $timeout = $options['timeout'] ?? $this->timeout;
        $filtered = [];
        foreach ($query as $key => $value) {
            if ($value !== null) {
                $filtered[$key] = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;
            }
        }
        $url = rtrim($this->baseUrl, '/') . $path . ($filtered === [] ? '' : '?' . http_build_query($filtered, '', '&', PHP_QUERY_RFC3986));
        $payload = $body === null ? null : json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        for ($attempt = 0; ; $attempt++) {
            $headers = [
                'Accept' => 'application/json',
                'Authorization' => 'Bearer ' . $this->apiKey,
                'User-Agent' => 'autodm-sdk-php/' . Version::VERSION,
                'X-AutoDM-SDK' => 'php/' . Version::VERSION,
                'X-AutoDM-Retry-Count' => (string) $attempt,
            ] + ($payload === null ? [] : ['Content-Type' => 'application/json']);
            $headers = array_merge($headers, $this->defaultHeaders, $options['headers'] ?? []);

            try {
                $response = $this->send(new Request($method, $url, $headers, $payload), $timeout);
            } catch (ApiConnectionException $e) {
                if ($idempotent && $attempt < $maxRetries) {
                    ($this->sleep)(self::backoff($attempt));
                    continue;
                }
                throw $e;
            }

            $status = $response->getStatusCode();
            $decoded = self::decode($response);
            if ($status >= 200 && $status < 300) {
                return $decoded;
            }
            $retryable = in_array($status, self::RETRYABLE, true) && ($idempotent || $status === 429);
            if ($retryable && $attempt < $maxRetries) {
                $after = RetryAfter::parse($response->getHeaderLine('Retry-After'));
                ($this->sleep)($after !== null && $after <= self::MAX_RETRY_AFTER ? $after : self::backoff($attempt));
                continue;
            }
            throw ApiException::fromResponse($status, $decoded, $response->getHeaders());
        }
    }

    private function send(Request $request, float $timeout): ResponseInterface
    {
        try {
            if ($this->client instanceof GuzzleClient) {
                return $this->client->send($request, [
                    'timeout' => $timeout,
                    'connect_timeout' => min($timeout, 10.0),
                    'http_errors' => false,
                    'allow_redirects' => false,
                ]);
            }
            return $this->client->sendRequest($request);
        } catch (ConnectException $e) {
            $context = $e->getHandlerContext();
            if (($context['errno'] ?? null) === 28 || stripos($e->getMessage(), 'timed out') !== false) {
                throw new ApiTimeoutException(sprintf('The request timed out after %s seconds.', $timeout), 0, $e);
            }
            throw new ApiConnectionException('Could not connect to the AutoDM API.', 0, $e);
        } catch (NetworkExceptionInterface $e) {
            throw new ApiConnectionException('Could not connect to the AutoDM API.', 0, $e);
        }
    }

    private static function decode(ResponseInterface $response): mixed
    {
        $text = (string) $response->getBody();
        if ($text === '') {
            return null;
        }
        if (str_contains($response->getHeaderLine('Content-Type'), 'json')) {
            try {
                return json_decode($text, true, 512, JSON_THROW_ON_ERROR);
            } catch (\JsonException) {
                return $text;
            }
        }
        return $text;
    }

    private static function backoff(int $attempt): float
    {
        $base = min(0.5 * 2 ** $attempt, 8.0);
        return $base * (0.75 + mt_rand() / mt_getrandmax() * 0.25);
    }
}
