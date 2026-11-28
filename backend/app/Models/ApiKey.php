<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string $name
 * @property string $key_prefix
 * @property string $key_hash
 * @property string $environment
 * @property list<string> $scopes
 * @property list<string>|null $allowed_ips
 * @property int $rate_limit_per_minute
 * @property string|null $hmac_secret_encrypted
 * @property bool $require_hmac
 * @property \Carbon\CarbonInterface|null $expires_at
 * @property \Carbon\CarbonInterface|null $revoked_at
 * @property \Carbon\CarbonInterface|null $last_used_at
 * @property int|null $created_by
 */
final class ApiKey extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'environment',
        'scopes',
        'allowed_ips',
        'rate_limit_per_minute',
        'require_hmac',
        'expires_at',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'key_hash',
        'hmac_secret_encrypted',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'scopes' => 'array',
            'allowed_ips' => 'array',
            'rate_limit_per_minute' => 'integer',
            'hmac_secret_encrypted' => 'encrypted',
            'require_hmac' => 'boolean',
            'expires_at' => 'datetime',
            'revoked_at' => 'datetime',
            'last_used_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function hasScope(string $scope): bool
    {
        $scopes = $this->scopes;

        return in_array('admin:all', $scopes, true) || in_array($scope, $scopes, true);
    }

    public function isUsable(): bool
    {
        if ($this->revoked_at !== null) {
            return false;
        }

        if ($this->expires_at !== null && $this->expires_at->isPast()) {
            return false;
        }

        return true;
    }
}
