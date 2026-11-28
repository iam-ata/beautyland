<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\LedgerEntryType;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class LedgerEntryRequest extends FormRequest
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
            'date_label' => ['sometimes', 'string', 'max:60'],
            'iso_date' => ['sometimes', 'date'],
            'type' => ['required', 'string', Rule::enum(LedgerEntryType::class)],
            'category' => ['required', 'string', 'min:2', 'max:80'],
            'title' => ['required', 'string', 'min:2', 'max:200'],
            'amount' => ['required', 'integer', 'min:1'],
            'method' => ['required', 'string', 'max:60'],
            'reference' => ['nullable', 'string', 'max:80'],
            'note' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function payload(): array
    {
        $v = $this->validated();

        return [
            'date_label' => (string) ($v['date_label'] ?? date('Y/m/d')),
            'iso_date' => isset($v['iso_date']) && is_string($v['iso_date']) ? CarbonImmutable::parse($v['iso_date'])->startOfDay() : now()->startOfDay(),
            'type' => LedgerEntryType::from((string) $v['type']),
            'category' => (string) $v['category'],
            'title' => (string) $v['title'],
            'amount' => (int) $v['amount'],
            'method' => (string) $v['method'],
            'reference' => isset($v['reference']) && is_string($v['reference']) ? $v['reference'] : null,
            'note' => isset($v['note']) && is_string($v['note']) ? $v['note'] : null,
        ];
    }
}
