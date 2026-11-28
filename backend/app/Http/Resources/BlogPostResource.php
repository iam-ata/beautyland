<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\BlogPost;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin BlogPost
 */
final class BlogPostResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'external_id' => $this->external_id,
            'slug' => $this->slug,
            'title' => $this->title,
            'excerpt' => $this->excerpt,
            'content' => $this->content ?? [],
            'body_html' => $this->body_html,
            'read_time' => $this->read_time,
            'category' => $this->category,
            'date_label' => $this->date_label,
            'author' => $this->author,
            'image' => $this->image,
            'tags' => $this->tags ?? [],
            'seo_meta' => $this->seo_meta,
            'publish_status' => $this->publish_status->value,
        ];
    }
}
