<?php

declare(strict_types=1);

namespace App\Enums;

enum MediaFolder: string
{
    case Banners = 'banners';
    case Products = 'products';
    case Editorial = 'editorial';
    case Brand = 'brand';
    case Uploads = 'uploads';
}
