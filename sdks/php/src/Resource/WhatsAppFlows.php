<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Exception\ApiResponseValidationException;
use AutoDM\Generated\Model\WhatsAppFlow;
use AutoDM\Internal\Hydrator;
use AutoDM\Internal\Transport;

final class WhatsAppFlows
{
    /** @internal */
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * Published native Flows for one number.
     *
     * @param array{timeout?: float, maxRetries?: int, headers?: array<string, string>} $options
     * @return list<WhatsAppFlow>
     */
    public function list(string $accountId, array $options = []): array
    {
        $data = $this->transport->request('GET', '/whatsapp/flows', ['accountId' => $accountId], null, true, $options);
        if (!is_array($data) || !is_array($data['flows'] ?? null) || !array_is_list($data['flows'])) {
            throw new ApiResponseValidationException('ListWhatsAppFlows200Response', $data, new \UnexpectedValueException('Expected a list of flows.'));
        }
        return Hydrator::many(WhatsAppFlow::class, $data['flows']);
    }
}
