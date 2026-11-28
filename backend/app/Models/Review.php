<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ReviewStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string|null $external_id
 * @property int $product_id
 * @property int|null $user_id
 * @property string $author
 * @property int $rating
 * @property string $date_label
 * @property string $comment
 * @property bool $is_buyer_verified
 * @property string|null $shade_used
 * @property ReviewStatus $status
 * @property string|null $admin_reply
 */
final class Review extends Model
{
    /**
     * Excludes `is_buyer_verified`, `status`, and `admin_reply` from direct mass assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'product_id',
        'author',
        'rating',
        'date_label',
        'comment',
        'shade_used',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'is_buyer_verified' => 'boolean',
            'status' => ReviewStatus::class,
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
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
