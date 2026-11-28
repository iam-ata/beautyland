<?php

declare(strict_types=1);

namespace App\Services\Payment;

use App\Exceptions\GatewayVerificationException;
use App\Models\Order;
use App\Models\PaymentGateway;
use App\Models\PaymentTransaction;

final class CodGateway implements PaymentGatewayInterface
{
    public function requiresOnlineCallback(): bool
    {
        return false;
    }

    public function initiate(Order $order, PaymentGateway $config, string $callbackUrl): GatewayInitiateResult
    {
        return new GatewayInitiateResult(
            requiresRedirect: false,
            redirectUrl: null,
            authorityOrRef: 'COD-'.$order->order_number,
        );
    }

    /**
     * @param  array<string, mixed>  $callbackPayload
     */
    public function verify(
        Order $order,
        PaymentTransaction $transaction,
        PaymentGateway $config,
        array $callbackPayload,
    ): GatewayVerifyResult {
        throw new GatewayVerificationException('پرداخت در محل از طریق کال‌بک آنلاین تایید نمی‌شود.');
    }
}
