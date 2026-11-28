<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\PublishStatus;
use App\Services\Support\RichHtmlSanitizer;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class BlogPostUpsertRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $param = $this->route('post');
        $ignoreId = $param instanceof \App\Models\BlogPost ? $param->id : null;

        return [
            'slug' => ['required', 'string', 'max:180', 'regex:/^[a-z0-9\-]+$/', Rule::unique('blog_posts', 'slug')->ignore($ignoreId)],
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'excerpt' => ['required', 'string', 'min:5', 'max:1500'],
            'content' => ['nullable', 'array'],
            'body_html' => ['nullable', 'string', 'max:50000'],
            'read_time' => ['nullable', 'string', 'max:40'],
            'category' => ['required', 'string', 'max:80'],
            'date_label' => ['nullable', 'string', 'max:60'],
            'author' => ['required', 'string', 'max:120'],
            'image' => ['nullable', 'string', 'max:512'],
            'tags' => ['nullable', 'array', 'max:20'],
            'seo_meta' => ['nullable', 'array'],
            'publish_status' => ['sometimes', 'string', Rule::enum(PublishStatus::class)],
            'publish_at' => ['nullable', 'date'],
            'unpublish_at' => ['nullable', 'date'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function payload(): array
    {
        $v = $this->validated();

        return [
            'slug' => (string) $v['slug'],
            'title' => (string) $v['title'],
            'excerpt' => strip_tags((string) $v['excerpt']),
            'content' => is_array($v['content'] ?? null) ? $v['content'] : [],
            'body_html' => isset($v['body_html']) && is_string($v['body_html']) ? RichHtmlSanitizer::sanitize($v['body_html']) : null,
            'read_time' => (string) ($v['read_time'] ?? '۵ دقیقه'),
            'category' => (string) $v['category'],
            'date_label' => (string) ($v['date_label'] ?? date('Y/m/d')),
            'author' => (string) $v['author'],
            'image' => RichHtmlSanitizer::sanitizeUrl(is_string($v['image'] ?? null) ? $v['image'] : null) ?? '/dow-assets/blog-1.webp',
            'tags' => is_array($v['tags'] ?? null) ? array_values(array_filter($v['tags'], 'is_string')) : [],
            'seo_meta' => is_array($v['seo_meta'] ?? null) ? $v['seo_meta'] : null,
            'publish_status' => PublishStatus::from((string) ($v['publish_status'] ?? PublishStatus::Published->value)),
            'publish_at' => isset($v['publish_at']) && is_string($v['publish_at']) ? CarbonImmutable::parse($v['publish_at']) : null,
            'unpublish_at' => isset($v['unpublish_at']) && is_string($v['unpublish_at']) ? CarbonImmutable::parse($v['unpublish_at']) : null,
        ];
    }
}
