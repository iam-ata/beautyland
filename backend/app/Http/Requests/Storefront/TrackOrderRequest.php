<?php

declare(strict_types=1);

namespace App\Http\Requests\Storefront;

use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;

final class TrackOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $orderNumber = $this->input('order_number');
        $mobile = $this->input('mobile');

        $merged = [];
        if (is_string($orderNumber)) {
            $merged['order_number'] = strtoupper(trim(PersianDigitNormalizer::normalize($orderNumber)));
        }
        if (is_string($mobile)) {
            $merged['mobile'] = PersianDigitNormalizer::normalizeMobile($mobile);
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
            'order_number' => ['required', 'string', 'min:4', 'max:40', 'regex:/^[A-Z0-9\-]+$/'],
            'mobile' => ['required', 'string', 'regex:/^09\d{9}$/'],
        ];
    }
}
