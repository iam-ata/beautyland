<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\DTOs\CreateApiKeyData;
use App\Enums\ApiKeyScope;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class ApiKeyCreateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'environment' => ['sometimes', 'string', Rule::in(['live', 'test'])],
            'scopes' => ['required', 'array', 'min:1', 'max:20'],
            'scopes.*' => ['required', 'string', Rule::enum(ApiKeyScope::class)],
            'allowed_ips' => ['nullable', 'array', 'max:30'],
            'allowed_ips.*' => ['string', 'max:64'],
            'rate_limit_per_minute' => ['sometimes', 'integer', 'min:1', 'max:5000'],
            'require_hmac' => ['sometimes', 'boolean'],
            'expires_at' => ['nullable', 'date'],
        ];
    }

    public function toDto(): CreateApiKeyData
    {
        $v = $this->validated();

        $scopes = array_values(array_filter(is_array($v['scopes'] ?? null) ? $v['scopes'] : [], 'is_string'));
        $ipsRaw = $v['allowed_ips'] ?? null;
        $ips = is_array($ipsRaw) ? array_values(array_filter($ipsRaw, 'is_string')) : null;

        return new CreateApiKeyData(
            name: (string) $v['name'],
            environment: (string) ($v['environment'] ?? 'live'),
            scopes: $scopes,
            allowedIps: $ips,
            rateLimitPerMinute: (int) ($v['rate_limit_per_minute'] ?? 60),
            requireHmac: (bool) ($v['require_hmac'] ?? false),
            expiresAt: isset($v['expires_at']) && is_string($v['expires_at']) ? CarbonImmutable::parse($v['expires_at']) : null,
        );
    }
}
