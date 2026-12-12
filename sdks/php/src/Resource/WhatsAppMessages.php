<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Generated\Model\WhatsAppMessage;
use AutoDM\Generated\Model\WhatsAppMessageSend;
use AutoDM\Internal\Hydrator;
use AutoDM\Internal\Transport;
use AutoDM\Page;

/**
 * @phpstan-type Options array{timeout?: float, maxRetries?: int, headers?: array<string, string>}
 * @phpstan-type Filters array{accountId?: string, status?: string, page?: int, limit?: int}
 */
final class WhatsAppMessages
{
    /** @internal */
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * Sends a template, text or product message. An idempotencyKey is added when you leave it out,
     * and every retry reuses it, so the person never gets the message twice.
     *
     * @param array<string, mixed>|WhatsAppMessageSend $params
     * @param Options $options
     */
    public function send(array|WhatsAppMessageSend $params, array $options = []): WhatsAppMessage
    {
        $body = Hydrator::body($params);
        if (!isset($body['idempotencyKey']) || $body['idempotencyKey'] === '') {
            $body['idempotencyKey'] = self::uuid();
        }
        $data = $this->transport->request('POST', '/whatsapp/messages', [], $body, true, $options);
        return Hydrator::one(WhatsAppMessage::class, $data);
    }

    /**
     * @param Filters $filters
     * @param Options $options
     * @return Page<WhatsAppMessage>
     */
    public function list(array $filters = [], array $options = []): Page
    {
        $data = $this->transport->request('GET', '/whatsapp/messages', $filters, null, true, $options);
        return Page::from($data, 'messages', WhatsAppMessage::class);
    }

    /**
     * @param Filters $filters
     * @param Options $options
     * @return \Generator<int, WhatsAppMessage>
     */
    public function listAll(array $filters = [], array $options = []): \Generator
    {
        return Page::walk(fn (int $p) => $this->list(['page' => $p] + $filters, $options), $filters['page'] ?? 1);
    }

    /** @param Options $options */
    public function retrieve(string $id, array $options = []): WhatsAppMessage
    {
        $data = $this->transport->request('GET', '/whatsapp/messages/' . rawurlencode($id), [], null, true, $options);
        return Hydrator::one(WhatsAppMessage::class, $data);
    }

    private static function uuid(): string
    {
        $bytes = random_bytes(16);
        $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
        $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
    }
}
