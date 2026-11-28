<?php

declare(strict_types=1);

namespace App\Services\Cms;

use App\Http\Resources\ProductDetailResource;
use App\Models\BlogPost;
use App\Models\Brand;
use App\Models\Category;
use App\Models\CmsSetting;
use App\Models\CtaTemplate;
use App\Models\CustomPage;
use App\Models\PaymentGateway;
use App\Models\Product;
use App\Models\SeoSetting;
use App\Models\ShippingCarrier;
use App\Observers\BootstrapCacheObserver;
use App\Services\Settings\StorefrontRulesProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

final class StorefrontBootstrapService
{
    public function __construct(
        private readonly StorefrontRulesProvider $rulesProvider,
    ) {
    }

    /**
     * @return array{payload: array<string, mixed>, etag: string}
     */
    public function getBootstrapWithEtag(): array
    {
        $cachedPayload = Cache::get(BootstrapCacheObserver::KEY_BOOTSTRAP_PAYLOAD);
        $cachedEtag = Cache::get(BootstrapCacheObserver::KEY_BOOTSTRAP_ETAG);

        if (is_array($cachedPayload) && is_string($cachedEtag)) {
            return ['payload' => $cachedPayload, 'etag' => $cachedEtag];
        }

        /** @var array{payload: array<string, mixed>, etag: string} $built */
        $built = Cache::lock('lock:storefront:bootstrap', 10)->block(5, function (): array {
            $secondCheckPayload = Cache::get(BootstrapCacheObserver::KEY_BOOTSTRAP_PAYLOAD);
            $secondCheckEtag = Cache::get(BootstrapCacheObserver::KEY_BOOTSTRAP_ETAG);
            if (is_array($secondCheckPayload) && is_string($secondCheckEtag)) {
                return ['payload' => $secondCheckPayload, 'etag' => $secondCheckEtag];
            }

            $payload = $this->buildPayload();
            $etag = 'W/"'.sha1(json_encode($payload, JSON_THROW_ON_ERROR)).'"';

            Cache::put(BootstrapCacheObserver::KEY_BOOTSTRAP_PAYLOAD, $payload, 300);
            Cache::put(BootstrapCacheObserver::KEY_BOOTSTRAP_ETAG, $etag, 300);

            return ['payload' => $payload, 'etag' => $etag];
        });

        return $built;
    }

    /**
     * @return array<string, mixed>
     */
    public function buildPayload(): array
    {
        $categories = Category::query()
            ->with(['subCategories' => static fn ($q) => $q->orderBy('sort_order')])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->filter(static fn (Category $c): bool => $c->publish_status !== \App\Enums\PublishStatus::Draft)
            ->values();

        $brands = Brand::query()->orderByDesc('product_count')->orderBy('id')->get();

        $featured = Product::query()
            ->published()
            ->with(['shades', 'volumes'])
            ->where('is_featured', true)
            ->orderByDesc('id')
            ->limit(12)
            ->get();

        $flashDeals = Product::query()
            ->published()
            ->with(['shades', 'volumes'])
            ->where('is_flash_deal', true)
            ->orderByDesc('discount_percent')
            ->limit(12)
            ->get();

        $publicRequest = new Request();
        $products = Product::query()
            ->published()
            ->with(['shades', 'volumes'])
            ->orderByDesc('id')
            ->limit(120)
            ->get()
            ->map(static fn (Product $product): array => (new ProductDetailResource($product))->toArray($publicRequest))
            ->values();

        $posts = BlogPost::query()
            ->where('publish_status', 'published')
            ->orderByDesc('id')
            ->limit(12)
            ->get();

        $pages = CustomPage::query()
            ->where('status', 'published')
            ->orderBy('id')
            ->get(['id', 'external_id', 'slug', 'title', 'subtitle', 'template', 'route_mode', 'show_in_footer', 'seo_meta']);

        $ctaTemplates = CtaTemplate::query()->orderBy('id')->get();

        $cms = [];
        if (Schema::hasTable('cms_settings')) {
            foreach (CmsSetting::query()->get() as $setting) {
                $payload = $setting->payload;
                if (is_array($payload) && array_key_exists('__scalar', $payload)) {
                    $cms[$setting->key] = $payload['__scalar'];
                } elseif (is_array($payload) && count($payload) === 1 && array_key_exists('value', $payload) && $setting->key === 'maintenanceMode') {
                    $cms[$setting->key] = $payload['value'];
                } else {
                    $cms[$setting->key] = $payload;
                }
            }
        }

        $seo = [];
        if (Schema::hasTable('seo_settings')) {
            foreach (SeoSetting::query()->get() as $setting) {
                $seo[$setting->key] = $setting->payload;
            }
        }

        $gateways = PaymentGateway::query()
            ->where('enabled', true)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get(['id', 'external_id', 'code', 'title', 'description', 'is_default', 'mode', 'card_number', 'iban', 'account_holder', 'fee_pct', 'min_order_amount', 'max_order_amount', 'badge_text']);

        $carriers = ShippingCarrier::query()
            ->where('enabled', true)
            ->orderBy('id')
            ->get(['id', 'code', 'name', 'description', 'estimated_days', 'cost', 'eligible_for_free_shipping', 'allowed_cities']);

        return [
            'categories' => $categories->toArray(),
            'brands' => $brands->toArray(),
            'products' => $products->toArray(),
            'featuredProducts' => $featured->toArray(),
            'flashDeals' => $flashDeals->toArray(),
            'posts' => $posts->toArray(),
            'pages' => $pages->toArray(),
            'ctaTemplates' => $ctaTemplates->toArray(),
            'cms' => $cms,
            'seo' => $seo,
            'gateways' => $gateways->toArray(),
            'shippingCarriers' => $carriers->toArray(),
            'rules' => $this->rulesProvider->rules(),
        ];
    }
}
