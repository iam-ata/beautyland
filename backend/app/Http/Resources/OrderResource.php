<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
final class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'external_id' => $this->external_id,
            'order_number' => $this->order_number,
            'user_id' => $this->user_id,
            'customer_name' => $this->customer_name,
            'mobile' => $this->mobile,
            'email' => $this->email,
            'province' => $this->province,
            'city' => $this->city,
            'address' => $this->address,
            'postal_code' => $this->postal_code,
            'subtotal' => $this->subtotal,
            'discount' => $this->discount,
            'coupon_code' => $this->coupon_code,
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
            'notes' => $this->notes,
            'settlement_status' => $this->settlement_status->value,
            'cancel_return_request' => $this->cancel_return_request,
            'stock_restored' => $this->stock_restored,
            'receipt_media_url' => $this->receipt_media_url,
            'shamsi_created_at' => $this->shamsi_created_at,
            'iso_date' => $this->iso_date->format('Y-m-d'),
            'items' => $this->whenLoaded('items', fn (): array => $this->items->map(static fn ($item): array => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'title' => $item->title,
                'sku' => $item->sku,
                'shade_id' => $item->shade_id,
                'shade_name' => $item->shade_name,
                'volume_id' => $item->volume_id,
                'volume_size' => $item->volume_size,
                'qty' => $item->qty,
                'unit_price' => $item->unit_price,
                'unit_cogs' => $request->user()?->isStaff() ? $item->unit_cogs : null,
                'thumbnail' => $item->thumbnail,
            ])->all()),
        ];
    }
}
