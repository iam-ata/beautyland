<?php

declare(strict_types=1);

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Processing = 'processing';
    case Shipped = 'shipped';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';
    case Returned = 'returned';

    public function restoresStock(): bool
    {
        return match ($this) {
            self::Cancelled, self::Returned => true,
            default => false,
        };
    }

    public function isFinancialActive(): bool
    {
        return ! $this->restoresStock();
    }
}
