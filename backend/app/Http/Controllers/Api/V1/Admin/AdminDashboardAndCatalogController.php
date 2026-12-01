<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Actions\Catalog\BulkUpdateProductsAction;
use App\Actions\Catalog\UpsertProductAction;
use App\Enums\OrderStatus;
use App\Enums\PublishStatus;
use App\Enums\ReviewStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BrandUpsertRequest;
use App\Http\Requests\Admin\CategoryUpsertRequest;
use App\Http\Requests\Admin\CouponUpsertRequest;
use App\Http\Requests\Admin\ProductUpsertRequest;
use App\Http\Resources\ProductCardResource;
use App\Http\Resources\ProductDetailResource;
use App\Models\Brand;
use App\Models\Category;
use App\Models\ContactSubmission;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use App\QueryPipelines\ProductFilterPipeline;
use App\Services\Accounting\AccountingReportService;
use App\Services\Security\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class AdminDashboardAndCatalogController extends Controller
{
    public function overview(Request $request, AccountingReportService $accounting): JsonResponse
    {
        $staff = $request->user();
        $canReadOrders = $staff?->hasPermission('orders.read') ?? false;
        return response()->json([
            'data' => [
                'accounting' => ($staff?->hasPermission('accounting.read') ?? false) ? $accounting->computeSummary() : null,
                'counts' => [
                    'products' => Product::query()->count(),
                    'low_stock_products' => Product::query()->where('stock_count', '<=', 5)->count(),
                    'pending_orders' => $canReadOrders ? Order::query()->whereIn('status', [OrderStatus::Pending, OrderStatus::Processing])->count() : null,
                    'pending_reviews' => Review::query()->where('status', ReviewStatus::Pending)->count(),
                    'unread_inbox' => ContactSubmission::query()->where('status', 'unread')->count(),
                    'customers' => User::query()->where('role', 'customer')->count(),
                ],
            ],
        ]);
    }

    public function products(Request $request, ProductFilterPipeline $pipeline): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '25')));
        $paginator = $pipeline->build($request->query(), includeDrafts: true)->paginate($perPage);

        return response()->json([
            'data' => ProductCardResource::collection($paginator->items()),
            'meta' => ['total' => $paginator->total(), 'current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage()],
        ]);
    }

    public function storeProduct(ProductUpsertRequest $request, UpsertProductAction $action): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $product = $action->execute($request->toDto(), $actor, null, $request);

        return response()->json(['data' => new ProductDetailResource($product)], 201);
    }

    public function updateProduct(ProductUpsertRequest $request, Product $product, UpsertProductAction $action): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $updated = $action->execute($request->toDto(), $actor, $product, $request);

        return response()->json(['data' => new ProductDetailResource($updated)]);
    }

    public function destroyProduct(Request $request, Product $product, UpsertProductAction $action, AuditLogger $audit): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $product->delete();
        $action->recalculateCounts();
        $audit->record($actor, 'product.deleted', 'product', (string) $product->id, 'حذف محصول '.$product->title, request: $request);

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function bulkProducts(Request $request, BulkUpdateProductsAction $action): JsonResponse
    {
        $v = $request->validate([
            'product_ids' => ['required', 'array', 'min:1', 'max:200'],
            'product_ids.*' => ['integer', 'min:1'],
            'in_stock' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'is_flash_deal' => ['sometimes', 'boolean'],
            'discount_percent' => ['sometimes', 'integer', 'min:0', 'max:95'],
            'publish_status' => ['sometimes', 'string', Rule::enum(PublishStatus::class)],
        ]);

        /** @var User $actor */
        $actor = $request->user();
        $ids = array_values(array_map('intval', is_array($v['product_ids']) ? $v['product_ids'] : []));
        $changes = array_diff_key($v, ['product_ids' => true]);
        $count = $action->execute($ids, $changes, $actor, $request);

        return response()->json(['data' => ['updated_count' => $count]]);
    }

    public function categories(): JsonResponse
    {
        return response()->json(['data' => Category::query()->with('subCategories')->orderBy('sort_order')->get()]);
    }

    public function storeCategory(CategoryUpsertRequest $request): JsonResponse
    {
        return response()->json(['data' => Category::query()->create($request->payload())], 201);
    }

    public function updateCategory(CategoryUpsertRequest $request, Category $category): JsonResponse
    {
        $category->update($request->payload());

        return response()->json(['data' => $category->refresh()]);
    }

    public function destroyCategory(Category $category): JsonResponse
    {
        $category->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function brands(): JsonResponse
    {
        return response()->json(['data' => Brand::query()->orderBy('id')->get()]);
    }

    public function storeBrand(BrandUpsertRequest $request): JsonResponse
    {
        return response()->json(['data' => Brand::query()->create($request->payload())], 201);
    }

    public function updateBrand(BrandUpsertRequest $request, Brand $brand): JsonResponse
    {
        $brand->update($request->payload());

        return response()->json(['data' => $brand->refresh()]);
    }

    public function destroyBrand(Brand $brand): JsonResponse
    {
        $brand->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function coupons(): JsonResponse
    {
        return response()->json(['data' => Coupon::query()->orderByDesc('id')->get()]);
    }

    public function storeCoupon(CouponUpsertRequest $request): JsonResponse
    {
        return response()->json(['data' => Coupon::query()->create($request->payload())], 201);
    }

    public function updateCoupon(CouponUpsertRequest $request, Coupon $coupon): JsonResponse
    {
        $coupon->update($request->payload());

        return response()->json(['data' => $coupon->refresh()]);
    }

    public function destroyCoupon(Coupon $coupon): JsonResponse
    {
        $coupon->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }
}
