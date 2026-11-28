<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $slug
 * @property string $name
 * @property string $name_en
 * @property string $country
 * @property string $logo
 * @property int $product_count
 * @property bool $is_luxury
 * @property string|null $bio
 */
final class Brand extends Model
{
    use SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'slug',
        'name',
        'name_en',
        'country',
        'logo',
        'is_luxury',
        'bio',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'product_count' => 'integer',
            'is_luxury' => 'boolean',
        ];
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
