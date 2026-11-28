<?php

declare(strict_types=1);

namespace App\Actions\Catalog;

use App\Enums\PublishStatus;
use App\Models\Product;
use App\Models\User;
use App\Observers\BootstrapCacheObserver;
use App\Services\Security\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class BulkUpdateProductsAction
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {
    }

    /**
     * @param  list<int>  $productIds
     * @param  array<string, mixed>  $changes
     */
    public function execute(array $productIds, array $changes, User $actor, ?Request $request = null): int
    {
        if ($productIds === []) {
            return 0;
        }

        $affected = DB::transaction(function () use ($productIds, $changes): int {
            $products = Product::query()->whereIn('id', $productIds)->get();
            $count = 0;

            foreach ($products as $product) {
                if (array_key_exists('in_stock', $changes)) {
                    $product->in_stock = (bool) $changes['in_stock'];
                }
                if (array_key_exists('is_featured', $changes)) {
                    $product->is_featured = (bool) $changes['is_featured'];
                }
                if (array_key_exists('is_flash_deal', $changes)) {
                    $product->is_flash_deal = (bool) $changes['is_flash_deal'];
                }
                if (array_key_exists('discount_percent', $changes) && is_numeric($changes['discount_percent'])) {
                    $pct = max(0, min(95, (int) $changes['discount_percent']));
                    $product->discount_percent = $pct;
                    if ($product->original_price > 0) {
                        $product->sale_price = (int) round($product->original_price * (100 - $pct) / 100);
                    }
                }
                if (array_key_exists('publish_status', $changes) && is_string($changes['publish_status'])) {
                    $product->publish_status = PublishStatus::from($changes['publish_status']);
                }
                $product->save();
                $count++;
            }

            return $count;
        });

        BootstrapCacheObserver::invalidate();

        $this->auditLogger->record(
            actor: $actor,
            action: 'product.bulk_updated',
            targetType: 'product',
            targetId: implode(',', array_slice(array_map('strval', $productIds), 0, 10)),
            summary: sprintf('ویرایش گروهی %d محصول', $affected),
            metadata: ['count' => $affected, 'keys' => array_keys($changes)],
            request: $request,
        );

        return $affected;
    }
}
