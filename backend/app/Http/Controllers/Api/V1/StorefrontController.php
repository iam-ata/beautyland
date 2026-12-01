<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\ContactStatus;
use App\Enums\PublishStatus;
use App\Enums\ReviewStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Storefront\ContactCreateRequest;
use App\Http\Requests\Storefront\QuizRecommendRequest;
use App\Http\Requests\Storefront\ReviewCreateRequest;
use App\Http\Requests\Storefront\TrackOrderRequest;
use App\Http\Resources\BlogPostResource;
use App\Http\Resources\ProductCardResource;
use App\Http\Resources\ProductDetailResource;
use App\Http\Resources\TrackedOrderResource;
use App\Jobs\SendWebhookJob;
use App\Models\BlogPost;
use App\Models\Brand;
use App\Models\Category;
use App\Models\ContactSubmission;
use App\Models\CustomForm;
use App\Models\CustomPage;
use App\Models\FormSubmission;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\Review;
use App\Models\StockAlert;
use App\QueryPipelines\ProductFilterPipeline;
use App\Services\Cms\StorefrontBootstrapService;
use App\Services\Quiz\QuizService;
use App\Services\Settings\StorefrontRulesProvider;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;

final class StorefrontController extends Controller
{
    public function bootstrap(Request $request, StorefrontBootstrapService $service): JsonResponse|Response
    {
        $result = $service->getBootstrapWithEtag();
        $ifNoneMatch = trim((string) $request->header('If-None-Match', ''));

        if ($ifNoneMatch !== '' && hash_equals($result['etag'], $ifNoneMatch)) {
            return response('', 304, ['ETag' => $result['etag']]);
        }

        return response()->json(
            ['data' => $result['payload']],
            200,
            ['ETag' => $result['etag'], 'Cache-Control' => 'public, max-age=60']
        );
    }

    public function categories(): JsonResponse
    {
        $items = Category::query()
            ->with(['subCategories' => static fn ($q) => $q->orderBy('sort_order')])
            ->where('publish_status', PublishStatus::Published)
            ->orderBy('sort_order')
            ->get();

        return response()->json(['data' => $items]);
    }

    public function brands(): JsonResponse
    {
        $items = Brand::query()->orderByDesc('product_count')->orderBy('id')->get();

        return response()->json(['data' => $items]);
    }

