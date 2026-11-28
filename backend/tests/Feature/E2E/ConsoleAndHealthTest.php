<?php

declare(strict_types=1);

namespace Tests\Feature\E2E;

use App\Enums\OrderStatus;
use App\Enums\UserRole;
use App\Models\CmsSetting;
use App\Models\DailyFinancialSummary;
use App\Models\IdempotencyKey;
use App\Models\Order;
use App\Models\OtpCode;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\User;
use App\Services\Accounting\AccountingReportService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class ConsoleAndHealthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_health_and_maintenance_mode_and_scheduled_artisan_commands(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('checks.database', true)
            ->assertJsonPath('checks.cache', true);

        // 1. Maintenance mode blocks public storefront with 503 + Retry-After, allows health & admin
        CmsSetting::query()->updateOrCreate(['key' => 'maintenanceMode'], ['payload' => ['value' => true]]);
        $this->getJson('/api/v1/products')->assertStatus(503)->assertHeader('Retry-After');
        $this->getJson('/api/v1/health')->assertOk();

        $admin = User::query()->where('role', UserRole::SuperAdmin)->firstOrFail();
        $this->actingAs($admin, 'sanctum')->getJson('/api/v1/products')->assertOk();

        CmsSetting::query()->updateOrCreate(['key' => 'maintenanceMode'], ['payload' => ['value' => false]]);

        // 2. Reservation expiration command restores stock and cancels expired pending orders
        $product = Product::query()->where('slug', 'velvet-matte-lip-stain')->firstOrFail();
        $shade = ProductShade::query()->where('product_id', $product->id)->firstOrFail();
        $initialStock = $shade->stock;

        $res = $this->postJson('/api/v1/checkout', [
            'customer_name' => 'مشتری منقضی',
            'mobile' => '09123456789',
            'province' => 'تهران',
            'city' => 'تهران',
            'address' => 'تهران، جردن',
            'postal_code' => '1917712345',
            'shipping_method' => 'pishtaz',
            'gateway_code' => 'sep',
            'items' => [['product_id' => $product->id, 'shade_id' => $shade->id, 'qty' => 2]],
        ])->assertCreated();

        $orderNum = (string) $res->json('data.order.order_number');
        $order = Order::query()->where('order_number', $orderNum)->firstOrFail();
        $order->reservation_expires_at = now()->subMinutes(5);
        $order->save();

        $this->artisan('beautyland:release-expired-reservations')->assertExitCode(0);
        $order->refresh();
        $shade->refresh();
        $this->assertSame(OrderStatus::Cancelled, $order->status);
        $this->assertTrue($order->stock_restored);
        $this->assertSame($initialStock, $shade->stock);
        $this->assertSame(0, $shade->reserved_stock);

        // 3. Stale payment reconciliation & token pruning & daily accounting rollup commands
        IdempotencyKey::query()->create([
            'actor_key' => 'u:1',
            'endpoint' => 'POST:/api/v1/checkout',
            'idempotency_key' => 'old-key',
            'request_hash' => hash('sha256', 'x'),
            'expires_at' => now()->subHour(),
        ]);
        $expiredOtp = OtpCode::query()->create([
            'mobile' => '09120001122',
            'code_hash' => hash('sha256', '123456'),
            'expires_at' => now()->subDays(2),
        ]);
        OtpCode::query()->where('id', $expiredOtp->id)->update(['created_at' => now()->subDays(2)]);

        $this->artisan('beautyland:reconcile-stale-payments')->assertExitCode(0);
        $this->artisan('beautyland:prune-expired-tokens')->assertExitCode(0);
        $this->assertDatabaseMissing('idempotency_keys', ['idempotency_key' => 'old-key']);
        $this->assertDatabaseMissing('otp_codes', ['id' => $expiredOtp->id]);

        $this->artisan('beautyland:rebuild-daily-accounting')->assertExitCode(0);
        $pnl = app(AccountingReportService::class)->computeSummary();
        $this->assertSame($pnl['totalRecognizedSales'], (int) DailyFinancialSummary::query()->sum('total_recognized_sales'));
    }
}
