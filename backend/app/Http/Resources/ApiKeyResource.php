<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\ApiKey;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ApiKey
 */
final class ApiKeyResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'key_prefix' => $this->key_prefix,
            'environment' => $this->environment,
            'scopes' => $this->scopes,
            'allowed_ips' => $this->allowed_ips,
            'rate_limit_per_minute' => $this->rate_limit_per_minute,
            'require_hmac' => $this->require_hmac,
            'expires_at' => $this->expires_at?->toAtomString(),
            'revoked_at' => $this->revoked_at?->toAtomString(),
            'last_used_at' => $this->last_used_at?->toAtomString(),
        ];
    }
}
