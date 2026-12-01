<?php

declare(strict_types=1);

namespace App\Services\Payment;

use App\Enums\PaymentGatewayCode;
use App\Exceptions\GatewayVerificationException;
use App\Models\Order;
use App\Models\PaymentGateway;
use App\Models\PaymentTransaction;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

final class OnlineSandboxableGateway implements PaymentGatewayInterface
{
    public function __construct(
        private readonly PaymentGatewayCode $gatewayCode,
        private readonly PaymentCircuitBreaker $circuitBreaker,
    ) {
    }

    public function requiresOnlineCallback(): bool
    {
        return true;
    }

    public function initiate(Order $order, PaymentGateway $config, string $callbackUrl): GatewayInitiateResult
    {
        $serviceKey = 'psp_'.$this->gatewayCode->value;
        $this->circuitBreaker->guardOpen($serviceKey);

        if ($config->mode === 'sandbox') {
            $authority = strtoupper($this->gatewayCode->value).'-'.Str::upper(Str::random(14));
            $separator = str_contains($callbackUrl, '?') ? '&' : '?';

            return new GatewayInitiateResult(
                requiresRedirect: true,
                redirectUrl: $callbackUrl.$separator.'authority='.$authority.'&order='.$order->order_number,
                authorityOrRef: $authority,
                meta: ['mode' => 'sandbox'],
            );
        }

        $this->assertLiveConfigured($config);

        try {
            $endpoint = $this->requestEndpoint($this->gatewayCode);
            $response = Http::connectTimeout(3)
                ->timeout(8)
                ->retry(2, 200, throw: false)
                ->post($endpoint, [
                    'merchant_id' => $config->merchant_id,
                    'terminal_id' => $config->terminal_id,
                    'amount' => $order->total,
                    'order_number' => $order->order_number,
                    'callback_url' => $callbackUrl,
                ]);

            if (! $response->successful()) {
                $this->circuitBreaker->recordFailure($serviceKey);
                throw new GatewayVerificationException('اتصال به درگاه پرداخت با خطا مواجه شد.');
            }

            $json = $response->json();
            $authority = is_array($json) ? ($json['authority'] ?? null) : null;
            $payUrl = is_array($json) ? ($json['url'] ?? null) : null;
            if (! is_string($authority) || trim($authority) === '' || ! is_string($payUrl)
                || ! filter_var($payUrl, FILTER_VALIDATE_URL) || parse_url($payUrl, PHP_URL_SCHEME) !== 'https') {
                $this->circuitBreaker->recordFailure($serviceKey);
                throw new GatewayVerificationException('پاسخ ساخت تراکنش درگاه کامل یا معتبر نیست.');
            }
            $this->circuitBreaker->recordSuccess($serviceKey);

            return new GatewayInitiateResult(
                requiresRedirect: true,
                redirectUrl: $payUrl,
                authorityOrRef: $authority,
                meta: ['mode' => 'live'],
            );
        } catch (ConnectionException) {
            $this->circuitBreaker->recordFailure($serviceKey);
            throw new GatewayVerificationException('پاسخ از درگاه پرداخت دریافت نشد.');
        }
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
        $serviceKey = 'psp_'.$this->gatewayCode->value;
        $this->circuitBreaker->guardOpen($serviceKey);

        if (isset($callbackPayload['amount']) && (int) $callbackPayload['amount'] !== $order->total) {
            throw new GatewayVerificationException('مبلغ برگشتی از درگاه با مبلغ سفارش مطابقت ندارد.');
        }

        $authority = isset($callbackPayload['authority']) && is_string($callbackPayload['authority'])
            ? trim($callbackPayload['authority'])
            : '';

        if ($authority === '' || $transaction->authority_or_ref === null || ! hash_equals($transaction->authority_or_ref, $authority)) {
            throw new GatewayVerificationException('شناسه تراکنش (Authority) معتبر نیست.');
        }

        $status = isset($callbackPayload['status']) && is_string($callbackPayload['status'])
            ? strtoupper(trim($callbackPayload['status']))
            : '';

        if (! in_array($status, ['OK', 'PAID', 'VERIFIED', '100'], true)) {
            return new GatewayVerifyResult(
                verified: false,
                referenceId: '',
                message: 'تراکنش توسط کاربر لغو یا توسط درگاه رد شد.',
                rawPayload: $callbackPayload,
            );
        }

        if ($config->mode === 'sandbox') {
            $refId = 'REF-'.strtoupper($this->gatewayCode->value).'-'.$order->id.'-'.Str::upper(Str::random(8));

            return new GatewayVerifyResult(
                verified: true,
                referenceId: $refId,
                message: 'تراکنش با موفقیت تایید شد.',
                rawPayload: array_merge($callbackPayload, ['verified_amount' => $order->total]),
            );
        }

        $this->assertLiveConfigured($config);

        try {
            $response = Http::connectTimeout(3)
                ->timeout(8)
                ->retry(2, 200, throw: false)
                ->post($this->verifyEndpoint($this->gatewayCode), [
                    'merchant_id' => $config->merchant_id,
                    'authority' => $authority,
                    'amount' => $order->total,
                ]);

            if (! $response->successful()) {
                $this->circuitBreaker->recordFailure($serviceKey);

                throw new GatewayVerificationException('تایید نهایی درگاه در دسترس نیست.');
            }

            $json = $response->json();
            $verifiedAmount = is_array($json) ? filter_var($json['amount'] ?? null, FILTER_VALIDATE_INT) : false;
            $refId = is_array($json) ? ($json['ref_id'] ?? null) : null;
            if (! is_array($json) || ($json['verified'] ?? null) !== true || $verifiedAmount === false
                || ! is_string($refId) || trim($refId) === '') {
                $this->circuitBreaker->recordFailure($serviceKey);
                throw new GatewayVerificationException('پاسخ تایید درگاه مبلغ و شناسه معتبر ندارد.');
            }
            if ($verifiedAmount !== $order->total) {
                throw new GatewayVerificationException('عدم تطابق مبلغ تسویه شده در درگاه با مبلغ سفارش.');
            }
            $this->circuitBreaker->recordSuccess($serviceKey);

            return new GatewayVerifyResult(
                verified: true,
                referenceId: $refId,
                message: 'تراکنش آنلاین تایید شد.',
                rawPayload: ['verified_amount' => $verifiedAmount],
            );
        } catch (ConnectionException) {
            $this->circuitBreaker->recordFailure($serviceKey);
            throw new GatewayVerificationException('خطای ارتباط هنگام تایید نهایی تراکنش درگاه.');
        }
    }

