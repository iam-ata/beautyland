<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;

final class OtpRequestForm extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $raw = $this->input('mobile');
        if (is_string($raw)) {
            $this->merge(['mobile' => PersianDigitNormalizer::normalizeMobile($raw)]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'mobile' => ['required', 'string', 'regex:/^09\d{9}$/'],
        ];
    }
}
