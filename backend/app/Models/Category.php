<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PublishStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $slug
 * @property string $title
 * @property string $title_en
 * @property string $icon_name
 * @property string $image
 * @property string|null $cover_image
 * @property string|null $icon_img
 * @property string $color
 * @property string|null $tile_bg
 * @property string|null $badge_text
 * @property string|null $short_desc
 * @property string|null $description_html
 * @property bool $show_in_home_carousel
 * @property int $product_count
 * @property array<string, mixed>|null $seo_meta
 * @property PublishStatus $publish_status
 * @property \Carbon\CarbonInterface|null $publish_at
 * @property \Carbon\CarbonInterface|null $unpublish_at
 * @property int $sort_order
 */
final class Category extends Model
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
        'icon_name',
        'image',
        'cover_image',
        'icon_img',
        'color',
        'tile_bg',
        'badge_text',
        'short_desc',
        'description_html',
        'show_in_home_carousel',
        'seo_meta',
        'publish_status',
        'publish_at',
        'unpublish_at',
        'sort_order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'show_in_home_carousel' => 'boolean',
            'product_count' => 'integer',
            'seo_meta' => 'array',
            'publish_status' => PublishStatus::class,
            'publish_at' => 'datetime',
            'unpublish_at' => 'datetime',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return HasMany<SubCategory, $this>
     */
    public function subCategories(): HasMany
    {
        return $this->hasMany(SubCategory::class)->orderBy('sort_order');
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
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
