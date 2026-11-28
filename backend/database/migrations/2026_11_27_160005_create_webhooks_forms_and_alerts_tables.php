<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('stock_alerts', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('product_title', 255);
            $table->foreignId('shade_id')->nullable()->constrained('product_shades')->nullOnDelete();
            $table->string('shade_name', 120)->nullable();
            $table->foreignId('volume_id')->nullable()->constrained('product_volumes')->nullOnDelete();
            $table->string('volume_size', 60)->nullable();
            $table->string('contact', 160);
            $table->string('channel', 20)->default('sms');
            $table->string('status', 20)->default('waiting')->index();
            $table->string('created_at_label', 60)->default('');
            $table->timestamps();
        });

        Schema::create('product_questions', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('author', 120);
            $table->text('question');
            $table->text('answer')->nullable();
            $table->string('created_at_label', 60)->default('');
            $table->string('answered_at_label', 60)->nullable();
            $table->string('status', 20)->default('pending')->index();
            $table->timestamps();
        });

        Schema::create('custom_forms', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('slug', 120)->unique();
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->string('status', 20)->default('active');
            $table->string('submit_label', 80)->default('ارسال');
            $table->text('success_message');
            $table->string('redirect_url', 512)->nullable();
            $table->boolean('redirect_new_tab')->default(false);
            $table->json('webhook_ids')->nullable();
            $table->json('fields');
            $table->timestamps();
        });

        Schema::create('form_submissions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('custom_form_id')->constrained('custom_forms')->cascadeOnDelete();
            $table->string('form_slug', 120)->index();
            $table->string('form_title', 200);
            $table->json('data');
            $table->string('status', 24)->default('unread')->index();
            $table->text('admin_note')->nullable();
            $table->timestamps();
        });

        Schema::create('webhook_endpoints', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('name', 120);
            $table->string('url', 512);
            $table->boolean('active')->default(true)->index();
            $table->json('events');
            $table->string('format', 40)->default('standard_json');
            $table->json('included_sections');
            $table->json('custom_headers')->nullable();
            $table->text('secret_token_encrypted')->nullable();
            $table->unsignedTinyInteger('retry_count')->default(1);
            $table->timestamps();
        });

        Schema::create('webhook_delivery_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('webhook_endpoint_id')->constrained('webhook_endpoints')->cascadeOnDelete();
            $table->string('event', 60);
            $table->string('target_url', 512);
            $table->string('status', 24);
            $table->unsignedSmallInteger('http_status')->nullable();
            $table->unsignedInteger('duration_ms')->default(0);
            $table->longText('request_payload_json');
            $table->text('response_snippet')->nullable();
            $table->unsignedTinyInteger('attempt_count')->default(1);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_delivery_logs');
        Schema::dropIfExists('webhook_endpoints');
        Schema::dropIfExists('form_submissions');
        Schema::dropIfExists('custom_forms');
        Schema::dropIfExists('product_questions');
        Schema::dropIfExists('stock_alerts');
    }
};
