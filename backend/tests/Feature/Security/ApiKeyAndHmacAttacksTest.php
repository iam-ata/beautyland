<?php

declare(strict_types=1);

namespace Tests\Feature\Security;

use App\Enums\UserRole;
use App\Models\Order;
use App\Models\User;
use App\Services\Security\ApiKeyService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class ApiKeyAndHmacAttacksTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_api_key_scopes_revocation_cidr_allowlist_anti_spoofing_hmac_and_rate_limits(): void
    {
        $admin = User::query()->where('role', UserRole::SuperAdmin)->firstOrFail();
        $service = app(ApiKeyService::class);

        $created = $service->create(
            name: 'ERP Partner Key',
            environment: 'live',
            scopes: ['catalog:read'],
            allowedIps: ['192.168.10.0/24'],
            rateLimitPerMinute: 3,
            requireHmac: true,
            expiresAt: now()->addDays(10),
            actor: $admin,
        );

        $plainKey = $created['plain_key'];
        $secret = (string) $created['plain_hmac_secret'];
        $keyModel = $created['api_key'];

        // Secret never appears in API Key list endpoint or database hash column
        $adminList = $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/api-keys')->assertOk();
        $this->assertStringNotContainsString($plainKey, $adminList->getContent() ?: '');
        $this->assertStringNotContainsString($secret, $adminList->getContent() ?: '');

        // Missing or wrong key -> 401
        $this->getJson('/api/v1/partner/products')->assertStatus(401);
        $this->withHeader('X-Api-Key', 'bl_live_invalid_00000000000000')->getJson('/api/v1/partner/products')->assertStatus(401);

        // IP restriction cannot be bypassed via spoofed X-Forwarded-For from unauthorized REMOTE_ADDR
        $ts = (string) now()->timestamp;
        $sig = hash_hmac('sha256', $ts.'.GET./api/v1/partner/products.', $secret);
        $this->flushHeaders();
        $this->withHeaders([
            'X-Api-Key' => $plainKey,
            'X-Forwarded-For' => '192.168.10.50',
            'X-Timestamp' => $ts,
            'X-Signature' => $sig,
        ])->withServerVariables(['REMOTE_ADDR' => '10.0.0.9'])
            ->getJson('/api/v1/partner/products')
            ->assertStatus(403);

        // Whitelisted REMOTE_ADDR without HMAC -> 401
        $this->flushHeaders();
        $this->withHeader('X-Api-Key', $plainKey)
            ->withServerVariables(['REMOTE_ADDR' => '192.168.10.22'])
            ->getJson('/api/v1/partner/products')
            ->assertStatus(401);

        // Expired timestamp (>300s skew) -> 401
        $staleTs = (string) (now()->timestamp - 600);
        $staleSig = hash_hmac('sha256', $staleTs.'.GET./api/v1/partner/products.', $secret);
        $this->flushHeaders();
        $this->withHeaders([
            'X-Api-Key' => $plainKey,
            'X-Timestamp' => $staleTs,
            'X-Signature' => $staleSig,
        ])->withServerVariables(['REMOTE_ADDR' => '192.168.10.22'])
            ->getJson('/api/v1/partner/products')
            ->assertStatus(401);

        // Valid whitelisted IP + valid HMAC passes up to rate limit (3/min), 4th -> 429
        for ($i = 0; $i < 3; $i++) {
            $this->flushHeaders();
            $this->withHeaders([
                'X-Api-Key' => $plainKey,
                'X-Timestamp' => $ts,
                'X-Signature' => $sig,
            ])->withServerVariables(['REMOTE_ADDR' => '192.168.10.22'])
                ->getJson('/api/v1/partner/products')
                ->assertOk()
                ->assertHeader('X-RateLimit-Limit', '3');
        }

        $this->flushHeaders();

        $this->withHeaders([
            'X-Api-Key' => $plainKey,
            'X-Timestamp' => $ts,
            'X-Signature' => $sig,
        ])->withServerVariables(['REMOTE_ADDR' => '192.168.10.22'])
            ->getJson('/api/v1/partner/products')
            ->assertStatus(429)
            ->assertHeader('Retry-After');

        // Scope violation: catalog:read key denied orders:write ack endpoint
        $order = Order::query()->firstOrFail();
        $ackBody = '{"ack":true}';
        $ackSig = hash_hmac('sha256', $ts.'.POST./api/v1/partner/orders/'.$order->id.'/ack.'.$ackBody, $secret);
        $this->withHeaders([
            'X-Api-Key' => $plainKey,
            'X-Timestamp' => $ts,
            'X-Signature' => $ackSig,
        ])->withServerVariables(['REMOTE_ADDR' => '192.168.10.22'])
            ->postJson('/api/v1/partner/orders/'.$order->id.'/ack', ['ack' => true])
            ->assertStatus(403);

        // Revoked key fails with 401
        $service->revoke($keyModel, $admin);
        $this->withHeaders([
            'X-Api-Key' => $plainKey,
            'X-Timestamp' => $ts,
            'X-Signature' => $sig,
        ])->withServerVariables(['REMOTE_ADDR' => '192.168.10.22'])
            ->getJson('/api/v1/partner/products')
            ->assertStatus(401);
    }
}
