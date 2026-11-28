<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Services\Support\RichHtmlSanitizer;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class CustomPageUpsertRequest extends FormRequest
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
        $param = $this->route('page');
        $ignoreId = $param instanceof \App\Models\CustomPage ? $param->id : null;

        return [
            'slug' => ['required', 'string', 'max:160', 'regex:/^[a-z0-9\-]+$/', Rule::unique('custom_pages', 'slug')->ignore($ignoreId)],
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'subtitle' => ['nullable', 'string', 'max:512'],
            'status' => ['sometimes', 'string', Rule::in(['published', 'draft', 'scheduled'])],
            'publish_at' => ['nullable', 'date'],
            'unpublish_at' => ['nullable', 'date'],
            'template' => ['sometimes', 'string', 'max:40'],
            'route_mode' => ['sometimes', 'string', Rule::in(['page', 'root'])],
            'template_data' => ['nullable', 'array'],
            'show_in_footer' => ['sometimes', 'boolean'],
            'blocks' => ['nullable', 'array'],
            'seo_meta' => ['nullable', 'array'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function payload(): array
    {
        $v = $this->validated();
        $blocks = is_array($v['blocks'] ?? null) ? $v['blocks'] : null;

        if ($blocks !== null) {
            foreach ($blocks as $idx => $block) {
                if (is_array($block) && isset($block['html']) && is_string($block['html'])) {
                    $blocks[$idx]['html'] = RichHtmlSanitizer::sanitize($block['html']);
                }
            }
        }

        return [
            'slug' => (string) $v['slug'],
            'title' => (string) $v['title'],
            'subtitle' => isset($v['subtitle']) && is_string($v['subtitle']) ? strip_tags($v['subtitle']) : null,
            'status' => (string) ($v['status'] ?? 'published'),
            'publish_at' => isset($v['publish_at']) && is_string($v['publish_at']) ? CarbonImmutable::parse($v['publish_at']) : null,
            'unpublish_at' => isset($v['unpublish_at']) && is_string($v['unpublish_at']) ? CarbonImmutable::parse($v['unpublish_at']) : null,
            'template' => (string) ($v['template'] ?? 'blocks'),
            'route_mode' => (string) ($v['route_mode'] ?? 'page'),
            'template_data' => is_array($v['template_data'] ?? null) ? $v['template_data'] : null,
            'show_in_footer' => (bool) ($v['show_in_footer'] ?? false),
            'blocks' => $blocks,
            'seo_meta' => is_array($v['seo_meta'] ?? null) ? $v['seo_meta'] : null,
            'updated_at_label' => date('Y/m/d'),
        ];
    }
}
