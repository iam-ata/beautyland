<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PublishStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $slug
 * @property string $title
 * @property string $title_en
 * @property int|null $brand_id
 * @property string $brand_name
 * @property string $brand_en
 * @property int $category_id
 * @property string $category_slug
 * @property string $sub_category_slug
 * @property float $rating
 * @property int $review_count
 * @property bool $in_stock
 * @property int $stock_count
 * @property bool $is_featured
 * @property bool $is_flash_deal
 * @property int $discount_percent
 * @property int $original_price
 * @property int $sale_price
 * @property int|null $cogs
 * @property string|null $expiry_label
 * @property string $thumbnail
 * @property list<string>|null $images
 * @property string|null $short_description
 * @property string|null $description
 * @property list<string>|null $routine_steps
 * @property list<string>|null $inci_tags
 * @property string|null $inci_text
 * @property float|null $safety_score
 * @property list<string>|null $skin_types
 * @property list<string>|null $fragrance_notes
 * @property bool $is_variable
 * @property array<string, mixed>|null $seo_meta
 * @property PublishStatus $publish_status
 * @property \Carbon\CarbonInterface|null $publish_at
 * @property \Carbon\CarbonInterface|null $unpublish_at
 */
final class Product extends Model
{
    use SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'slug',
        'title',
        'title_en',
        'brand_id',
        'brand_name',
        'brand_en',
        'category_id',
        'category_slug',
        'sub_category_slug',
        'in_stock',
        'stock_count',
        'is_featured',
        'is_flash_deal',
        'discount_percent',
        'original_price',
        'sale_price',
        'cogs',
        'expiry_label',
        'thumbnail',
        'images',
        'short_description',
        'description',
        'routine_steps',
        'inci_tags',
        'inci_text',
        'safety_score',
        'skin_types',
        'fragrance_notes',
        'is_variable',
        'seo_meta',
        'publish_status',
        'publish_at',
        'unpublish_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rating' => 'float',
            'review_count' => 'integer',
            'in_stock' => 'boolean',
            'stock_count' => 'integer',
            'is_featured' => 'boolean',
            'is_flash_deal' => 'boolean',
            'discount_percent' => 'integer',
            'original_price' => 'integer',
            'sale_price' => 'integer',
            'cogs' => 'integer',
            'safety_score' => 'float',
            'images' => 'array',
            'routine_steps' => 'array',
            'inci_tags' => 'array',
            'skin_types' => 'array',
            'fragrance_notes' => 'array',
            'is_variable' => 'boolean',
            'seo_meta' => 'array',
            'publish_status' => PublishStatus::class,
            'publish_at' => 'datetime',
            'unpublish_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return BelongsTo<Brand, $this>
     */
    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    /**
     * @return HasMany<ProductShade, $this>
     */
    public function shades(): HasMany
    {
        return $this->hasMany(ProductShade::class)->orderBy('sort_order');
    }

    /**
     * @return HasMany<ProductVolume, $this>
     */
    public function volumes(): HasMany
    {
        return $this->hasMany(ProductVolume::class)->orderBy('sort_order');
    }

    /**
     * @return HasMany<ProductVariant, $this>
     */
    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    /**
     * @return HasMany<Review, $this>
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    /**
     * @return HasMany<ProductQuestion, $this>
     */
    public function questions(): HasMany
    {
        return $this->hasMany(ProductQuestion::class);
    }

    /**
     * Matches src/utils/accounting.ts getProductCogs formula 1:1.
     */
    public function effectiveCogs(): int
    {
        if ($this->cogs !== null && $this->cogs >= 0) {
            return $this->cogs;
        }

        return (int) round($this->sale_price * 0.62);
    }

    public function isPublishedNow(): bool
    {
        $now = now();
        if ($this->publish_status === PublishStatus::Draft) {
            return false;
        }
        if ($this->unpublish_at !== null && $this->unpublish_at->lessThanOrEqualTo($now)) {
            return false;
        }
        if ($this->publish_status === PublishStatus::Scheduled) {
            return $this->publish_at !== null && $this->publish_at->lessThanOrEqualTo($now);
        }

        return true;
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopePublished(Builder $query): Builder
    {
        $now = now();

        return $query
            ->where(function (Builder $q) use ($now): void {
                $q->where('publish_status', PublishStatus::Published)
                    ->orWhere(function (Builder $sched) use ($now): void {
                        $sched->where('publish_status', PublishStatus::Scheduled)
                            ->whereNotNull('publish_at')
                            ->where('publish_at', '<=', $now);
                    });
            })
            ->where(function (Builder $q) use ($now): void {
                $q->whereNull('unpublish_at')->orWhere('unpublish_at', '>', $now);
            });
    }
}
