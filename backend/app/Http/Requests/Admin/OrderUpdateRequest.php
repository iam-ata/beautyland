<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\DTOs\OrderStatusUpdateData;
use App\Enums\OrderStatus;
use App\Enums\SettlementStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class OrderUpdateRequest extends FormRequest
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
            'status' => ['sometimes', 'string', Rule::enum(OrderStatus::class)],
            'tracking_code' => ['sometimes', 'nullable', 'string', 'max:80'],
            'settlement_status' => ['sometimes', 'string', Rule::enum(SettlementStatus::class)],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }

    public function toDto(): OrderStatusUpdateData
    {
        $v = $this->validated();

        return new OrderStatusUpdateData(
            status: isset($v['status']) && is_string($v['status']) ? OrderStatus::from($v['status']) : null,
            trackingCode: array_key_exists('tracking_code', $v) ? (is_string($v['tracking_code']) ? trim($v['tracking_code']) : '') : null,
            settlementStatus: isset($v['settlement_status']) && is_string($v['settlement_status']) ? SettlementStatus::from($v['settlement_status']) : null,
            notes: array_key_exists('notes', $v) && is_string($v['notes']) ? $v['notes'] : null,
        );
    }
}
