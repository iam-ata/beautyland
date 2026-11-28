<?php

declare(strict_types=1);

namespace App\Http\Requests\Storefront;

use App\DTOs\AddressUpsertData;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class AddressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $mobile = $this->input('mobile');
        $postal = $this->input('postal_code');
        $merged = [];
        if (is_string($mobile)) {
            $merged['mobile'] = PersianDigitNormalizer::normalizeMobile($mobile);
        }
        if (is_string($postal)) {
            $merged['postal_code'] = PersianDigitNormalizer::normalize(trim($postal));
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
            'label' => ['required', 'string', 'min:1', 'max:80'],
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'mobile' => ['required', 'string', 'regex:/^09\d{9}$/'],
            'province' => ['required', 'string', 'min:2', 'max:80'],
            'city' => ['required', 'string', 'min:2', 'max:80'],
            'address' => ['required', 'string', 'min:10', 'max:500'],
            'postal_code' => ['required', 'string', 'regex:/^\d{10}$/', 'not_regex:/^(\d)\1{9}$/', Rule::notIn(['0000000000', '1234567890'])],
            'is_default' => ['sometimes', 'boolean'],
        ];
    }

    public function toDto(): AddressUpsertData
    {
        $v = $this->validated();

        return new AddressUpsertData(
            label: (string) $v['label'],
            fullName: (string) $v['full_name'],
            mobile: (string) $v['mobile'],
            province: (string) $v['province'],
            city: (string) $v['city'],
            address: (string) $v['address'],
            postalCode: (string) $v['postal_code'],
            isDefault: (bool) ($v['is_default'] ?? false),
        );
    }
}
