<?php

declare(strict_types=1);

namespace App\Exceptions;

final class IdempotencyConflictException extends DomainException
{
    public function __construct(string $detail = 'شناسه تکرارپذیری (Idempotency-Key) قبلاً با بدنه متفاوت استفاده شده است.')
    {
        parent::__construct(
            status: 409,
            errorType: 'https://beautyland.ir/probs/idempotency-conflict',
            title: 'Idempotency Conflict',
            detail: $detail,
        );
    }
}
