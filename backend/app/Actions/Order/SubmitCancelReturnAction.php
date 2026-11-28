<?php

declare(strict_types=1);

namespace App\Actions\Order;

use App\Enums\CancelReturnStatus;
use App\Enums\OrderStatus;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\User;
use App\Services\Checkout\InventoryLockService;
use App\Services\Security\AuditLogger;
use Illuminate\Http\Request;

final class SubmitCancelReturnAction
{
    public function __construct(
        private readonly InventoryLockService $inventoryLockService,
        private readonly AuditLogger $auditLogger,
    ) {
    }

    public function execute(Order $order, string $type, string $reason, User $actor, ?Request $request = null): Order
    {
        if ($order->status->restoresStock()) {
            throw new DomainException(422, 'https://beautyland.ir/probs/already-cancelled', 'Invalid State', 'این سفارش قبلاً لغو یا مرجوع شده است.');
        }

        if ($type === 'cancel' && $order->status === OrderStatus::Pending) {
            $order->status = OrderStatus::Cancelled;
            $order->cancel_return_request = [
                'type' => 'cancel',
                'reason' => $reason,
                'status' => CancelReturnStatus::Approved->value,
                'requestedAt' => now()->toAtomString(),
                'resolvedAt' => now()->toAtomString(),
            ];
            $order->save();

            $this->inventoryLockService->restoreOrderStockAndCoupon($order);
        } else {
            $order->cancel_return_request = [
                'type' => $type,
                'reason' => $reason,
                'status' => CancelReturnStatus::Pending->value,
                'requestedAt' => now()->toAtomString(),
            ];
            $order->save();
        }

        $this->auditLogger->record(
            actor: $actor,
            action: 'order.cancel_return_requested',
            targetType: 'order',
            targetId: $order->order_number,
            summary: 'ثبت درخواست '.($type === 'cancel' ? 'لغو' : 'مرجوعی').' توسط مشتری',
            metadata: ['type' => $type],
            request: $request,
        );

        return $order->refresh()->load('items');
    }
}
