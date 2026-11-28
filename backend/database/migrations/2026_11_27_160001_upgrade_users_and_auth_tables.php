<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('external_id', 64)->nullable()->unique()->after('id');
            $table->string('mobile', 20)->nullable()->unique()->after('name');
            $table->string('email')->nullable()->change();
            $table->string('username', 80)->nullable()->unique()->after('email');
            $table->string('password')->nullable()->change();
            $table->string('role', 40)->default('customer')->after('password');
            $table->string('status', 20)->default('active')->after('role');
            $table->json('permission_overrides')->nullable()->after('status');
            $table->string('skin_type', 120)->nullable()->after('permission_overrides');
            $table->string('city', 80)->nullable()->after('skin_type');
            $table->text('address')->nullable()->after('city');
            $table->timestamp('otp_last_login_at')->nullable()->after('address');
            $table->softDeletes();

            $table->index(['role', 'status'], 'idx_users_role_status');
        });

        Schema::create('otp_codes', function (Blueprint $table): void {
            $table->id();
            $table->string('mobile', 20)->index();
            $table->string('code_hash');
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->unsignedTinyInteger('max_attempts')->default(5);
            $table->timestamp('expires_at')->index();
            $table->timestamp('consumed_at')->nullable();
            $table->timestamp('locked_until')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });

        Schema::create('api_keys', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('key_prefix', 32)->index();
            $table->char('key_hash', 64)->unique();
            $table->string('environment', 16)->default('live');
            $table->json('scopes');
            $table->json('allowed_ips')->nullable();
            $table->unsignedInteger('rate_limit_per_minute')->default(60);
            $table->text('hmac_secret_encrypted')->nullable();
            $table->boolean('require_hmac')->default(false);
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamp('revoked_at')->nullable()->index();
            $table->timestamp('last_used_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('user_addresses', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('external_id', 64)->nullable()->unique();
            $table->string('label', 80);
            $table->string('full_name', 120);
            $table->string('mobile', 20);
            $table->string('province', 80);
            $table->string('city', 80);
            $table->text('address');
            $table->string('postal_code', 20);
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index(['user_id', 'is_default'], 'idx_user_addresses_default');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_addresses');
        Schema::dropIfExists('api_keys');
        Schema::dropIfExists('otp_codes');

        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('idx_users_role_status');
            $table->dropSoftDeletes();
            $table->dropColumn([
                'external_id',
                'mobile',
                'username',
                'role',
                'status',
                'permission_overrides',
                'skin_type',
                'city',
                'address',
                'otp_last_login_at',
            ]);
        });
    }
};
