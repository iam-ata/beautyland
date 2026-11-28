<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $category_id
 * @property string|null $external_id
 * @property string $slug
 * @property string $title
 * @property string $title_en
 * @property int $product_count
 * @property list<string>|null $items
 * @property int $sort_order
 */
final class SubCategory extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'category_id',
        'external_id',
        'slug',
        'title',
        'title_en',
        'product_count',
        'items',
        'sort_order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'product_count' => 'integer',
            'items' => 'array',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
