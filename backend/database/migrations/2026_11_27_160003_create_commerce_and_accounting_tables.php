<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::create('carts', function (Blueprint $table): void {
            $table->id();
            $table->string('guest_token', 80)->nullable()->unique();
            $table->foreignId('user_id')->nullable()->unique()->constrained('users')->cascadeOnDelete();
            $table->string('coupon_code', 64)->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('cart_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('shade_id')->nullable()->constrained('product_shades')->nullOnDelete();
            $table->foreignId('volume_id')->nullable()->constrained('product_volumes')->nullOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->timestamps();

            $table->unique(['cart_id', 'product_id', 'shade_id', 'volume_id'], 'uq_cart_item_variant');
        });

        Schema::create('wishlists', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('guest_token', 80)->nullable()->index();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'product_id'], 'uq_wishlist_user_prod');
            $table->unique(['guest_token', 'product_id'], 'uq_wishlist_guest_prod');
        });

        Schema::create('coupons', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('code', 64)->unique();
            $table->string('type', 16)->default('percent');
            $table->unsignedBigInteger('value')->default(0);
            $table->unsignedBigInteger('min_order_amount')->default(0);
            $table->unsignedInteger('max_uses')->default(100);
            $table->unsignedInteger('used_count')->default(0);
            $table->boolean('active')->default(true)->index();
            $table->string('expires_at', 40)->nullable();
            $table->timestamp('expires_at_utc')->nullable()->index();
            $table->string('description', 255)->default('');
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('order_number', 40)->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('customer_name', 120);
            $table->string('mobile', 20)->index();
            $table->string('email', 160)->nullable();
            $table->string('province', 80);
            $table->string('city', 80);
            $table->text('address');
            $table->string('postal_code', 20);
            $table->unsignedBigInteger('subtotal')->default(0);
            $table->unsignedBigInteger('discount')->default(0);
            $table->string('coupon_code', 64)->nullable();
            $table->unsignedBigInteger('shipping_cost')->default(0);
            $table->unsignedBigInteger('vat_amount')->default(0);
            $table->unsignedBigInteger('gateway_fee')->default(0);
            $table->unsignedBigInteger('total')->default(0);
            $table->string('payment_method', 40)->default('online');
            $table->string('gateway_code', 40)->default('sep');
            $table->string('gateway_title', 120)->nullable();
            $table->string('shipping_method', 40)->default('pishtaz');
            $table->string('shipping_title', 120)->nullable();
            $table->string('status', 24)->default('pending');
            $table->string('tracking_code', 80)->default('');
            $table->text('notes')->nullable();
            $table->string('settlement_status', 20)->default('pending');
            $table->json('cancel_return_request')->nullable();
            $table->boolean('stock_restored')->default(false);
            $table->timestamp('reservation_expires_at')->nullable()->index();
            $table->string('source', 20)->default('checkout');
            $table->string('receipt_media_url', 512)->nullable();
            $table->string('shamsi_created_at', 80)->default('');
            $table->date('iso_date')->index();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['user_id', 'created_at'], 'idx_orders_user_created');
            $table->index(['status', 'created_at'], 'idx_orders_status_created');
            $table->index(['iso_date', 'status'], 'idx_orders_date_status');
        });

        Schema::create('order_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('title', 255);
            $table->string('sku', 80)->default('');
            $table->foreignId('shade_id')->nullable()->constrained('product_shades')->nullOnDelete();
            $table->string('shade_name', 120)->nullable();
            $table->foreignId('volume_id')->nullable()->constrained('product_volumes')->nullOnDelete();
            $table->string('volume_size', 60)->nullable();
            $table->unsignedInteger('qty')->default(1);
            $table->unsignedBigInteger('unit_price')->default(0);
            $table->unsignedBigInteger('unit_cogs')->default(0);
            $table->string('thumbnail', 512)->default('');
            $table->timestamps();

            $table->index(['order_id', 'product_id'], 'idx_order_items_ord_prod');
        });

        Schema::create('payment_transactions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('gateway_code', 40);
            $table->string('authority_or_ref', 120)->nullable()->index();
            $table->string('reference_id', 120)->nullable()->unique();
            $table->unsignedBigInteger('amount');
            $table->string('status', 24)->default('pending')->index();
            $table->timestamp('verified_at')->nullable();
            $table->json('raw_payload')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_reservations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('shade_id')->nullable()->constrained('product_shades')->nullOnDelete();
            $table->foreignId('volume_id')->nullable()->constrained('product_volumes')->nullOnDelete();
            $table->unsignedInteger('qty');
            $table->timestamp('expires_at')->index();
            $table->timestamp('released_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('idempotency_keys', function (Blueprint $table): void {
            $table->id();
            $table->string('actor_key', 120);
            $table->string('endpoint', 120);
            $table->string('idempotency_key', 128);
            $table->char('request_hash', 64);
            $table->unsignedSmallInteger('response_status')->nullable();
            $table->longText('response_body')->nullable();
            $table->timestamp('expires_at')->index();
            $table->timestamps();

            $table->unique(['actor_key', 'endpoint', 'idempotency_key'], 'uq_idempotency_actor_ep_key');
        });

        Schema::create('ledger_entries', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('date_label', 60);
            $table->date('iso_date')->index();
            $table->string('type', 16)->index();
            $table->string('category', 80);
            $table->string('title', 200);
            $table->unsignedBigInteger('amount');
            $table->string('method', 60);
            $table->string('reference', 80)->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('daily_financial_summaries', function (Blueprint $table): void {
            $table->date('date')->primary();
            $table->unsignedInteger('active_order_count')->default(0);
            $table->unsignedInteger('cancelled_order_count')->default(0);
            $table->unsignedBigInteger('gross_merchandise_sales')->default(0);
            $table->unsignedBigInteger('total_discounts')->default(0);
            $table->unsignedBigInteger('shipping_collected')->default(0);
            $table->unsignedBigInteger('vat_collected')->default(0);
            $table->unsignedBigInteger('total_recognized_sales')->default(0);
            $table->unsignedBigInteger('settled_sales')->default(0);
            $table->unsignedBigInteger('total_cogs')->default(0);
            $table->unsignedBigInteger('total_gateway_fees')->default(0);
            $table->unsignedBigInteger('manual_income')->default(0);
            $table->unsignedBigInteger('manual_expenses')->default(0);
            $table->timestamp('updated_at')->nullable();
        });

        Schema::create('payment_gateways', function (Blueprint $table): void {
            $table->id();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('code', 40)->unique();
            $table->string('title', 120);
            $table->string('description', 255)->default('');
            $table->boolean('enabled')->default(true);
            $table->boolean('is_default')->default(false);
            $table->string('mode', 16)->default('live');
            $table->string('merchant_id', 120)->default('');
            $table->string('terminal_id', 120)->nullable();
            $table->text('secret_key_encrypted')->nullable();
            $table->string('card_number', 40)->nullable();
            $table->string('iban', 40)->nullable();
            $table->string('account_holder', 120)->nullable();
            $table->decimal('fee_pct', 5, 2)->default(0);
            $table->unsignedBigInteger('min_order_amount')->default(0);
            $table->unsignedBigInteger('max_order_amount')->default(0);
            $table->string('badge_text', 40)->nullable();
            $table->string('last_tested_at', 40)->nullable();
            $table->string('last_test_status', 20)->nullable();
            $table->timestamps();
        });

        Schema::create('shipping_carriers', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name', 120);
            $table->string('description', 255)->default('');
            $table->string('estimated_days', 80)->default('');
            $table->unsignedBigInteger('cost')->default(0);
            $table->boolean('eligible_for_free_shipping')->default(true);
            $table->boolean('enabled')->default(true);
            $table->json('allowed_cities')->nullable();
            $table->timestamps();
        });

        Schema::create('sms_templates', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('event', 40)->unique();
            $table->string('label', 160);
            $table->boolean('enabled')->default(true);
            $table->text('template');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sms_templates');
        Schema::dropIfExists('shipping_carriers');
        Schema::dropIfExists('payment_gateways');
        Schema::dropIfExists('daily_financial_summaries');
        Schema::dropIfExists('ledger_entries');
        Schema::dropIfExists('idempotency_keys');
        Schema::dropIfExists('stock_reservations');
        Schema::dropIfExists('payment_transactions');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('wishlists');
        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('carts');
    }
};
