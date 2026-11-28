<?php

declare(strict_types=1);

namespace App\Services\Payment;

use App\Enums\PaymentGatewayCode;

final class PaymentGatewayFactory
{
    public function __construct(
        private readonly PaymentCircuitBreaker $circuitBreaker,
    ) {
    }

    public function resolve(PaymentGatewayCode $code): PaymentGatewayInterface
    {
        return match ($code) {
            PaymentGatewayCode::CardToCard => new CardToCardGateway(),
            PaymentGatewayCode::Cod => new CodGateway(),
            default => new OnlineSandboxableGateway($code, $this->circuitBreaker),
        };
    }
}
