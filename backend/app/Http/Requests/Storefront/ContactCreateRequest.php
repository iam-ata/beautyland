<?php

declare(strict_types=1);

namespace App\Http\Requests\Storefront;

use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;

final class ContactCreateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $phone = $this->input('phone');
        if (is_string($phone)) {
            $this->merge(['phone' => PersianDigitNormalizer::normalizeMobile($phone)]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^0\d{9,10}$/'],
            'note' => ['required', 'string', 'min:5', 'max:3000'],
        ];
    }
}
