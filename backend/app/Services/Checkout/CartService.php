<?php

declare(strict_types=1);

namespace App\Services\Checkout;

use App\Exceptions\DomainException;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\ProductVolume;
use App\Models\User;
use App\Models\Wishlist;
use App\Services\Settings\StorefrontRulesProvider;
use App\Services\Support\JalaliDateConverter;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Support\Facades\DB;

final class CartService
{
    public function __construct(
        private readonly StorefrontRulesProvider $rulesProvider,
    ) {
    }

    public function resolveCart(?User $user, ?string $guestToken): Cart
    {
        if ($user !== null) {
            return Cart::query()->firstOrCreate(
                ['user_id' => $user->id],
                ['expires_at' => now()->addDays(30)],
            );
        }

        $token = $guestToken !== null && $guestToken !== '' ? $guestToken : 'anonymous';

        return Cart::query()->firstOrCreate(
            ['guest_token' => $token],
            ['expires_at' => now()->addDays(14)],
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function summarize(Cart $cart): array
    {
        $cart->load(['items.product', 'items.shade', 'items.volume']);
        $rules = $this->rulesProvider->rules();

        $subtotal = 0;
        $origTotal = 0;
        $itemsPayload = [];

        foreach ($cart->items as $item) {
            $product = $item->product;
            if ($product === null) {
                continue;
            }

            $unitPrice = $item->volume !== null ? $item->volume->price : $product->sale_price;
            $unitOrig = $item->volume !== null ? $item->volume->price : $product->original_price;
            $subtotal += $unitPrice * $item->quantity;
            $origTotal += max($unitOrig, $unitPrice) * $item->quantity;

            $itemsPayload[] = [
                'id' => $item->id,
                'product_id' => $product->id,
                'slug' => $product->slug,
                'title' => $product->title,
                'thumbnail' => $product->thumbnail,
                'shade_id' => $item->shade_id,
                'shade_name' => $item->shade?->name,
                'shade_hex' => $item->shade?->hex,
                'volume_id' => $item->volume_id,
                'volume_size' => $item->volume?->size,
                'qty' => $item->quantity,
                'unit_price' => $unitPrice,
                'line_total' => $unitPrice * $item->quantity,
            ];
        }

        $couponDiscount = 0;
        $appliedCoupon = null;
        if ($cart->coupon_code !== null && $cart->coupon_code !== '') {
            $coupon = \App\Models\Coupon::query()->where('code', $cart->coupon_code)->first();
            if ($coupon !== null && JalaliDateConverter::isCouponActiveAt($coupon) && $subtotal >= $coupon->min_order_amount) {
                $raw = $coupon->type === \App\Enums\CouponType::Percent
                    ? (int) round(($subtotal * $coupon->value) / 100)
                    : $coupon->value;
                $couponDiscount = min($subtotal, max(0, $raw));
                $appliedCoupon = $coupon->code;
            }
        }

        $remainingForFreeShipping = max(0, $rules['freeShippingThreshold'] - $subtotal);

        return [
            'items' => $itemsPayload,
            'item_count' => array_sum(array_map(static fn (array $r): int => $r['qty'], $itemsPayload)),
            'subtotal' => $subtotal,
            'product_discount' => max(0, $origTotal - $subtotal),
            'coupon_code' => $appliedCoupon,
            'coupon_discount' => $couponDiscount,
            'payable_items_total' => max(0, $subtotal - $couponDiscount),
            'free_shipping_threshold' => $rules['freeShippingThreshold'],
            'remaining_for_free_shipping' => $remainingForFreeShipping,
        ];
    }

    public function addItem(Cart $cart, int $productId, ?int $shadeId, ?int $volumeId, int $qty): Cart
    {
        $rules = $this->rulesProvider->rules();
        $maxQty = max(1, $rules['maxOrderQtyPerItem']);

        /** @var Product|null $product */
        $product = Product::query()->find($productId);
        if ($product === null || ! $product->isPublishedNow()) {
            throw new DomainException(404, 'https://beautyland.ir/probs/product-not-found', 'Product Not Found', 'محصول مورد نظر یافت نشد.');
        }

        if ($shadeId !== null && ! ProductShade::query()->where('id', $shadeId)->where('product_id', $product->id)->exists()) {
            throw new DomainException(422, 'https://beautyland.ir/probs/invalid-variant', 'Invalid Shade', 'رنگ انتخابی نامعتبر است.');
        }

        if ($volumeId !== null && ! ProductVolume::query()->where('id', $volumeId)->where('product_id', $product->id)->exists()) {
            throw new DomainException(422, 'https://beautyland.ir/probs/invalid-variant', 'Invalid Volume', 'حجم انتخابی نامعتبر است.');
        }

        $existing = CartItem::query()
            ->where('cart_id', $cart->id)
            ->where('product_id', $product->id)
            ->where('shade_id', $shadeId)
            ->where('volume_id', $volumeId)
            ->first();

        $nextQty = min($maxQty, max(1, ($existing !== null ? $existing->quantity : 0) + max(1, $qty)));

        if ($existing !== null) {
            $existing->quantity = $nextQty;
            $existing->save();
        } else {
            CartItem::query()->create([
                'cart_id' => $cart->id,
                'product_id' => $product->id,
                'shade_id' => $shadeId,
                'volume_id' => $volumeId,
                'quantity' => $nextQty,
            ]);
        }

        return $cart->refresh();
    }

    public function updateItemQuantity(Cart $cart, int $itemId, int $qty): Cart
    {
        $item = CartItem::query()->where('cart_id', $cart->id)->where('id', $itemId)->first();
        if ($item === null) {
            throw new DomainException(404, 'https://beautyland.ir/probs/cart-item-not-found', 'Item Not Found', 'آیتم سبد خرید یافت نشد.');
        }

        $rules = $this->rulesProvider->rules();
        if ($qty <= 0) {
            $item->delete();
        } else {
            $item->quantity = min(max(1, $rules['maxOrderQtyPerItem']), $qty);
            $item->save();
        }

        return $cart->refresh();
    }

    public function applyCoupon(Cart $cart, ?string $rawCode): Cart
    {
        if ($rawCode === null || trim($rawCode) === '') {
            $cart->coupon_code = null;
            $cart->save();

            return $cart;
        }

        $code = strtoupper(trim(PersianDigitNormalizer::normalize($rawCode)));
        $coupon = \App\Models\Coupon::query()->where('code', $code)->first();
        if ($coupon === null || ! JalaliDateConverter::isCouponActiveAt($coupon)) {
            throw new \App\Exceptions\CouponInvalidException();
        }

        $summary = $this->summarize($cart);
        if ((int) $summary['subtotal'] < $coupon->min_order_amount) {
            throw new \App\Exceptions\CouponInvalidException(
                sprintf('حداقل مبلغ سبد برای این کد %s تومان است.', number_format($coupon->min_order_amount)),
            );
        }

        $cart->coupon_code = $coupon->code;
        $cart->save();

        return $cart;
    }

    public function mergeGuestStateIntoUser(string $guestToken, User $user): void
    {
        if ($guestToken === '') {
            return;
        }

        DB::transaction(function () use ($guestToken, $user): void {
            $guestCart = Cart::query()->with('items')->where('guest_token', $guestToken)->first();
            if ($guestCart !== null) {
                $userCart = $this->resolveCart($user, null);
                $maxQty = max(1, $this->rulesProvider->rules()['maxOrderQtyPerItem']);

                foreach ($guestCart->items as $gItem) {
                    $target = CartItem::query()
                        ->where('cart_id', $userCart->id)
                        ->where('product_id', $gItem->product_id)
                        ->where('shade_id', $gItem->shade_id)
                        ->where('volume_id', $gItem->volume_id)
                        ->first();

                    if ($target !== null) {
                        $target->quantity = min($maxQty, $target->quantity + $gItem->quantity);
                        $target->save();
                    } else {
                        CartItem::query()->create([
                            'cart_id' => $userCart->id,
                            'product_id' => $gItem->product_id,
                            'shade_id' => $gItem->shade_id,
                            'volume_id' => $gItem->volume_id,
                            'quantity' => min($maxQty, $gItem->quantity),
                        ]);
                    }
                }

                if ($userCart->coupon_code === null && $guestCart->coupon_code !== null) {
                    $userCart->coupon_code = $guestCart->coupon_code;
                    $userCart->save();
                }

                $guestCart->delete();
            }

            $guestWishlists = Wishlist::query()->where('guest_token', $guestToken)->get();
            foreach ($guestWishlists as $gw) {
                $exists = Wishlist::query()
                    ->where('user_id', $user->id)
                    ->where('product_id', $gw->product_id)
                    ->exists();
                if (! $exists) {
                    Wishlist::query()->create([
                        'user_id' => $user->id,
                        'product_id' => $gw->product_id,
                    ]);
                }
                $gw->delete();
            }
        });
    }
}
