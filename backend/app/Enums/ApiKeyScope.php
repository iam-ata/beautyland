<?php

declare(strict_types=1);

namespace App\Enums;

enum ApiKeyScope: string
{
    case CatalogRead = 'catalog:read';
    case CatalogWrite = 'catalog:write';
    case OrdersRead = 'orders:read';
    case OrdersWrite = 'orders:write';
    case WebhooksEmit = 'webhooks:emit';
    case AccountingRead = 'accounting:read';
    case CmsRead = 'cms:read';
    case CmsWrite = 'cms:write';
    case AdminAll = 'admin:all';
}
