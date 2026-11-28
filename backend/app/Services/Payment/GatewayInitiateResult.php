<?php

declare(strict_types=1);

namespace App\Services\Payment;

final readonly class GatewayInitiateResult
{
    /**
     * @param  array<string, mixed>  $meta
     */
    public function __construct(
        public bool $requiresRedirect,
        public ?string $redirectUrl,
        public string $authorityOrRef,
        public array $meta = [],
    ) {
    }
}
