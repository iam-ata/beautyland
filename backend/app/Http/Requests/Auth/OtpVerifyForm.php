<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;

final class OtpVerifyForm extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $mobile = $this->input('mobile');
        $code = $this->input('code');

        $merged = [];
        if (is_string($mobile)) {
            $merged['mobile'] = PersianDigitNormalizer::normalizeMobile($mobile);
        }
        if (is_string($code)) {
            $merged['code'] = preg_replace('/[^\d]/', '', PersianDigitNormalizer::normalize($code)) ?? '';
        }
        if ($merged !== []) {
            $this->merge($merged);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'mobile' => ['required', 'string', 'regex:/^09\d{9}$/'],
            'code' => ['required', 'string', 'regex:/^\d{6}$/'],
        ];
    }
}
