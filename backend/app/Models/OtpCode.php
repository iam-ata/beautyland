<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $mobile
 * @property string $code_hash
 * @property int $attempts
 * @property int $max_attempts
 * @property \Carbon\CarbonInterface $expires_at
 * @property \Carbon\CarbonInterface|null $consumed_at
 * @property \Carbon\CarbonInterface|null $locked_until
 * @property string|null $ip_address
 */
final class OtpCode extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'mobile',
        'code_hash',
        'attempts',
        'max_attempts',
        'expires_at',
        'consumed_at',
        'locked_until',
        'ip_address',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'code_hash',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'attempts' => 'integer',
            'max_attempts' => 'integer',
            'expires_at' => 'datetime',
            'consumed_at' => 'datetime',
            'locked_until' => 'datetime',
        ];
    }
}
