<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string|null $external_id
 * @property int $product_id
 * @property string $author
 * @property string $question
 * @property string|null $answer
 * @property string $created_at_label
 * @property string|null $answered_at_label
 * @property string $status
 */
final class ProductQuestion extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'product_id',
        'author',
        'question',
        'answer',
        'created_at_label',
        'answered_at_label',
        'status',
    ];

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
