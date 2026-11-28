<?php

declare(strict_types=1);

namespace App\Enums;

enum SettlementStatus: string
{
    case Settled = 'settled';
    case Pending = 'pending';
}
