<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Generated\Model\WhatsAppAccount;
use AutoDM\Internal\Hydrator;
use AutoDM\Internal\Transport;

final class WhatsAppAccounts
{
    /** @internal */
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * Connected WhatsApp numbers.
     *
     * @param array{timeout?: float, maxRetries?: int, headers?: array<string, string>} $options
     * @return list<WhatsAppAccount>
     */
    public function list(array $options = []): array
    {
        $data = $this->transport->request('GET', '/whatsapp/accounts', [], null, true, $options);
        return Hydrator::many(WhatsAppAccount::class, is_array($data) ? ($data['accounts'] ?? []) : []);
    }
}
