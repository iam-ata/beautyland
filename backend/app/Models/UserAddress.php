<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property string|null $external_id
 * @property string $label
 * @property string $full_name
 * @property string $mobile
 * @property string $province
 * @property string $city
 * @property string $address
 * @property string $postal_code
 * @property bool $is_default
 */
final class UserAddress extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'label',
        'full_name',
        'mobile',
        'province',
        'city',
        'address',
        'postal_code',
        'is_default',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
