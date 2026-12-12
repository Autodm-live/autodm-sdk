<?php

declare(strict_types=1);

namespace AutoDM;

use AutoDM\Exception\WebhookVerificationException as Failure;
use AutoDM\Internal\Hydrator;
use Psr\Http\Message\RequestInterface;

final class Webhooks
{
    public const SIGNATURE_HEADER = 'AutoDM-Signature';
    public const EVENT_HEADER = 'AutoDM-Event';
    public const DELIVERY_HEADER = 'AutoDM-Delivery';
    public const DEFAULT_TOLERANCE = 300;

    public function __construct(private readonly ?string $secret = null)
    {
    }

    /**
     * Verifies a delivery and returns the event: the generated model for its type
     * (\AutoDM\Generated\Model\LeadCapturedEvent ...), or GenericWebhookEvent for a type this version does not know.
     *
     * Pass the raw body (file_get_contents('php://input'), $request->getContent() in Laravel), never re-encoded JSON.
     *
     * @param array<string, string|list<string>>|string|null $headers request headers, or the AutoDM-Signature value
     */
    public function verify(string $payload, array|string|null $headers, ?string $secret = null, int $tolerance = self::DEFAULT_TOLERANCE, ?int $now = null): object
    {
        $key = $secret ?? $this->secret;
        if ($key === null || $key === '') {
            throw new \InvalidArgumentException('Pass a webhook secret, set webhookSecret on the client, or set AUTODM_WEBHOOK_SECRET.');
        }
        $signature = is_array($headers) ? self::signatureFrom($headers) : $headers;
        return self::verifySignature($payload, $signature, $key, $tolerance, $now);
    }

    /** Verifies a PSR-7 request (Slim, Symfony PSR bridge, Laminas ...). */
    public function verifyRequest(RequestInterface $request, ?string $secret = null): object
    {
        return $this->verify((string) $request->getBody(), $request->getHeaderLine(self::SIGNATURE_HEADER), $secret);
    }

    public static function verifySignature(string $payload, ?string $signature, string $secret, int $tolerance = self::DEFAULT_TOLERANCE, ?int $now = null): object
    {
        if ($secret === '') {
            throw new \InvalidArgumentException('A webhook secret is required.');
        }
        [$timestamp, $candidates] = self::parseHeader($signature);

        $expected = hash_hmac('sha256', $timestamp . '.' . $payload, $secret);
        $matched = false;
        foreach ($candidates as $candidate) {
            if (preg_match('/\A[0-9a-f]{64}\z/', $candidate) === 1 && hash_equals($expected, $candidate)) {
                $matched = true;
            }
        }
        if (!$matched) {
            throw new Failure(Failure::NO_MATCHING_SIGNATURE, 'No signature matches the payload and secret.');
        }
        if (abs(($now ?? time()) - $timestamp) > $tolerance) {
            throw new Failure(Failure::TIMESTAMP_OUTSIDE_TOLERANCE, "The signature timestamp is more than {$tolerance} seconds from now.");
        }

        try {
            $raw = json_decode($payload, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            throw new Failure(Failure::INVALID_PAYLOAD, 'The signed payload is not valid JSON.');
        }
        if (!is_array($raw) || array_is_list($raw)) {
            throw new Failure(Failure::INVALID_PAYLOAD, 'The signed payload is not a JSON object.');
        }
        return self::toEvent($raw);
    }

    /** @param array<mixed> $raw */
    private static function toEvent(array $raw): object
    {
        $type = is_string($raw['type'] ?? null) ? $raw['type'] : '';
        $class = '\\AutoDM\\Generated\\Model\\' . self::className($type) . 'Event';
        if ($type !== '' && class_exists($class)) {
            return Hydrator::one($class, $raw);
        }
        return new GenericWebhookEvent(
            (string) ($raw['id'] ?? ''),
            $type,
            (string) ($raw['createdAt'] ?? ''),
            is_array($raw['data'] ?? null) ? $raw['data'] : [],
            ($raw['test'] ?? false) === true,
        );
    }

    private static function className(string $type): string
    {
        $parts = preg_split('/[._]/', $type) ?: [];
        return implode('', array_map(static fn (string $p) => $p === 'whatsapp' ? 'WhatsApp' : ucfirst($p), $parts));
    }

    /** @return array{0: int, 1: list<string>} */
    private static function parseHeader(?string $header): array
    {
        $timestamp = null;
        $signatures = [];
        foreach (explode(',', $header ?? '') as $part) {
            $pair = explode('=', $part, 2);
            if (count($pair) !== 2 || trim($pair[0]) === '') {
                continue;
            }
            [$key, $value] = [trim($pair[0]), trim($pair[1])];
            if ($key === 't') {
                $timestamp = ctype_digit($value) && strlen($value) < 19 ? (int) $value : null;
            } elseif ($key === 'v1') {
                $signatures[] = $value;
            }
        }
        if ($timestamp === null || $signatures === []) {
            throw new Failure(Failure::MALFORMED_HEADER, 'The AutoDM-Signature header is missing or malformed.');
        }
        return [$timestamp, $signatures];
    }

    /** @param array<string, string|list<string>> $headers */
    private static function signatureFrom(array $headers): ?string
    {
        foreach ($headers as $name => $value) {
            if (strcasecmp(str_replace('_', '-', preg_replace('/^HTTP_/i', '', (string) $name) ?? ''), self::SIGNATURE_HEADER) === 0) {
                return is_array($value) ? ($value[0] ?? null) : $value;
            }
        }
        return null;
    }
}
