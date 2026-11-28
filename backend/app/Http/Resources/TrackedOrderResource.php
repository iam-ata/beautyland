<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Privacy-safe public order tracking projection (excludes full street address, postal_code, mobile, email, unit_cogs).
 *
 * @mixin Order
 */
final class TrackedOrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'order_number' => $this->order_number,
            'customer_name' => $this->maskCustomerName($this->customer_name),
            'province' => $this->province,
            'city' => $this->city,
            'subtotal' => $this->subtotal,
            'discount' => $this->discount,
            'shipping_cost' => $this->shipping_cost,
            'vat_amount' => $this->vat_amount,
            'gateway_fee' => $this->gateway_fee,
            'total' => $this->total,
            'payment_method' => $this->payment_method,
            'gateway_code' => $this->gateway_code->value,
            'gateway_title' => $this->gateway_title,
            'shipping_method' => $this->shipping_method,
            'shipping_title' => $this->shipping_title,
            'status' => $this->status->value,
            'tracking_code' => $this->tracking_code,
            'settlement_status' => $this->settlement_status->value,
            'cancel_return_request' => $this->cancel_return_request,
            'shamsi_created_at' => $this->shamsi_created_at,
            'items' => $this->whenLoaded('items', fn (): array => $this->items->map(static fn ($item): array => [
                'title' => $item->title,
                'sku' => $item->sku,
                'shade_name' => $item->shade_name,
                'volume_size' => $item->volume_size,
                'qty' => $item->qty,
                'unit_price' => $item->unit_price,
                'thumbnail' => $item->thumbnail,
            ])->all()),
        ];
    }

    private function maskCustomerName(string $name): string
    {
        $trimmed = trim($name);
        if (mb_strlen($trimmed, 'UTF-8') <= 2) {
            return $trimmed.'***';
        }

        return mb_substr($trimmed, 0, 2, 'UTF-8').'***';
    }
}
