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
 * @property string|null $subtitle
 * @property PublishStatus $status
 * @property \Carbon\CarbonInterface|null $publish_at
 * @property \Carbon\CarbonInterface|null $unpublish_at
 * @property string $template
 * @property string $route_mode
 * @property array<string, mixed>|null $template_data
 * @property bool $show_in_footer
 * @property list<array<string, mixed>>|null $blocks
 * @property array<string, mixed>|null $seo_meta
 * @property string $updated_at_label
 */
final class CustomPage extends Model
{
    use SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'slug',
        'title',
        'subtitle',
        'status',
        'publish_at',
        'unpublish_at',
        'template',
        'route_mode',
        'template_data',
        'show_in_footer',
        'blocks',
        'seo_meta',
        'updated_at_label',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => PublishStatus::class,
            'publish_at' => 'datetime',
            'unpublish_at' => 'datetime',
            'template_data' => 'array',
            'show_in_footer' => 'boolean',
            'blocks' => 'array',
            'seo_meta' => 'array',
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
                $q->where('status', PublishStatus::Published)
                    ->orWhere(function (Builder $sched) use ($now): void {
                        $sched->where('status', PublishStatus::Scheduled)
                            ->whereNotNull('publish_at')
                            ->where('publish_at', '<=', $now);
                    });
            })
            ->where(function (Builder $q) use ($now): void {
                $q->whereNull('unpublish_at')->orWhere('unpublish_at', '>', $now);
            });
    }
}
