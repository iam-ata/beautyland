<?php

declare(strict_types=1);

namespace App\Services\Payment;

final readonly class GatewayVerifyResult
{
    /**
     * @param  array<string, mixed>  $rawPayload
     */
    public function __construct(
        public bool $verified,
        public string $referenceId,
        public string $message,
        public array $rawPayload = [],
    ) {
    }
}
