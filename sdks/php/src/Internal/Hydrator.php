<?php

declare(strict_types=1);

namespace AutoDM\Internal;

use AutoDM\Exception\ApiResponseValidationException;
use AutoDM\Generated\ObjectSerializer;

/** @internal */
final class Hydrator
{
    /**
     * @template T of object
     * @param class-string<T> $class
     * @return T
     */
    public static function one(string $class, mixed $data): object
    {
        $object = json_decode(json_encode($data ?? new \stdClass(), JSON_THROW_ON_ERROR), false, 512, JSON_THROW_ON_ERROR);
        try {
            /** @var T */
            return ObjectSerializer::deserialize($object, '\\' . ltrim($class, '\\'));
        } catch (\InvalidArgumentException | \TypeError $e) {
            throw new ApiResponseValidationException(substr(strrchr('\\' . $class, '\\') ?: $class, 1), $data, $e);
        }
    }

    /**
     * @template T of object
     * @param class-string<T> $class
     * @return list<T>
     */
    public static function many(string $class, mixed $items): array
    {
        return array_values(array_map(static fn ($item) => self::one($class, $item), is_array($items) ? $items : []));
    }

    /**
     * Request bodies can be arrays or generated models.
     *
     * @param array<string, mixed>|\JsonSerializable $params
     * @return array<string, mixed>
     */
    public static function body(array|\JsonSerializable $params): array
    {
        if (is_array($params)) {
            return $params;
        }
        $decoded = json_decode(json_encode($params, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
        return is_array($decoded) ? $decoded : [];
    }
}
