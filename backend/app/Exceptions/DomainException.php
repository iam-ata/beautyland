<?php

declare(strict_types=1);

namespace App\Exceptions;

use RuntimeException;

class DomainException extends RuntimeException
{
    /**
     * @param  list<array{field?: string, code?: string, message: string}>  $errors
     */
    public function __construct(
        public readonly int $status,
        public readonly string $errorType,
        public readonly string $title,
        string $detail,
        public readonly array $errors = [],
        public readonly int $retryAfterSeconds = 0,
    ) {
        parent::__construct($detail, $status);
    }
}
