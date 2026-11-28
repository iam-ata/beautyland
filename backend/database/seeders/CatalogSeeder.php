<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\PublishStatus;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\ProductVariant;
use App\Models\ProductVolume;
use App\Models\SubCategory;
use Illuminate\Database\Seeder;

final class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categorySpecs = [
            ['slug' => 'skincare', 'image' => '/dow-assets/category-icon-skin.png', 'title' => 'مراقبت پوست', 'title_en' => 'Skincare', 'icon' => 'Droplets', 'color' => 'from-emerald-500/10 to-teal-500/20', 'subs' => [['slug' => 'serums', 'title' => 'سرم و عصاره', 'title_en' => 'Serums'], ['slug' => 'moisturizers', 'title' => 'مرطوب‌کننده', 'title_en' => 'Moisturizers'], ['slug' => 'cleansers', 'title' => 'پاک‌کننده صورت', 'title_en' => 'Cleansers']]],
            ['slug' => 'makeup', 'image' => '/dow-assets/category-icon-makeup.png', 'title' => 'آرایشی', 'title_en' => 'Makeup', 'icon' => 'Palette', 'color' => 'from-rose-500/10 to-pink-500/20', 'subs' => [['slug' => 'lipstick', 'title' => 'رژ لب و تینت', 'title_en' => 'Lipstick & Tint'], ['slug' => 'foundation', 'title' => 'کرم‌پودر و کانسیلر', 'title_en' => 'Foundation']]],
            ['slug' => 'sunscreen', 'image' => '/dow-assets/category-icon-sun.png', 'title' => 'ضد آفتاب', 'title_en' => 'Sunscreen', 'icon' => 'Sun', 'color' => 'from-amber-500/10 to-orange-500/20', 'subs' => [['slug' => 'fluid', 'title' => 'ضد آفتاب فلوئید', 'title_en' => 'Fluid SPF']]],
            ['slug' => 'haircare', 'image' => '/dow-assets/category-icon-hair.png', 'title' => 'محصولات مو', 'title_en' => 'Haircare', 'icon' => 'Wind', 'color' => 'from-purple-500/10 to-indigo-500/20', 'subs' => [['slug' => 'masks', 'title' => 'ماسک و سرم مو', 'title_en' => 'Hair Masks']]],
            ['slug' => 'body', 'image' => '/dow-assets/category-icon-body.png', 'title' => 'مراقبت بدن', 'title_en' => 'Body Care', 'icon' => 'Heart', 'color' => 'from-sky-500/10 to-cyan-500/20', 'subs' => [['slug' => 'lotion', 'title' => 'لوسیون بدن', 'title_en' => 'Body Lotion']]],
            ['slug' => 'eyebrow-eye', 'image' => '/dow-assets/category-icon-eyes.png', 'title' => 'آرایش چشم و ابرو', 'title_en' => 'Eye & Brow', 'icon' => 'Eye', 'color' => 'from-fuchsia-500/10 to-pink-500/20', 'subs' => [['slug' => 'mascara', 'title' => 'ریمل و خط چشم', 'title_en' => 'Mascara']]],
            ['slug' => 'personal-care', 'image' => '/dow-assets/category-icon-hygiene.png', 'title' => 'بهداشت شخصی', 'title_en' => 'Personal Care', 'icon' => 'ShieldCheck', 'color' => 'from-lime-500/10 to-green-500/20', 'subs' => []],
            ['slug' => 'perfume', 'image' => '/dow-assets/category-cover-fragrance.webp', 'title' => 'عطر و ادکلن', 'title_en' => 'Fragrance', 'icon' => 'Sparkles', 'color' => 'from-violet-500/10 to-purple-500/20', 'subs' => [['slug' => 'edp', 'title' => 'ادوپرفیوم زنانه', 'title_en' => 'Eau De Parfum']]],
            ['slug' => 'mother-baby', 'image' => '', 'title' => 'مادر و کودک', 'title_en' => 'Mother & Baby', 'icon' => 'Baby', 'color' => 'from-yellow-500/10 to-amber-500/20', 'subs' => []],
            ['slug' => 'nail-polish', 'image' => '', 'title' => 'لاک ناخن', 'title_en' => 'Nail Polish', 'icon' => 'Gem', 'color' => 'from-red-500/10 to-rose-500/20', 'subs' => []],
        ];

        /** @var array<string, Category> $categories */
        $categories = [];
        foreach ($categorySpecs as $idx => $spec) {
            $category = Category::query()->updateOrCreate(
                ['slug' => $spec['slug']],
                [
                    'external_id' => $spec['slug'],
                    'title' => $spec['title'],
                    'title_en' => $spec['title_en'],
                    'icon_name' => $spec['icon'],
                    'image' => $spec['image'],
                    'color' => $spec['color'],
                    'show_in_home_carousel' => $idx < 7,
                    'publish_status' => PublishStatus::Published,
                    'sort_order' => $idx + 1,
                ]
            );
            $categories[$spec['slug']] = $category;

            foreach ($spec['subs'] as $subIdx => $sub) {
                SubCategory::query()->updateOrCreate(
                    ['category_id' => $category->id, 'slug' => $sub['slug']],
                    [
                        'external_id' => $sub['slug'],
                        'title' => $sub['title'],
                        'title_en' => $sub['title_en'],
                        'sort_order' => $subIdx + 1,
                    ]
                );
            }
        }

        $brandSpecs = [
            ['slug' => 'schon', 'name' => 'شون', 'name_en' => 'Schon', 'country' => 'ایران - آلمان', 'luxury' => false],
            ['slug' => 'cinere', 'name' => 'سینره', 'name_en' => 'Cinere', 'country' => 'ایران - سوئیس', 'luxury' => false],
            ['slug' => 'lafarrerr', 'name' => 'لافارر', 'name_en' => 'Lafarrerr', 'country' => 'ایران - فرانسه', 'luxury' => false],
            ['slug' => 'kiko', 'name' => 'کیکو میلانو', 'name_en' => 'Kiko Milano', 'country' => 'ایتالیا', 'luxury' => true],
            ['slug' => 'dior', 'name' => 'دیور', 'name_en' => 'Dior', 'country' => 'فرانسه', 'luxury' => true],
            ['slug' => 'laroche', 'name' => 'لاروش پوزای', 'name_en' => 'La Roche-Posay', 'country' => 'فرانسه', 'luxury' => true],
        ];

        /** @var array<string, Brand> $brands */
        $brands = [];
        foreach ($brandSpecs as $b) {
            $brands[$b['slug']] = Brand::query()->updateOrCreate(
                ['slug' => $b['slug']],
                [
                    'external_id' => 'brand-'.$b['slug'],
                    'name' => $b['name'],
                    'name_en' => $b['name_en'],
                    'country' => $b['country'],
                    'logo' => $b['slug'] === 'schon' ? '/dow-assets/brand-schon.webp' : '',
                    'is_luxury' => $b['luxury'],
                    'bio' => 'برند معتبر تخصصی مراقبت و زیبایی '.$b['name'],
                ]
            );
        }

        $productSpecs = [
            [
                'slug' => 'hyaluronic-glow-serum',
                'image' => '/dow-assets/product-serum.webp',
                'title' => 'سرم آبرسان هیالورونیک اسید و نیاسینامید ۳۰ میل',
                'title_en' => 'Hyaluronic Acid 2% + Niacinamide Serum',
                'brand' => 'laroche',
                'category' => 'skincare',
                'sub' => 'serums',
                'orig' => 1450000,
                'sale' => 1190000,
                'cogs' => 720000,
                'discount' => 18,
                'stock' => 24,
                'featured' => true,
                'flash' => true,
                'skin_types' => ['خشک', 'نرمال', 'مختلط'],
                'inci' => ['Hyaluronic Acid', 'Niacinamide', 'Panthenol B5'],
                'volumes' => [
                    ['size' => '۳۰ میل', 'price' => 1190000, 'stock' => 14],
                    ['size' => '۵۰ میل', 'price' => 1690000, 'stock' => 10],
                ],
                'shades' => [],
            ],
            [
                'slug' => 'velvet-matte-lip-stain',
                'image' => '/dow-assets/extra-velvet.webp',
                'title' => 'رژ لب مایع مخملی مات بادوام دیور',
                'title_en' => 'Dior Rouge Velvet Lip Stain',
                'brand' => 'dior',
                'category' => 'makeup',
                'sub' => 'lipstick',
                'orig' => 1950000,
                'sale' => 1650000,
                'cogs' => 1020000,
                'discount' => 15,
                'stock' => 15,
                'featured' => true,
                'flash' => false,
                'skin_types' => ['همه انواع پوست'],
                'inci' => ['Shea Butter', 'Vitamin E', 'Jojoba Esters'],
                'shades' => [
                    ['code' => 'SH-101', 'name' => 'رز نود طبیعی', 'hex' => '#C97B84', 'undertone' => 'طبیعی', 'stock' => 6],
                    ['code' => 'SH-204', 'name' => 'مرجانی گرم', 'hex' => '#D95D5B', 'undertone' => 'گرم', 'stock' => 5],
                    ['code' => 'SH-309', 'name' => 'تمشکی سرد', 'hex' => '#8E244D', 'undertone' => 'خنک', 'stock' => 4],
                ],
                'volumes' => [],
            ],
            [
                'slug' => 'anthelios-invisible-fluid-spf50',
                'image' => '/dow-assets/category-cover-sun.webp',
                'title' => 'فلوئید ضد آفتاب بی‌رنگ SPF50 پلاس لافارر',
                'title_en' => 'Invisible UV Defense Fluid SPF50+',
                'brand' => 'lafarrerr',
                'category' => 'sunscreen',
                'sub' => 'fluid',
                'orig' => 680000,
                'sale' => 540000,
                'cogs' => 330000,
                'discount' => 21,
                'stock' => 40,
                'featured' => true,
                'flash' => true,
                'skin_types' => ['چرب', 'مختلط', 'مستعد آکنه'],
                'inci' => ['Tinosorb S', 'Vitamin C', 'Green Tea Extract'],
                'shades' => [],
                'volumes' => [
                    ['size' => '۵۰ میل', 'price' => 540000, 'stock' => 40],
                ],
            ],
            [
                'slug' => 'soft-silk-cream-foundation',
                'image' => '/dow-assets/category-cover-makeup.webp',
                'title' => 'کرم‌پودر ابریشمی پوشاننده بالا کیکو میلانو',
                'title_en' => 'Kiko Milano Silk Matte Foundation',
                'brand' => 'kiko',
                'category' => 'makeup',
                'sub' => 'foundation',
                'orig' => 1320000,
                'sale' => 1120000,
                'cogs' => 690000,
                'discount' => 15,
                'stock' => 18,
                'featured' => true,
                'flash' => false,
                'skin_types' => ['چرب', 'مختلط'],
                'inci' => ['Squalane', 'Hyaluronic Acid'],
                'shades' => [
                    ['code' => 'F-01', 'name' => 'عاجی روشن (Porcelain)', 'hex' => '#F3D5C0', 'undertone' => 'خنک', 'stock' => 6],
                    ['code' => 'F-02', 'name' => 'بژ طبیعی (Natural Beige)', 'hex' => '#E2B99B', 'undertone' => 'طبیعی', 'stock' => 6],
                    ['code' => 'F-03', 'name' => 'عسلی گرم (Warm Honey)', 'hex' => '#C99672', 'undertone' => 'گرم', 'stock' => 6],
                ],
                'volumes' => [],
            ],
            [
                'slug' => 'gentle-foam-cleanser-cinere',
                'image' => '/dow-assets/category-cover-skin.webp',
                'title' => 'فوم شستشوی ملایم صورت مناسب پوست حساس سینره',
                'title_en' => 'Cinere Gentle Facial Wash Foam',
                'brand' => 'cinere',
                'category' => 'skincare',
                'sub' => 'cleansers',
                'orig' => 340000,
                'sale' => 285000,
                'cogs' => 170000,
                'discount' => 16,
                'stock' => 55,
                'featured' => false,
                'flash' => false,
                'skin_types' => ['حساس', 'خشک', 'نرمال'],
                'inci' => ['Chamomile Extract', 'Aloe Vera'],
                'shades' => [],
                'volumes' => [],
            ],
            [
                'slug' => 'keratin-repair-hair-mask-schon',
                'image' => '/dow-assets/category-cover-hair.webp',
                'title' => 'ماسک موی احیاکننده کراتین و آرگان شون',
                'title_en' => 'Schon Keratin & Argan Hair Mask',
                'brand' => 'schon',
                'category' => 'haircare',
                'sub' => 'masks',
                'orig' => 420000,
                'sale' => 350000,
                'cogs' => 210000,
                'discount' => 17,
                'stock' => 30,
                'featured' => true,
                'flash' => true,
                'skin_types' => ['همه انواع پوست'],
                'inci' => ['Hydrolyzed Keratin', 'Argania Spinosa Oil'],
                'shades' => [],
                'volumes' => [],
            ],
        ];

        foreach ($productSpecs as $idx => $spec) {
            $category = $categories[$spec['category']];
            $brand = $brands[$spec['brand']];

            $product = Product::query()->updateOrCreate(
                ['slug' => $spec['slug']],
                [
                    'external_id' => 'prod-'.($idx + 1),
                    'title' => $spec['title'],
                    'title_en' => $spec['title_en'],
                    'brand_id' => $brand->id,
                    'brand_name' => $brand->name,
                    'brand_en' => $brand->name_en,
                    'category_id' => $category->id,
                    'category_slug' => $category->slug,
                    'sub_category_slug' => $spec['sub'],
                    'in_stock' => true,
                    'stock_count' => $spec['stock'],
                    'is_featured' => $spec['featured'],
                    'is_flash_deal' => $spec['flash'],
                    'discount_percent' => $spec['discount'],
                    'original_price' => $spec['orig'],
                    'sale_price' => $spec['sale'],
                    'cogs' => $spec['cogs'],
                    'expiry_label' => '1406/10',
                    'thumbnail' => $spec['image'],
                    'images' => [$spec['image']],
                    'short_description' => 'فرمولاسیون تخصصی دارای تاییدیه اصالت کالا و آزمایشات درماتولوژی.',
                    'description' => '<p>محصول اورجینال <strong>'.$spec['title'].'</strong> با ضمانت اصالت بیوتی لند.</p>',
                    'routine_steps' => ['مرحله روزانه مراقبت'],
                    'inci_tags' => $spec['inci'],
                    'inci_text' => implode(', ', $spec['inci']),
                    'safety_score' => 9.2,
                    'skin_types' => $spec['skin_types'],
                    'is_variable' => $spec['shades'] !== [] || $spec['volumes'] !== [],
                    'seo_meta' => [
                        'metaTitle' => $spec['title'].' | بیوتی لند',
                        'metaDescription' => 'خرید اینترنتی '.$spec['title'].' با ضمانت اصالت از بیوتی لند.',
                    ],
                    'publish_status' => PublishStatus::Published,
                ]
            );

            $product->rating = 4.8;
            $product->review_count = 12 + ($idx * 3);
            $product->save();

            foreach ($spec['shades'] as $sIdx => $shadeSpec) {
                $shade = ProductShade::query()->updateOrCreate(
                    ['product_id' => $product->id, 'code' => $shadeSpec['code']],
                    [
                        'external_id' => 'sh-'.$product->id.'-'.($sIdx + 1),
                        'name' => $shadeSpec['name'],
                        'hex' => $shadeSpec['hex'],
                        'undertone' => $shadeSpec['undertone'],
                        'stock' => $shadeSpec['stock'],
                        'reserved_stock' => 0,
                        'sort_order' => $sIdx + 1,
                    ]
                );

                ProductVariant::query()->updateOrCreate(
                    ['product_id' => $product->id, 'sku' => $shadeSpec['code']],
                    [
                        'external_id' => 'var-'.$shade->id,
                        'name' => $shadeSpec['name'],
                        'price' => $product->sale_price,
                        'stock' => $shadeSpec['stock'],
                        'shade_id' => $shade->id,
                    ]
                );
            }

            foreach ($spec['volumes'] as $vIdx => $volSpec) {
                ProductVolume::query()->updateOrCreate(
                    ['product_id' => $product->id, 'size' => $volSpec['size']],
                    [
                        'external_id' => 'vol-'.$product->id.'-'.($vIdx + 1),
                        'price' => $volSpec['price'],
                        'stock' => $volSpec['stock'],
                        'reserved_stock' => 0,
                        'sort_order' => $vIdx + 1,
                    ]
                );
            }
        }

        foreach ($categories as $category) {
            $category->product_count = Product::query()->where('category_id', $category->id)->count();
            $category->save();
        }

        foreach ($brands as $brand) {
            $brand->product_count = Product::query()->where('brand_id', $brand->id)->count();
            $brand->save();
        }
    }
}
