<?php

declare(strict_types=1);

namespace App\Services\Checkout;

use App\Enums\PaymentGatewayCode;

final readonly class OrderPriceBreakdown
{
    /**
     * @param  list<array{
     *     product_id: int,
     *     title: string,
     *     sku: string,
     *     shade_id: int|null,
     *     shade_name: string|null,
     *     volume_id: int|null,
     *     volume_size: string|null,
     *     qty: int,
     *     unit_price: int,
     *     unit_cogs: int,
     *     thumbnail: string
     * }>  $items
     */
    public function __construct(
        public array $items,
        public int $subtotal,
        public int $discount,
        public ?string $couponCode,
        public int $shippingCost,
        public string $shippingMethod,
        public string $shippingTitle,
        public PaymentGatewayCode $gatewayCode,
        public string $gatewayTitle,
        public string $paymentMethod,
        public int $vatAmount,
        public int $gatewayFee,
        public int $total,
    ) {
    }
}
