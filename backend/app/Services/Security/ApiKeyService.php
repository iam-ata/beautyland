<?php

declare(strict_types=1);

namespace App\Services\Security;

use App\Enums\ApiKeyScope;
use App\Models\ApiKey;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;

final class ApiKeyService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {
    }

    /**
     * @param  list<string>  $scopes
     * @param  list<string>|null  $allowedIps
     * @return array{api_key: ApiKey, plain_key: string, plain_hmac_secret: string|null}
     */
    public function create(
        string $name,
        string $environment,
        array $scopes,
        ?array $allowedIps,
        int $rateLimitPerMinute,
        bool $requireHmac,
        ?CarbonInterface $expiresAt,
        User $actor,
        ?Request $request = null,
    ): array {
        $envPrefix = $environment === 'test' ? 'bl_test_' : 'bl_live_';
        $plainKey = $envPrefix.bin2hex(random_bytes(16));
        $plainHmac = $requireHmac ? bin2hex(random_bytes(24)) : null;

        $validScopes = $this->sanitizeScopes($scopes);

        $record = new ApiKey([
            'name' => $name,
            'environment' => $environment === 'test' ? 'test' : 'live',
            'scopes' => $validScopes,
            'allowed_ips' => $allowedIps,
            'rate_limit_per_minute' => max(1, $rateLimitPerMinute),
            'require_hmac' => $requireHmac,
            'expires_at' => $expiresAt,
        ]);
        $record->key_prefix = substr($plainKey, 0, 12);
        $record->key_hash = hash('sha256', $plainKey);
        $record->hmac_secret_encrypted = $plainHmac;
        $record->created_by = $actor->id;
        $record->save();

        $this->auditLogger->record(
            actor: $actor,
            action: 'api_key.created',
            targetType: 'api_key',
            targetId: (string) $record->id,
            summary: 'ایجاد کلید API جدید: '.$name,
            metadata: ['environment' => $record->environment, 'scopes' => $validScopes, 'require_hmac' => $requireHmac],
            request: $request,
        );

        return [
            'api_key' => $record,
            'plain_key' => $plainKey,
            'plain_hmac_secret' => $plainHmac,
        ];
    }

    /**
     * @return array{api_key: ApiKey, plain_key: string, plain_hmac_secret: string|null}
     */
    public function rotate(ApiKey $key, User $actor, ?Request $request = null): array
    {
        $envPrefix = $key->environment === 'test' ? 'bl_test_' : 'bl_live_';
        $plainKey = $envPrefix.bin2hex(random_bytes(16));
        $plainHmac = $key->require_hmac ? bin2hex(random_bytes(24)) : null;

        $key->key_prefix = substr($plainKey, 0, 12);
        $key->key_hash = hash('sha256', $plainKey);
        if ($key->require_hmac) {
            $key->hmac_secret_encrypted = $plainHmac;
        }
        $key->revoked_at = null;
        $key->save();

        $this->auditLogger->record(
            actor: $actor,
            action: 'api_key.rotated',
            targetType: 'api_key',
            targetId: (string) $key->id,
            summary: 'چرخش کلید API: '.$key->name,
            request: $request,
        );

        return [
            'api_key' => $key,
            'plain_key' => $plainKey,
            'plain_hmac_secret' => $plainHmac,
        ];
    }

    public function revoke(ApiKey $key, User $actor, ?Request $request = null): ApiKey
    {
        $key->revoked_at = now();
        $key->save();

        $this->auditLogger->record(
            actor: $actor,
            action: 'api_key.revoked',
            targetType: 'api_key',
            targetId: (string) $key->id,
            summary: 'لغو کلید API: '.$key->name,
            request: $request,
        );

        return $key;
    }

    /**
     * @param  list<string>  $scopes
     * @return list<string>
     */
    private function sanitizeScopes(array $scopes): array
    {
        $allowed = array_map(static fn (ApiKeyScope $case): string => $case->value, ApiKeyScope::cases());
        $filtered = array_values(array_unique(array_filter(
            $scopes,
            static fn (string $scope): bool => in_array($scope, $allowed, true),
        )));

        return $filtered !== [] ? $filtered : [ApiKeyScope::CatalogRead->value];
    }
}