    public function products(Request $request, ProductFilterPipeline $pipeline): JsonResponse
    {
        $filters = $request->query();
        $sort = is_string($filters['sort'] ?? null) ? $filters['sort'] : 'popular';
        $query = $pipeline->build($filters);

        if ($request->query('cursor') !== null || $request->query('pagination') === 'cursor') {
            $limit = max(1, min(100, (int) $request->query('limit', '20')));
            $cursor = is_string($request->query('cursor')) ? $request->query('cursor') : null;
            $includeTotal = filter_var($request->query('include_total', 'false'), FILTER_VALIDATE_BOOLEAN);
            $page = $pipeline->paginateWithCursor($query, $sort, $cursor, $limit, $includeTotal);

            return response()->json([
                'data' => ProductCardResource::collection($page['items']),
                'meta' => [
                    'next_cursor' => $page['next_cursor'],
                    'has_more' => $page['has_more'],
                    'total' => $page['total'],
                ],
            ]);
        }

        $perPage = max(1, min(100, (int) $request->query('per_page', '20')));
        $paginator = $query->paginate($perPage);

        return response()->json([
            'data' => ProductCardResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function productShow(string $slug): JsonResponse
    {
        $product = Product::query()
            ->published()
            ->where('slug', $slug)
            ->with([
                'shades',
                'volumes',
                'reviews' => static fn ($q) => $q->where('status', ReviewStatus::Approved)->orderByDesc('id'),
                'questions' => static fn ($q) => $q->where('status', 'answered')->orderByDesc('id'),
            ])
            ->firstOrFail();

        return response()->json(['data' => new ProductDetailResource($product)]);
    }

    public function productReviews(Product $product): JsonResponse
    {
        abort_unless($product->isPublishedNow(), 404);
        $reviews = $product->reviews()->where('status', ReviewStatus::Approved)->orderByDesc('id')->paginate(20);

        return response()->json(['data' => $reviews]);
    }

    public function storeReview(ReviewCreateRequest $request, Product $product): JsonResponse
    {
        abort_unless($product->isPublishedNow(), 404);
        $v = $request->validated();

        $review = new Review([
            'external_id' => 'rev-'.Str::uuid()->toString(),
            'product_id' => $product->id,
            'author' => strip_tags((string) $v['author']),
            'rating' => (int) $v['rating'],
            'date_label' => now('Asia/Tehran')->format('Y/m/d'),
            'comment' => strip_tags((string) $v['comment']),
            'shade_used' => isset($v['shade_used']) && is_string($v['shade_used']) ? strip_tags($v['shade_used']) : null,
        ]);
        $review->user_id = $request->user()?->id;
        $review->is_buyer_verified = $request->user() !== null;
        $review->status = ReviewStatus::Pending;
        $review->save();

        return response()->json(['data' => $review], 201);
    }

    public function storeQuestion(Request $request, Product $product): JsonResponse
    {
        abort_unless($product->isPublishedNow(), 404);
        $data = $request->validate([
            'author' => ['required', 'string', 'min:2', 'max:120'],
            'question' => ['required', 'string', 'min:5', 'max:1500'],
        ]);

        $question = ProductQuestion::query()->create([
            'external_id' => 'pq-'.Str::uuid()->toString(),
            'product_id' => $product->id,
            'author' => strip_tags((string) $data['author']),
            'question' => strip_tags((string) $data['question']),
            'created_at_label' => now('Asia/Tehran')->format('Y/m/d'),
            'status' => 'pending',
        ]);

        return response()->json(['data' => $question], 201);
    }

    public function storeStockAlert(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'shade_id' => ['nullable', 'integer'],
            'volume_id' => ['nullable', 'integer'],
            'contact' => ['required', 'string', 'min:5', 'max:160'],
            'channel' => ['sometimes', 'string', 'in:sms,email'],
        ]);

        /** @var Product $product */
        $product = Product::query()->findOrFail((int) $data['product_id']);
        $alert = StockAlert::query()->create([
            'external_id' => 'alt-'.Str::uuid()->toString(),
            'product_id' => $product->id,
            'product_title' => $product->title,
            'shade_id' => isset($data['shade_id']) && is_numeric($data['shade_id']) ? (int) $data['shade_id'] : null,
            'volume_id' => isset($data['volume_id']) && is_numeric($data['volume_id']) ? (int) $data['volume_id'] : null,
            'contact' => PersianDigitNormalizer::normalize(trim((string) $data['contact'])),
            'channel' => (string) ($data['channel'] ?? 'sms'),
            'status' => 'waiting',
            'created_at_label' => now('Asia/Tehran')->format('Y/m/d'),
        ]);

        return response()->json(['data' => $alert], 201);
    }

    public function blogIndex(Request $request): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '12')));
        $posts = BlogPost::query()
            ->where('publish_status', PublishStatus::Published)
            ->when(is_string($request->query('category')), static fn ($q) => $q->where('category', (string) $request->query('category')))
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json(['data' => BlogPostResource::collection($posts->items()), 'meta' => ['total' => $posts->total()]]);
    }

    public function blogShow(string $slug): JsonResponse
    {
        $post = BlogPost::query()
            ->where('publish_status', PublishStatus::Published)
            ->where('slug', $slug)
            ->firstOrFail();

        return response()->json(['data' => new BlogPostResource($post)]);
    }

    public function pageShow(string $slug): JsonResponse
    {
        $page = CustomPage::query()
            ->where('status', 'published')
            ->where('slug', $slug)
            ->firstOrFail();

        return response()->json(['data' => $page]);
    }

    public function submitContact(ContactCreateRequest $request): JsonResponse
    {
        $v = $request->validated();
        $msg = new ContactSubmission([
            'external_id' => 'msg-'.Str::uuid()->toString(),
            'name' => strip_tags((string) $v['name']),
            'phone' => (string) $v['phone'],
            'note' => strip_tags((string) $v['note']),
            'created_at_label' => now('Asia/Tehran')->format('Y/m/d H:i'),
        ]);
        $msg->status = ContactStatus::Unread;
        $msg->save();

        return response()->json(['data' => $msg], 201);
    }

    public function submitCustomForm(Request $request, string $slug): JsonResponse
    {
        $form = CustomForm::query()->where('slug', $slug)->where('status', 'active')->firstOrFail();
        $validated = $request->validate(['data' => ['required', 'array']]);
        /** @var array<string, mixed> $payload */
        $payload = is_array($validated['data'] ?? null) ? $validated['data'] : [];

        $submission = FormSubmission::query()->create([
            'custom_form_id' => $form->id,
            'form_slug' => $form->slug,
            'form_title' => $form->title,
            'data' => $payload,
            'status' => 'unread',
        ]);

        SendWebhookJob::dispatch('form.submitted', ['form_slug' => $form->slug, 'submission_id' => $submission->id]);

        return response()->json(['data' => $submission, 'message' => $form->success_message], 201);
    }

    public function recommendQuiz(QuizRecommendRequest $request, QuizService $quizService): JsonResponse
    {
        $v = $request->validated();
        $concernsRaw = is_array($v['concerns'] ?? null) ? $v['concerns'] : [];
        $concerns = array_values(array_filter($concernsRaw, 'is_string'));

        $result = $quizService->recommend(
            skinType: (string) $v['skin_type'],
            concerns: $concerns,
            budget: isset($v['budget']) && is_string($v['budget']) ? $v['budget'] : null,
        );

        return response()->json(['data' => $result]);
    }

    public function trackOrder(TrackOrderRequest $request, StorefrontRulesProvider $rulesProvider): JsonResponse
    {
        $cmsRules = $rulesProvider->getSlice('rules', []);
        $identity = $rulesProvider->getSlice('siteIdentity', []);
        $identityTracking = is_array($identity) ? ($identity['siteSettings']['enableGuestTracking'] ?? null) : null;
        $trackingEnabled = $identityTracking ?? (is_array($cmsRules) ? ($cmsRules['enableGuestTracking'] ?? true) : true);
        if (! (bool) $trackingEnabled) {
            abort(403, 'پیگیری مهمان در حال حاضر غیرفعال است. لطفاً وارد حساب کاربری شوید.');
        }

        /** @var array{order_number: string, mobile: string} $v */
        $v = $request->validated();
        $order = Order::query()
            ->with('items')
            ->where('order_number', $v['order_number'])
            ->where('mobile', $v['mobile'])
            ->firstOrFail();

        return response()->json(['data' => new TrackedOrderResource($order)]);
    }
}
