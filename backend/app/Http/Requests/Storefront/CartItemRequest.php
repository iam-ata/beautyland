<?php

declare(strict_types=1);

namespace App\Http\Requests\Storefront;

use Illuminate\Foundation\Http\FormRequest;

final class CartItemRequest extends FormRequest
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
            'product_id' => ['required', 'integer', 'min:1'],
            'shade_id' => ['nullable', 'integer', 'min:1'],
            'volume_id' => ['nullable', 'integer', 'min:1'],
            'qty' => ['sometimes', 'integer', 'min:1', 'max:20'],
        ];
    }
}
