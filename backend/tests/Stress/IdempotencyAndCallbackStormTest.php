<?php

declare(strict_types=1);

namespace Tests\Stress;

use App\Models\AuditLog;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductShade;

final class IdempotencyAndCallbackStormTest extends ParallelStressTestCase
{
    public function test_twenty_parallel_identical_checkouts_and_twenty_parallel_callbacks_create_and_settle_once(): void
    {
        $this->prepareSharedDatabase();

        $product = Product::query()->where('slug', 'velvet-matte-lip-stain')->firstOrFail();
        $shade = ProductShade::query()->where('product_id', $product->id)->firstOrFail();
        $initialStock = 10;
        $shade->stock = $initialStock;
        $shade->reserved_stock = 0;
        $shade->save();

        $sharedGuest = 'storm-guest-shared-token-9988';
        $sharedIdempotencyKey = 'storm-idem-key-'.uniqid('', true);

        $checkoutJobs = [];
        for ($i = 1; $i <= 20; $i++) {
            $checkoutJobs[] = [
                'method' => 'POST',
                'uri' => '/api/v1/checkout',
                'headers' => [
                    'X-Guest-Token' => $sharedGuest,
                    'Idempotency-Key' => $sharedIdempotencyKey,
                ],
                'body' => [
                    'customer_name' => 'مشتری استورم',
                    'mobile' => '09123456789',
                    'province' => 'تهران',
                    'city' => 'تهران',
                    'address' => 'تهران، سعادت آباد',
                    'postal_code' => '1998812345',
                    'shipping_method' => 'pishtaz',
                    'gateway_code' => 'sep',
                    'items' => [
                        ['product_id' => $product->id, 'shade_id' => $shade->id, 'qty' => 1],
                    ],
                ],
            ];
        }

        $checkoutResults = $this->runConcurrentWorkers($checkoutJobs);

        $orderNumbers = [];
        $authority = null;
        foreach ($checkoutResults as $res) {
            $this->assertSame(201, $res['status'], 'Every idempotent retry must return 201: '.json_encode($res));
            $orderNumbers[] = (string) ($res['body']['data']['order']['order_number'] ?? '');
            $authority ??= (string) ($res['body']['data']['payment']['authority'] ?? '');
        }

        $uniqueOrders = array_values(array_unique(array_filter($orderNumbers)));
        $this->assertCount(1, $uniqueOrders, 'All 20 workers must converge to 1 single order_number.');

        $orderNumber = $uniqueOrders[0];
        $this->assertSame(1, Order::query()->where('order_number', $orderNumber)->count());

        $shade->refresh();
        $this->assertSame($initialStock - 1, $shade->stock);
        $this->assertSame(1, $shade->reserved_stock);

        // Now fire 20 simultaneous payment callback verifications
        $this->assertNotNull($authority);
        $callbackJobs = [];
        for ($i = 1; $i <= 20; $i++) {
            $callbackJobs[] = [
                'method' => 'GET',
                'uri' => '/api/v1/payments/callback/sep?authority='.urlencode($authority).'&status=OK',
            ];
        }

        $callbackResults = $this->runConcurrentWorkers($callbackJobs);
        foreach ($callbackResults as $cb) {
            $this->assertSame(200, $cb['status'], 'Every parallel callback must resolve 200 safely: '.json_encode($cb));
            $this->assertTrue((bool) ($cb['body']['data']['verified'] ?? false));
        }

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertSame('processing', $order->status->value);
        $this->assertSame('settled', $order->settlement_status->value);
        $this->assertSame(0, $shade->refresh()->reserved_stock);

        $verifiedAuditCount = AuditLog::query()
            ->where('action', 'payment.verified')
            ->where('target_id', $orderNumber)
            ->count();
        $this->assertSame(1, $verifiedAuditCount, 'Settlement audit must be recorded exactly once.');
    }
}
