<?php

declare(strict_types=1);

use App\Enums\OrderStatus;
use App\Jobs\ReconcileStalePaymentJob;
use App\Models\IdempotencyKey;
use App\Models\Order;
use App\Models\OtpCode;
use App\Models\PaymentTransaction;
use App\Services\Accounting\AccountingReportService;
use App\Services\Checkout\InventoryLockService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('beautyland:release-expired-reservations', function (InventoryLockService $lockService): void {
    $expiredOrders = Order::query()
        ->where('status', OrderStatus::Pending)
        ->where('stock_restored', false)
        ->whereNotNull('reservation_expires_at')
        ->where('reservation_expires_at', '<', now())
        ->get();

    $count = 0;
    foreach ($expiredOrders as $order) {
        $order->status = OrderStatus::Cancelled;
        $order->save();
        $lockService->restoreOrderStockAndCoupon($order);
        $count++;
    }

    $this->info(sprintf('Released %d expired order reservations.', $count));
})->purpose('Release expired checkout stock reservations and restore inventory/coupons.');

Artisan::command('beautyland:reconcile-stale-payments', function (): void {
    $rawMinutes = config('beautyland.checkout.stale_payment_reconcile_minutes', 10);
    $cutoffMinutes = is_numeric($rawMinutes) ? max(1, (int) $rawMinutes) : 10;

    $staleOrderIds = PaymentTransaction::query()
        ->where('status', 'pending')
        ->where('created_at', '<', now()->subMinutes($cutoffMinutes))
        ->pluck('order_id')
        ->unique();

    foreach ($staleOrderIds as $orderId) {
        ReconcileStalePaymentJob::dispatch((int) $orderId);
    }

    $this->info(sprintf('Queued reconciliation for %d stale pending orders.', $staleOrderIds->count()));
})->purpose('Dispatch reconciliation jobs for stale unverified payment transactions.');

Artisan::command('beautyland:prune-expired-tokens', function (): void {
    $otps = OtpCode::query()->where('created_at', '<', now()->subDay())->delete();
    $keys = IdempotencyKey::query()->where('expires_at', '<', now())->delete();

    $this->info(sprintf('Pruned %d OTPs and %d expired idempotency keys.', $otps, $keys));
})->purpose('Prune expired OTP records and stale idempotency keys.');

Artisan::command('beautyland:rebuild-daily-accounting', function (AccountingReportService $service): void {
    $days = $service->rebuildDailySummaries();
    $this->info(sprintf('Rebuilt financial summaries for %d dates.', $days));
})->purpose('Rebuild daily financial summary rollup records.');

Schedule::command('beautyland:release-expired-reservations')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('beautyland:reconcile-stale-payments')->everyFiveMinutes()->withoutOverlapping();
Schedule::command('beautyland:prune-expired-tokens')->hourly()->withoutOverlapping();
Schedule::command('beautyland:rebuild-daily-accounting')->dailyAt('02:30')->withoutOverlapping();
