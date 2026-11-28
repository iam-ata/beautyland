<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PublishStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $slug
 * @property string $title
 * @property string $excerpt
 * @property list<string>|null $content
 * @property string|null $body_html
 * @property string $read_time
 * @property string $category
 * @property string $date_label
 * @property string $author
 * @property string $image
 * @property list<string>|null $tags
 * @property array<string, mixed>|null $seo_meta
 * @property PublishStatus $publish_status
 * @property \Carbon\CarbonInterface|null $publish_at
 * @property \Carbon\CarbonInterface|null $unpublish_at
 */
final class BlogPost extends Model
{
    use SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'slug',
        'title',
        'excerpt',
        'content',
        'body_html',
        'read_time',
        'category',
        'date_label',
        'author',
        'image',
        'tags',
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
            'content' => 'array',
            'tags' => 'array',
            'seo_meta' => 'array',
            'publish_status' => PublishStatus::class,
            'publish_at' => 'datetime',
            'unpublish_at' => 'datetime',
        ];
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
