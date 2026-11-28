<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('author', 120);
            $table->unsignedTinyInteger('rating');
            $table->string('date_label', 60);
            $table->text('comment');
            $table->boolean('is_buyer_verified')->default(false);
            $table->string('shade_used', 80)->nullable();
            $table->string('status', 20)->default('pending');
            $table->text('admin_reply')->nullable();
            $table->timestamps();

            $table->index(['product_id', 'status'], 'idx_reviews_prod_status');
        });

        Schema::create('blog_posts', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('slug', 180)->unique();
            $table->string('title', 255);
            $table->text('excerpt');
            $table->json('content')->nullable();
            $table->longText('body_html')->nullable();
            $table->string('read_time', 40)->default('۵ دقیقه');
            $table->string('category', 80)->index();
            $table->string('date_label', 60);
            $table->string('author', 120);
            $table->string('image', 512);
            $table->json('tags')->nullable();
            $table->json('seo_meta')->nullable();
            $table->string('publish_status', 20)->default('published');
            $table->timestamp('publish_at')->nullable();
            $table->timestamp('unpublish_at')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['publish_status', 'created_at', 'id'], 'idx_posts_pub_cursor');
        });

        Schema::create('custom_pages', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('slug', 160)->unique();
            $table->string('title', 255);
            $table->string('subtitle', 512)->nullable();
            $table->string('status', 20)->default('published');
            $table->timestamp('publish_at')->nullable();
            $table->timestamp('unpublish_at')->nullable();
            $table->string('template', 40)->default('blocks');
            $table->string('route_mode', 20)->default('page');
            $table->json('template_data')->nullable();
            $table->boolean('show_in_footer')->default(false);
            $table->json('blocks')->nullable();
            $table->json('seo_meta')->nullable();
            $table->string('updated_at_label', 60)->default('');
            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('cta_templates', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('name', 160);
            $table->string('tone', 24)->default('brand');
            $table->string('badge', 80)->nullable();
            $table->string('title', 255);
            $table->text('subtitle');
            $table->string('button_text', 120);
            $table->string('button_url', 512);
            $table->string('secondary_button_text', 120)->nullable();
            $table->string('secondary_button_url', 512)->nullable();
            $table->string('created_at_label', 60)->default('');
            $table->timestamps();
        });

        Schema::create('media_assets', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('title', 160);
            $table->string('alt_text', 255)->nullable();
            $table->string('url', 512);
            $table->json('variants')->nullable();
            $table->string('folder', 32)->default('uploads')->index();
            $table->string('mime_type', 64)->default('image/webp');
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->string('added_at_label', 60)->default('');
            $table->timestamps();
        });

        Schema::create('contact_submissions', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('name', 120);
            $table->string('phone', 32);
            $table->text('note');
            $table->string('created_at_label', 60)->default('');
            $table->string('status', 20)->default('unread')->index();
            $table->text('admin_note')->nullable();
            $table->timestamps();
        });

        Schema::create('customer_crm_notes', function (Blueprint $table): void {
            $table->id();
            $table->string('mobile', 20)->unique();
            $table->string('skin_type', 160)->nullable();
            $table->json('tags')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('cms_settings', function (Blueprint $table): void {
            $table->string('key', 64)->primary();
            $table->longText('payload');
            $table->timestamp('updated_at')->nullable();
        });

        Schema::create('seo_settings', function (Blueprint $table): void {
            $table->string('key', 64)->primary();
            $table->longText('payload');
            $table->timestamp('updated_at')->nullable();
        });

        Schema::create('redirect_rules', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('from_path', 255)->unique();
            $table->string('to_path', 512);
            $table->unsignedSmallInteger('status_code')->default(301);
            $table->boolean('active')->default(true)->index();
            $table->unsignedBigInteger('hits')->default(0);
            $table->timestamps();
        });

        Schema::create('not_found_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('path', 255)->unique();
            $table->unsignedBigInteger('hits')->default(1);
            $table->string('first_hit_at', 40);
            $table->string('last_hit_at', 40);
            $table->string('last_referrer', 512)->nullable();
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name', 120);
            $table->string('actor_role', 60);
            $table->string('action', 40)->index();
            $table->string('target_type', 60)->index();
            $table->string('target_id', 80);
            $table->text('summary');
            $table->string('ip_address', 45)->nullable();
            $table->string('request_id', 64)->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['created_at', 'id'], 'idx_audit_cursor');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('not_found_logs');
        Schema::dropIfExists('redirect_rules');
        Schema::dropIfExists('seo_settings');
        Schema::dropIfExists('cms_settings');
        Schema::dropIfExists('customer_crm_notes');
        Schema::dropIfExists('contact_submissions');
        Schema::dropIfExists('media_assets');
        Schema::dropIfExists('cta_templates');
        Schema::dropIfExists('custom_pages');
        Schema::dropIfExists('blog_posts');
        Schema::dropIfExists('reviews');
    }
};
