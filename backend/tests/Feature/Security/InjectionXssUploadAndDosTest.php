<?php

declare(strict_types=1);

namespace Tests\Feature\Security;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Order;
use App\Models\RedirectRule;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

final class InjectionXssUploadAndDosTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_sql_injection_and_oversized_per_page_dos_are_safely_handled(): void
    {
        $this->getJson('/api/v1/products?q='.urlencode("' OR 1=1 --; DROP TABLE products;").'&per_page=999999')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100);

        $this->getJson('/api/v1/products?sort='.urlencode('sale_price; DROP TABLE users--'))
            ->assertOk();

        $this->assertDatabaseHas('products', ['slug' => 'velvet-matte-lip-stain']);
    }

    public function test_stored_xss_and_open_redirect_and_webhook_ssrf_and_csv_injection_are_blocked(): void
    {
        $admin = User::query()->where('role', UserRole::SuperAdmin)->firstOrFail();
        $category = Category::query()->firstOrFail();

        // 1. Stored XSS stripped cleanly in BlogPost & Product
        $postRes = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/posts', [
            'slug' => 'xss-test-post',
            'title' => 'مقاله تست امنیت',
            'excerpt' => '<script>alert(1)</script>خلاصه سالم',
            'body_html' => '<p>متن <svg onload="alert(1)"></svg><img src="x" onerror="alert(1)"><script>steal()</script><a href="javascript:alert(1)">بد</a></p>',
            'category' => 'مراقبت پوست',
            'author' => 'تحریریه',
        ])->assertCreated();

        $body = (string) $postRes->json('data.body_html');
        $this->assertStringNotContainsString('<script', $body);
        $this->assertStringNotContainsString('onerror', $body);
        $this->assertStringNotContainsString('javascript:', $body);
        $this->assertStringNotContainsString('<svg', $body);

        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/products', [
            'slug' => 'xss-product-check',
            'title' => 'محصول ایمن',
            'brand_name' => 'سینره',
            'category_id' => $category->id,
            'category_slug' => $category->slug,
            'stock_count' => 10,
            'original_price' => 500000,
            'sale_price' => 500000,
            'thumbnail' => 'javascript:alert(1)',
        ])->assertCreated()->assertJsonPath('data.thumbnail', '/dow-assets/product-1.webp');

        // 2. Polyglot PHP-in-JPEG upload rejected 422
        Storage::fake('public');
        $polyglotBytes = "\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x00<?php system(\$_GET['cmd']); ?>";
        $badFile = UploadedFile::fake()->createWithContent('shell.jpg', $polyglotBytes);

        $this->actingAs($admin, 'sanctum')->post('/api/v1/admin/media/upload', [
            'file' => $badFile,
            'folder' => 'uploads',
        ])->assertStatus(422);

        // 3. Webhook SSRF blocked against localhost & cloud metadata IP
        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/webhooks', [
            'name' => 'Metadata SSRF',
            'url' => 'http://169.254.169.254/latest/meta-data/',
            'events' => ['order.created'],
        ])->assertStatus(422);

        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/webhooks', [
            'name' => 'Loopback SSRF',
            'url' => 'http://127.0.0.1:8080/internal',
            'events' => ['order.created'],
        ])->assertStatus(422);

        // 4. Open redirect safely ignored
        RedirectRule::query()->create([
            'from_path' => '/unsafe-redir',
            'to_path' => 'https://evil-phishing.example.com/login',
            'status_code' => 301,
            'active' => true,
        ]);
        $this->get('/unsafe-redir')->assertStatus(404);

        // 5. CSV Formula Injection (CWE-1236) escaped with leading quote
        $order = Order::query()->firstOrFail();
        $order->customer_name = '=cmd|"/C calc"!A0';
        $order->save();

        $csv = $this->actingAs($admin, 'sanctum')->get('/api/v1/admin/orders/export');
        $content = $csv->streamedContent();
        $this->assertStringContainsString("'=cmd|", $content);
    }
}
