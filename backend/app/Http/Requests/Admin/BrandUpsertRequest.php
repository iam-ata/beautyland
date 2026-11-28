<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Services\Support\RichHtmlSanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class BrandUpsertRequest extends FormRequest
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
        $param = $this->route('brand');
        $ignoreId = $param instanceof \App\Models\Brand ? $param->id : null;

        return [
            'slug' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9\-]+$/', Rule::unique('brands', 'slug')->ignore($ignoreId)],
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'name_en' => ['required', 'string', 'min:2', 'max:120'],
            'country' => ['nullable', 'string', 'max:80'],
            'logo' => ['nullable', 'string', 'max:512'],
            'is_luxury' => ['sometimes', 'boolean'],
            'bio' => ['nullable', 'string', 'max:3000'],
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
            'name' => (string) $v['name'],
            'name_en' => (string) $v['name_en'],
            'country' => (string) ($v['country'] ?? ''),
            'logo' => RichHtmlSanitizer::sanitizeUrl(is_string($v['logo'] ?? null) ? $v['logo'] : null) ?? '/dow-assets/brand-schon.webp',
            'is_luxury' => (bool) ($v['is_luxury'] ?? false),
            'bio' => isset($v['bio']) && is_string($v['bio']) ? strip_tags($v['bio']) : null,
        ];
    }
}
