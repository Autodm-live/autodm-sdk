<?php

declare(strict_types=1);

namespace AutoDM\Exception;

/** The API answered 2xx, but the body does not match this SDK's models. $body holds it as received. */
final class ApiResponseValidationException extends AutoDMException
{
    public function __construct(public readonly string $model, public readonly mixed $body, \Throwable $previous)
    {
        parent::__construct("The response does not match {$model}: {$previous->getMessage()}", 0, $previous);
    }
}
