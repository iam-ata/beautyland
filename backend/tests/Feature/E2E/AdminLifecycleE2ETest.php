<?php

declare(strict_types=1);

namespace Tests\Feature\E2E;

use App\Exceptions\ImmutableModelException;
use App\Models\AuditLog;
use App\Models\Category;
use App\Models\Order;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

final class AdminLifecycleE2ETest extends TestCase
{
    use RefreshDatabase;

    private string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);

        $login = $this->postJson('/api/v1/auth/admin/login', [
            'identity' => 'admin',
            'password' => 'TestingAdmin#2026Strong',
        ])->assertOk();

        $this->adminToken = (string) $login->json('data.token');
    }

    public function test_full_admin_cms_catalog_accounting_media_backup_and_audit_lifecycle(): void
    {
        Storage::fake('public');

        // 1. Overview & Accounting CSV export with BOM & safe headers
        $this->withToken($this->adminToken)
            ->getJson('/api/v1/admin/overview')
            ->assertOk()
            ->assertJsonStructure(['data' => ['accounting', 'counts']]);

        $csvRes = $this->withToken($this->adminToken)->get('/api/v1/admin/orders/export');
        $csvRes->assertOk()->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

        // 2. Product create -> bulk update -> Category count updated
        $category = Category::query()->where('slug', 'skincare')->firstOrFail();
        $beforeCatCount = $category->product_count;

        $created = $this->withToken($this->adminToken)->postJson('/api/v1/admin/products', [
            'slug' => 'vitamin-c-concentrate-20',
            'title' => 'سرم ویتامین سی ۲۰ درصد',
            'title_en' => 'Vitamin C 20% Concentrate',
            'brand_name' => 'سینره',
            'category_id' => $category->id,
            'category_slug' => $category->slug,
            'stock_count' => 20,
            'original_price' => 900000,
            'sale_price' => 900000,
            'description' => '<p>سرم قوی روشن‌کننده <script>alert(1)</script></p>',
            'publish_status' => 'published',
        ])->assertCreated();

        $newProductId = (int) $created->json('data.id');
        $this->assertStringNotContainsString('<script', (string) $created->json('data.description'));
        $this->assertSame($beforeCatCount + 1, $category->refresh()->product_count);

        $this->withToken($this->adminToken)->postJson('/api/v1/admin/products/bulk', [
            'product_ids' => [$newProductId],
            'discount_percent' => 20,
            'is_featured' => true,
        ])->assertOk()->assertJsonPath('data.updated_count', 1);

        $this->assertDatabaseHas('products', ['id' => $newProductId, 'sale_price' => 720000, 'is_featured' => 1]);

        // 3. Media upload converts to EXIF-stripped WebP + generates thumb/card/detail variants
        $fakeImg = UploadedFile::fake()->image('hero-serum.jpg', 1200, 800);
        $mediaRes = $this->withToken($this->adminToken)->post('/api/v1/admin/media/upload', [
            'file' => $fakeImg,
            'folder' => 'products',
            'title' => 'تصویر محصول جدید',
            'alt_text' => 'سرم ویتامین سی',
        ]);
        $mediaRes->assertCreated()
            ->assertJsonPath('data.mime_type', 'image/webp')
            ->assertJsonStructure(['data' => ['variants' => ['thumb', 'card', 'detail']]]);

        // 4. Ledger entry + Order tracking update + SEO Audit + Backup Export/Import
        $this->withToken($this->adminToken)->postJson('/api/v1/admin/ledger', [
            'type' => 'income',
            'category' => 'همکاری',
            'title' => 'درآمد کارگاه آموزشی',
            'amount' => 1500000,
            'method' => 'حواله',
        ])->assertCreated();

        $order = Order::query()->firstOrFail();
        $this->withToken($this->adminToken)->patchJson('/api/v1/admin/orders/'.$order->id, [
            'tracking_code' => 'TRK-889900',
        ])->assertOk()->assertJsonPath('data.tracking_code', 'TRK-889900');

        $this->withToken($this->adminToken)->getJson('/api/v1/admin/seo/audit')
            ->assertOk()->assertJsonStructure(['data' => ['score', 'products_missing_seo', 'media_missing_alt_count']]);

        $backup = $this->withToken($this->adminToken)->getJson('/api/v1/admin/backup/export')->assertOk();
        $this->withToken($this->adminToken)->postJson('/api/v1/admin/backup/import', [
            'snapshot' => $backup->json('data'),
        ])->assertOk();

        // 5. AuditLog immutability guarantee
        $log = AuditLog::query()->firstOrFail();
        $this->assertNotNull($log);

        $updateThrew = false;
        try {
            $log->update(['summary' => 'tampered']);
        } catch (ImmutableModelException) {
            $updateThrew = true;
        }
        $this->assertTrue($updateThrew, 'AuditLog must refuse updates');

        $deleteThrew = false;
        try {
            $log->delete();
        } catch (ImmutableModelException) {
            $deleteThrew = true;
        }
        $this->assertTrue($deleteThrew, 'AuditLog must refuse deletes');
    }
}
