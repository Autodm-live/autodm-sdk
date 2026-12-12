<?php

declare(strict_types=1);

namespace AutoDM;

/**
 * One page of a list.
 *
 * @template T of object
 */
final class Page
{
    /** @param list<T> $items */
    public function __construct(
        public readonly array $items,
        public readonly int $total,
        public readonly int $page,
        public readonly int $limit,
        public readonly int $totalPages,
    ) {
    }

    /**
     * @template M of object
     * @param class-string<M> $class
     * @return self<M>
     * @internal
     */
    public static function from(mixed $data, string $key, string $class): self
    {
        $data = is_array($data) ? $data : [];
        return new self(
            Internal\Hydrator::many($class, $data[$key] ?? []),
            (int) ($data['total'] ?? 0),
            (int) ($data['page'] ?? 1),
            (int) ($data['limit'] ?? 0),
            (int) ($data['totalPages'] ?? 1),
        );
    }

    /**
     * @template M of object
     * @param callable(int): self<M> $fetch
     * @return \Generator<int, M>
     * @internal
     */
    public static function walk(callable $fetch, int $start): \Generator
    {
        for ($page = max(1, $start); ; $page++) {
            $result = $fetch($page);
            yield from $result->items;
            if ($result->page >= $result->totalPages || $result->items === []) {
                return;
            }
        }
    }
}
