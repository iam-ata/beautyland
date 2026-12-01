<?php

declare(strict_types=1);

namespace App\Actions\Checkout;

use App\DTOs\CheckoutRequestData;
use App\Enums\OrderStatus;
use App\Enums\SettlementStatus;
use App\Enums\SmsEvent;
use App\Jobs\SendSmsJob;
use App\Jobs\SendWebhookJob;
use App\Models\Cart;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentGateway;
use App\Models\PaymentTransaction;
use App\Models\User;
use App\Services\Checkout\IdempotencyService;
use App\Services\Checkout\InventoryLockService;
use App\Services\Checkout\OrderPricingService;
use App\Services\Payment\PaymentGatewayFactory;
use App\Services\Security\AuditLogger;
use App\Services\Support\RichHtmlSanitizer;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class PlaceOrderAction
{
    public function __construct(
        private readonly IdempotencyService $idempotencyService,
        private readonly OrderPricingService $pricingService,
        private readonly InventoryLockService $inventoryLockService,
        private readonly PaymentGatewayFactory $gatewayFactory,
        private readonly AuditLogger $auditLogger,
    ) {
    }

    public function execute(
        CheckoutRequestData $dto,
        ?User $user,
        ?string $guestToken,
        Request $request,
    ): JsonResponse {
        $actorKey = $user !== null
            ? 'u:'.$user->id
            : 'g:'.($guestToken !== null && $guestToken !== '' ? $guestToken : (string) ($request->ip() ?? 'anon'));

        $fingerprintPayload = [
            'items' => $dto->items,
            'gateway_code' => $dto->gatewayCode->value,
            'shipping_method' => $dto->shippingMethod,
            'coupon_code' => $dto->couponCode,
            'city' => $dto->city,
            'postal_code' => $dto->postalCode,
            'mobile' => $dto->mobile,
        ];

        return $this->idempotencyService->execute(
            actorKey: $actorKey,
            endpoint: 'POST:/api/v1/checkout',
            idempotencyKey: $dto->idempotencyKey,
            payload: $fingerprintPayload,
            operation: function () use ($dto, $user, $guestToken, $request): array {
                $ttlRaw = config('beautyland.checkout.reservation_ttl_minutes', 15);
                $reservationMinutes = is_numeric($ttlRaw) ? max(1, (int) $ttlRaw) : 15;

                /** @var array{order: Order, payment: array<string, mixed>} $created */
                $created = $this->runWithBusyRetry(function () use ($dto, $user, $guestToken, $request, $reservationMinutes): array {
                    return DB::transaction(function () use ($dto, $user, $guestToken, $request, $reservationMinutes): array {
                        // Lock stock first in sorted ID order so losers fail fast before writing orders/items.
                        $reservedLines = $this->inventoryLockService->lockAndDeduct($dto->items);

                        $breakdown = $this->pricingService->calculateAndConsumeCoupon(
                            requestedItems: $dto->items,
                            city: $dto->city,
                            shippingCode: $dto->shippingMethod,
                            gatewayCode: $dto->gatewayCode,
                            couponCode: $dto->couponCode,
                            incrementCouponUsage: true,
                        );

                        $order = new Order([
                            'external_id' => 'ord-'.Str::uuid()->toString(),
                            'customer_name' => $dto->customerName,
                            'mobile' => $dto->mobile,
                            'email' => $dto->email,
                            'province' => $dto->province,
                            'city' => $dto->city,
                            'address' => $dto->address,
                            'postal_code' => $dto->postalCode,
                            'notes' => $dto->notes,
                        ]);
                        $order->order_number = 'BL-'.date('Ymd').'-'.Str::upper(Str::random(6));
                        $order->user_id = $user?->id;
                        $order->subtotal = $breakdown->subtotal;
                        $order->discount = $breakdown->discount;
                        $order->coupon_code = $breakdown->couponCode;
                        $order->shipping_cost = $breakdown->shippingCost;
                        $order->vat_amount = $breakdown->vatAmount;
                        $order->gateway_fee = $breakdown->gatewayFee;
                        $order->total = $breakdown->total;
                        $order->payment_method = $breakdown->paymentMethod;
                        $order->gateway_code = $breakdown->gatewayCode;
                        $order->gateway_title = $breakdown->gatewayTitle;
                        $order->shipping_method = $breakdown->shippingMethod;
                        $order->shipping_title = $breakdown->shippingTitle;
                        $order->status = OrderStatus::Pending;
                        $order->tracking_code = '';
                        $order->settlement_status = SettlementStatus::Pending;
                        $order->stock_restored = false;
                        $order->reservation_expires_at = now()->addMinutes($reservationMinutes);
                        $order->source = 'checkout';
                        $order->receipt_media_url = RichHtmlSanitizer::sanitizeUrl($dto->receiptMediaUrl);
                        $order->shamsi_created_at = now('Asia/Tehran')->format('Y/m/d - H:i');
                        $order->iso_date = now()->startOfDay();
                        $order->save();

                        foreach ($breakdown->items as $itemData) {
                            OrderItem::query()->create(array_merge(['order_id' => $order->id], $itemData));
                        }

                        $this->inventoryLockService->createReservations($order, $reservedLines, $reservationMinutes);

                        $gatewayConfig = PaymentGateway::query()
                            ->where('code', $dto->gatewayCode->value)
                            ->firstOrFail();

                        $callbackUrl = url('/api/v1/payments/callback/'.$dto->gatewayCode->value);
                        $driver = $this->gatewayFactory->resolve($dto->gatewayCode);
                        $initResult = $driver->initiate($order, $gatewayConfig, $callbackUrl);

                        PaymentTransaction::query()->create([
                            'order_id' => $order->id,
                            'gateway_code' => $dto->gatewayCode->value,
                            'authority_or_ref' => $initResult->authorityOrRef,
                            'amount' => $order->total,
                            'status' => 'pending',
                            'raw_payload' => $initResult->meta,
                        ]);

                        $cartQuery = $user !== null
                            ? Cart::query()->where('user_id', $user->id)
                            : ($guestToken !== null && $guestToken !== '' ? Cart::query()->where('guest_token', $guestToken) : null);
                        if ($cartQuery !== null) {
                            $cart = $cartQuery->first();
                            if ($cart !== null) {
                                $cart->items()->delete();
                                $cart->coupon_code = null;
                                $cart->save();
                            }
                        }

                        $this->auditLogger->record(
                            actor: $user,
                            action: 'order.created',
                            targetType: 'order',
                            targetId: $order->order_number,
                            summary: 'ثبت سفارش جدید به مبلغ '.number_format($order->total).' تومان',
                            metadata: ['total' => $order->total, 'gateway' => $order->gateway_code->value],
                            request: $request,
                        );

                        return [
                            'order' => $order->load('items'),
                            'payment' => [
                                'requires_redirect' => $initResult->requiresRedirect,
                                'redirect_url' => $initResult->redirectUrl,
                                'authority' => $initResult->authorityOrRef,
                                'gateway_code' => $order->gateway_code->value,
                                'meta' => $initResult->meta,
                            ],
                        ];
                    }, 3);
                });

                $order = $created['order'];

                SendSmsJob::dispatch(
                    SmsEvent::OrderCreated,
                    $order->mobile,
                    ['order_number' => $order->order_number],
                    'سفارش {order_number} ثبت شد.',
                );

                SendWebhookJob::dispatch('order.created', [
                    'order_number' => $order->order_number,
                    'total' => $order->total,
                    'status' => $order->status->value,
                ]);

                return [
                    'status' => 201,
                    'body' => [
                        'data' => [
                            'order' => $this->serializeOrder($order),
                            'payment' => $created['payment'],
                        ],
                    ],
                ];
            }
        );
    }

    /**
     * @template T
     *
     * @param  callable(): T  $callback
     * @return T
     */
    private function runWithBusyRetry(callable $callback): mixed
    {
        $maxAttempts = DB::connection()->getDriverName() === 'sqlite' ? 20 : 2;
        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            try {
                return $callback();
            } catch (QueryException $qe) {
                $isBusy = str_contains(strtolower($qe->getMessage()), 'database is locked');
                if (! $isBusy || $attempt === $maxAttempts) {
                    throw $qe;
                }
                usleep(random_int(20000, 80000));
            }
        }

        return $callback();
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeOrder(Order $order): array
    {
        return [
            'id' => $order->id,
            'user_id' => $order->user_id,
            'order_number' => $order->order_number,
            'customer_name' => $order->customer_name,
            'mobile' => $order->mobile,
            'province' => $order->province,
            'city' => $order->city,
            'subtotal' => $order->subtotal,
            'discount' => $order->discount,
            'coupon_code' => $order->coupon_code,
            'shipping_cost' => $order->shipping_cost,
            'vat_amount' => $order->vat_amount,
            'gateway_fee' => $order->gateway_fee,
            'total' => $order->total,
            'gateway_code' => $order->gateway_code->value,
            'shipping_method' => $order->shipping_method,
            'status' => $order->status->value,
            'settlement_status' => $order->settlement_status->value,
            'items' => $order->items->toArray(),
        ];
    }
}
