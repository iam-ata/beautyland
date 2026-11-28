<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string|null $external_id
 * @property int $product_id
 * @property string $product_title
 * @property int|null $shade_id
 * @property string|null $shade_name
 * @property int|null $volume_id
 * @property string|null $volume_size
 * @property string $contact
 * @property string $channel
 * @property string $status
 * @property string $created_at_label
 */
final class StockAlert extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'product_id',
        'product_title',
        'shade_id',
        'shade_name',
        'volume_id',
        'volume_size',
        'contact',
        'channel',
        'status',
        'created_at_label',
    ];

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
        return $this->belongsTo(ProductShade::class, 'shade_id');
    }

    /**
     * @return BelongsTo<ProductVolume, $this>
     */
    public function volume(): BelongsTo
    {
        return $this->belongsTo(ProductVolume::class, 'volume_id');
    }
}
