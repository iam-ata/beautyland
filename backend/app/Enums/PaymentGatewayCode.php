<?php

declare(strict_types=1);

namespace App\Enums;

enum PaymentGatewayCode: string
{
    case Sep = 'sep';
    case Behpardakht = 'behpardakht';
    case SnappPay = 'snapppay';
    case Zarinpal = 'zarinpal';
    case CardToCard = 'card_to_card';
    case Cod = 'cod';

    public function defaultLabel(): string
    {
        return match ($this) {
            self::Sep => 'درگاه سامان (SEP)',
            self::Behpardakht => 'به پرداخت ملت',
            self::SnappPay => 'اسنپ پی (اقساط ۴ ماهه)',
            self::Zarinpal => 'زرین‌پال',
            self::CardToCard => 'کارت به کارت',
            self::Cod => 'پرداخت در محل',
        };
    }

    public function defaultPaymentMethod(): string
    {
        return match ($this) {
            self::SnappPay => 'snapppay',
            self::CardToCard => 'card_to_card',
            self::Cod => 'cod',
            default => 'online',
        };
    }
}
