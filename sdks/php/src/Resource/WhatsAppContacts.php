<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Generated\Model\WhatsAppContact;
use AutoDM\Generated\Model\WhatsAppContactCreate;
use AutoDM\Generated\Model\WhatsAppContactUpdate;
use AutoDM\Internal\Hydrator;
use AutoDM\Internal\Transport;
use AutoDM\Page;

/**
 * @phpstan-type Options array{timeout?: float, maxRetries?: int, headers?: array<string, string>}
 * @phpstan-type Filters array{search?: string, tag?: string, consent?: string, page?: int, limit?: int}
 */
final class WhatsAppContacts
{
    /** @internal */
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * @param Filters $filters
     * @param Options $options
     * @return Page<WhatsAppContact>
     */
    public function list(string $accountId, array $filters = [], array $options = []): Page
    {
        $query = ['accountId' => $accountId] + $filters;
        $data = $this->transport->request('GET', '/whatsapp/contacts', $query, null, true, $options);
        return Page::from($data, 'contacts', WhatsAppContact::class);
    }

    /**
     * @param Filters $filters
     * @param Options $options
     * @return \Generator<int, WhatsAppContact>
     */
    public function listAll(string $accountId, array $filters = [], array $options = []): \Generator
    {
        return Page::walk(
            fn (int $p) => $this->list($accountId, ['page' => $p] + $filters, $options),
            $filters['page'] ?? 1,
        );
    }

    /**
     * @param array<string, mixed>|WhatsAppContactCreate $params
     * @param Options $options
     */
    public function create(array|WhatsAppContactCreate $params, array $options = []): WhatsAppContact
    {
        $data = $this->transport->request('POST', '/whatsapp/contacts', [], Hydrator::body($params), false, $options);
        return Hydrator::one(WhatsAppContact::class, $data);
    }

    /** @param Options $options */
    public function retrieve(string $id, array $options = []): WhatsAppContact
    {
        $data = $this->transport->request('GET', '/whatsapp/contacts/' . rawurlencode($id), [], null, true, $options);
        return Hydrator::one(WhatsAppContact::class, $data);
    }

    /**
     * Changes a contact. tags and customFields replace the stored values as a whole.
     *
     * @param array<string, mixed>|WhatsAppContactUpdate $params
     * @param Options $options
     */
    public function update(string $id, array|WhatsAppContactUpdate $params, array $options = []): WhatsAppContact
    {
        $data = $this->transport->request('PATCH', '/whatsapp/contacts/' . rawurlencode($id), [], Hydrator::body($params), true, $options);
        return Hydrator::one(WhatsAppContact::class, $data);
    }

    /** @param Options $options */
    public function delete(string $id, array $options = []): bool
    {
        $data = $this->transport->request('DELETE', '/whatsapp/contacts/' . rawurlencode($id), [], null, true, $options);
        return is_array($data) && ($data['deleted'] ?? false) === true;
    }
}
