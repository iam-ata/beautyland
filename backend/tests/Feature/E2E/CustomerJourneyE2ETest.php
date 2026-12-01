<?php

declare(strict_types=1);

namespace Tests\Feature\E2E;

use App\Enums\ReviewStatus;
use App\Models\BlogPost;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\RedirectRule;
use App\Models\Review;
use App\Models\WebhookEndpoint;
use App\Services\Sms\LogSmsDriver;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

final class CustomerJourneyE2ETest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        LogSmsDriver::resetTestingTrap();
    }

    public function test_full_customer_discovery_otp_cart_merge_checkout_and_payment_verification(): void
    {
        // 1. Bootstrap & ETag 304
        $bootstrapRes = $this->getJson('/api/v1/storefront/bootstrap');
        $bootstrapRes->assertOk()->assertJsonStructure([
            'data' => ['categories', 'brands', 'products', 'featuredProducts', 'flashDeals', 'posts', 'pages', 'cms', 'gateways', 'shippingCarriers', 'rules'],
        ]);
        $etag = (string) $bootstrapRes->headers->get('ETag');
        $this->assertNotEmpty($etag);

        $this->withHeader('If-None-Match', $etag)
            ->getJson('/api/v1/storefront/bootstrap')
            ->assertStatus(304);

        // 2. Faceted filter + Cursor pagination
        $catalogRes = $this->getJson('/api/v1/products?category=makeup&pagination=cursor&limit=1');
        $catalogRes->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('meta.has_more', true);
        $nextCursor = (string) $catalogRes->json('meta.next_cursor');
        $this->assertNotEmpty($nextCursor);

        $page2 = $this->getJson('/api/v1/products?category=makeup&pagination=cursor&limit=1&cursor='.urlencode($nextCursor));
        $page2->assertOk()->assertJsonCount(1, 'data');
        $this->assertNotSame($catalogRes->json('data.0.id'), $page2->json('data.0.id'));

        // 3. Quiz recommendation
        $this->postJson('/api/v1/quiz/recommend', [
            'skin_type' => 'مختلط',
            'concerns' => ['آبرسان'],
            'budget' => 'balanced',
        ])->assertOk()->assertJsonStructure(['data' => ['morning_steps', 'evening_steps', 'recommended_products']]);

        // 4. Guest cart & wishlist before OTP login
        $product = Product::query()->where('slug', 'velvet-matte-lip-stain')->firstOrFail();
        $shade = ProductShade::query()->where('product_id', $product->id)->firstOrFail();
        $initialShadeStock = $shade->stock;
        $guestToken = 'guest-session-test-token-123456';

        $this->withHeader('X-Guest-Token', $guestToken)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $product->id,
                'shade_id' => $shade->id,
                'qty' => 2,
            ])->assertCreated()->assertJsonPath('data.item_count', 2);

        $this->withHeader('X-Guest-Token', $guestToken)
            ->postJson('/api/v1/wishlist/'.$product->id)
            ->assertCreated();

        // 5. OTP request & verify -> guest cart & wishlist merge into customer
        $this->postJson('/api/v1/auth/otp/request', ['mobile' => '۰۹۱۲۹۸۷۶۵۴۳'])
            ->assertOk()
            ->assertJsonMissing(['code'])
            ->assertJsonMissing(['otp']);

        $otpCode = LogSmsDriver::testingLastOtp('09129876543');
        $this->assertNotNull($otpCode);

        $verifyRes = $this->withHeader('X-Guest-Token', $guestToken)
            ->postJson('/api/v1/auth/otp/verify', [
                'mobile' => '09129876543',
                'code' => $otpCode,
            ]);
        $verifyRes->assertOk()->assertJsonPath('data.user.mobile', '09129876543');
        $customerToken = (string) $verifyRes->json('data.token');

        $this->withToken($customerToken)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.item_count', 2);

        $this->withToken($customerToken)
            ->getJson('/api/v1/wishlist')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        // 6. Checkout with idempotency key & BEAUTY10 coupon
        $idempotencyKey = 'chk-e2e-'.uniqid('', true);
        $checkoutRes = $this->withToken($customerToken)
            ->withHeader('Idempotency-Key', $idempotencyKey)
            ->postJson('/api/v1/checkout', [
                'customer_name' => 'پریسا راد',
                'mobile' => '09129876543',
                'province' => 'تهران',
                'city' => 'تهران',
                'address' => 'تهران، جردن، خیابان عاطفی شرقی، پلاک ۹',
                'postal_code' => '۱۹۱۷۷۱۲۳۴۵',
                'shipping_method' => 'pishtaz',
                'gateway_code' => 'sep',
                'coupon_code' => 'BEAUTY10',
                'items' => [
                    ['product_id' => $product->id, 'shade_id' => $shade->id, 'qty' => 2],
                ],
            ]);

        $checkoutRes->assertCreated()
            ->assertJsonPath('data.order.coupon_code', 'BEAUTY10')
            ->assertJsonPath('data.order.status', 'pending')
            ->assertJsonPath('data.payment.requires_redirect', true);

        $orderNumber = (string) $checkoutRes->json('data.order.order_number');
        $authority = (string) $checkoutRes->json('data.payment.authority');
        $expectedSubtotal = $product->sale_price * 2;
        $expectedDiscount = (int) round(($expectedSubtotal * 10) / 100);
        $expectedShipping = $expectedSubtotal >= 2500000 ? 0 : 85000;
        $expectedTotal = $expectedSubtotal - $expectedDiscount + $expectedShipping;

        $this->assertSame($expectedTotal, (int) $checkoutRes->json('data.order.total'));

        // Verify shade stock reserved & deducted
        $shade->refresh();
        $this->assertSame($initialShadeStock - 2, $shade->stock);
        $this->assertSame(2, $shade->reserved_stock);

        // 7. Payment callback verify -> Processing + Settled
        $verifyPay = $this->getJson('/api/v1/payments/callback/sep?authority='.urlencode($authority).'&status=OK');
        $verifyPay->assertOk()
            ->assertJsonPath('data.verified', true)
            ->assertJsonPath('data.order.status', 'processing')
            ->assertJsonPath('data.order.settlement_status', 'settled')
            ->assertJsonMissingPath('data.order.mobile')
            ->assertJsonMissingPath('data.order.address')
            ->assertJsonMissingPath('data.order.email');

        $shade->refresh();
        $this->assertSame(0, $shade->reserved_stock);

        // 8. Customer portal order view + Privacy-safe public order tracking
        $this->withToken($customerToken)
            ->getJson('/api/v1/me/orders')
            ->assertOk()
            ->assertJsonPath('data.0.order_number', $orderNumber);

        $this->postJson('/api/v1/orders/track', [
            'order_number' => $orderNumber,
            'mobile' => '۰۹۱۲۹۸۷۶۵۴۳',
        ])->assertOk()
            ->assertJsonPath('data.order_number', $orderNumber)
            ->assertJsonPath('data.status', 'processing')
            ->assertJsonMissingPath('data.address')
            ->assertJsonMissingPath('data.postal_code')
            ->assertJsonMissingPath('data.mobile');

        $this->postJson('/api/v1/orders/track', [
            'order_number' => $orderNumber,
            'mobile' => '09120001122',
        ])->assertNotFound();

        // 9. Public review stays pending & hidden until moderated
        $this->postJson('/api/v1/products/'.$product->id.'/reviews', [
            'author' => 'پریسا',
            'rating' => 5,
            'comment' => 'خیلی خوش‌رنگ و مخملی است',
        ])->assertCreated();

        $pendingReview = Review::query()->where('author', 'پریسا')->firstOrFail();
        $this->assertSame(ReviewStatus::Pending, $pendingReview->status);

        // 10. SEO sitemap, robots, and 301 redirect + 404 logger
        $this->get('/sitemap.xml')->assertOk()->assertSee('/product/velvet-matte-lip-stain');
        $this->get('/robots.txt')->assertOk()->assertSee('Sitemap:');

        RedirectRule::query()->create([
            'from_path' => '/old-serum-link',
            'to_path' => '/product/hyaluronic-glow-serum',
            'status_code' => 301,
            'active' => true,
        ]);
        $this->get('/old-serum-link')->assertStatus(301)->assertRedirect('/product/hyaluronic-glow-serum');
        $this->get('/missing-cosmetic-page')->assertStatus(404);
        $this->assertDatabaseHas('not_found_logs', ['path' => '/missing-cosmetic-page', 'hits' => 1]);
    }

    public function test_failed_payment_callback_and_custom_form_webhooks_work_end_to_end(): void
    {
        Http::fake(['https://hooks.example.com/*' => Http::response(['received' => true], 200)]);

        $endpoint = new WebhookEndpoint([
            'name' => 'CRM Webhook',
            'url' => 'https://hooks.example.com/beautyland',
            'active' => true,
            'events' => ['form.submitted', 'order.created'],
            'format' => 'standard_json',
            'included_sections' => ['order'],
            'retry_count' => 1,
        ]);
        $endpoint->secret_token_encrypted = 'whsec_supersecret_123';
        $endpoint->save();

        $this->postJson('/api/v1/forms/skin-consultation/submit', [
            'data' => ['full_name' => 'مینا', 'mobile' => '09123334455', 'skin_concern' => 'خشکی پوست'],
        ])->assertCreated();

        Http::assertSentCount(1);
        $this->assertDatabaseHas('webhook_delivery_logs', ['event' => 'form.submitted', 'status' => 'success']);

        // Failed payment restores stock and coupon usage cleanly
        $product = Product::query()->where('slug', 'velvet-matte-lip-stain')->firstOrFail();
        $shade = ProductShade::query()->where('product_id', $product->id)->firstOrFail();
        $beforeStock = $shade->stock;

        $chk = $this->postJson('/api/v1/checkout', [
            'customer_name' => 'آوا',
            'mobile' => '09125556677',
            'province' => 'تهران',
            'city' => 'تهران',
            'address' => 'تهران، سعادت آباد',
            'postal_code' => '1998811223',
            'shipping_method' => 'pishtaz',
            'gateway_code' => 'sep',
            'coupon_code' => 'BEAUTY10',
            'items' => [['product_id' => $product->id, 'shade_id' => $shade->id, 'qty' => 2]],
        ])->assertCreated();

        $authority = (string) $chk->json('data.payment.authority');
        $this->getJson('/api/v1/payments/callback/sep?authority='.urlencode($authority).'&status=NOK')
            ->assertOk()
            ->assertJsonPath('data.verified', false)
            ->assertJsonPath('data.order.status', 'cancelled')
            ->assertJsonPath('data.order.stock_restored', true);

        $this->assertSame($beforeStock, $shade->refresh()->stock);
        $this->assertSame(0, $shade->reserved_stock);

        $post = BlogPost::query()->firstOrFail();
        $this->getJson('/api/v1/blog/'.$post->slug)->assertOk();
    }
}
