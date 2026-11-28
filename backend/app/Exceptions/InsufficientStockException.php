<?php

declare(strict_types=1);

namespace App\Exceptions;

final class InsufficientStockException extends DomainException
{
    /**
     * @param  list<array{field?: string, code?: string, message: string}>  $errors
     */
    public function __construct(string $detail = 'موجودی کالا یا تنوع انتخابی کافی نیست.', array $errors = [])
    {
        parent::__construct(
            status: 422,
            errorType: 'https://beautyland.ir/probs/insufficient-stock',
            title: 'Insufficient Stock',
            detail: $detail,
            errors: $errors,
        );
    }
}
