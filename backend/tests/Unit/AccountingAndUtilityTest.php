<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\LedgerEntryType;
use App\Enums\OrderStatus;
use App\Enums\PaymentGatewayCode;
use App\Enums\SettlementStatus;
use App\Models\Coupon;
use App\Models\LedgerEntry;
use App\Models\Order;
use App\Models\OrderItem;
use App\Services\Accounting\AccountingReportService;
use App\Services\Support\JalaliDateConverter;
use App\Services\Support\PersianDigitNormalizer;
use App\Services\Support\RichHtmlSanitizer;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class AccountingAndUtilityTest extends TestCase
{
    use RefreshDatabase;

    public function test_persian_digit_normalization_and_mobile_formatting(): void
    {
        $this->assertSame('09123456789', PersianDigitNormalizer::normalizeMobile('۰۹۱۲-۳۴۵-۶۷۸۹'));
        $this->assertSame('09123456789', PersianDigitNormalizer::normalizeMobile('+98 912 345 6789'));
        $this->assertSame('09123456789', PersianDigitNormalizer::normalizeMobile('٠٠٩٨٩١٢٣٤٥٦٧٨٩'));
        $this->assertTrue(PersianDigitNormalizer::isValidIranMobile('۰۹۳۵۱۲۳۴۵۶۷'));
        $this->assertFalse(PersianDigitNormalizer::isValidIranMobile('08123456789'));
    }

    public function test_jalali_date_converter_and_coupon_activity_windows(): void
    {
        $gregorian = JalaliDateConverter::jalaliToGregorian(1405, 1, 1);
        $this->assertSame(['year' => 2026, 'month' => 3, 'day' => 21], $gregorian);

        $expiredCoupon = new Coupon([
            'code' => 'OLD',
            'active' => true,
            'expires_at' => '1400/01/01',
            'max_uses' => 10,
        ]);
        $expiredCoupon->used_count = 0;

        $this->assertFalse(JalaliDateConverter::isCouponActiveAt($expiredCoupon, CarbonImmutable::parse('2026-11-28T12:00:00+03:30')));

        $activeCoupon = new Coupon([
            'code' => 'LIVE',
            'active' => true,
            'expires_at' => '1408/12/29',
            'max_uses' => 5,
        ]);
        $activeCoupon->used_count = 2;

        $this->assertTrue(JalaliDateConverter::isCouponActiveAt($activeCoupon, CarbonImmutable::parse('2026-11-28T12:00:00+03:30')));

        $activeCoupon->used_count = 5;
        $this->assertFalse(JalaliDateConverter::isCouponActiveAt($activeCoupon, CarbonImmutable::parse('2026-11-28T12:00:00+03:30')));
    }

    public function test_rich_html_sanitizer_removes_xss_vectors_and_preserves_persian_text(): void
    {
        $dirty = '<p onclick="alert(1)">متن <strong>بیوتی لند</strong> <script>fetch("https://evil.test")</script><iframe src="https://evil.test"></iframe><a href="javascript:alert(1)" target="_blank">لینک بد</a><a href="/shop" target="_blank">خرید</a></p>';
        $clean = RichHtmlSanitizer::sanitize($dirty);

        $this->assertStringNotContainsString('<script', $clean);
        $this->assertStringNotContainsString('<iframe', $clean);
        $this->assertStringNotContainsString('onclick', $clean);
        $this->assertStringNotContainsString('javascript:', $clean);
        $this->assertStringContainsString('متن <strong>بیوتی لند</strong>', $clean);
        $this->assertStringContainsString('href="/shop"', $clean);
        $this->assertStringContainsString('noopener noreferrer', $clean);
    }

    public function test_accounting_report_service_matches_frontend_pnl_formulas_exactly(): void
    {
        $settledOrder = new Order([
            'customer_name' => 'مشتری ۱',
            'mobile' => '09120001111',
            'province' => 'تهران',
            'city' => 'تهران',
            'address' => 'نشانی تست',
            'postal_code' => '1234567890',
        ]);
        $settledOrder->gateway_code = PaymentGatewayCode::Sep;
        $settledOrder->shipping_method = 'pishtaz';
        $settledOrder->shamsi_created_at = '1405/09/07';
        $settledOrder->order_number = 'BL-TEST-1';
        $settledOrder->subtotal = 1000000;
        $settledOrder->discount = 100000;
        $settledOrder->shipping_cost = 85000;
        $settledOrder->total = 985000;
        $settledOrder->vat_amount = (int) round((985000 * 10) / 110); // 89545
        $settledOrder->gateway_fee = (int) round((985000 * 1) / 100); // 9850
        $settledOrder->status = OrderStatus::Delivered;
        $settledOrder->settlement_status = SettlementStatus::Settled;
        $settledOrder->stock_restored = false;
        $settledOrder->iso_date = CarbonImmutable::parse('2026-11-28');
        $settledOrder->save();

        OrderItem::query()->create([
            'order_id' => $settledOrder->id,
            'title' => 'سرم تست',
            'sku' => 'SKU-1',
            'qty' => 2,
            'unit_price' => 500000,
            'unit_cogs' => 300000,
            'thumbnail' => '/test.webp',
        ]);

        // Cancelled order must be excluded from financial sums but counted in cancelledOrderCount
        $cancelled = new Order([
            'customer_name' => 'مشتری ۲',
            'mobile' => '09120002222',
            'province' => 'تهران',
            'city' => 'تهران',
            'address' => 'نشانی تست',
            'postal_code' => '1234567890',
        ]);
        $cancelled->gateway_code = PaymentGatewayCode::Cod;
        $cancelled->shipping_method = 'pishtaz';
        $cancelled->shamsi_created_at = '1405/09/07';
        $cancelled->order_number = 'BL-TEST-2';
        $cancelled->subtotal = 500000;
        $cancelled->total = 500000;
        $cancelled->status = OrderStatus::Cancelled;
        $cancelled->settlement_status = SettlementStatus::Pending;
        $cancelled->iso_date = CarbonImmutable::parse('2026-11-28');
        $cancelled->save();

        OrderItem::query()->create([
            'order_id' => $cancelled->id,
            'title' => 'کرم لغو شده',
            'sku' => 'SKU-2',
            'qty' => 1,
            'unit_price' => 500000,
            'unit_cogs' => 310000,
            'thumbnail' => '/test.webp',
        ]);

        LedgerEntry::query()->create([
            'date_label' => '1405/09/07',
            'iso_date' => '2026-11-28',
            'type' => LedgerEntryType::Income,
            'category' => 'خدمات',
            'title' => 'درآمد بسته‌بندی کادویی',
            'amount' => 50000,
            'method' => 'نقدی',
        ]);

        LedgerEntry::query()->create([
            'date_label' => '1405/09/07',
            'iso_date' => '2026-11-28',
            'type' => LedgerEntryType::Expense,
            'category' => 'اجاره',
            'title' => 'هزینه پیک',
            'amount' => 30000,
            'method' => 'کارت بانکی',
        ]);

        $summary = app(AccountingReportService::class)->computeSummary();

        $this->assertSame(1, $summary['activeOrderCount']);
        $this->assertSame(1, $summary['cancelledOrderCount']);
        $this->assertSame(985000, $summary['totalRecognizedSales']);
        $this->assertSame(600000, $summary['totalCogs']);
        $this->assertSame(89545, $summary['vatCollected']);
        $this->assertSame(9850, $summary['totalGatewayFees']);
        $this->assertSame(50000, $summary['manualIncome']);
        $this->assertSame(30000, $summary['manualExpenses']);
        $this->assertSame(985000 - 89545 - 600000, $summary['grossProfitOnSales']);
        $expectedNet = 985000 + 50000 - 600000 - 9850 - 89545 - 30000;
        $this->assertSame($expectedNet, $summary['netOperatingProfit']);
        $this->assertSame(round(($expectedNet / 985000) * 100, 1), $summary['netMarginPct']);
    }
}
