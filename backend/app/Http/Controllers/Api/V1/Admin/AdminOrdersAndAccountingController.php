<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Admin;

use App\Actions\Order\TransitionOrderAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LedgerEntryRequest;
use App\Http\Requests\Admin\OrderUpdateRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\UserResource;
use App\Models\CustomerCrmNote;
use App\Models\LedgerEntry;
use App\Models\Order;
use App\Models\User;
use App\Services\Accounting\AccountingReportService;
use App\Services\Security\AuditLogger;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class AdminOrdersAndAccountingController extends Controller
{
    public function orders(Request $request): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '25')));
        $orders = Order::query()
            ->with('items')
            ->when(is_string($request->query('status')) && $request->query('status') !== '', static fn ($q) => $q->where('status', (string) $request->query('status')))
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json([
            'data' => OrderResource::collection($orders->items()),
            'meta' => ['total' => $orders->total(), 'current_page' => $orders->currentPage()],
        ]);
    }

    public function showOrder(Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        return response()->json(['data' => new OrderResource($order->load('items'))]);
    }

    public function updateOrder(OrderUpdateRequest $request, Order $order, TransitionOrderAction $action): JsonResponse
    {
        $dto = $request->toDto();
        if ($dto->status !== null || $dto->trackingCode !== null) {
            $this->authorize('updateTracking', $order);
        }
        if ($dto->settlementStatus !== null) {
            $this->authorize('updateSettlement', $order);
        }

        /** @var User $actor */
        $actor = $request->user();

        return response()->json(['data' => new OrderResource($action->execute($order, $dto, $actor, $request))]);
    }

    public function exportOrdersCsv(Request $request, AccountingReportService $accounting): StreamedResponse
    {
        $from = is_string($request->query('from')) ? $request->query('from') : null;
        $to = is_string($request->query('to')) ? $request->query('to') : null;

        return $accounting->streamOrdersCsv($from, $to);
    }

    public function accountingSummary(Request $request, AccountingReportService $accounting): JsonResponse
    {
        $from = is_string($request->query('from')) ? $request->query('from') : null;
        $to = is_string($request->query('to')) ? $request->query('to') : null;

        return response()->json(['data' => $accounting->computeSummary($from, $to)]);
    }

    public function ledgerIndex(Request $request): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '50')));

        return response()->json(['data' => LedgerEntry::query()->orderByDesc('iso_date')->orderByDesc('id')->paginate($perPage)]);
    }

    public function storeLedger(LedgerEntryRequest $request, AuditLogger $audit): JsonResponse
    {
        $entry = LedgerEntry::query()->create($request->payload());
        /** @var User $actor */
        $actor = $request->user();
        $audit->record($actor, 'ledger.created', 'ledger_entry', (string) $entry->id, $entry->title, ['amount' => $entry->amount], $request);

        return response()->json(['data' => $entry], 201);
    }

    public function destroyLedger(Request $request, LedgerEntry $entry, AuditLogger $audit): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $entry->delete();
        $audit->record($actor, 'ledger.deleted', 'ledger_entry', (string) $entry->id, 'حذف سند مالی '.$entry->title, request: $request);

        return response()->json(['data' => ['deleted' => true]]);
    }

    public function customers(Request $request): JsonResponse
    {
        $perPage = max(1, min(100, (int) $request->query('per_page', '25')));
        $users = User::query()->where('role', 'customer')->orderByDesc('id')->paginate($perPage);

        return response()->json(['data' => UserResource::collection($users->items()), 'meta' => ['total' => $users->total()]]);
    }

    public function upsertCrmNote(Request $request, string $mobile): JsonResponse
    {
        $normalized = PersianDigitNormalizer::normalizeMobile($mobile);
        $v = $request->validate([
            'skin_type' => ['nullable', 'string', 'max:160'],
            'tags' => ['nullable', 'array', 'max:15'],
            'tags.*' => ['string', 'max:40'],
            'note' => ['nullable', 'string', 'max:2000'],
        ]);

        $record = CustomerCrmNote::query()->updateOrCreate(
            ['mobile' => $normalized],
            [
                'skin_type' => is_string($v['skin_type'] ?? null) ? strip_tags($v['skin_type']) : null,
                'tags' => is_array($v['tags'] ?? null) ? array_values(array_filter($v['tags'], 'is_string')) : [],
                'note' => is_string($v['note'] ?? null) ? strip_tags($v['note']) : null,
            ]
        );

        return response()->json(['data' => $record]);
    }

    public function exportCustomersCsv(AccountingReportService $accounting): StreamedResponse
    {
        return $accounting->streamCustomersCsv();
    }
}
