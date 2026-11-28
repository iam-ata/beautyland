<?php

declare(strict_types=1);

namespace App\Observers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

final class BootstrapCacheObserver
{
    public const KEY_BOOTSTRAP_PAYLOAD = 'storefront:bootstrap:payload';

    public const KEY_BOOTSTRAP_ETAG = 'storefront:bootstrap:etag';

    public const KEY_SITEMAP_XML = 'seo:sitemap:xml';

    public const KEY_REDIRECTS_ACTIVE = 'seo:redirects:active';

    public const KEY_RULES_PAYLOAD = 'storefront:rules:payload';

    public function saved(Model $model): void
    {
        self::invalidate();
    }

    public function deleted(Model $model): void
    {
        self::invalidate();
    }

    public static function invalidate(): void
    {
        Cache::forget(self::KEY_BOOTSTRAP_PAYLOAD);
        Cache::forget(self::KEY_BOOTSTRAP_ETAG);
        Cache::forget(self::KEY_SITEMAP_XML);
        Cache::forget(self::KEY_REDIRECTS_ACTIVE);
        Cache::forget(self::KEY_RULES_PAYLOAD);
    }
}
