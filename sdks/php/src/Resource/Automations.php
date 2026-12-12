<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Generated\Model\Automation;
use AutoDM\Generated\Model\AutomationCreate;
use AutoDM\Generated\Model\AutomationStats;
use AutoDM\Internal\Hydrator;
use AutoDM\Internal\Transport;
use AutoDM\Page;

/** @phpstan-type Options array{timeout?: float, maxRetries?: int, headers?: array<string, string>} */
final class Automations
{
    /** @internal */
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * One page of automations.
     *
     * @param Options $options
     * @return Page<Automation>
     */
    public function list(?int $page = null, ?int $limit = null, array $options = []): Page
    {
        $data = $this->transport->request('GET', '/automations', ['page' => $page, 'limit' => $limit], null, true, $options);
        return Page::from($data, 'automations', Automation::class);
    }

    /**
     * Every automation, fetching pages as you iterate.
     *
     * @param Options $options
     * @return \Generator<int, Automation>
     */
    public function listAll(?int $page = null, ?int $limit = null, array $options = []): \Generator
    {
        return Page::walk(fn (int $p) => $this->list($p, $limit, $options), $page ?? 1);
    }

    /**
     * @param array<string, mixed>|AutomationCreate $params
     * @param Options $options
     */
    public function create(array|AutomationCreate $params, array $options = []): Automation
    {
        $data = $this->transport->request('POST', '/automations', [], Hydrator::body($params), false, $options);
        return Hydrator::one(Automation::class, $data);
    }

    /** @param Options $options */
    public function retrieve(string $id, array $options = []): Automation
    {
        $data = $this->transport->request('GET', '/automations/' . rawurlencode($id), [], null, true, $options);
        return Hydrator::one(Automation::class, $data);
    }

    /** @param Options $options */
    public function pause(string $id, array $options = []): Automation
    {
        $data = $this->transport->request('POST', '/automations/' . rawurlencode($id) . '/pause', [], null, true, $options);
        return Hydrator::one(Automation::class, $data);
    }

    /** @param Options $options */
    public function resume(string $id, array $options = []): Automation
    {
        $data = $this->transport->request('POST', '/automations/' . rawurlencode($id) . '/resume', [], null, true, $options);
        return Hydrator::one(Automation::class, $data);
    }

    /** @param Options $options */
    public function stats(string $id, array $options = []): AutomationStats
    {
        $data = $this->transport->request('GET', '/automations/' . rawurlencode($id) . '/stats', [], null, true, $options);
        return Hydrator::one(AutomationStats::class, $data);
    }
}
