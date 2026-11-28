<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\PaymentTransaction;
use App\Services\Checkout\InventoryLockService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

final class ReconcileStalePaymentJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly int $orderId,
    ) {
        $this->onQueue('high');
    }

    public function handle(InventoryLockService $lockService): void
    {
        $tx = PaymentTransaction::query()
            ->with('order')
            ->where('order_id', $this->orderId)
            ->latest('id')
            ->first();

        if ($tx === null || $tx->order === null || $tx->status === 'verified') {
            return;
        }

        if ($tx->order->reservation_expires_at !== null && $tx->order->reservation_expires_at->isPast()) {
            $tx->status = 'expired';
            $tx->save();

            if (! $tx->order->stock_restored) {
                $tx->order->status = \App\Enums\OrderStatus::Cancelled;
                $tx->order->save();
                $lockService->restoreOrderStockAndCoupon($tx->order);
            }
        }
    }
}
