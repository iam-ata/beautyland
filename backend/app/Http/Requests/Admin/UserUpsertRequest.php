<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

final class UserUpsertRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $mobile = $this->input('mobile');
        if (is_string($mobile)) {
            $this->merge(['mobile' => PersianDigitNormalizer::normalizeMobile($mobile)]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $userParam = $this->route('user');
        $ignoreId = $userParam instanceof \App\Models\User ? $userParam->id : null;

        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'username' => ['nullable', 'string', 'min:3', 'max:80', 'regex:/^[A-Za-z0-9_.\-]+$/', Rule::unique('users', 'username')->ignore($ignoreId)],
            'email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')->ignore($ignoreId)],
            'mobile' => ['nullable', 'string', 'regex:/^09\d{9}$/', Rule::unique('users', 'mobile')->ignore($ignoreId)],
            'role' => ['required', 'string', Rule::enum(UserRole::class)],
            'status' => ['sometimes', 'string', Rule::in(['active', 'suspended'])],
            'permission_overrides' => ['nullable', 'array'],
            'permission_overrides.*' => ['string', 'max:60'],
            'password' => [$ignoreId === null ? 'nullable' : 'sometimes', 'nullable', 'string', Password::min(8)],
        ];
    }
}
