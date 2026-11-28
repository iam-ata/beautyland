<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\PublishStatus;
use App\Services\Support\RichHtmlSanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class CategoryUpsertRequest extends FormRequest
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
        $param = $this->route('category');
        $ignoreId = $param instanceof \App\Models\Category ? $param->id : null;

        return [
            'slug' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9\-]+$/', Rule::unique('categories', 'slug')->ignore($ignoreId)],
            'title' => ['required', 'string', 'min:2', 'max:160'],
            'title_en' => ['nullable', 'string', 'max:160'],
            'icon_name' => ['nullable', 'string', 'max:60'],
            'image' => ['nullable', 'string', 'max:512'],
            'cover_image' => ['nullable', 'string', 'max:512'],
            'color' => ['nullable', 'string', 'max:120'],
            'short_desc' => ['nullable', 'string', 'max:512'],
            'description_html' => ['nullable', 'string', 'max:15000'],
            'show_in_home_carousel' => ['sometimes', 'boolean'],
            'seo_meta' => ['nullable', 'array'],
            'publish_status' => ['sometimes', 'string', Rule::enum(PublishStatus::class)],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:9999'],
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
            'title_en' => (string) ($v['title_en'] ?? ''),
            'icon_name' => (string) ($v['icon_name'] ?? 'Sparkles'),
            'image' => RichHtmlSanitizer::sanitizeUrl(is_string($v['image'] ?? null) ? $v['image'] : null) ?? '',
            'cover_image' => RichHtmlSanitizer::sanitizeUrl(is_string($v['cover_image'] ?? null) ? $v['cover_image'] : null),
            'color' => (string) ($v['color'] ?? 'from-pink-500/10 to-rose-500/20'),
            'short_desc' => isset($v['short_desc']) && is_string($v['short_desc']) ? strip_tags($v['short_desc']) : null,
            'description_html' => isset($v['description_html']) && is_string($v['description_html']) ? RichHtmlSanitizer::sanitize($v['description_html']) : null,
            'show_in_home_carousel' => (bool) ($v['show_in_home_carousel'] ?? true),
            'seo_meta' => is_array($v['seo_meta'] ?? null) ? $v['seo_meta'] : null,
            'publish_status' => PublishStatus::from((string) ($v['publish_status'] ?? PublishStatus::Published->value)),
            'sort_order' => (int) ($v['sort_order'] ?? 0),
        ];
    }
}
