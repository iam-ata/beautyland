<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class WebhookEndpointRequest extends FormRequest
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
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'url' => ['required', 'url', 'max:512'],
            'active' => ['sometimes', 'boolean'],
            'events' => ['required', 'array', 'min:1', 'max:20'],
            'events.*' => ['string', 'max:60'],
            'format' => ['sometimes', 'string', Rule::in(['standard_json', 'compact', 'slack'])],
            'included_sections' => ['sometimes', 'array'],
            'custom_headers' => ['nullable', 'array'],
            'secret_token' => ['nullable', 'string', 'max:120'],
            'retry_count' => ['sometimes', 'integer', 'min:1', 'max:3'],
        ];
    }
}
