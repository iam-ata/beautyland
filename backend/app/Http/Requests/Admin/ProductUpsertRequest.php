<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\DTOs\ProductUpsertData;
use App\Enums\PublishStatus;
use App\Services\Support\RichHtmlSanitizer;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class ProductUpsertRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $productParam = $this->route('product');
        $ignoreId = $productParam instanceof \App\Models\Product ? $productParam->id : null;

        return [
            'slug' => ['required', 'string', 'max:180', 'regex:/^[a-z0-9\-]+$/', Rule::unique('products', 'slug')->ignore($ignoreId)],
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'title_en' => ['nullable', 'string', 'max:255'],
            'brand_id' => ['nullable', 'integer', 'exists:brands,id'],
            'brand_name' => ['required', 'string', 'max:120'],
            'brand_en' => ['nullable', 'string', 'max:120'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'category_slug' => ['required', 'string', 'max:120'],
            'sub_category_slug' => ['nullable', 'string', 'max:120'],
            'in_stock' => ['sometimes', 'boolean'],
            'stock_count' => ['required', 'integer', 'min:0', 'max:1000000'],
            'is_featured' => ['sometimes', 'boolean'],
            'is_flash_deal' => ['sometimes', 'boolean'],
            'discount_percent' => ['sometimes', 'integer', 'min:0', 'max:99'],
            'original_price' => ['required', 'integer', 'min:0'],
            'sale_price' => ['required', 'integer', 'min:0'],
            'cogs' => ['nullable', 'integer', 'min:0'],
            'expiry_label' => ['nullable', 'string', 'max:40'],
            'thumbnail' => ['nullable', 'string', 'max:512'],
            'images' => ['nullable', 'array', 'max:20'],
            'images.*' => ['string', 'max:512'],
            'short_description' => ['nullable', 'string', 'max:2000'],
            'description' => ['nullable', 'string', 'max:30000'],
            'routine_steps' => ['nullable', 'array', 'max:20'],
            'inci_tags' => ['nullable', 'array', 'max:40'],
            'inci_text' => ['nullable', 'string', 'max:5000'],
            'safety_score' => ['nullable', 'numeric', 'min:0', 'max:10'],
            'skin_types' => ['nullable', 'array', 'max:15'],
            'fragrance_notes' => ['nullable', 'array', 'max:15'],
            'is_variable' => ['sometimes', 'boolean'],
            'seo_meta' => ['nullable', 'array'],
            'publish_status' => ['sometimes', 'string', Rule::enum(PublishStatus::class)],
            'publish_at' => ['nullable', 'date'],
            'unpublish_at' => ['nullable', 'date'],
            'shades' => ['nullable', 'array', 'max:40'],
            'volumes' => ['nullable', 'array', 'max:20'],
        ];
    }

    public function toDto(): ProductUpsertData
    {
        $v = $this->validated();

        $thumbnail = RichHtmlSanitizer::sanitizeUrl(
            is_string($v['thumbnail'] ?? null) ? $v['thumbnail'] : '/dow-assets/product-1.webp'
        ) ?? '/dow-assets/product-1.webp';

        /** @var list<string> $images */
        $images = [];
        if (is_array($v['images'] ?? null)) {
            foreach ($v['images'] as $img) {
                if (is_string($img)) {
                    $safe = RichHtmlSanitizer::sanitizeUrl($img);
                    if ($safe !== null) {
                        $images[] = $safe;
                    }
                }
            }
        }

        $shades = is_array($v['shades'] ?? null) ? array_values(array_filter($v['shades'], 'is_array')) : [];
        $volumes = is_array($v['volumes'] ?? null) ? array_values(array_filter($v['volumes'], 'is_array')) : [];

        return new ProductUpsertData(
            slug: (string) $v['slug'],
            title: (string) $v['title'],
            titleEn: (string) ($v['title_en'] ?? ''),
            brandId: isset($v['brand_id']) && is_numeric($v['brand_id']) ? (int) $v['brand_id'] : null,
            brandName: (string) $v['brand_name'],
            brandEn: (string) ($v['brand_en'] ?? ''),
            categoryId: (int) $v['category_id'],
            categorySlug: (string) $v['category_slug'],
            subCategorySlug: (string) ($v['sub_category_slug'] ?? ''),
            inStock: (bool) ($v['in_stock'] ?? ((int) $v['stock_count'] > 0)),
            stockCount: (int) $v['stock_count'],
            isFeatured: (bool) ($v['is_featured'] ?? false),
            isFlashDeal: (bool) ($v['is_flash_deal'] ?? false),
            discountPercent: (int) ($v['discount_percent'] ?? 0),
            originalPrice: (int) $v['original_price'],
            salePrice: (int) $v['sale_price'],
            cogs: isset($v['cogs']) && is_numeric($v['cogs']) ? (int) $v['cogs'] : null,
            expiryLabel: isset($v['expiry_label']) && is_string($v['expiry_label']) ? $v['expiry_label'] : null,
            thumbnail: $thumbnail,
            images: $images !== [] ? $images : [$thumbnail],
            shortDescription: isset($v['short_description']) && is_string($v['short_description']) ? strip_tags($v['short_description']) : null,
            descriptionHtml: isset($v['description']) && is_string($v['description']) ? RichHtmlSanitizer::sanitize($v['description']) : null,
            routineSteps: $this->stringList($v['routine_steps'] ?? null),
            inciTags: $this->stringList($v['inci_tags'] ?? null),
            inciText: isset($v['inci_text']) && is_string($v['inci_text']) ? strip_tags($v['inci_text']) : null,
            safetyScore: isset($v['safety_score']) && is_numeric($v['safety_score']) ? (float) $v['safety_score'] : null,
            skinTypes: $this->stringList($v['skin_types'] ?? null),
            fragranceNotes: $this->stringList($v['fragrance_notes'] ?? null),
            isVariable: (bool) ($v['is_variable'] ?? ($shades !== [] || $volumes !== [])),
            seoMeta: is_array($v['seo_meta'] ?? null) ? $v['seo_meta'] : null,
            publishStatus: PublishStatus::from((string) ($v['publish_status'] ?? PublishStatus::Published->value)),
            publishAt: isset($v['publish_at']) && is_string($v['publish_at']) ? CarbonImmutable::parse($v['publish_at']) : null,
            unpublishAt: isset($v['unpublish_at']) && is_string($v['unpublish_at']) ? CarbonImmutable::parse($v['unpublish_at']) : null,
            shades: $shades,
            volumes: $volumes,
        );
    }

    /**
     * @return list<string>
     */
    private function stringList(mixed $raw): array
    {
        if (! is_array($raw)) {
            return [];
        }

        return array_values(array_filter($raw, 'is_string'));
    }
}
