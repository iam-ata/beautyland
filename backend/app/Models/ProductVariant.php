<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $product_id
 * @property string|null $external_id
 * @property string $sku
 * @property string $name
 * @property int $price
 * @property int $stock
 * @property int|null $shade_id
 * @property int|null $volume_id
 */
final class ProductVariant extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'product_id',
        'external_id',
        'sku',
        'name',
        'price',
        'stock',
        'shade_id',
        'volume_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'stock' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * @return BelongsTo<ProductShade, $this>
     */
    public function shade(): BelongsTo
    {
        return $this->belongsTo(ProductShade::class);
    }

    /**
     * @return BelongsTo<ProductVolume, $this>
     */
    public function volume(): BelongsTo
    {
        return $this->belongsTo(ProductVolume::class);
    }
}
