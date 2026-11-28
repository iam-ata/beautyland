<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Enums\PaymentGatewayCode;

final readonly class CheckoutRequestData
{
    /**
     * @param  list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>  $items
     */
    public function __construct(
        public string $customerName,
        public string $mobile,
        public ?string $email,
        public string $province,
        public string $city,
        public string $address,
        public string $postalCode,
        public string $shippingMethod,
        public PaymentGatewayCode $gatewayCode,
        public ?string $couponCode,
        public ?string $notes,
        public ?string $receiptMediaUrl,
        public array $items,
        public ?string $idempotencyKey,
    ) {
    }
}
