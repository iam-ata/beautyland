<?php

declare(strict_types=1);

namespace App\DTOs;

final readonly class AddressUpsertData
{
    public function __construct(
        public string $label,
        public string $fullName,
        public string $mobile,
        public string $province,
        public string $city,
        public string $address,
        public string $postalCode,
        public bool $isDefault,
    ) {
    }
}
