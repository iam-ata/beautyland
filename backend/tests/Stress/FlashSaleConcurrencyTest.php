<?php

declare(strict_types=1);

namespace Tests\Stress;

use App\Models\Order;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\StockReservation;

final class FlashSaleConcurrencyTest extends ParallelStressTestCase
{
    public function test_fifty_concurrent_checkout_processes_racing_for_five_units_never_oversell(): void
    {
        $this->prepareSharedDatabase();

        $product = Product::query()->where('slug', 'velvet-matte-lip-stain')->firstOrFail();
        $shade = ProductShade::query()->where('product_id', $product->id)->firstOrFail();
        $shade->stock = 5;
        $shade->reserved_stock = 0;
        $shade->save();

        $product->stock_count = 5;
        $product->in_stock = true;
        $product->save();

        $jobs = [];
        for ($i = 1; $i <= 50; $i++) {
            $mobile = '0912'.str_pad((string) (1000000 + $i), 7, '0', STR_PAD_LEFT);
            $jobs[] = [
                'method' => 'POST',
                'uri' => '/api/v1/checkout',
                'headers' => [
                    'X-Guest-Token' => 'flash-worker-token-'.$i.'-'.uniqid('', true),
                    'Idempotency-Key' => 'flash-idem-'.$i.'-'.uniqid('', true),
                ],
                'body' => [
                    'customer_name' => 'خریدار فلاش '.$i,
                    'mobile' => $mobile,
                    'province' => 'تهران',
                    'city' => 'تهران',
                    'address' => 'تهران، خیابان ولیعصر، پلاک '.$i,
                    'postal_code' => '1415512345',
                    'shipping_method' => 'pishtaz',
                    'gateway_code' => 'sep',
                    'items' => [
                        ['product_id' => $product->id, 'shade_id' => $shade->id, 'qty' => 1],
                    ],
                ],
            ];
        }

        $results = $this->runConcurrentWorkers($jobs);

        $createdCount = 0;
        $insufficientStockCount = 0;
        $unexpectedStatuses = [];

        foreach ($results as $res) {
            if ($res['status'] === 201) {
                $createdCount++;
            } elseif ($res['status'] === 422) {
                $insufficientStockCount++;
            } else {
                $unexpectedStatuses[] = ['status' => $res['status'], 'stderr' => $res['stderr'], 'body' => $res['body']];
            }
        }

        $this->assertEmpty($unexpectedStatuses, 'Unexpected statuses detected: '.json_encode($unexpectedStatuses));
        $this->assertSame(5, $createdCount, 'Exactly 5 workers must win the 5 available units.');
        $this->assertSame(45, $insufficientStockCount, 'Exactly 45 workers must receive 422 Insufficient Stock.');

        $shade->refresh();
        $product->refresh();

        $this->assertSame(0, $shade->stock, 'Shade stock must reach exactly 0 and never go negative.');
        $this->assertSame(5, $shade->reserved_stock, 'Shade reserved stock must equal exactly 5.');

        $createdOrdersForShade = Order::query()
            ->whereHas('items', static fn ($q) => $q->where('shade_id', $shade->id))
            ->count();
        $reservationsCount = StockReservation::query()
            ->where('shade_id', $shade->id)
            ->whereNull('released_at')
            ->count();

        $this->assertSame(5, $createdOrdersForShade);
        $this->assertSame(5, $reservationsCount);
    }
}
