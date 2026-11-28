<?php

declare(strict_types=1);

namespace App\Actions\Checkout;

use App\Enums\OrderStatus;
use App\Enums\PaymentGatewayCode;
use App\Enums\SettlementStatus;
use App\Exceptions\GatewayVerificationException;
use App\Jobs\SendWebhookJob;
use App\Models\Order;
use App\Models\PaymentGateway;
use App\Models\PaymentTransaction;
use App\Services\Checkout\InventoryLockService;
use App\Services\Payment\PaymentGatewayFactory;
use App\Services\Security\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

final class VerifyPaymentCallbackAction
{
    public function __construct(
        private readonly PaymentGatewayFactory $gatewayFactory,
        private readonly InventoryLockService $inventoryLockService,
        private readonly AuditLogger $auditLogger,
    ) {
    }

    /**
     * @param  array<string, mixed>  $callbackPayload
     * @return array{verified: bool, already_processed: bool, order: Order, reference_id: string, message: string}
     */
    public function execute(
        PaymentGatewayCode $gatewayCode,
        string $authority,
        array $callbackPayload,
        ?Request $request = null,
    ): array {
        $lockKey = 'lock:payment:verify:'.$gatewayCode->value.':'.sha1($authority);

        /** @var array{verified: bool, already_processed: bool, order: Order, reference_id: string, message: string} $outcome */
        $outcome = Cache::lock($lockKey, 15)->block(5, function () use ($gatewayCode, $authority, $callbackPayload, $request): array {
            /** @var array{verified: bool, already_processed: bool, order: Order, reference_id: string, message: string} $result */
            $result = DB::transaction(function () use ($gatewayCode, $authority, $callbackPayload, $request): array {
                $tx = PaymentTransaction::query()
                    ->where('gateway_code', $gatewayCode->value)
                    ->where('authority_or_ref', $authority)
                    ->lockForUpdate()
                    ->first();

                if ($tx === null) {
                    throw new GatewayVerificationException('تراکنش درخواستی یافت نشد.');
                }

                $order = Order::query()->where('id', $tx->order_id)->lockForUpdate()->first();
                if ($order === null) {
                    throw new GatewayVerificationException('سفارش مرتبط با تراکنش یافت نشد.');
                }

                if ($tx->status === 'verified') {
                    return [
                        'verified' => true,
                        'already_processed' => true,
                        'order' => $order,
                        'reference_id' => (string) ($tx->reference_id ?? ''),
                        'message' => 'تراکنش قبلاً تایید شده است.',
                    ];
                }

                $gatewayConfig = PaymentGateway::query()->where('code', $gatewayCode->value)->firstOrFail();
                $driver = $this->gatewayFactory->resolve($gatewayCode);

                $verifyResult = $driver->verify($order, $tx, $gatewayConfig, $callbackPayload);

                if ($verifyResult->verified) {
                    $tx->status = 'verified';
                    $tx->reference_id = $verifyResult->referenceId;
                    $tx->verified_at = now();
                    $tx->raw_payload = $verifyResult->rawPayload;
                    $tx->save();

                    $order->status = OrderStatus::Processing;
                    $order->settlement_status = SettlementStatus::Settled;
                    $order->save();

                    $this->inventoryLockService->confirmOrderStock($order);

                    $this->auditLogger->record(
                        actor: $order->user,
                        action: 'payment.verified',
                        targetType: 'order',
                        targetId: $order->order_number,
                        summary: 'تایید و تسویه تراکنش درگاه '.$gatewayCode->value,
                        metadata: ['reference_id' => $verifyResult->referenceId, 'amount' => $order->total],
                        request: $request,
                    );

                    return [
                        'verified' => true,
                        'already_processed' => false,
                        'order' => $order->refresh(),
                        'reference_id' => $verifyResult->referenceId,
                        'message' => $verifyResult->message,
                    ];
                }

                $tx->status = 'failed';
                $tx->raw_payload = $verifyResult->rawPayload;
                $tx->save();

                if ($order->status === OrderStatus::Pending) {
                    $order->status = OrderStatus::Cancelled;
                    $order->save();
                }

                $this->inventoryLockService->restoreOrderStockAndCoupon($order);

                $this->auditLogger->record(
                    actor: $order->user,
                    action: 'payment.failed',
                    targetType: 'order',
                    targetId: $order->order_number,
                    summary: 'عدم تایید پرداخت و بازگشت خودکار موجودی',
                    metadata: ['gateway' => $gatewayCode->value],
                    request: $request,
                );

                return [
                    'verified' => false,
                    'already_processed' => false,
                    'order' => $order->refresh(),
                    'reference_id' => '',
                    'message' => $verifyResult->message,
                ];
            }, 3);

            return $result;
        });

        if ($outcome['verified'] && ! $outcome['already_processed']) {
            SendWebhookJob::dispatch('order.paid', [
                'order_number' => $outcome['order']->order_number,
                'reference_id' => $outcome['reference_id'],
                'total' => $outcome['order']->total,
            ]);
        }

        return $outcome;
    }
}
