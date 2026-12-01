<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Actions\Checkout\PlaceOrderAction;
use App\Actions\Checkout\VerifyPaymentCallbackAction;
use App\Enums\PaymentGatewayCode;
use App\Exceptions\GatewayVerificationException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Storefront\CheckoutRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CheckoutAndPaymentController extends Controller
{
    public function store(CheckoutRequest $request, PlaceOrderAction $action): JsonResponse
    {
        $guestRaw = $request->attributes->get('guest_token');

        return $action->execute(
            dto: $request->toDto(),
            user: $request->user(),
            guestToken: is_string($guestRaw) ? $guestRaw : null,
            request: $request,
        );
    }

    public function callback(Request $request, string $gateway, VerifyPaymentCallbackAction $action): JsonResponse
    {
        $code = PaymentGatewayCode::tryFrom(strtolower(trim($gateway)));
        if ($code === null) {
            throw new GatewayVerificationException('درگاه پرداخت نامعتبر است.');
        }

        $authority = (string) ($request->input('authority') ?? $request->query('authority') ?? '');
        $payload = array_merge($request->query(), $request->post());
        $result = $action->execute($code, $authority, $payload, $request);
        $order = $result['order'];

        return response()->json([
            'data' => [
                'verified' => $result['verified'],
                'already_processed' => $result['already_processed'],
                'reference_id' => $result['reference_id'],
                'message' => $result['message'],
                'order' => [
                    'order_number' => $order->order_number,
                    'total' => $order->total,
                    'shipping_method' => $order->shipping_method,
                    'gateway_code' => $order->gateway_code->value,
                    'status' => $order->status->value,
                    'settlement_status' => $order->settlement_status->value,
                    'stock_restored' => $order->stock_restored,
                ],
            ],
        ]);
    }
}
