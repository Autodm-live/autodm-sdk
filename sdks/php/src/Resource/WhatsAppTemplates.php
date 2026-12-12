<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Generated\Model\WhatsAppTemplate;
use AutoDM\Internal\Hydrator;
use AutoDM\Internal\Transport;

final class WhatsAppTemplates
{
    /** @internal */
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * Approved templates for one number, with their variables in order.
     *
     * @param array{timeout?: float, maxRetries?: int, headers?: array<string, string>} $options
     * @return list<WhatsAppTemplate>
     */
    public function list(string $accountId, array $options = []): array
    {
        $data = $this->transport->request('GET', '/whatsapp/templates', ['accountId' => $accountId], null, true, $options);
        return Hydrator::many(WhatsAppTemplate::class, is_array($data) ? ($data['templates'] ?? []) : []);
    }
}
