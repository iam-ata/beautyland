<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string $description
 * @property string $estimated_days
 * @property int $cost
 * @property bool $eligible_for_free_shipping
 * @property bool $enabled
 * @property list<string>|null $allowed_cities
 */
final class ShippingCarrier extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'name',
        'description',
        'estimated_days',
        'cost',
        'eligible_for_free_shipping',
        'enabled',
        'allowed_cities',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cost' => 'integer',
            'eligible_for_free_shipping' => 'boolean',
            'enabled' => 'boolean',
            'allowed_cities' => 'array',
        ];
    }
}
