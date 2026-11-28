<?php

declare(strict_types=1);

namespace App\Services\Accounting;

use App\Enums\LedgerEntryType;
use App\Enums\OrderStatus;
use App\Enums\SettlementStatus;
use App\Models\DailyFinancialSummary;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class AccountingReportService
{
    /**
     * Computes P&L metrics matching src/utils/accounting.ts 1:1 via indexed SQL aggregates.
     *
     * @return array{
     *     activeOrderCount: int,
     *     cancelledOrderCount: int,
     *     grossMerchandiseSales: int,
     *     totalDiscounts: int,
     *     shippingCollected: int,
     *     vatCollected: int,
     *     totalRecognizedSales: int,
     *     settledSales: int,
     *     pendingSettlement: int,
     *     totalCogs: int,
     *     totalGatewayFees: int,
     *     grossProfitOnSales: int,
     *     manualIncome: int,
     *     manualExpenses: int,
     *     netOperatingProfit: int,
     *     netMarginPct: float
     * }
     */
    public function computeSummary(?string $fromDate = null, ?string $toDate = null): array
    {
        $excludedStatuses = [OrderStatus::Cancelled->value, OrderStatus::Returned->value];

        $fromNorm = $fromDate !== null && $fromDate !== '' ? substr($fromDate, 0, 10) : null;
        $toNorm = $toDate !== null && $toDate !== '' ? substr($toDate, 0, 10).' 23:59:59' : null;

        $activeOrderAgg = DB::table('orders')
            ->whereNull('deleted_at')
            ->whereNotIn('status', $excludedStatuses)
            ->when($fromNorm !== null, static fn ($q) => $q->where('iso_date', '>=', $fromNorm))
            ->when($toNorm !== null, static fn ($q) => $q->where('iso_date', '<=', $toNorm))
            ->selectRaw('
                COUNT(*) as active_count,
                COALESCE(SUM(subtotal), 0) as gms,
                COALESCE(SUM(discount), 0) as discounts,
                COALESCE(SUM(shipping_cost), 0) as shipping,
                COALESCE(SUM(vat_amount), 0) as vat,
                COALESCE(SUM(total), 0) as recognized,
                COALESCE(SUM(gateway_fee), 0) as fees,
                COALESCE(SUM(CASE WHEN settlement_status = ? THEN total ELSE 0 END), 0) as settled
            ', [SettlementStatus::Settled->value])
            ->first();

        $cancelledCount = (int) DB::table('orders')
            ->whereNull('deleted_at')
            ->whereIn('status', $excludedStatuses)
            ->when($fromNorm !== null, static fn ($q) => $q->where('iso_date', '>=', $fromNorm))
            ->when($toNorm !== null, static fn ($q) => $q->where('iso_date', '<=', $toNorm))
            ->count();

        $cogsSum = (int) DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->whereNull('orders.deleted_at')
            ->whereNotIn('orders.status', $excludedStatuses)
            ->when($fromNorm !== null, static fn ($q) => $q->where('orders.iso_date', '>=', $fromNorm))
            ->when($toNorm !== null, static fn ($q) => $q->where('orders.iso_date', '<=', $toNorm))
            ->selectRaw('COALESCE(SUM(order_items.qty * order_items.unit_cogs), 0) as total_cogs')
            ->value('total_cogs');

        $ledgerAgg = DB::table('ledger_entries')
            ->when($fromNorm !== null, static fn ($q) => $q->where('iso_date', '>=', $fromNorm))
            ->when($toNorm !== null, static fn ($q) => $q->where('iso_date', '<=', $toNorm))
            ->selectRaw('
                COALESCE(SUM(CASE WHEN type = ? THEN amount ELSE 0 END), 0) as manual_income,
                COALESCE(SUM(CASE WHEN type = ? THEN amount ELSE 0 END), 0) as manual_expenses
            ', [LedgerEntryType::Income->value, LedgerEntryType::Expense->value])
            ->first();

        $activeOrderCount = (int) ($activeOrderAgg->active_count ?? 0);
        $grossMerchandiseSales = (int) ($activeOrderAgg->gms ?? 0);
        $totalDiscounts = (int) ($activeOrderAgg->discounts ?? 0);
        $shippingCollected = (int) ($activeOrderAgg->shipping ?? 0);
        $vatCollected = (int) ($activeOrderAgg->vat ?? 0);
        $totalRecognizedSales = (int) ($activeOrderAgg->recognized ?? 0);
        $totalGatewayFees = (int) ($activeOrderAgg->fees ?? 0);
        $settledSales = (int) ($activeOrderAgg->settled ?? 0);

        $manualIncome = (int) ($ledgerAgg->manual_income ?? 0);
        $manualExpenses = (int) ($ledgerAgg->manual_expenses ?? 0);

        $pendingSettlement = max(0, $totalRecognizedSales - $settledSales);
        $grossProfitOnSales = max(0, $totalRecognizedSales - $vatCollected - $cogsSum);
        $netOperatingProfit = $totalRecognizedSales
            + $manualIncome
            - $cogsSum
            - $totalGatewayFees
            - $vatCollected
            - $manualExpenses;

        $netMarginPct = $totalRecognizedSales > 0
            ? round(($netOperatingProfit / $totalRecognizedSales) * 100, 1)
            : 0.0;

        return [
            'activeOrderCount' => $activeOrderCount,
            'cancelledOrderCount' => $cancelledCount,
            'grossMerchandiseSales' => $grossMerchandiseSales,
            'totalDiscounts' => $totalDiscounts,
            'shippingCollected' => $shippingCollected,
            'vatCollected' => $vatCollected,
            'totalRecognizedSales' => $totalRecognizedSales,
            'settledSales' => $settledSales,
            'pendingSettlement' => $pendingSettlement,
            'totalCogs' => $cogsSum,
            'totalGatewayFees' => $totalGatewayFees,
            'grossProfitOnSales' => $grossProfitOnSales,
            'manualIncome' => $manualIncome,
            'manualExpenses' => $manualExpenses,
            'netOperatingProfit' => $netOperatingProfit,
            'netMarginPct' => $netMarginPct,
        ];
    }

    public function rebuildDailySummaries(?string $onlyDate = null): int
    {
        $onlyNorm = $onlyDate !== null && $onlyDate !== '' ? substr($onlyDate, 0, 10) : null;

        $rawDates = DB::table('orders')
            ->whereNull('deleted_at')
            ->when($onlyNorm !== null, static fn ($q) => $q->where('iso_date', '>=', $onlyNorm)->where('iso_date', '<=', $onlyNorm.' 23:59:59'))
            ->distinct()
            ->pluck('iso_date')
            ->merge(
                DB::table('ledger_entries')
                    ->when($onlyNorm !== null, static fn ($q) => $q->where('iso_date', '>=', $onlyNorm)->where('iso_date', '<=', $onlyNorm.' 23:59:59'))
                    ->distinct()
                    ->pluck('iso_date')
            );

        $dates = $rawDates
            ->map(static fn ($d): string => substr((string) $d, 0, 10))
            ->filter(static fn (string $d): bool => $d !== '')
            ->unique()
            ->values();

        $count = 0;
        foreach ($dates as $dateStr) {
            $summary = $this->computeSummary($dateStr, $dateStr);
            DB::table('daily_financial_summaries')->updateOrInsert(
                ['date' => $dateStr],
                [
                    'active_order_count' => $summary['activeOrderCount'],
                    'cancelled_order_count' => $summary['cancelledOrderCount'],
                    'gross_merchandise_sales' => $summary['grossMerchandiseSales'],
                    'total_discounts' => $summary['totalDiscounts'],
                    'shipping_collected' => $summary['shippingCollected'],
                    'vat_collected' => $summary['vatCollected'],
                    'total_recognized_sales' => $summary['totalRecognizedSales'],
                    'settled_sales' => $summary['settledSales'],
                    'total_cogs' => $summary['totalCogs'],
                    'total_gateway_fees' => $summary['totalGatewayFees'],
                    'manual_income' => $summary['manualIncome'],
                    'manual_expenses' => $summary['manualExpenses'],
                    'updated_at' => now()->format('Y-m-d H:i:s'),
                ]
            );
            $count++;
        }

        if ($onlyDate === null) {
            DailyFinancialSummary::query()->whereNotIn('date', $dates->all())->delete();
        }

        return $count;
    }

    public function streamOrdersCsv(?string $fromDate = null, ?string $toDate = null): StreamedResponse
    {
        return response()->streamDownload(function () use ($fromDate, $toDate): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }

            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, [
                'order_number', 'iso_date', 'customer_name', 'mobile', 'province', 'city',
                'subtotal', 'discount', 'shipping_cost', 'vat_amount', 'gateway_fee', 'total',
                'gateway_code', 'status', 'settlement_status', 'tracking_code',
            ]);

            Order::query()
                ->when($fromDate !== null && $fromDate !== '', static fn ($q) => $q->where('iso_date', '>=', $fromDate))
                ->when($toDate !== null && $toDate !== '', static fn ($q) => $q->where('iso_date', '<=', $toDate))
                ->orderBy('id')
                ->lazyById(500)
                ->each(static function (Order $order) use ($out): void {
                    fputcsv($out, [
                        self::sanitizeCsvCell($order->order_number),
                        self::sanitizeCsvCell(substr((string) $order->iso_date, 0, 10)),
                        self::sanitizeCsvCell($order->customer_name),
                        self::sanitizeCsvCell($order->mobile),
                        self::sanitizeCsvCell($order->province),
                        self::sanitizeCsvCell($order->city),
                        (string) $order->subtotal,
                        (string) $order->discount,
                        (string) $order->shipping_cost,
                        (string) $order->vat_amount,
                        (string) $order->gateway_fee,
                        (string) $order->total,
                        self::sanitizeCsvCell($order->gateway_code->value),
                        self::sanitizeCsvCell($order->status->value),
                        self::sanitizeCsvCell($order->settlement_status->value),
                        self::sanitizeCsvCell($order->tracking_code),
                    ]);
                });

            fclose($out);
        }, 'beautyland-orders-export.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function streamCustomersCsv(): StreamedResponse
    {
        return response()->streamDownload(function (): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }

            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['id', 'name', 'mobile', 'email', 'city', 'skin_type', 'status']);

            User::query()
                ->where('role', 'customer')
                ->orderBy('id')
                ->lazyById(500)
                ->each(static function (User $user) use ($out): void {
                    fputcsv($out, [
                        (string) $user->id,
                        self::sanitizeCsvCell($user->name),
                        self::sanitizeCsvCell($user->mobile ?? ''),
                        self::sanitizeCsvCell($user->email ?? ''),
                        self::sanitizeCsvCell($user->city ?? ''),
                        self::sanitizeCsvCell($user->skin_type ?? ''),
                        self::sanitizeCsvCell($user->status),
                    ]);
                });

            fclose($out);
        }, 'beautyland-customers-export.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Neutralizes formula injection (CWE-1236) when CSV files are opened in spreadsheet software.
     */
    private static function sanitizeCsvCell(string $value): string
    {
        $trimmed = ltrim($value);
        if ($trimmed !== '' && in_array($trimmed[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$value;
        }

        return $value;
    }
}
