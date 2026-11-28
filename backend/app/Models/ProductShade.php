<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $product_id
 * @property string|null $external_id
 * @property string $code
 * @property string $name
 * @property string $hex
 * @property string $undertone
 * @property int $stock
 * @property int $reserved_stock
 * @property int $sort_order
 */
final class ProductShade extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'product_id',
        'external_id',
        'code',
        'name',
        'hex',
        'undertone',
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
