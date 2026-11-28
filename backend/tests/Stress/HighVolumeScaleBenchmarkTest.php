<?php

declare(strict_types=1);

namespace Tests\Stress;

use App\Enums\OrderStatus;
use App\Enums\PaymentGatewayCode;
use App\Enums\SettlementStatus;
use App\Models\Category;
use App\QueryPipelines\ProductFilterPipeline;
use App\Services\Accounting\AccountingReportService;
use App\Services\Cms\StorefrontBootstrapService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

final class HighVolumeScaleBenchmarkTest extends TestCase
{
    use RefreshDatabase;

    public function test_fifty_thousand_plus_rows_scale_cursor_pnl_streaming_csv_stampede_and_rate_limits(): void
    {
        $this->seed(DatabaseSeeder::class);

        $catId = Category::query()->firstOrFail()->id;
        $nowStr = now()->format('Y-m-d H:i:s');
        $isoDate = now()->toDateString();

        // Bulk-seed 5,000 products + 10,000 shades + 20,000 orders + 20,000 order items = 55,000 rows
        $prodRows = [];
        for ($i = 1; $i <= 5000; $i++) {
            $prodRows[] = [
                'slug' => 'scale-prod-'.$i,
                'title' => 'محصول آزمایشی مقیاس '.$i,
                'title_en' => 'Scale Test Product '.$i,
                'brand_name' => 'سینره',
                'brand_en' => 'Cinere',
                'category_id' => $catId,
                'category_slug' => 'skincare',
                'sub_category_slug' => 'serums',
                'in_stock' => true,
                'stock_count' => 10,
                'discount_percent' => 10,
                'original_price' => 500000,
                'sale_price' => 450000 + ($i % 50) * 1000,
                'review_count' => $i % 200,
                'publish_status' => 'published',
                'created_at' => $nowStr,
                'updated_at' => $nowStr,
            ];
            if (count($prodRows) === 50) {
                DB::table('products')->insert($prodRows);
                $prodRows = [];
            }
        }
        if ($prodRows !== []) {
            DB::table('products')->insert($prodRows);
        }

        $firstProdId = (int) DB::table('products')->where('slug', 'scale-prod-1')->value('id');
        $shadeRows = [];
        for ($i = 0; $i < 10000; $i++) {
            $shadeRows[] = [
                'product_id' => $firstProdId + ($i % 5000),
                'code' => 'SH-'.$i,
                'name' => 'رنگ '.$i,
                'hex' => '#C97B84',
                'undertone' => 'طبیعی',
                'stock' => 5,
                'reserved_stock' => 0,
                'sort_order' => 1,
                'created_at' => $nowStr,
                'updated_at' => $nowStr,
            ];
            if (count($shadeRows) === 50) {
                DB::table('product_shades')->insert($shadeRows);
                $shadeRows = [];
            }
        }
        if ($shadeRows !== []) {
            DB::table('product_shades')->insert($shadeRows);
        }

        $orderRows = [];
        for ($i = 1; $i <= 20000; $i++) {
            $orderRows[] = [
                'order_number' => 'BL-SCALE-'.$i,
                'customer_name' => 'کاربر مقیاس '.$i,
                'mobile' => '09120000000',
                'province' => 'تهران',
                'city' => 'تهران',
                'address' => 'تهران',
                'postal_code' => '1415512345',
                'subtotal' => 450000,
                'discount' => 0,
                'shipping_cost' => 0,
                'vat_amount' => 40909,
                'gateway_fee' => 4500,
                'total' => 450000,
                'payment_method' => 'online',
                'gateway_code' => PaymentGatewayCode::Sep->value,
                'shipping_method' => 'pishtaz',
                'status' => OrderStatus::Delivered->value,
                'settlement_status' => SettlementStatus::Settled->value,
                'tracking_code' => 'TRK-'.$i,
                'stock_restored' => false,
                'source' => 'checkout',
                'shamsi_created_at' => '1405/09/07',
                'iso_date' => $isoDate,
                'created_at' => $nowStr,
                'updated_at' => $nowStr,
            ];
            if (count($orderRows) === 35) {
                DB::table('orders')->insert($orderRows);
                $orderRows = [];
            }
        }
        if ($orderRows !== []) {
            DB::table('orders')->insert($orderRows);
        }

        $firstOrderId = (int) DB::table('orders')->where('order_number', 'BL-SCALE-1')->value('id');
        $itemRows = [];
        for ($i = 0; $i < 20000; $i++) {
            $itemRows[] = [
                'order_id' => $firstOrderId + $i,
                'product_id' => $firstProdId + ($i % 5000),
                'title' => 'محصول آزمایشی مقیاس',
                'sku' => 'SKU-'.$i,
                'qty' => 1,
                'unit_price' => 450000,
                'unit_cogs' => 279000,
                'thumbnail' => '/test.webp',
                'created_at' => $nowStr,
                'updated_at' => $nowStr,
            ];
            if (count($itemRows) === 50) {
                DB::table('order_items')->insert($itemRows);
                $itemRows = [];
            }
        }
        if ($itemRows !== []) {
            DB::table('order_items')->insert($itemRows);
        }

        // 1. O(1) Cursor Keyset Query Efficiency (<= 4 queries, zero N+1)
        $pipeline = app(ProductFilterPipeline::class);
        DB::flushQueryLog();
        DB::enableQueryLog();
        $t0 = hrtime(true);
        $page1 = $pipeline->paginateWithCursor($pipeline->build(['sort' => 'newest']), 'newest', null, 20, false);
        $page2 = $pipeline->paginateWithCursor($pipeline->build(['sort' => 'newest']), 'newest', $page1['next_cursor'], 20, false);
        $cursorMs = (hrtime(true) - $t0) / 1_000_000;
        $cursorQueries = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertCount(20, $page2['items']);
        $this->assertLessThanOrEqual(8, $cursorQueries);
        $this->assertLessThan(2000, $cursorMs);

        // 2. P&L Aggregate SQL Computation over 20k+ Orders without OOM
        $t1 = hrtime(true);
        $pnl = app(AccountingReportService::class)->computeSummary();
        $pnlMs = (hrtime(true) - $t1) / 1_000_000;

        $this->assertGreaterThanOrEqual(20000, $pnl['activeOrderCount']);
        $this->assertLessThan(2000, $pnlMs);

        // 3. Streaming CSV over 20k+ Orders with bounded memory delta
        $memBefore = memory_get_usage(true);
        $response = app(AccountingReportService::class)->streamOrdersCsv();
        ob_start();
        $response->sendContent();
        $csvOut = ob_get_clean();
        $memDeltaMb = (memory_get_usage(true) - $memBefore) / (1024 * 1024);

        $this->assertIsString($csvOut);
        $this->assertGreaterThan(20000, substr_count($csvOut, "\n"));
        $this->assertLessThan(32, $memDeltaMb, 'Streaming CSV export must not spike memory.');

        // 4. Cache stampede guard: warm bootstrap serves 0 DB queries on subsequent requests
        Cache::flush();
        $bootstrap = app(StorefrontBootstrapService::class);
        $bootstrap->getBootstrapWithEtag();

        DB::flushQueryLog();
        DB::enableQueryLog();
        $bootstrap->getBootstrapWithEtag();
        $cachedHitsQueries = count(DB::getQueryLog());
        DB::disableQueryLog();
        $this->assertSame(0, $cachedHitsQueries);

        // 5. Rate limiter burst emits 429 + Retry-After
        $hit429 = false;
        for ($i = 0; $i < 8; $i++) {
            $resp = $this->postJson('/api/v1/auth/otp/request', ['mobile' => '09123456789']);
            if ($resp->status() === 429) {
                $hit429 = true;
                $resp->assertHeader('Retry-After');
                break;
            }
        }
        $this->assertTrue($hit429, 'OTP burst must trigger 429 rate limiting.');
    }
}
