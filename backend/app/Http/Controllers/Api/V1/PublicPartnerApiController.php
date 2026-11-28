<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Http\Resources\ProductCardResource;
use App\Models\Order;
use App\QueryPipelines\ProductFilterPipeline;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PublicPartnerApiController extends Controller
{
    public function products(Request $request, ProductFilterPipeline $pipeline): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '25')));
        $paginator = $pipeline->build($request->query())->paginate($perPage);

        return response()->json(['data' => ProductCardResource::collection($paginator->items())]);
    }

    public function orders(Request $request): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '25')));
        $orders = Order::query()->with('items')->orderByDesc('id')->paginate($perPage);

        return response()->json(['data' => OrderResource::collection($orders->items())]);
    }

    public function acknowledgeOrder(Order $order): JsonResponse
    {
        return response()->json([
            'data' => [
                'order_number' => $order->order_number,
                'acknowledged_at' => now()->toAtomString(),
            ],
        ]);
    }
}