    private function assertLiveConfigured(PaymentGateway $config): void
    {
        if (! config('beautyland.checkout.enable_live_payments') || $config->mode !== 'live' || trim((string) $config->merchant_id) === '') {
            throw new GatewayVerificationException('پرداخت زنده برای این درگاه آماده نیست.');
        }
    }

    private function requestEndpoint(PaymentGatewayCode $code): string
    {
        return match ($code) {
            PaymentGatewayCode::Sep => 'https://sep.shaparak.ir/onlinepg/onlinepg',
            PaymentGatewayCode::Behpardakht => 'https://bpm.shaparak.ir/pgwchannel/services/pgw',
            PaymentGatewayCode::SnappPay => 'https://api.snapppay.ir/api/online/payment/v1/token',
            default => 'https://payment.zarinpal.com/pg/v4/payment/request.json',
        };
    }

    private function verifyEndpoint(PaymentGatewayCode $code): string
    {
        return match ($code) {
            PaymentGatewayCode::Sep => 'https://sep.shaparak.ir/verifyTxnRandomSessionkey/ipg/VerifyTransaction',
            PaymentGatewayCode::Behpardakht => 'https://bpm.shaparak.ir/pgwchannel/services/pgw/verify',
            PaymentGatewayCode::SnappPay => 'https://api.snapppay.ir/api/online/payment/v1/verify',
            default => 'https://payment.zarinpal.com/pg/v4/payment/verify.json',
        };
    }
}
