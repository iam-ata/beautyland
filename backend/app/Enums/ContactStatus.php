<?php

declare(strict_types=1);

namespace App\Enums;

enum ContactStatus: string
{
    case Unread = 'unread';
    case Read = 'read';
    case Replied = 'replied';
}
