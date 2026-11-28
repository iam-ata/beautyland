<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $cart_id
 * @property int $product_id
 * @property int|null $shade_id
 * @property int|null $volume_id
 * @property int $quantity
 */
final class CartItem extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'cart_id',
        'product_id',
        'shade_id',
        'volume_id',
        'quantity',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Cart, $this>
     */
    public function cart(): BelongsTo
    {
        return $this->belongsTo(Cart::class);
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
