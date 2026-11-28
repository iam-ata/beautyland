<?php

declare(strict_types=1);

namespace Tests\Feature\E2E;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Order;
use App\Models\Review;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class RbacMatrixE2ETest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_strict_six_role_rbac_permission_matrix_and_customer_isolation(): void
    {
        $order = Order::query()->firstOrFail();
        $category = Category::query()->firstOrFail();
        $review = Review::query()->firstOrFail();

        $customer = User::query()->where('role', UserRole::Customer)->firstOrFail();
        $manager = User::query()->where('role', UserRole::StoreManager)->firstOrFail();
        $fulfillment = User::query()->where('role', UserRole::FulfillmentOperator)->firstOrFail();
        $accountant = User::query()->where('role', UserRole::Accountant)->firstOrFail();
        $editor = User::query()->where('role', UserRole::ContentEditor)->firstOrFail();
        $support = User::query()->where('role', UserRole::SupportAgent)->firstOrFail();
        $superAdmin = User::query()->where('role', UserRole::SuperAdmin)->firstOrFail();

        // Customer blocked from ALL admin endpoints
        $this->actingAs($customer, 'sanctum')->getJson('/api/v1/admin/overview')->assertStatus(403);
        $this->actingAs($customer, 'sanctum')->getJson('/api/v1/admin/orders')->assertStatus(403);
        $this->actingAs($customer, 'sanctum')->getJson('/api/v1/admin/api-keys')->assertStatus(403);

        // Store Manager: products & coupons OK, orders settlement/ledger/users/api-keys FORBIDDEN
        $this->actingAs($manager, 'sanctum')->getJson('/api/v1/admin/products')->assertOk();
        $this->actingAs($manager, 'sanctum')->getJson('/api/v1/admin/coupons')->assertOk();
        $this->actingAs($manager, 'sanctum')->getJson('/api/v1/admin/ledger')->assertStatus(403);
        $this->actingAs($manager, 'sanctum')->getJson('/api/v1/admin/api-keys')->assertStatus(403);
        $this->actingAs($manager, 'sanctum')->getJson('/api/v1/admin/users')->assertStatus(403);

        // Fulfillment Operator: view orders & update tracking_code OK, settlement_status/ledger/products FORBIDDEN
        $this->actingAs($fulfillment, 'sanctum')->getJson('/api/v1/admin/orders')->assertOk();
        $this->actingAs($fulfillment, 'sanctum')->patchJson('/api/v1/admin/orders/'.$order->id, [
            'tracking_code' => 'POST-1234',
        ])->assertOk();
        $this->actingAs($fulfillment, 'sanctum')->patchJson('/api/v1/admin/orders/'.$order->id, [
            'settlement_status' => 'settled',
        ])->assertStatus(403);
        $this->actingAs($fulfillment, 'sanctum')->getJson('/api/v1/admin/accounting/summary')->assertStatus(403);
        $this->actingAs($fulfillment, 'sanctum')->postJson('/api/v1/admin/products', ['slug' => 'nope'])->assertStatus(403);

        // Accountant: accounting/ledger/settlement/customers.export OK, tracking_code/products/seo FORBIDDEN
        $this->actingAs($accountant, 'sanctum')->getJson('/api/v1/admin/accounting/summary')->assertOk();
        $this->actingAs($accountant, 'sanctum')->getJson('/api/v1/admin/ledger')->assertOk();
        $this->actingAs($accountant, 'sanctum')->patchJson('/api/v1/admin/orders/'.$order->id, [
            'settlement_status' => 'settled',
        ])->assertOk();
        $this->actingAs($accountant, 'sanctum')->patchJson('/api/v1/admin/orders/'.$order->id, [
            'tracking_code' => 'ACCOUNTANT-NO',
        ])->assertStatus(403);
        $this->actingAs($accountant, 'sanctum')->get('/api/v1/admin/customers/export')->assertOk();
        $this->actingAs($accountant, 'sanctum')->getJson('/api/v1/admin/seo/audit')->assertStatus(403);

        // Content Editor: posts/pages/seo/cms OK, orders/ledger/products/users FORBIDDEN
        $this->actingAs($editor, 'sanctum')->getJson('/api/v1/admin/posts')->assertOk();
        $this->actingAs($editor, 'sanctum')->getJson('/api/v1/admin/seo/audit')->assertOk();
        $this->actingAs($editor, 'sanctum')->getJson('/api/v1/admin/orders')->assertStatus(403);
        $this->actingAs($editor, 'sanctum')->postJson('/api/v1/admin/categories', ['slug' => 'blocked'])->assertStatus(403);

        // Support Agent: reviews/inbox/crm-note OK, ledger/orders/products/users FORBIDDEN
        $this->actingAs($support, 'sanctum')->patchJson('/api/v1/admin/reviews/'.$review->id, ['status' => 'approved'])->assertOk();
        $this->actingAs($support, 'sanctum')->getJson('/api/v1/admin/inbox')->assertOk();
        $this->actingAs($support, 'sanctum')->putJson('/api/v1/admin/customers/09123456789/crm-note', ['note' => 'پیگیری شد'])->assertOk();
        $this->actingAs($support, 'sanctum')->getJson('/api/v1/admin/accounting/summary')->assertStatus(403);
        $this->actingAs($support, 'sanctum')->deleteJson('/api/v1/admin/categories/'.$category->id)->assertStatus(403);

        // Super Admin: full unrestricted governance
        $this->actingAs($superAdmin, 'sanctum')->getJson('/api/v1/admin/users')->assertOk();
        $this->actingAs($superAdmin, 'sanctum')->getJson('/api/v1/admin/audit-logs')->assertOk();
        $this->actingAs($superAdmin, 'sanctum')->getJson('/api/v1/admin/api-keys')->assertOk();
    }
}
