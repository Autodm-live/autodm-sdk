<?php

declare(strict_types=1);

namespace AutoDM;

use AutoDM\Exception\AutoDMException;
use AutoDM\Internal\Transport;
use AutoDM\Resource\Automations;
use AutoDM\Resource\Templates;
use AutoDM\Resource\WhatsApp;
use GuzzleHttp\Client as Guzzle;
use Psr\Http\Client\ClientInterface;

/**
 * Client for the AutoDM public API.
 *
 *     $autodm = new AutoDM\AutoDM(); // reads AUTODM_API_KEY
 *     foreach ($autodm->automations->listAll() as $automation) { ... }
 */
final class AutoDM
{
    public const DEFAULT_BASE_URL = 'https://api.autodm.live/public/v1';

    public readonly Automations $automations;
    public readonly Templates $templates;
    public readonly WhatsApp $whatsapp;
    public readonly Webhooks $webhooks;

    /**
     * @param array{
     *     apiKey?: string,
     *     baseUrl?: string,
     *     timeout?: float,
     *     maxRetries?: int,
     *     webhookSecret?: string,
     *     defaultHeaders?: array<string, string>,
     *     httpClient?: ClientInterface,
     *     sleep?: callable(float): void,
     * } $options
     */
    public function __construct(array $options = [])
    {
        $apiKey = $options['apiKey'] ?? self::env('AUTODM_API_KEY');
        if ($apiKey === null || $apiKey === '') {
            throw new AutoDMException('Missing API key. Pass apiKey or set the AUTODM_API_KEY environment variable.');
        }
        $transport = new Transport(
            $apiKey,
            $options['baseUrl'] ?? self::env('AUTODM_BASE_URL') ?? self::DEFAULT_BASE_URL,
            $options['timeout'] ?? 60.0,
            $options['maxRetries'] ?? 2,
            $options['defaultHeaders'] ?? [],
            $options['httpClient'] ?? new Guzzle(),
            $options['sleep'] ?? static function (float $seconds): void {
                usleep((int) round($seconds * 1_000_000));
            },
        );
        $this->automations = new Automations($transport);
        $this->templates = new Templates($transport);
        $this->whatsapp = new WhatsApp($transport);
        $this->webhooks = new Webhooks($options['webhookSecret'] ?? self::env('AUTODM_WEBHOOK_SECRET'));
    }

    private static function env(string $name): ?string
    {
        $value = getenv($name);
        return is_string($value) && trim($value) !== '' ? trim($value) : null;
    }
}
