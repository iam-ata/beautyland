<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Enums\OrderStatus;
use App\Enums\SettlementStatus;

final readonly class OrderStatusUpdateData
{
    public function __construct(
        public ?OrderStatus $status,
        public ?string $trackingCode,
        public ?SettlementStatus $settlementStatus,
        public ?string $notes,
    ) {
    }
}
