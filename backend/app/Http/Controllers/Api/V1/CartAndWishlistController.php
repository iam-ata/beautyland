<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Storefront\CartItemRequest;
use App\Models\Product;
use App\Models\Wishlist;
use App\Services\Checkout\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CartAndWishlistController extends Controller
{
    public function __construct(
        private readonly CartService $cartService,
    ) {
    }

    public function showCart(Request $request): JsonResponse
    {
        $cart = $this->cartService->resolveCart($request->user(), $this->guestToken($request));

        return response()->json(['data' => $this->cartService->summarize($cart)]);
    }

    public function addItem(CartItemRequest $request): JsonResponse
    {
        $v = $request->validated();
        $cart = $this->cartService->resolveCart($request->user(), $this->guestToken($request));
        $updated = $this->cartService->addItem(
            cart: $cart,
            productId: (int) $v['product_id'],
            shadeId: isset($v['shade_id']) && is_numeric($v['shade_id']) ? (int) $v['shade_id'] : null,
            volumeId: isset($v['volume_id']) && is_numeric($v['volume_id']) ? (int) $v['volume_id'] : null,
            qty: (int) ($v['qty'] ?? 1),
        );

        return response()->json(['data' => $this->cartService->summarize($updated)], 201);
    }

    public function updateItem(Request $request, int $itemId): JsonResponse
    {
        $data = $request->validate(['qty' => ['required', 'integer', 'min:0', 'max:20']]);
        $cart = $this->cartService->resolveCart($request->user(), $this->guestToken($request));
        $updated = $this->cartService->updateItemQuantity($cart, $itemId, (int) $data['qty']);

        return response()->json(['data' => $this->cartService->summarize($updated)]);
    }

    public function removeItem(Request $request, int $itemId): JsonResponse
    {
        $cart = $this->cartService->resolveCart($request->user(), $this->guestToken($request));
        $updated = $this->cartService->updateItemQuantity($cart, $itemId, 0);

        return response()->json(['data' => $this->cartService->summarize($updated)]);
    }

    public function applyCoupon(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['nullable', 'string', 'max:64']]);
        $cart = $this->cartService->resolveCart($request->user(), $this->guestToken($request));
        $code = isset($data['code']) && is_string($data['code']) ? $data['code'] : null;
        $updated = $this->cartService->applyCoupon($cart, $code);

        return response()->json(['data' => $this->cartService->summarize($updated)]);
    }

    public function wishlist(Request $request): JsonResponse
    {
        $user = $request->user();
        $guest = $this->guestToken($request);

        $query = Wishlist::query()->with('product');
        if ($user !== null) {
            $query->where('user_id', $user->id);
        } else {
            $query->where('guest_token', $guest);
        }

        return response()->json(['data' => $query->get()]);
    }

    public function addToWishlist(Request $request, Product $product): JsonResponse
    {
        abort_unless($product->isPublishedNow(), 404);
        $user = $request->user();
        $guest = $this->guestToken($request);

        $attrs = $user !== null
            ? ['user_id' => $user->id, 'product_id' => $product->id]
            : ['guest_token' => $guest, 'product_id' => $product->id];

        $row = Wishlist::query()->firstOrCreate($attrs);

        return response()->json(['data' => $row], 201);
    }

    public function removeFromWishlist(Request $request, Product $product): JsonResponse
    {
        $user = $request->user();
        $guest = $this->guestToken($request);

        $query = Wishlist::query()->where('product_id', $product->id);
        if ($user !== null) {
            $query->where('user_id', $user->id);
        } else {
            $query->where('guest_token', $guest);
        }
        $query->delete();

        return response()->json(['data' => ['removed' => true]]);
    }

    private function guestToken(Request $request): ?string
    {
        $raw = $request->attributes->get('guest_token') ?? $request->header('X-Guest-Token');

        return is_string($raw) && $raw !== '' ? $raw : null;
    }
}
