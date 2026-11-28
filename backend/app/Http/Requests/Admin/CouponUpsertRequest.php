<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\CouponType;
use App\Services\Support\JalaliDateConverter;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class CouponUpsertRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $code = $this->input('code');
        if (is_string($code)) {
            $this->merge(['code' => strtoupper(trim(PersianDigitNormalizer::normalize($code)))]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $couponParam = $this->route('coupon');
        $ignoreId = $couponParam instanceof \App\Models\Coupon ? $couponParam->id : null;

        return [
            'code' => ['required', 'string', 'min:3', 'max:64', Rule::unique('coupons', 'code')->ignore($ignoreId)],
            'type' => ['required', 'string', Rule::enum(CouponType::class)],
            'value' => ['required', 'integer', 'min:1'],
            'min_order_amount' => ['sometimes', 'integer', 'min:0'],
            'max_uses' => ['sometimes', 'integer', 'min:1', 'max:1000000'],
            'active' => ['sometimes', 'boolean'],
            'expires_at' => ['nullable', 'string', 'max:40'],
            'description' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function payload(): array
    {
        $v = $this->validated();
        $expiresStr = isset($v['expires_at']) && is_string($v['expires_at']) ? $v['expires_at'] : null;

        return [
            'code' => (string) $v['code'],
            'type' => CouponType::from((string) $v['type']),
            'value' => (int) $v['value'],
            'min_order_amount' => (int) ($v['min_order_amount'] ?? 0),
            'max_uses' => (int) ($v['max_uses'] ?? 100),
            'active' => (bool) ($v['active'] ?? true),
            'expires_at' => $expiresStr,
            'expires_at_utc' => JalaliDateConverter::parseExpiryOrIso($expiresStr),
            'description' => (string) ($v['description'] ?? ''),
        ];
    }
}
