<?php

declare(strict_types=1);

namespace App\Services\Checkout;

use App\Enums\CouponType;
use App\Enums\PaymentGatewayCode;
use App\Exceptions\CouponInvalidException;
use App\Exceptions\DomainException;
use App\Models\Coupon;
use App\Models\PaymentGateway;
use App\Models\Product;
use App\Models\ProductShade;
use App\Models\ProductVolume;
use App\Services\Settings\StorefrontRulesProvider;
use App\Services\Support\JalaliDateConverter;
use App\Services\Support\PersianDigitNormalizer;

final class OrderPricingService
{
    public function __construct(
        private readonly StorefrontRulesProvider $rulesProvider,
    ) {
    }

    /**
     * Authoritatively computes prices, coupon discount, shipping, VAT, and gateway fees on the server.
     *
     * @param  list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}>  $requestedItems
     */
    public function calculateAndConsumeCoupon(
        array $requestedItems,
        string $city,
        string $shippingCode,
        PaymentGatewayCode $gatewayCode,
        ?string $couponCode,
        bool $incrementCouponUsage = true,
    ): OrderPriceBreakdown {
        if ($requestedItems === []) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/empty-cart',
                title: 'Empty Order',
                detail: 'حداقل یک کالا باید در سفارش وجود داشته باشد.',
            );
        }

        $rules = $this->rulesProvider->rules();
        $maxQtyPerItem = max(1, $rules['maxOrderQtyPerItem']);

        $resolvedItems = [];
        $subtotal = 0;

        foreach ($requestedItems as $line) {
            if ($line['qty'] < 1 || $line['qty'] > $maxQtyPerItem) {
                throw new DomainException(
                    status: 422,
                    errorType: 'https://beautyland.ir/probs/invalid-quantity',
                    title: 'Invalid Quantity',
                    detail: sprintf('تعداد هر کالا باید بین ۱ تا %d عدد باشد.', $maxQtyPerItem),
                    errors: [['field' => 'items', 'code' => 'INVALID_QTY', 'message' => 'تعداد نامعتبر است.']],
                );
            }

            /** @var Product|null $product */
            $product = Product::query()->find($line['product_id']);
            if ($product === null || ! $product->isPublishedNow()) {
                throw new DomainException(
                    status: 422,
                    errorType: 'https://beautyland.ir/probs/product-unavailable',
                    title: 'Product Unavailable',
                    detail: 'یکی از کالاهای انتخابی یافت نشد یا در حال حاضر فعال نیست.',
                );
            }

            $shade = $line['shade_id'] !== null
                ? ProductShade::query()->where('id', $line['shade_id'])->where('product_id', $product->id)->first()
                : null;
            if ($line['shade_id'] !== null && $shade === null) {
                throw new DomainException(
                    status: 422,
                    errorType: 'https://beautyland.ir/probs/invalid-variant',
                    title: 'Invalid Variant',
                    detail: 'شید انتخابی با محصول مطابقت ندارد.',
                );
            }

            $volume = $line['volume_id'] !== null
                ? ProductVolume::query()->where('id', $line['volume_id'])->where('product_id', $product->id)->first()
                : null;
            if ($line['volume_id'] !== null && $volume === null) {
                throw new DomainException(
                    status: 422,
                    errorType: 'https://beautyland.ir/probs/invalid-variant',
                    title: 'Invalid Variant',
                    detail: 'حجم انتخابی با محصول مطابقت ندارد.',
                );
            }

            $unitPrice = $volume !== null ? $volume->price : $product->sale_price;
            $unitCogs = $product->cogs !== null && $product->cogs >= 0
                ? $product->cogs
                : (int) round($unitPrice * 0.62);

            $subtotal += $unitPrice * $line['qty'];

            $resolvedItems[] = [
                'product_id' => $product->id,
                'title' => $product->title,
                'sku' => $shade !== null ? $shade->code : ($product->external_id ?? 'BL-'.$product->id),
                'shade_id' => $shade?->id,
                'shade_name' => $shade?->name,
                'volume_id' => $volume?->id,
                'volume_size' => $volume?->size,
                'qty' => $line['qty'],
                'unit_price' => $unitPrice,
                'unit_cogs' => $unitCogs,
                'thumbnail' => $product->thumbnail,
            ];
        }

        $discount = 0;
        $normalizedCoupon = null;
        if ($couponCode !== null && trim($couponCode) !== '') {
            $normalized = strtoupper(trim(PersianDigitNormalizer::normalize($couponCode)));
            $couponQuery = Coupon::query()->where('code', $normalized);
            if ($incrementCouponUsage) {
                $couponQuery->lockForUpdate();
            }
            $coupon = $couponQuery->first();

            if ($coupon === null || ! JalaliDateConverter::isCouponActiveAt($coupon)) {
                throw new CouponInvalidException('کد تخفیف وارد شده معتبر نیست یا منقضی شده است.');
            }

            if ($subtotal < $coupon->min_order_amount) {
                throw new CouponInvalidException(
                    sprintf('حداقل مبلغ سفارش برای این کد تخفیف %s تومان است.', number_format($coupon->min_order_amount)),
                );
            }

            $rawDiscount = $coupon->type === CouponType::Percent
                ? (int) round(($subtotal * $coupon->value) / 100)
                : $coupon->value;

            $discount = max(0, min($subtotal, $rawDiscount));
            $normalizedCoupon = $coupon->code;

            if ($incrementCouponUsage) {
                $coupon->used_count += 1;
                $coupon->save();
            }
        }

        $carrier = \App\Models\ShippingCarrier::query()
            ->where('code', $shippingCode)
            ->where('enabled', true)
            ->first();

        if ($carrier === null) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/invalid-carrier',
                title: 'Invalid Shipping Carrier',
                detail: 'روش ارسال انتخابی فعال یا معتبر نیست.',
                errors: [['field' => 'shipping_method', 'code' => 'INVALID_CARRIER', 'message' => 'روش ارسال نامعتبر است.']],
            );
        }

        $allowedCities = is_array($carrier->allowed_cities) ? $carrier->allowed_cities : [];
        if ($allowedCities !== [] && ! in_array(trim($city), $allowedCities, true)) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/carrier-city-restricted',
                title: 'Carrier Unavailable In City',
                detail: sprintf('روش ارسال «%s» برای شهر «%s» فعال نیست.', $carrier->name, $city),
            );
        }

        $shippingCost = ($carrier->eligible_for_free_shipping && $subtotal >= $rules['freeShippingThreshold'])
            ? 0
            : $carrier->cost;

        $gateway = PaymentGateway::query()
            ->where('code', $gatewayCode->value)
            ->where('enabled', true)
            ->first();

        if ($gateway === null) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/invalid-gateway',
                title: 'Invalid Payment Gateway',
                detail: 'درگاه پرداخت انتخابی فعال یا معتبر نیست.',
                errors: [['field' => 'gateway_code', 'code' => 'INVALID_GATEWAY', 'message' => 'درگاه پرداخت نامعتبر است.']],
            );
        }

        $total = max(0, $subtotal - $discount + $shippingCost);

        if ($rules['minOrderAmount'] > 0 && $total < $rules['minOrderAmount']) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/min-order-amount',
                title: 'Below Minimum Order Amount',
                detail: sprintf('حداقل مبلغ ثبت سفارش %s تومان است.', number_format($rules['minOrderAmount'])),
            );
        }

        if ($gatewayCode === PaymentGatewayCode::Cod && $rules['codMaxAmount'] > 0 && $total > $rules['codMaxAmount']) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/cod-limit-exceeded',
                title: 'COD Limit Exceeded',
                detail: sprintf('پرداخت در محل برای سفارش‌های بالای %s تومان فعال نیست.', number_format($rules['codMaxAmount'])),
            );
        }

        if ($gateway->min_order_amount > 0 && $total < $gateway->min_order_amount) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/gateway-min-amount',
                title: 'Below Gateway Minimum',
                detail: 'مبلغ سفارش کمتر از حداقل مجاز این درگاه است.',
            );
        }

        if ($gateway->max_order_amount > 0 && $total > $gateway->max_order_amount) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/gateway-max-amount',
                title: 'Above Gateway Maximum',
                detail: 'مبلغ سفارش بیشتر از سقف مجاز این درگاه است.',
            );
        }

        $vatPct = $rules['vatPct'];
        $vatAmount = $vatPct > 0 ? (int) round(($total * $vatPct) / (100 + $vatPct)) : 0;
        $gatewayFee = $gateway->fee_pct > 0 ? (int) round(($total * $gateway->fee_pct) / 100) : 0;

        return new OrderPriceBreakdown(
            items: $resolvedItems,
            subtotal: $subtotal,
            discount: $discount,
            couponCode: $normalizedCoupon,
            shippingCost: $shippingCost,
            shippingMethod: $carrier->code,
            shippingTitle: $carrier->name,
            gatewayCode: $gatewayCode,
            gatewayTitle: $gateway->title,
            paymentMethod: $gatewayCode->defaultPaymentMethod(),
            vatAmount: $vatAmount,
            gatewayFee: $gatewayFee,
            total: $total,
        );
    }
}
