<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\ContactStatus;
use App\Enums\ReviewStatus;
use App\Enums\UserRole;
use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApiKeyCreateRequest;
use App\Http\Requests\Admin\UserUpsertRequest;
use App\Http\Requests\Admin\WebhookEndpointRequest;
use App\Http\Resources\ApiKeyResource;
use App\Http\Resources\UserResource;
use App\Models\ApiKey;
use App\Models\AuditLog;
use App\Models\ContactSubmission;
use App\Models\PaymentGateway;
use App\Models\ProductQuestion;
use App\Models\Review;
use App\Models\ShippingCarrier;
use App\Models\SmsTemplate;
use App\Models\StockAlert;
use App\Models\User;
use App\Models\WebhookEndpoint;
use App\Services\Cms\BackupService;
use App\Services\Security\ApiKeyService;
use App\Services\Security\AuditLogger;
use App\Services\Webhook\WebhookDispatcher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class AdminGovernanceAndOpsController extends Controller
{
    public function reviews(Request $request): JsonResponse
    {
        return response()->json(['data' => Review::query()->orderByDesc('id')->paginate(30)]);
    }

    public function updateReview(Request $request, Review $review): JsonResponse
    {
        $v = $request->validate([
            'status' => ['sometimes', 'string', Rule::enum(ReviewStatus::class)],
            'admin_reply' => ['nullable', 'string', 'max:2000'],
        ]);
        if (isset($v['status']) && is_string($v['status'])) {
            $review->status = ReviewStatus::from($v['status']);
        }
        if (array_key_exists('admin_reply', $v)) {
            $review->admin_reply = is_string($v['admin_reply']) ? strip_tags($v['admin_reply']) : null;
        }
        $review->save();

        return response()->json(['data' => $review]);
    }

    public function inbox(): JsonResponse
    {
        return response()->json(['data' => ContactSubmission::query()->orderByDesc('id')->paginate(30)]);
    }

    public function updateInbox(Request $request, ContactSubmission $contact): JsonResponse
    {
        $v = $request->validate([
            'status' => ['sometimes', 'string', Rule::enum(ContactStatus::class)],
            'admin_note' => ['nullable', 'string', 'max:2000'],
        ]);
        if (isset($v['status']) && is_string($v['status'])) {
            $contact->status = ContactStatus::from($v['status']);
        }
        if (array_key_exists('admin_note', $v)) {
            $contact->admin_note = is_string($v['admin_note']) ? strip_tags($v['admin_note']) : null;
        }
        $contact->save();

        return response()->json(['data' => $contact]);
    }

    public function questions(): JsonResponse
    {
        return response()->json(['data' => ProductQuestion::query()->orderByDesc('id')->paginate(30)]);
    }

    public function answerQuestion(Request $request, ProductQuestion $question): JsonResponse
    {
        $v = $request->validate([
            'answer' => ['required', 'string', 'min:2', 'max:2000'],
            'status' => ['sometimes', 'string', Rule::in(['answered', 'pending', 'rejected'])],
        ]);
        $question->answer = strip_tags((string) $v['answer']);
        $question->status = (string) ($v['status'] ?? 'answered');
        $question->answered_at_label = now('Asia/Tehran')->format('Y/m/d');
        $question->save();

        return response()->json(['data' => $question]);
    }

    public function stockAlerts(): JsonResponse
    {
        return response()->json(['data' => StockAlert::query()->orderByDesc('id')->paginate(50)]);
    }

    public function gateways(): JsonResponse
    {
        return response()->json(['data' => PaymentGateway::query()->orderBy('id')->get()]);
    }

    public function updateGateway(Request $request, PaymentGateway $gateway): JsonResponse
    {
        $v = $request->validate([
            'title' => ['sometimes', 'string', 'max:120'],
            'description' => ['sometimes', 'string', 'max:255'],
            'enabled' => ['sometimes', 'boolean'],
            'is_default' => ['sometimes', 'boolean'],
            'mode' => ['sometimes', 'string', Rule::in(['sandbox', 'live'])],
            'merchant_id' => ['sometimes', 'nullable', 'string', 'max:120'],
            'terminal_id' => ['sometimes', 'nullable', 'string', 'max:120'],
            'fee_pct' => ['sometimes', 'numeric', 'min:0', 'max:20'],
            'min_order_amount' => ['sometimes', 'integer', 'min:0'],
            'max_order_amount' => ['sometimes', 'nullable', 'integer', 'min:0'],
        ]);
        $gateway->getConnection()->transaction(static function () use ($gateway, $v): void {
            if (($v['is_default'] ?? false) === true) {
                PaymentGateway::query()->where('id', '!=', $gateway->id)->where('is_default', true)->update(['is_default' => false]);
                $v['enabled'] = true;
            }
            if (($v['enabled'] ?? null) === false) {
                $v['is_default'] = false;
            }
            $gateway->update($v);
        });

        return response()->json(['data' => $gateway->refresh()]);
    }

    public function carriers(): JsonResponse
    {
        return response()->json(['data' => ShippingCarrier::query()->orderBy('id')->get()]);
    }

    public function updateCarrier(Request $request, ShippingCarrier $carrier): JsonResponse
    {
        $v = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'description' => ['sometimes', 'nullable', 'string', 'max:255'],
            'estimated_days' => ['sometimes', 'nullable', 'string', 'max:80'],
            'cost' => ['sometimes', 'integer', 'min:0'],
            'enabled' => ['sometimes', 'boolean'],
            'eligible_for_free_shipping' => ['sometimes', 'boolean'],
            'allowed_cities' => ['sometimes', 'nullable', 'array', 'max:100'],
            'allowed_cities.*' => ['string', 'max:80'],
        ]);
        $carrier->update($v);

        return response()->json(['data' => $carrier->refresh()]);
    }

    public function smsTemplates(): JsonResponse
    {
        return response()->json(['data' => SmsTemplate::query()->orderBy('id')->get()]);
    }

    public function updateSmsTemplate(Request $request, SmsTemplate $template): JsonResponse
    {
        $v = $request->validate([
            'enabled' => ['sometimes', 'boolean'],
            'template' => ['sometimes', 'string', 'max:500'],
        ]);
        $template->update($v);

        return response()->json(['data' => $template->refresh()]);
    }

    public function webhooks(): JsonResponse
    {
        return response()->json(['data' => WebhookEndpoint::query()->orderByDesc('id')->get()]);
    }

    public function storeWebhook(WebhookEndpointRequest $request, WebhookDispatcher $dispatcher): JsonResponse
    {
        $v = $request->validated();
        $dispatcher->assertSafeExternalWebhookUrl((string) $v['url']);

        $endpoint = new WebhookEndpoint([
            'external_id' => 'wh-'.Str::uuid()->toString(),
            'name' => (string) $v['name'],
            'url' => (string) $v['url'],
            'active' => (bool) ($v['active'] ?? true),
            'events' => is_array($v['events']) ? $v['events'] : [],
            'format' => (string) ($v['format'] ?? 'standard_json'),
            'included_sections' => is_array($v['included_sections'] ?? null) ? $v['included_sections'] : ['order'],
            'custom_headers' => is_array($v['custom_headers'] ?? null) ? $v['custom_headers'] : null,
            'retry_count' => (int) ($v['retry_count'] ?? 1),
        ]);
        if (isset($v['secret_token']) && is_string($v['secret_token'])) {
            $endpoint->secret_token_encrypted = $v['secret_token'];
        }
        $endpoint->save();

        return response()->json(['data' => $endpoint], 201);
    }

    public function destroyWebhook(WebhookEndpoint $webhook): JsonResponse
    {
        $webhook->delete();

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function apiKeys(): JsonResponse
    {
        return response()->json(['data' => ApiKeyResource::collection(ApiKey::query()->orderByDesc('id')->get())]);
    }

    public function storeApiKey(ApiKeyCreateRequest $request, ApiKeyService $service): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $dto = $request->toDto();
        $res = $service->create($dto->name, $dto->environment, $dto->scopes, $dto->allowedIps, $dto->rateLimitPerMinute, $dto->requireHmac, $dto->expiresAt, $actor, $request);

        return response()->json(['data' => new ApiKeyResource($res['api_key']), 'plain_key' => $res['plain_key'], 'plain_hmac_secret' => $res['plain_hmac_secret']], 201);
    }

    public function rotateApiKey(Request $request, ApiKey $apiKey, ApiKeyService $service): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $res = $service->rotate($apiKey, $actor, $request);

        return response()->json(['data' => new ApiKeyResource($res['api_key']), 'plain_key' => $res['plain_key'], 'plain_hmac_secret' => $res['plain_hmac_secret']]);
    }

    public function revokeApiKey(Request $request, ApiKey $apiKey, ApiKeyService $service): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();

        return response()->json(['data' => new ApiKeyResource($service->revoke($apiKey, $actor, $request))]);
    }

    public function users(): JsonResponse
    {
        return response()->json(['data' => UserResource::collection(User::query()->orderByDesc('id')->get())]);
    }

    public function storeUser(UserUpsertRequest $request, AuditLogger $audit): JsonResponse
    {
        $v = $request->validated();
        $user = new User(['name' => (string) $v['name'], 'email' => is_string($v['email'] ?? null) ? $v['email'] : null]);
        $user->external_id = 'usr-'.Str::uuid()->toString();
        $user->username = is_string($v['username'] ?? null) ? $v['username'] : null;
        $user->mobile = is_string($v['mobile'] ?? null) ? $v['mobile'] : null;
        $user->role = UserRole::from((string) $v['role']);
        $user->status = (string) ($v['status'] ?? 'active');
        $user->permission_overrides = is_array($v['permission_overrides'] ?? null)
            ? array_values(array_filter($v['permission_overrides'], 'is_string'))
            : null;
        if (isset($v['password']) && is_string($v['password']) && $v['password'] !== '') {
            $user->password = Hash::make($v['password']);
        }
        $user->save();

        /** @var User $actor */
        $actor = $request->user();
        $audit->record($actor, 'user.created', 'user', (string) $user->id, 'ایجاد کاربر '.$user->name, ['role' => $user->role->value], $request);

        return response()->json(['data' => new UserResource($user)], 201);
    }

    public function updateUser(UserUpsertRequest $request, User $user, AuditLogger $audit): JsonResponse
    {
        $v = $request->validated();
        $nextRole = UserRole::from((string) $v['role']);
        $nextStatus = (string) ($v['status'] ?? $user->status);
        if ($user->role === UserRole::SuperAdmin && ($nextRole !== UserRole::SuperAdmin || $nextStatus !== 'active')) {
            if (User::query()->where('role', UserRole::SuperAdmin)->where('status', 'active')->count() <= 1) {
                throw new DomainException(422, 'https://beautyland.ir/probs/last-super-admin', 'Operation Blocked', 'امکان تعلیق یا تنزل آخرین مدیر کل فعال وجود ندارد.');
            }
        }

        $user->name = (string) $v['name'];
        $user->username = is_string($v['username'] ?? null) ? $v['username'] : $user->username;
        $user->email = is_string($v['email'] ?? null) ? $v['email'] : $user->email;
        $user->mobile = is_string($v['mobile'] ?? null) ? $v['mobile'] : $user->mobile;
        $user->role = $nextRole;
        $user->status = $nextStatus;
        $user->permission_overrides = is_array($v['permission_overrides'] ?? null)
            ? array_values(array_filter($v['permission_overrides'], 'is_string'))
            : $user->permission_overrides;
        if (isset($v['password']) && is_string($v['password']) && $v['password'] !== '') {
            $user->password = Hash::make($v['password']);
        }
        $user->save();

        /** @var User $actor */
        $actor = $request->user();
        $audit->record($actor, 'user.updated', 'user', (string) $user->id, 'ویرایش دسترسی کاربر '.$user->name, ['role' => $user->role->value], $request);

        return response()->json(['data' => new UserResource($user)]);
    }

    public function auditLogs(Request $request): JsonResponse
    {
        $validated = $request->validate(['q' => ['nullable', 'string', 'max:120']]);
        $query = trim((string) ($validated['q'] ?? ''));
        $logs = AuditLog::query()->select(['id', 'actor_name', 'actor_role', 'action', 'target_type', 'target_id', 'summary', 'request_id', 'created_at']);
        if ($query !== '') {
            $logs->where(function ($builder) use ($query): void {
                $like = '%'.$query.'%';
                $builder->where('summary', 'like', $like)->orWhere('actor_name', 'like', $like)->orWhere('target_id', 'like', $like);
            });
        }

        return response()->json(['data' => $logs->orderByDesc('id')->paginate(50)]);
    }

    public function exportBackup(BackupService $backup): JsonResponse
    {
        return response()->json(['data' => $backup->exportSnapshot()]);
    }

    public function importBackup(Request $request, BackupService $backup): JsonResponse
    {
        $v = $request->validate(['snapshot' => ['required', 'array']]);
        /** @var array<string, mixed> $snapshot */
        $snapshot = is_array($v['snapshot']) ? $v['snapshot'] : [];
        /** @var User $actor */
        $actor = $request->user();

        return response()->json(['data' => $backup->importSnapshot($snapshot, $actor, $request)]);
    }
}
