<?php

declare(strict_types=1);

namespace App\Actions\Catalog;

use App\DTOs\ProductUpsertData;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\ProductVolume;
use App\Models\User;
use App\Observers\BootstrapCacheObserver;
use App\Services\Security\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class UpsertProductAction
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {
    }

    public function execute(ProductUpsertData $dto, User $actor, ?Product $existing = null, ?Request $request = null): Product
    {
        /** @var Product $product */
        $product = DB::transaction(function () use ($dto, $existing): Product {
            $product = $existing ?? new Product();
            $product->fill([
                'slug' => $dto->slug,
                'title' => $dto->title,
                'title_en' => $dto->titleEn,
                'brand_id' => $dto->brandId,
                'brand_name' => $dto->brandName,
                'brand_en' => $dto->brandEn,
                'category_id' => $dto->categoryId,
                'category_slug' => $dto->categorySlug,
                'sub_category_slug' => $dto->subCategorySlug,
                'in_stock' => $dto->inStock,
                'stock_count' => $dto->stockCount,
                'is_featured' => $dto->isFeatured,
                'is_flash_deal' => $dto->isFlashDeal,
                'discount_percent' => $dto->discountPercent,
                'original_price' => $dto->originalPrice,
                'sale_price' => $dto->salePrice,
                'cogs' => $dto->cogs,
                'expiry_label' => $dto->expiryLabel,
                'thumbnail' => $dto->thumbnail,
                'images' => $dto->images,
                'short_description' => $dto->shortDescription,
                'description' => $dto->descriptionHtml,
                'routine_steps' => $dto->routineSteps,
                'inci_tags' => $dto->inciTags,
                'inci_text' => $dto->inciText,
                'safety_score' => $dto->safetyScore,
                'skin_types' => $dto->skinTypes,
                'fragrance_notes' => $dto->fragranceNotes,
                'is_variable' => $dto->isVariable,
                'seo_meta' => $dto->seoMeta,
                'publish_status' => $dto->publishStatus,
                'publish_at' => $dto->publishAt,
                'unpublish_at' => $dto->unpublishAt,
            ]);
            $product->save();

            if ($dto->shades !== []) {
                $product->shades()->delete();
                foreach ($dto->shades as $idx => $s) {
                    ProductShade::query()->create([
                        'product_id' => $product->id,
                        'code' => is_string($s['code'] ?? null) ? $s['code'] : 'SH-'.($idx + 1),
                        'name' => is_string($s['name'] ?? null) ? $s['name'] : 'شید '.($idx + 1),
                        'hex' => is_string($s['hex'] ?? null) ? $s['hex'] : '#FFFFFF',
                        'undertone' => is_string($s['undertone'] ?? null) ? $s['undertone'] : 'طبیعی',
                        'stock' => isset($s['stock']) && is_numeric($s['stock']) ? max(0, (int) $s['stock']) : 0,
                        'reserved_stock' => 0,
                        'sort_order' => $idx + 1,
                    ]);
                }
            }

            if ($dto->volumes !== []) {
                $product->volumes()->delete();
                foreach ($dto->volumes as $idx => $vol) {
                    ProductVolume::query()->create([
                        'product_id' => $product->id,
                        'size' => is_string($vol['size'] ?? null) ? $vol['size'] : '۵۰ میل',
                        'price' => isset($vol['price']) && is_numeric($vol['price']) ? max(0, (int) $vol['price']) : $product->sale_price,
                        'stock' => isset($vol['stock']) && is_numeric($vol['stock']) ? max(0, (int) $vol['stock']) : 0,
                        'reserved_stock' => 0,
                        'sort_order' => $idx + 1,
                    ]);
                }
            }

            $this->recalculateCounts();

            return $product->load(['shades', 'volumes']);
        });

        BootstrapCacheObserver::invalidate();

        $this->auditLogger->record(
            actor: $actor,
            action: $existing === null ? 'product.created' : 'product.updated',
            targetType: 'product',
            targetId: (string) $product->id,
            summary: ($existing === null ? 'ایجاد محصول: ' : 'ویرایش محصول: ').$product->title,
            request: $request,
        );

        return $product;
    }

    public function recalculateCounts(): void
    {
        foreach (Category::query()->get() as $category) {
            $category->product_count = Product::query()->where('category_id', $category->id)->count();
            $category->save();
        }
        foreach (Brand::query()->get() as $brand) {
            $brand->product_count = Product::query()->where('brand_id', $brand->id)->count();
            $brand->save();
        }
    }
}
