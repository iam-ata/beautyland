<?php

declare(strict_types=1);

namespace App\Exceptions;

final class CircuitOpenException extends DomainException
{
    public function __construct(string $service = 'external gateway', int $retryAfter = 60)
    {
        parent::__construct(
            status: 503,
            errorType: 'https://beautyland.ir/probs/circuit-open',
            title: 'Service Temporarily Unavailable',
            detail: sprintf('سرویس خارجی (%s) موقتاً در دسترس نیست.', $service),
            retryAfterSeconds: $retryAfter,
        );
    }
}
