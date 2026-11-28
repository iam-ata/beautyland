<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $product_id
 * @property string|null $external_id
 * @property string $size
 * @property int $price
 * @property int $stock
 * @property int $reserved_stock
 * @property int $sort_order
 */
final class ProductVolume extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'product_id',
        'external_id',
        'size',
        'price',
        'stock',
        'reserved_stock',
        'sort_order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'stock' => 'integer',
            'reserved_stock' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
