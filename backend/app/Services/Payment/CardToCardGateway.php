<?php

declare(strict_types=1);

namespace App\Services\Payment;

use App\Exceptions\GatewayVerificationException;
use App\Models\Order;
use App\Models\PaymentGateway;
use App\Models\PaymentTransaction;

final class CardToCardGateway implements PaymentGatewayInterface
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
            authorityOrRef: 'C2C-'.$order->order_number,
            meta: [
                'card_number' => $config->card_number,
                'iban' => $config->iban,
                'account_holder' => $config->account_holder,
            ],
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
        throw new GatewayVerificationException('تراکنش کارت به کارت فقط پس از تایید دستی مالی تسویه می‌شود.');
    }
}
