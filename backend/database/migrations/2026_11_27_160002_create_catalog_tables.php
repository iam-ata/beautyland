<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('brands', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('slug', 120)->unique();
            $table->string('name', 120)->index();
            $table->string('name_en', 120)->index();
            $table->string('country', 80)->default('');
            $table->string('logo', 512)->default('/dow-assets/brand-schon.webp');
            $table->unsignedInteger('product_count')->default(0);
            $table->boolean('is_luxury')->default(false);
            $table->text('bio')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('categories', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('slug', 120)->unique();
            $table->string('title', 160);
            $table->string('title_en', 160)->default('');
            $table->string('icon_name', 60)->default('Sparkles');
            $table->string('image', 512)->default('');
            $table->string('cover_image', 512)->nullable();
            $table->string('icon_img', 512)->nullable();
            $table->string('color', 120)->default('from-pink-500/10 to-rose-500/20');
            $table->string('tile_bg', 32)->nullable();
            $table->string('badge_text', 80)->nullable();
            $table->string('short_desc', 512)->nullable();
            $table->longText('description_html')->nullable();
            $table->boolean('show_in_home_carousel')->default(true);
            $table->unsignedInteger('product_count')->default(0);
            $table->json('seo_meta')->nullable();
            $table->string('publish_status', 20)->default('published');
            $table->timestamp('publish_at')->nullable();
            $table->timestamp('unpublish_at')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->softDeletes();
            $table->timestamps();

            $table->index(['publish_status', 'product_count', 'show_in_home_carousel'], 'idx_cat_pub_carousel');
        });

        Schema::create('sub_categories', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('category_id')->constrained('categories')->cascadeOnDelete();
            $table->string('external_id', 64)->nullable();
            $table->string('slug', 120);
            $table->string('title', 160);
            $table->string('title_en', 160)->default('');
            $table->unsignedInteger('product_count')->default(0);
            $table->json('items')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['category_id', 'slug'], 'uq_subcat_slug');
        });

        Schema::create('products', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 80)->nullable()->unique();
            $table->string('slug', 180)->unique();
            $table->string('title', 255);
            $table->string('title_en', 255)->default('');
            $table->foreignId('brand_id')->nullable()->constrained('brands')->nullOnDelete();
            $table->string('brand_name', 120)->index();
            $table->string('brand_en', 120)->default('');
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->string('category_slug', 120)->index();
            $table->string('sub_category_slug', 120)->default('')->index();
            $table->decimal('rating', 3, 2)->default(4.80);
            $table->unsignedInteger('review_count')->default(0);
            $table->boolean('in_stock')->default(true);
            $table->unsignedInteger('stock_count')->default(0);
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_flash_deal')->default(false);
            $table->unsignedTinyInteger('discount_percent')->default(0);
            $table->unsignedBigInteger('original_price')->default(0);
            $table->unsignedBigInteger('sale_price')->default(0);
            $table->unsignedBigInteger('cogs')->nullable();
            $table->string('expiry_label', 40)->nullable();
            $table->string('thumbnail', 512)->default('/dow-assets/product-cream.webp');
            $table->json('images')->nullable();
            $table->text('short_description')->nullable();
            $table->longText('description')->nullable();
            $table->json('routine_steps')->nullable();
            $table->json('inci_tags')->nullable();
            $table->text('inci_text')->nullable();
            $table->decimal('safety_score', 3, 1)->nullable();
            $table->json('skin_types')->nullable();
            $table->json('fragrance_notes')->nullable();
            $table->boolean('is_variable')->default(false);
            $table->json('seo_meta')->nullable();
            $table->string('publish_status', 20)->default('published');
            $table->timestamp('publish_at')->nullable();
            $table->timestamp('unpublish_at')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['category_id', 'in_stock', 'sale_price'], 'idx_prod_cat_stock_price');
            $table->index(['brand_id', 'in_stock'], 'idx_prod_brand_stock');
            $table->index(['is_featured', 'created_at'], 'idx_prod_feat_created');
            $table->index(['is_flash_deal', 'created_at'], 'idx_prod_flash_created');
            $table->index(['publish_status', 'sale_price', 'id'], 'idx_prod_pub_sale_id');
            $table->index(['publish_status', 'review_count', 'id'], 'idx_prod_pub_rev_id');
        });

        if (in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            Schema::table('products', function (Blueprint $table): void {
                $table->fullText(['title', 'title_en', 'brand_name'], 'ft_products_search');
            });
        }

        Schema::create('product_shades', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('external_id', 64)->nullable();
            $table->string('code', 40);
            $table->string('name', 120);
            $table->string('hex', 16)->default('#FFFFFF');
            $table->string('undertone', 40)->default('طبیعی');
            $table->unsignedInteger('stock')->default(0);
            $table->unsignedInteger('reserved_stock')->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['product_id', 'external_id'], 'idx_shades_prod_ext');
        });

        Schema::create('product_volumes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('external_id', 64)->nullable();
            $table->string('size', 60);
            $table->unsignedBigInteger('price')->default(0);
            $table->unsignedInteger('stock')->default(0);
            $table->unsignedInteger('reserved_stock')->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['product_id', 'external_id'], 'idx_volumes_prod_ext');
        });

        Schema::create('product_variants', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('external_id', 64)->nullable();
            $table->string('sku', 80);
            $table->string('name', 160);
            $table->unsignedBigInteger('price')->default(0);
            $table->unsignedInteger('stock')->default(0);
            $table->foreignId('shade_id')->nullable()->constrained('product_shades')->nullOnDelete();
            $table->foreignId('volume_id')->nullable()->constrained('product_volumes')->nullOnDelete();
            $table->timestamps();

            $table->unique(['product_id', 'sku'], 'uq_variant_prod_sku');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_variants');
        Schema::dropIfExists('product_volumes');
        Schema::dropIfExists('product_shades');
        Schema::dropIfExists('products');
        Schema::dropIfExists('sub_categories');
        Schema::dropIfExists('categories');
        Schema::dropIfExists('brands');
    }
};
