<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $order_id
 * @property int|null $product_id
 * @property string $title
 * @property string $sku
 * @property int|null $shade_id
 * @property string|null $shade_name
 * @property int|null $volume_id
 * @property string|null $volume_size
 * @property int $qty
 * @property int $unit_price
 * @property int $unit_cogs
 * @property string $thumbnail
 */
final class OrderItem extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'order_id',
        'product_id',
        'title',
        'sku',
        'shade_id',
        'shade_name',
        'volume_id',
        'volume_size',
        'qty',
        'unit_price',
        'unit_cogs',
        'thumbnail',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'qty' => 'integer',
            'unit_price' => 'integer',
            'unit_cogs' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
