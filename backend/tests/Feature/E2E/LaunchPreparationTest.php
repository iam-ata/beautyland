<?php

declare(strict_types=1);

namespace Tests\Feature\E2E;

use App\Enums\PublishStatus;
use App\Enums\UserRole;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class LaunchPreparationTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_seed_is_additive_and_keeps_demo_products_out_of_public_catalog(): void
    {
        $this->seed(DatabaseSeeder::class);
        $existing = Product::query()->where('slug', 'hyaluronic-glow-serum')->firstOrFail();
        $existing->update(['sale_price' => 999123]);

        $this->seed(DemoCatalogSeeder::class);
        $this->seed(DemoCatalogSeeder::class);

        $this->assertSame(12, Product::query()->where('slug', 'like', 'demo-%')->count());
        $this->assertSame(999123, $existing->refresh()->sale_price);
        $foundation = Product::query()->where('slug', 'demo-cream-foundation')->firstOrFail();
        $this->assertSame(PublishStatus::Draft, $foundation->publish_status);
        $this->assertSame(2, $foundation->shades()->count());
        $this->getJson('/api/v1/products?category=face-makeup')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/v1/products/demo-cream-foundation')->assertNotFound();
    }

    public function test_site_identity_survives_reload_and_editor_overview_has_no_accounting_totals(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('role', UserRole::SuperAdmin)->firstOrFail();
        $editor = User::query()->where('role', UserRole::ContentEditor)->firstOrFail();

        $this->actingAs($admin, 'sanctum')->putJson('/api/v1/admin/cms/siteIdentity', ['payload' => [
            'siteName' => 'نمونه آزمایشی',
            'logoUrl' => '/dow-assets/logo.png',
            'siteSettings' => ['siteTagline' => 'پیش‌نمایش', 'enableGuestTracking' => false],
        ]])->assertOk()->assertJsonPath('data.payload.siteName', 'نمونه آزمایشی');

        $this->getJson('/api/v1/storefront/bootstrap')->assertOk()
            ->assertJsonPath('data.cms.siteIdentity.siteSettings.siteTagline', 'پیش‌نمایش');
        $this->actingAs($editor, 'sanctum')->getJson('/api/v1/admin/overview')->assertOk()
            ->assertJsonPath('data.accounting', null)
            ->assertJsonPath('data.counts.pending_orders', null);
    }
}
