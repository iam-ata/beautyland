<?php

declare(strict_types=1);

namespace App\Actions\Order;

use App\DTOs\OrderStatusUpdateData;
use App\Enums\OrderStatus;
use App\Enums\SmsEvent;
use App\Jobs\SendSmsJob;
use App\Jobs\SendWebhookJob;
use App\Models\Order;
use App\Models\User;
use App\Services\Checkout\InventoryLockService;
use App\Services\Security\AuditLogger;
use Illuminate\Http\Request;

final class TransitionOrderAction
{
    public function __construct(
        private readonly InventoryLockService $inventoryLockService,
        private readonly AuditLogger $auditLogger,
    ) {
    }

    public function execute(Order $order, OrderStatusUpdateData $dto, User $actor, ?Request $request = null): Order
    {
        $previousStatus = $order->status;

        if ($dto->status !== null) {
            $order->status = $dto->status;
        }
        if ($dto->trackingCode !== null) {
            $order->tracking_code = $dto->trackingCode;
        }
        if ($dto->settlementStatus !== null) {
            $order->settlement_status = $dto->settlementStatus;
        }
        if ($dto->notes !== null) {
            $order->notes = $dto->notes;
        }
        $order->save();

        if ($dto->status !== null && $dto->status->restoresStock() && ! $order->stock_restored) {
            $this->inventoryLockService->restoreOrderStockAndCoupon($order);
            $order->refresh();
        }

        if ($dto->status !== null && $dto->status !== $previousStatus) {
            if ($dto->status === OrderStatus::Shipped) {
                SendSmsJob::dispatch(SmsEvent::OrderShipped, $order->mobile, [
                    'order_number' => $order->order_number,
                    'tracking_code' => $order->tracking_code !== '' ? $order->tracking_code : 'ثبت نشده',
                ]);
            } elseif ($dto->status === OrderStatus::Delivered) {
                SendSmsJob::dispatch(SmsEvent::OrderDelivered, $order->mobile, ['order_number' => $order->order_number]);
            } elseif ($dto->status === OrderStatus::Cancelled) {
                SendSmsJob::dispatch(SmsEvent::OrderCancelled, $order->mobile, ['order_number' => $order->order_number]);
            }

            SendWebhookJob::dispatch('order.status_changed', [
                'order_number' => $order->order_number,
                'from' => $previousStatus->value,
                'to' => $order->status->value,
                'tracking_code' => $order->tracking_code,
            ]);
        }

        $this->auditLogger->record(
            actor: $actor,
            action: 'order.updated',
            targetType: 'order',
            targetId: $order->order_number,
            summary: 'بروزرسانی وضعیت سفارش به '.$order->status->value,
            metadata: ['status' => $order->status->value, 'settlement' => $order->settlement_status->value],
            request: $request,
        );

        return $order->load('items');
    }
}
