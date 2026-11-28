<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\Admin\AdminContentAndSeoController;
use App\Http\Controllers\Api\V1\Admin\AdminDashboardAndCatalogController;
use App\Http\Controllers\Api\V1\Admin\AdminGovernanceAndOpsController;
use App\Http\Controllers\Api\V1\Admin\AdminOrdersAndAccountingController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CartAndWishlistController;
use App\Http\Controllers\Api\V1\CheckoutAndPaymentController;
use App\Http\Controllers\Api\V1\CustomerPortalController;
use App\Http\Controllers\Api\V1\PublicPartnerApiController;
use App\Http\Controllers\Api\V1\StorefrontController;
use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', [HealthController::class, 'health']);

    // Authentication (Customer OTP + Staff Login)
    Route::prefix('auth')->group(function (): void {
        Route::post('/otp/request', [AuthController::class, 'requestOtp'])
            ->middleware(['spa.client', 'throttle:otp-request']);

        Route::post('/otp/verify', [AuthController::class, 'verifyOtp'])
            ->middleware(['spa.client', 'guest.session', 'throttle:otp-verify']);

        Route::post('/admin/login', [AuthController::class, 'adminLogin'])
            ->middleware(['spa.client', 'throttle:admin-login']);

        Route::middleware('auth:sanctum')->group(function (): void {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });
    });

    // Public Storefront Read & Interactive Endpoints
    Route::middleware(['maintenance'])->group(function (): void {
        Route::middleware('throttle:public-read')->group(function (): void {
            Route::get('/storefront/bootstrap', [StorefrontController::class, 'bootstrap']);
            Route::get('/categories', [StorefrontController::class, 'categories']);
            Route::get('/brands', [StorefrontController::class, 'brands']);
            Route::get('/products/{slug}', [StorefrontController::class, 'productShow']);
            Route::get('/products/{product}/reviews', [StorefrontController::class, 'productReviews']);
            Route::get('/blog', [StorefrontController::class, 'blogIndex']);
            Route::get('/blog/{slug}', [StorefrontController::class, 'blogShow']);
            Route::get('/pages/{slug}', [StorefrontController::class, 'pageShow']);
            Route::post('/quiz/recommend', [StorefrontController::class, 'recommendQuiz']);
        });

        Route::post('/orders/track', [StorefrontController::class, 'trackOrder'])
            ->middleware('throttle:otp-verify');

        Route::get('/products', [StorefrontController::class, 'products'])
            ->middleware('throttle:catalog-search');

        Route::middleware('throttle:public-forms')->group(function (): void {
            Route::post('/products/{product}/reviews', [StorefrontController::class, 'storeReview']);
            Route::post('/products/{product}/questions', [StorefrontController::class, 'storeQuestion']);
            Route::post('/stock-alerts', [StorefrontController::class, 'storeStockAlert']);
            Route::post('/contact', [StorefrontController::class, 'submitContact']);
            Route::post('/forms/{slug}/submit', [StorefrontController::class, 'submitCustomForm']);
        });

        // Guest/Customer Cart & Wishlist
        Route::middleware(['guest.session'])->group(function (): void {
            Route::get('/cart', [CartAndWishlistController::class, 'showCart']);
            Route::post('/cart/items', [CartAndWishlistController::class, 'addItem']);
            Route::patch('/cart/items/{item}', [CartAndWishlistController::class, 'updateItem']);
            Route::delete('/cart/items/{item}', [CartAndWishlistController::class, 'removeItem']);
            Route::post('/cart/coupon', [CartAndWishlistController::class, 'applyCoupon']);

            Route::get('/wishlist', [CartAndWishlistController::class, 'wishlist']);
            Route::post('/wishlist/{product}', [CartAndWishlistController::class, 'addToWishlist']);
            Route::delete('/wishlist/{product}', [CartAndWishlistController::class, 'removeFromWishlist']);

            Route::post('/checkout', [CheckoutAndPaymentController::class, 'store'])
                ->middleware('throttle:checkout');
        });
    });

    // Payment Gateway Verification Callbacks
    Route::match(['get', 'post'], '/payments/callback/{gateway}', [CheckoutAndPaymentController::class, 'callback']);

    // Customer Portal (Authenticated)
    Route::middleware(['auth:sanctum', 'throttle:public-read'])->prefix('me')->group(function (): void {
        Route::put('/profile', [CustomerPortalController::class, 'updateProfile']);
        Route::get('/orders', [CustomerPortalController::class, 'orders']);
        Route::get('/orders/{order}', [CustomerPortalController::class, 'showOrder']);
        Route::post('/orders/{order}/cancel-return', [CustomerPortalController::class, 'requestCancelReturn']);

        Route::get('/addresses', [CustomerPortalController::class, 'addresses']);
        Route::post('/addresses', [CustomerPortalController::class, 'storeAddress']);
        Route::put('/addresses/{address}', [CustomerPortalController::class, 'updateAddress']);
        Route::delete('/addresses/{address}', [CustomerPortalController::class, 'destroyAddress']);
    });

    // Public External Partner API (Scoped API Key + Optional CIDR + Optional HMAC)
    Route::prefix('partner')->group(function (): void {
        Route::get('/products', [PublicPartnerApiController::class, 'products'])
            ->middleware('api.key:catalog:read');
        Route::get('/orders', [PublicPartnerApiController::class, 'orders'])
            ->middleware('api.key:orders:read');
        Route::post('/orders/{order}/ack', [PublicPartnerApiController::class, 'acknowledgeOrder'])
            ->middleware('api.key:orders:write');
    });

    // Admin Control Panel (Sanctum + Strict RBAC Permission Middleware + Policy)
    Route::middleware(['auth:sanctum', 'throttle:admin-write'])->prefix('admin')->group(function (): void {
        Route::get('/overview', [AdminDashboardAndCatalogController::class, 'overview'])
            ->middleware('permission:overview');

        // Catalog, Categories, Brands, Coupons
        Route::get('/products', [AdminDashboardAndCatalogController::class, 'products'])
            ->middleware('permission:catalog.read');
        Route::post('/products/bulk', [AdminDashboardAndCatalogController::class, 'bulkProducts'])
            ->middleware('permission:catalog.bulk');
        Route::post('/products', [AdminDashboardAndCatalogController::class, 'storeProduct'])
            ->middleware('permission:catalog.write');
        Route::put('/products/{product}', [AdminDashboardAndCatalogController::class, 'updateProduct'])
            ->middleware('permission:catalog.write');
        Route::delete('/products/{product}', [AdminDashboardAndCatalogController::class, 'destroyProduct'])
            ->middleware('permission:catalog.write');

        Route::get('/categories', [AdminDashboardAndCatalogController::class, 'categories'])
            ->middleware('permission:catalog.read|categories.write');
        Route::post('/categories', [AdminDashboardAndCatalogController::class, 'storeCategory'])
            ->middleware('permission:categories.write');
        Route::put('/categories/{category}', [AdminDashboardAndCatalogController::class, 'updateCategory'])
            ->middleware('permission:categories.write');
        Route::delete('/categories/{category}', [AdminDashboardAndCatalogController::class, 'destroyCategory'])
            ->middleware('permission:categories.write');

        Route::get('/brands', [AdminDashboardAndCatalogController::class, 'brands'])
            ->middleware('permission:catalog.read|brands.write');
        Route::post('/brands', [AdminDashboardAndCatalogController::class, 'storeBrand'])
            ->middleware('permission:brands.write');
        Route::put('/brands/{brand}', [AdminDashboardAndCatalogController::class, 'updateBrand'])
            ->middleware('permission:brands.write');
        Route::delete('/brands/{brand}', [AdminDashboardAndCatalogController::class, 'destroyBrand'])
            ->middleware('permission:brands.write');

        Route::get('/coupons', [AdminDashboardAndCatalogController::class, 'coupons'])
            ->middleware('permission:coupons.manage');
        Route::post('/coupons', [AdminDashboardAndCatalogController::class, 'storeCoupon'])
            ->middleware('permission:coupons.manage');
        Route::put('/coupons/{coupon}', [AdminDashboardAndCatalogController::class, 'updateCoupon'])
            ->middleware('permission:coupons.manage');
        Route::delete('/coupons/{coupon}', [AdminDashboardAndCatalogController::class, 'destroyCoupon'])
            ->middleware('permission:coupons.manage');

        // Orders, Accounting, Ledger & Customers
        Route::get('/orders/export', [AdminOrdersAndAccountingController::class, 'exportOrdersCsv'])
            ->middleware('permission:orders.read|accounting.read');
        Route::get('/orders', [AdminOrdersAndAccountingController::class, 'orders'])
            ->middleware('permission:orders.read');
        Route::get('/orders/{order}', [AdminOrdersAndAccountingController::class, 'showOrder'])
            ->middleware('permission:orders.read');
        Route::patch('/orders/{order}', [AdminOrdersAndAccountingController::class, 'updateOrder'])
            ->middleware('permission:orders.tracking|orders.settlement');

        Route::get('/accounting/summary', [AdminOrdersAndAccountingController::class, 'accountingSummary'])
            ->middleware('permission:accounting.read');
        Route::get('/ledger', [AdminOrdersAndAccountingController::class, 'ledgerIndex'])
            ->middleware('permission:ledger.read');
        Route::post('/ledger', [AdminOrdersAndAccountingController::class, 'storeLedger'])
            ->middleware('permission:ledger.write');
        Route::delete('/ledger/{entry}', [AdminOrdersAndAccountingController::class, 'destroyLedger'])
            ->middleware('permission:ledger.write');

        Route::get('/customers/export', [AdminOrdersAndAccountingController::class, 'exportCustomersCsv'])
            ->middleware('permission:customers.export');
        Route::get('/customers', [AdminOrdersAndAccountingController::class, 'customers'])
            ->middleware('permission:customers.export|crm_notes.write|orders.read');
        Route::put('/customers/{mobile}/crm-note', [AdminOrdersAndAccountingController::class, 'upsertCrmNote'])
            ->middleware('permission:crm_notes.write');

        // Blog, Pages, CTA, Media, CMS, Rules, SEO, Forms
        Route::get('/posts', [AdminContentAndSeoController::class, 'posts'])->middleware('permission:posts.manage');
        Route::post('/posts', [AdminContentAndSeoController::class, 'storePost'])->middleware('permission:posts.manage');
        Route::put('/posts/{post}', [AdminContentAndSeoController::class, 'updatePost'])->middleware('permission:posts.manage');
        Route::delete('/posts/{post}', [AdminContentAndSeoController::class, 'destroyPost'])->middleware('permission:posts.manage');

        Route::get('/pages', [AdminContentAndSeoController::class, 'pages'])->middleware('permission:pages.manage');
        Route::post('/pages', [AdminContentAndSeoController::class, 'storePage'])->middleware('permission:pages.manage');
        Route::put('/pages/{page}', [AdminContentAndSeoController::class, 'updatePage'])->middleware('permission:pages.manage');
        Route::delete('/pages/{page}', [AdminContentAndSeoController::class, 'destroyPage'])->middleware('permission:pages.manage');

        Route::get('/cta-templates', [AdminContentAndSeoController::class, 'ctaTemplates'])->middleware('permission:cta.manage');
        Route::post('/cta-templates', [AdminContentAndSeoController::class, 'storeCtaTemplate'])->middleware('permission:cta.manage');
        Route::delete('/cta-templates/{template}', [AdminContentAndSeoController::class, 'destroyCtaTemplate'])->middleware('permission:cta.manage');

        Route::get('/media', [AdminContentAndSeoController::class, 'mediaIndex'])->middleware('permission:media.manage');
        Route::post('/media/upload', [AdminContentAndSeoController::class, 'uploadMedia'])->middleware('permission:media.manage');
        Route::delete('/media/{media}', [AdminContentAndSeoController::class, 'destroyMedia'])->middleware('permission:media.manage');

        Route::get('/cms/{key}', [AdminContentAndSeoController::class, 'getCmsSlice'])->middleware('permission:cms.manage');
        Route::put('/cms/{key}', [AdminContentAndSeoController::class, 'putCmsSlice'])->middleware('permission:cms.manage');
        Route::get('/rules', [AdminContentAndSeoController::class, 'getRules'])->middleware('permission:rules.manage|cms.manage');
        Route::put('/rules', [AdminContentAndSeoController::class, 'putRules'])->middleware('permission:rules.manage');

        Route::get('/seo/audit', [AdminContentAndSeoController::class, 'seoAudit'])->middleware('permission:seo.manage');
        Route::put('/seo/{key}', [AdminContentAndSeoController::class, 'putSeoSetting'])->middleware('permission:seo.manage');
        Route::get('/seo/redirects', [AdminContentAndSeoController::class, 'redirects'])->middleware('permission:seo.manage');
        Route::post('/seo/redirects', [AdminContentAndSeoController::class, 'storeRedirect'])->middleware('permission:seo.manage');
        Route::delete('/seo/redirects/{redirect}', [AdminContentAndSeoController::class, 'destroyRedirect'])->middleware('permission:seo.manage');
        Route::get('/seo/not-found', [AdminContentAndSeoController::class, 'notFoundLogs'])->middleware('permission:seo.manage');

        Route::get('/forms', [AdminContentAndSeoController::class, 'forms'])->middleware('permission:forms.manage');
        Route::post('/forms', [AdminContentAndSeoController::class, 'storeForm'])->middleware('permission:forms.manage');
        Route::get('/form-submissions', [AdminContentAndSeoController::class, 'formSubmissions'])->middleware('permission:forms.manage');

        // Support, Gateways, Shipping, SMS, Webhooks, API Keys, Users, Audit, Backup
        Route::get('/reviews', [AdminGovernanceAndOpsController::class, 'reviews'])->middleware('permission:reviews.manage');
        Route::patch('/reviews/{review}', [AdminGovernanceAndOpsController::class, 'updateReview'])->middleware('permission:reviews.manage');

        Route::get('/inbox', [AdminGovernanceAndOpsController::class, 'inbox'])->middleware('permission:inbox.manage');
        Route::patch('/inbox/{contact}', [AdminGovernanceAndOpsController::class, 'updateInbox'])->middleware('permission:inbox.manage');

        Route::get('/questions', [AdminGovernanceAndOpsController::class, 'questions'])->middleware('permission:questions.manage');
        Route::patch('/questions/{question}', [AdminGovernanceAndOpsController::class, 'answerQuestion'])->middleware('permission:questions.manage');

        Route::get('/stock-alerts', [AdminGovernanceAndOpsController::class, 'stockAlerts'])->middleware('permission:alerts.manage');

        Route::get('/gateways', [AdminGovernanceAndOpsController::class, 'gateways'])->middleware('permission:gateways.manage');
        Route::put('/gateways/{gateway}', [AdminGovernanceAndOpsController::class, 'updateGateway'])->middleware('permission:gateways.manage');

        Route::get('/carriers', [AdminGovernanceAndOpsController::class, 'carriers'])->middleware('permission:shipping.manage|shipping.read');
        Route::put('/carriers/{carrier}', [AdminGovernanceAndOpsController::class, 'updateCarrier'])->middleware('permission:shipping.manage');

        Route::get('/sms-templates', [AdminGovernanceAndOpsController::class, 'smsTemplates'])->middleware('permission:sms.manage');
        Route::put('/sms-templates/{template}', [AdminGovernanceAndOpsController::class, 'updateSmsTemplate'])->middleware('permission:sms.manage');

        Route::get('/webhooks', [AdminGovernanceAndOpsController::class, 'webhooks'])->middleware('permission:webhooks.manage');
        Route::post('/webhooks', [AdminGovernanceAndOpsController::class, 'storeWebhook'])->middleware('permission:webhooks.manage');
        Route::delete('/webhooks/{webhook}', [AdminGovernanceAndOpsController::class, 'destroyWebhook'])->middleware('permission:webhooks.manage');

        Route::get('/api-keys', [AdminGovernanceAndOpsController::class, 'apiKeys'])->middleware('permission:api_keys.manage');
        Route::post('/api-keys', [AdminGovernanceAndOpsController::class, 'storeApiKey'])->middleware('permission:api_keys.manage');
        Route::post('/api-keys/{apiKey}/rotate', [AdminGovernanceAndOpsController::class, 'rotateApiKey'])->middleware('permission:api_keys.manage');
        Route::post('/api-keys/{apiKey}/revoke', [AdminGovernanceAndOpsController::class, 'revokeApiKey'])->middleware('permission:api_keys.manage');

        Route::get('/users', [AdminGovernanceAndOpsController::class, 'users'])->middleware('permission:users.manage');
        Route::post('/users', [AdminGovernanceAndOpsController::class, 'storeUser'])->middleware('permission:users.manage');
        Route::put('/users/{user}', [AdminGovernanceAndOpsController::class, 'updateUser'])->middleware('permission:users.manage');

        Route::get('/audit-logs', [AdminGovernanceAndOpsController::class, 'auditLogs'])->middleware('permission:audit.read');
        Route::get('/backup/export', [AdminGovernanceAndOpsController::class, 'exportBackup'])->middleware('permission:backup.manage');
        Route::post('/backup/import', [AdminGovernanceAndOpsController::class, 'importBackup'])->middleware('permission:backup.manage');
    });
});
