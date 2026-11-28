<?php

declare(strict_types=1);

namespace App\Enums;

enum SmsEvent: string
{
    case OtpVerification = 'otp_verification';
    case OrderCreated = 'order_created';
    case OrderShipped = 'order_shipped';
    case OrderDelivered = 'order_delivered';
    case OrderCancelled = 'order_cancelled';
    case LowStock = 'low_stock';
}
