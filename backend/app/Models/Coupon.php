<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\CouponType;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $code
 * @property CouponType $type
 * @property int $value
 * @property int $min_order_amount
 * @property int $max_uses
 * @property int $used_count
 * @property bool $active
 * @property string|null $expires_at
 * @property \Carbon\CarbonInterface|null $expires_at_utc
 * @property string $description
 */
final class Coupon extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'code',
        'type',
        'value',
        'min_order_amount',
        'max_uses',
        'active',
        'expires_at',
        'expires_at_utc',
        'description',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => CouponType::class,
            'value' => 'integer',
            'min_order_amount' => 'integer',
            'max_uses' => 'integer',
            'used_count' => 'integer',
            'active' => 'boolean',
            'expires_at_utc' => 'datetime',
        ];
    }
}
