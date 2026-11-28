<?php

declare(strict_types=1);

namespace App\Services\Payment;

use App\Models\Order;
use App\Models\PaymentGateway;
use App\Models\PaymentTransaction;

interface PaymentGatewayInterface
{
    public function initiate(Order $order, PaymentGateway $config, string $callbackUrl): GatewayInitiateResult;

    /**
     * @param  array<string, mixed>  $callbackPayload
     */
    public function verify(
        Order $order,
        PaymentTransaction $transaction,
        PaymentGateway $config,
        array $callbackPayload,
    ): GatewayVerifyResult;

    public function requiresOnlineCallback(): bool;
}
