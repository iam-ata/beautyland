<?php

declare(strict_types=1);

namespace App\Http\Requests\Storefront;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class QuizRecommendRequest extends FormRequest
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
            'skin_type' => ['required', 'string', 'max:80'],
            'concerns' => ['sometimes', 'array', 'max:10'],
            'concerns.*' => ['string', 'max:80'],
            'budget' => ['nullable', 'string', Rule::in(['economy', 'balanced', 'luxury'])],
        ];
    }
}
