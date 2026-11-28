<?php

declare(strict_types=1);

namespace App\Enums;

enum PublishStatus: string
{
    case Published = 'published';
    case Draft = 'draft';
    case Scheduled = 'scheduled';
}
