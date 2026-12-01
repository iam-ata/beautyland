<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\PublishStatus;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\ProductVolume;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

final class DemoCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $catalog = [
            ['hydrating-serum', 'سرم آبرسان', 'Hydrating Serum', 'skincare', 'serums', 'product-serum.webp', 310000, 18],
            ['face-cleanser', 'پاک‌کننده ملایم صورت', 'Gentle Face Cleanser', 'skincare', 'cleansers', 'product-oskia.webp', 250000, 0],
            ['daily-moisturizer', 'مرطوب‌کننده روزانه', 'Daily Moisturizer', 'skincare', 'moisturizers', 'product-cream.webp', 290000, 4],
            ['lip-tint', 'تینت لب', 'Lip Tint', 'makeup', 'lipstick', 'product-lipstick.webp', 380000, 12],
            ['cream-foundation', 'کرم‌پودر سبک', 'Light Cream Foundation', 'makeup', 'foundation', 'product-powder.webp', 440000, 8],
            ['sun-fluid', 'فلوئید ضد آفتاب', 'Sunscreen Fluid', 'sunscreen', 'fluid', 'product-featured.webp', 360000, 24],
            ['hair-mask', 'ماسک مو', 'Hair Mask', 'haircare', 'masks', 'product-argan.webp', 270000, 10],
            ['body-lotion', 'لوسیون بدن', 'Body Lotion', 'body', 'lotion', 'product-cream.webp', 330000, 30],
            ['lash-mascara', 'ریمل مژه', 'Lash Mascara', 'eyebrow-eye', 'mascara', 'product-mascara.webp', 320000, 5],
            ['eau-de-parfum', 'ادوپرفیوم', 'Eau de Parfum', 'perfume', 'edp', 'product-rose.webp', 780000, 6],
            ['hand-cream', 'کرم دست', 'Hand Cream', 'personal-care', '', 'product-cream.webp', 180000, 16],
            ['nail-colour', 'لاک ناخن', 'Nail Colour', 'nail-polish', '', 'product-lipstick.webp', 160000, 2],
        ];

        $added = DB::transaction(static function () use ($catalog): int {
            $categories = Category::query()->whereIn('slug', array_column($catalog, 3))->pluck('id', 'slug');
            $added = 0;
            foreach ($catalog as [$key, $title, $titleEn, $category, $subcategory, $asset, $price, $stock]) {
                $categoryId = $categories->get($category);
                if ($categoryId === null) {
                    continue;
                }

                $image = '/dow-assets/'.$asset;
                $product = Product::withTrashed()->firstOrCreate(['slug' => 'demo-'.$key], [
                    'external_id' => 'demo-'.$key,
                    'title' => 'نمونه آزمایشی | '.$title,
                    'title_en' => 'Demo | '.$titleEn,
                    'brand_name' => 'نمونه بیوتی لند',
                    'brand_en' => 'Beauty Land Demo',
                    'category_id' => $categoryId,
                    'category_slug' => $category,
                    'sub_category_slug' => $subcategory,
                    'in_stock' => $stock > 0,
                    'stock_count' => $stock,
                    'original_price' => $price,
                    'sale_price' => $price,
                    'thumbnail' => $image,
                    'images' => [$image],
                    'short_description' => 'داده آزمایشی برای بررسی کاتالوگ و موجودی فروشگاه.',
                    'publish_status' => PublishStatus::Draft,
                    'is_variable' => in_array($key, ['cream-foundation', 'eau-de-parfum'], true),
                ]);
                if ($product->wasRecentlyCreated && $key === 'cream-foundation') {
                    foreach ([['demo-light', 'روشن', '#E2B48B'], ['demo-medium', 'متوسط', '#B48159']] as $index => [$code, $name, $colour]) {
                        ProductShade::query()->create(['product_id' => $product->id, 'code' => $code, 'name' => $name, 'hex' => $colour, 'stock' => 4, 'sort_order' => $index + 1]);
                    }
                }
                if ($product->wasRecentlyCreated && $key === 'eau-de-parfum') {
                    foreach ([['30 ml', 580000], ['50 ml', 780000]] as $index => [$size, $volumePrice]) {
                        ProductVolume::query()->create(['product_id' => $product->id, 'size' => $size, 'price' => $volumePrice, 'stock' => 3, 'sort_order' => $index + 1]);
                    }
                }
                $added += (int) $product->wasRecentlyCreated;
            }

            return $added;
        });
        $this->command->info("Added {$added} draft demo products. Existing records were preserved.");
    }
}
