<?php

declare(strict_types=1);

namespace App\Services\Checkout;

use App\Exceptions\InsufficientStockException;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\ProductVolume;
use App\Models\StockReservation;
use Illuminate\Support\Facades\DB;

final class InventoryLockService
{
    /**
     * @param  list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>  $lines
     */
    public function lockAndReserveItems(Order $order, array $lines, int $reservationMinutes): void
    {
        $aggregated = $this->lockAndDeduct($lines);
        $this->createReservations($order, $aggregated, $reservationMinutes);
    }

    /**
     * Locks products/variants in sorted ID order, verifies stock, and atomically deducts inventory.
     *
     * @param  list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>  $lines
     * @return list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>
     */
    public function lockAndDeduct(array $lines): array
    {
        if ($lines === []) {
            throw new InsufficientStockException('سبد خرید خالی است.');
        }

        $aggregated = $this->aggregateQuantities($lines);

        $productIds = array_values(array_unique(array_map(static fn (array $r): int => $r['product_id'], $aggregated)));
        sort($productIds);

        $shadeIds = array_values(array_unique(array_filter(array_map(static fn (array $r): ?int => $r['shade_id'], $aggregated), static fn (?int $id): bool => $id !== null)));
        sort($shadeIds);

        $volumeIds = array_values(array_unique(array_filter(array_map(static fn (array $r): ?int => $r['volume_id'], $aggregated), static fn (?int $id): bool => $id !== null)));
        sort($volumeIds);

        /** @var array<int, Product> $products */
        $products = Product::query()
            ->whereIn('id', $productIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id')
            ->all();

        /** @var array<int, ProductShade> $shades */
        $shades = $shadeIds !== []
            ? ProductShade::query()->whereIn('id', $shadeIds)->orderBy('id')->lockForUpdate()->get()->keyBy('id')->all()
            : [];

        /** @var array<int, ProductVolume> $volumes */
        $volumes = $volumeIds !== []
            ? ProductVolume::query()->whereIn('id', $volumeIds)->orderBy('id')->lockForUpdate()->get()->keyBy('id')->all()
            : [];

        foreach ($aggregated as $entry) {
            $product = $products[$entry['product_id']] ?? null;
            if ($product === null || ! $product->isPublishedNow()) {
                throw new InsufficientStockException('کالای انتخابی یافت نشد یا قابل فروش نیست.');
            }

            $qty = $entry['qty'];
            $shadeId = $entry['shade_id'];
            $volumeId = $entry['volume_id'];

            if ($shadeId !== null) {
                $shade = $shades[$shadeId] ?? null;
                if ($shade === null || $shade->product_id !== $product->id) {
                    throw new InsufficientStockException('رنگ انتخابی متعلق به این محصول نیست.');
                }
                if ($shade->stock < $qty) {
                    throw new InsufficientStockException(
                        sprintf('موجودی رنگ «%s» از «%s» کافی نیست (موجود: %d).', $shade->name, $product->title, $shade->stock),
                    );
                }
                $shade->stock -= $qty;
                $shade->reserved_stock += $qty;
                $shade->save();
            }

            if ($volumeId !== null) {
                $volume = $volumes[$volumeId] ?? null;
                if ($volume === null || $volume->product_id !== $product->id) {
                    throw new InsufficientStockException('حجم انتخابی متعلق به این محصول نیست.');
                }
                if ($volume->stock < $qty) {
                    throw new InsufficientStockException(
                        sprintf('موجودی حجم «%s» از «%s» کافی نیست (موجود: %d).', $volume->size, $product->title, $volume->stock),
                    );
                }
                $volume->stock -= $qty;
                $volume->reserved_stock += $qty;
                $volume->save();
            }

            if ($shadeId === null && $volumeId === null) {
                if (! $product->in_stock || $product->stock_count < $qty) {
                    throw new InsufficientStockException(
                        sprintf('موجودی محصول «%s» کافی نیست (موجود: %d).', $product->title, $product->stock_count),
                    );
                }
                $product->stock_count -= $qty;
                $product->in_stock = $product->stock_count > 0;
                $product->save();
            } else {
                $this->syncProductStockFromVariants($product);
            }
        }

        return $aggregated;
    }

    /**
     * @param  list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>  $aggregated
     */
    public function createReservations(Order $order, array $aggregated, int $reservationMinutes): void
    {
        $expiresAt = now()->addMinutes(max(1, $reservationMinutes));

        foreach ($aggregated as $entry) {
            StockReservation::query()->create([
                'order_id' => $order->id,
                'product_id' => $entry['product_id'],
                'shade_id' => $entry['shade_id'],
                'volume_id' => $entry['volume_id'],
                'qty' => $entry['qty'],
                'expires_at' => $expiresAt,
            ]);
        }
    }

    public function confirmOrderStock(Order $order): void
    {
        $reservations = StockReservation::query()
            ->where('order_id', $order->id)
            ->whereNull('released_at')
            ->lockForUpdate()
            ->get();

        foreach ($reservations as $res) {
            if ($res->shade_id !== null) {
                $shade = ProductShade::query()->where('id', $res->shade_id)->lockForUpdate()->first();
                if ($shade !== null) {
                    $shade->reserved_stock = max(0, $shade->reserved_stock - $res->qty);
                    $shade->save();
                }
            }

            if ($res->volume_id !== null) {
                $volume = ProductVolume::query()->where('id', $res->volume_id)->lockForUpdate()->first();
                if ($volume !== null) {
                    $volume->reserved_stock = max(0, $volume->reserved_stock - $res->qty);
                    $volume->save();
                }
            }

            $res->released_at = now();
            $res->save();
        }
    }

    public function restoreOrderStockAndCoupon(Order $order): void
    {
        DB::transaction(function () use ($order): void {
            $lockedOrder = Order::query()->where('id', $order->id)->lockForUpdate()->first();
            if ($lockedOrder === null || $lockedOrder->stock_restored) {
                return;
            }

            $items = $lockedOrder->items()->orderBy('product_id')->get();
            $reservations = StockReservation::query()
                ->where('order_id', $lockedOrder->id)
                ->whereNull('released_at')
                ->lockForUpdate()
                ->get();

            $hasOpenReservations = $reservations->isNotEmpty();

            foreach ($items as $item) {
                if ($item->product_id === null) {
                    continue;
                }

                $product = Product::query()->where('id', $item->product_id)->lockForUpdate()->first();
                if ($product === null) {
                    continue;
                }

                $qty = max(1, $item->qty);

                if ($item->shade_id !== null) {
                    $shade = ProductShade::query()->where('id', $item->shade_id)->lockForUpdate()->first();
                    if ($shade !== null) {
                        $shade->stock += $qty;
                        if ($hasOpenReservations) {
                            $shade->reserved_stock = max(0, $shade->reserved_stock - $qty);
                        }
                        $shade->save();
                    }
                }

                if ($item->volume_id !== null) {
                    $volume = ProductVolume::query()->where('id', $item->volume_id)->lockForUpdate()->first();
                    if ($volume !== null) {
                        $volume->stock += $qty;
                        if ($hasOpenReservations) {
                            $volume->reserved_stock = max(0, $volume->reserved_stock - $qty);
                        }
                        $volume->save();
                    }
                }

                if ($item->shade_id === null && $item->volume_id === null) {
                    $product->stock_count += $qty;
                    $product->in_stock = $product->stock_count > 0;
                    $product->save();
                } else {
                    $this->syncProductStockFromVariants($product);
                }
            }

            foreach ($reservations as $res) {
                $res->released_at = now();
                $res->save();
            }

            if ($lockedOrder->coupon_code !== null && $lockedOrder->coupon_code !== '') {
                $coupon = Coupon::query()->where('code', $lockedOrder->coupon_code)->lockForUpdate()->first();
                if ($coupon !== null && $coupon->used_count > 0) {
                    $coupon->used_count -= 1;
                    $coupon->save();
                }
            }

            $lockedOrder->forceFill(['stock_restored' => true])->save();
        });
    }

    private function syncProductStockFromVariants(Product $product): void
    {
        $shadeSum = ProductShade::query()->where('product_id', $product->id)->sum('stock');
        $hasShades = ProductShade::query()->where('product_id', $product->id)->exists();

        $volumeSum = ProductVolume::query()->where('product_id', $product->id)->sum('stock');
        $hasVolumes = ProductVolume::query()->where('product_id', $product->id)->exists();

        if ($hasShades && $hasVolumes) {
            $computed = max((int) $shadeSum, (int) $volumeSum);
        } elseif ($hasShades) {
            $computed = (int) $shadeSum;
        } elseif ($hasVolumes) {
            $computed = (int) $volumeSum;
        } else {
            $computed = $product->stock_count;
        }

        $product->stock_count = max(0, $computed);
        $product->in_stock = $product->stock_count > 0;
        $product->save();
    }

    /**
     * @param  list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>  $lines
     * @return list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>
     */
    private function aggregateQuantities(array $lines): array
    {
        /** @var array<string, array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}> $map */
        $map = [];
        foreach ($lines as $line) {
            $key = $line['product_id'].':'.($line['shade_id'] ?? 'null').':'.($line['volume_id'] ?? 'null');
            if (! isset($map[$key])) {
                $map[$key] = [
                    'product_id' => $line['product_id'],
                    'shade_id' => $line['shade_id'],
                    'volume_id' => $line['volume_id'],
                    'qty' => 0,
                ];
            }
            $map[$key]['qty'] += max(1, $line['qty']);
        }

        $values = array_values($map);
        usort($values, static function (array $a, array $b): int {
            return [$a['product_id'], $a['shade_id'] ?? 0, $a['volume_id'] ?? 0]
                <=> [$b['product_id'], $b['shade_id'] ?? 0, $b['volume_id'] ?? 0];
        });

        return $values;
    }
}
