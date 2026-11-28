<?php

declare(strict_types=1);

namespace Tests\Feature\Security;

use App\Enums\OrderStatus;
use App\Enums\PaymentGatewayCode;
use App\Enums\ReviewStatus;
use App\Enums\SettlementStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use App\Models\UserAddress;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class IdorAndPrivilegeEscalationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_bola_idor_customer_cannot_read_cancel_or_mutate_another_customers_orders_or_addresses(): void
    {
        $victim = User::query()->where('mobile', '09123456789')->firstOrFail();
        $attacker = User::query()->where('mobile', '09121112233')->firstOrFail();

        $victimOrder = new Order([
            'customer_name' => $victim->name,
            'mobile' => $victim->mobile ?? '09123456789',
            'province' => 'تهران',
            'city' => 'تهران',
            'address' => 'زعفرانیه',
            'postal_code' => '1988812345',
        ]);
        $victimOrder->gateway_code = PaymentGatewayCode::Sep;
        $victimOrder->shipping_method = 'pishtaz';
        $victimOrder->shamsi_created_at = '1405/09/07';
        $victimOrder->order_number = 'BL-VICTIM-9001';
        $victimOrder->user_id = $victim->id;
        $victimOrder->total = 1200000;
        $victimOrder->status = OrderStatus::Pending;
        $victimOrder->settlement_status = SettlementStatus::Pending;
        $victimOrder->iso_date = now()->startOfDay();
        $victimOrder->save();

        $victimAddress = UserAddress::query()->where('user_id', $victim->id)->firstOrFail();

        $this->actingAs($attacker, 'sanctum')->getJson('/api/v1/me/orders/'.$victimOrder->id)->assertStatus(403);
        $this->actingAs($attacker, 'sanctum')->postJson('/api/v1/me/orders/'.$victimOrder->id.'/cancel-return', [
            'type' => 'cancel',
            'reason' => 'تلاش برای لغو سفارش دیگری',
        ])->assertStatus(403);

        $this->actingAs($attacker, 'sanctum')->putJson('/api/v1/me/addresses/'.$victimAddress->id, [
            'label' => 'هک',
            'full_name' => 'مهاجم',
            'mobile' => '09121112233',
            'province' => 'تهران',
            'city' => 'تهران',
            'address' => 'تغییر آدرس غیرمجاز',
            'postal_code' => '1988854321',
        ])->assertStatus(403);

        $this->actingAs($attacker, 'sanctum')->deleteJson('/api/v1/me/addresses/'.$victimAddress->id)->assertStatus(403);
    }

    public function test_mass_assignment_privilege_escalation_and_review_self_approval_are_blocked(): void
    {
        $customer = User::query()->where('role', UserRole::Customer)->firstOrFail();

        $this->actingAs($customer, 'sanctum')->putJson('/api/v1/me/profile', [
            'name' => 'نام جدید مشتری',
            'role' => 'super_admin',
            'status' => 'active',
            'permission_overrides' => ['users.manage', 'accounting.read'],
        ])->assertOk();

        $customer->refresh();
        $this->assertSame(UserRole::Customer, $customer->role);
        $this->assertSame('نام جدید مشتری', $customer->name);
        $this->assertEmpty($customer->resolvedPermissions());

        $product = Product::query()->firstOrFail();
        $this->actingAs($customer, 'sanctum')->postJson('/api/v1/products/'.$product->id.'/reviews', [
            'author' => 'کاربر',
            'rating' => 5,
            'comment' => 'تلاش برای تایید خودکار دیدگاه',
            'status' => 'approved',
            'is_buyer_verified' => true,
        ])->assertCreated();

        $review = Review::query()->latest('id')->firstOrFail();
        $this->assertSame(ReviewStatus::Pending, $review->status);
    }

    public function test_cannot_demote_or_suspend_the_last_active_super_admin(): void
    {
        $superAdmin = User::query()->where('role', UserRole::SuperAdmin)->firstOrFail();

        $this->actingAs($superAdmin, 'sanctum')->putJson('/api/v1/admin/users/'.$superAdmin->id, [
            'name' => $superAdmin->name,
            'role' => UserRole::Customer->value,
            'status' => 'suspended',
        ])->assertStatus(422);
    }
}
