<?php

declare(strict_types=1);

namespace AutoDM\Resource;

use AutoDM\Generated\Model\Template;
use AutoDM\Generated\Model\TemplateCreate;
use AutoDM\Internal\Hydrator;
use AutoDM\Internal\Transport;
use AutoDM\Page;

/** @phpstan-type Options array{timeout?: float, maxRetries?: int, headers?: array<string, string>} */
final class Templates
{
    /** @internal */
    public function __construct(private readonly Transport $transport)
    {
    }

    /**
     * @param Options $options
     * @return Page<Template>
     */
    public function list(?int $page = null, ?int $limit = null, array $options = []): Page
    {
        $data = $this->transport->request('GET', '/templates', ['page' => $page, 'limit' => $limit], null, true, $options);
        return Page::from($data, 'templates', Template::class);
    }

    /**
     * @param Options $options
     * @return \Generator<int, Template>
     */
    public function listAll(?int $page = null, ?int $limit = null, array $options = []): \Generator
    {
        return Page::walk(fn (int $p) => $this->list($p, $limit, $options), $page ?? 1);
    }

    /**
     * @param array<string, mixed>|TemplateCreate $params
     * @param Options $options
     */
    public function create(array|TemplateCreate $params, array $options = []): Template
    {
        $data = $this->transport->request('POST', '/templates', [], Hydrator::body($params), false, $options);
        return Hydrator::one(Template::class, $data);
    }

    /** @param Options $options */
    public function retrieve(string $id, array $options = []): Template
    {
        $data = $this->transport->request('GET', '/templates/' . rawurlencode($id), [], null, true, $options);
        return Hydrator::one(Template::class, $data);
    }
}
