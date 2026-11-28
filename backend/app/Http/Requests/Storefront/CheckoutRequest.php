<?php

declare(strict_types=1);

namespace App\Http\Requests\Storefront;

use App\DTOs\CheckoutRequestData;
use App\Enums\PaymentGatewayCode;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $mobile = $this->input('mobile');
        $postal = $this->input('postal_code');
        $coupon = $this->input('coupon_code');

        $merged = [];
        if (is_string($mobile)) {
            $merged['mobile'] = PersianDigitNormalizer::normalizeMobile($mobile);
        }
        if (is_string($postal)) {
            $merged['postal_code'] = PersianDigitNormalizer::normalize(trim($postal));
        }
        if (is_string($coupon)) {
            $merged['coupon_code'] = strtoupper(trim(PersianDigitNormalizer::normalize($coupon)));
        }
        if ($merged !== []) {
            $this->merge($merged);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'customer_name' => ['required', 'string', 'min:2', 'max:120'],
            'mobile' => ['required', 'string', 'regex:/^09\d{9}$/'],
            'email' => ['nullable', 'email', 'max:160'],
            'province' => ['required', 'string', 'min:2', 'max:80'],
            'city' => ['required', 'string', 'min:2', 'max:80'],
            'address' => ['required', 'string', 'min:10', 'max:600'],
            'postal_code' => ['required', 'string', 'regex:/^\d{10}$/', 'not_regex:/^(\d)\1{9}$/', Rule::notIn(['0000000000', '1234567890'])],
            'shipping_method' => ['required', 'string', 'max:40'],
            'gateway_code' => ['required', 'string', Rule::enum(PaymentGatewayCode::class)],
            'coupon_code' => ['nullable', 'string', 'max:64'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'receipt_media_url' => ['nullable', 'string', 'max:512'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'integer', 'min:1'],
            'items.*.shade_id' => ['nullable', 'integer', 'min:1'],
            'items.*.volume_id' => ['nullable', 'integer', 'min:1'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:50'],
        ];
    }

    public function toDto(): CheckoutRequestData
    {
        $validated = $this->validated();

        /** @var list<array{product_id: int, shade_id: int|null, volume_id: int|null, qty: int}> $items */
        $items = [];
        /** @var array<int, array<string, mixed>> $rawItems */
        $rawItems = is_array($validated['items'] ?? null) ? $validated['items'] : [];
        foreach ($rawItems as $line) {
            $items[] = [
                'product_id' => (int) ($line['product_id'] ?? 0),
                'shade_id' => isset($line['shade_id']) && is_numeric($line['shade_id']) ? (int) $line['shade_id'] : null,
                'volume_id' => isset($line['volume_id']) && is_numeric($line['volume_id']) ? (int) $line['volume_id'] : null,
                'qty' => (int) ($line['qty'] ?? 1),
            ];
        }

        $idempotency = $this->header('Idempotency-Key');

        return new CheckoutRequestData(
            customerName: (string) $validated['customer_name'],
            mobile: (string) $validated['mobile'],
            email: isset($validated['email']) && is_string($validated['email']) ? $validated['email'] : null,
            province: (string) $validated['province'],
            city: (string) $validated['city'],
            address: (string) $validated['address'],
            postalCode: (string) $validated['postal_code'],
            shippingMethod: (string) $validated['shipping_method'],
            gatewayCode: PaymentGatewayCode::from((string) $validated['gateway_code']),
            couponCode: isset($validated['coupon_code']) && is_string($validated['coupon_code']) && $validated['coupon_code'] !== ''
                ? $validated['coupon_code']
                : null,
            notes: isset($validated['notes']) && is_string($validated['notes']) ? $validated['notes'] : null,
            receiptMediaUrl: isset($validated['receipt_media_url']) && is_string($validated['receipt_media_url']) ? $validated['receipt_media_url'] : null,
            items: $items,
            idempotencyKey: is_string($idempotency) && trim($idempotency) !== '' ? trim($idempotency) : null,
        );
    }
}
