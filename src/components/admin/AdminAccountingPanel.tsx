import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { LedgerEntry } from '@/types';
import { computeFinancialSummary } from '@/utils/accounting';
import { ApiError, apiRequest, isApiEnabled } from '@/services/apiClient';
import {
  downloadTextFile,
  escapeCsvCell,
  formatSignedToman,
  formatToman,
  getNowShamsiLabel,
  getTodayIso,
  toFa,
} from '@/utils/formatters';
import {
  AdminPanel,
  EmptyState,
  ErrorNotice,
  FieldLabel,
  StatusBadge,
} from './AdminPrimitives';

const EXPENSE_CATEGORIES = [
  'بسته‌بندی و ملزومات',
  'تبلیغات و سئو',
  'خرید و شارژ انبار',
  'لجستیک و پیک شهری',
  'اجاره و هزینه ثابت دفتر',
  'سایر درآمدهای متفرقه',
];

export const AdminAccountingPanel: React.FC = () => {
  const {
    orders,
    ledgerEntries,
    products,
    categories,
    cms,
    addLedgerEntry,
    deleteLedgerEntry,
  } = useStorefrontStore();
  const { showToast } = useToastStore();

  const [serverSummary, setServerSummary] = useState<Partial<ReturnType<typeof computeFinancialSummary>> & { pendingSettlement?: number }>();
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [summaryRevision, setSummaryRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const remote = isApiEnabled();
  useEffect(() => {
    if (!remote) return;
    const request = new AbortController();
    setSummaryFailed(false);
    apiRequest<NonNullable<typeof serverSummary>>('/admin/accounting/summary', { signal: request.signal })
      .then(setServerSummary)
      .catch(() => { if (!request.signal.aborted) setSummaryFailed(true); });
    return () => request.abort();
  }, [remote, summaryRevision]);

  const localSummary = useMemo(
    () =>
      computeFinancialSummary(
        orders,
        ledgerEntries,
        products,
        categories,
        cms.paymentGateways
      ),
    [orders, ledgerEntries, products, categories, cms.paymentGateways]
  );
  const summary = { ...localSummary, ...serverSummary, pendingSettlementSales: serverSummary?.pendingSettlement ?? localSummary.pendingSettlementSales };

  const [entryType, setEntryType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<LedgerEntry['method']>('حساب بانکی');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim()) {
      setError('شرح سند مالی الزامی است.');
      return;
    }
    if (!Number.isSafeInteger(numericAmount) || numericAmount <= 0) {
      setError('مبلغ سند باید بیشتر از صفر باشد.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await addLedgerEntry({
        date: getNowShamsiLabel().split('|')[0].trim(),
        isoDate: getTodayIso(),
        type: entryType,
        category,
        title: title.trim(),
        amount: numericAmount,
        method,
        reference: reference.trim() || undefined,
      });
      setSummaryRevision((revision) => revision + 1);
      setTitle('');
      setAmount('');
      setReference('');
      showToast('سند در دفتر کل مالی ثبت شد.', 'success');
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.detail : 'ثبت سند انجام نشد.');
    } finally { setSaving(false); }
  };

  const handleExportCsv = () => {
    const header = [
      'تاریخ',
      'نوع',
      'گروه حساب',
      'شرح تراکنش',
      'مرجع / شماره سفارش',
      'روش تسویه',
      'مبلغ (تومان)',
    ].join(',');

    const orderRows = orders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'returned')
      .map((o) =>
        [
          escapeCsvCell(o.createdAt),
          escapeCsvCell('فروش سفارش'),
          escapeCsvCell('درآمد فروش آنلاین'),
          escapeCsvCell(`سفارش #${o.orderNumber} (${o.customerName})`),
          escapeCsvCell(o.trackingCode || o.orderNumber),
          escapeCsvCell(o.gateway),
          o.total,
        ].join(',')
      );

    const ledgerRows = ledgerEntries.map((l) =>
      [
        escapeCsvCell(l.date),
        escapeCsvCell(l.type === 'income' ? 'سایر درآمد' : 'هزینه عملیاتی'),
        escapeCsvCell(l.category),
        escapeCsvCell(l.title),
        escapeCsvCell(l.reference || '-'),
        escapeCsvCell(l.method),
        l.type === 'income' ? l.amount : -l.amount,
      ].join(',')
    );

    const csvContent = [header, ...orderRows, ...ledgerRows].join('\n');
    downloadTextFile(
      `beautyland-accounting-${getTodayIso()}.csv`,
      csvContent,
      'text/csv;charset=utf-8'
    );
    showToast('خروجی اکسل (CSV) حسابداری دانلود شد.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* P&L Statement + Export Toolbar */}
      <AdminPanel
        title="صورت سود و زیان واقعی (P&L Statement)"
        subtitle={remote ? summaryFailed ? 'دریافت جمع کل سرور انجام نشد. ارقام فعلی فقط بر اساس رکوردهای بارگذاری‌شده‌اند.' : serverSummary ? 'جمع کل سفارش‌ها و دفتر مالی از سرور. تفکیک درگاه و فایل خروجی بر اساس رکوردهای بارگذاری‌شده است.' : 'در حال دریافت جمع کل از سرور…' : 'محاسبه بر اساس سفارش‌ها و اسناد دفتر کل در پیش‌نمایش'}
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[38px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#08794C]" />
              <span>خروجی CSV اکسل</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[38px] px-3.5 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ تراز مالی</span>
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Formula Ledger Breakdown */}
          <div className="lg:col-span-7 divide-y divide-[#F2ECEF] text-xs sm:text-[13px] border border-[#EAE2E6] rounded-[12px] px-4 bg-[#FCFAF8]">
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#595452]">
                فروش ناخالص کالاها (پیش از تخفیف و ارسال · {toFa(summary.activeOrderCount)} سفارش)
              </span>
              <strong className="text-[#171517] font-bold">
                {formatToman(summary.grossMerchandiseSales)}
              </strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#595452]">کسر تخفیف کالا و کدهای تخفیف</span>
              <strong className="text-[#B91C1C] font-bold">
                ({formatToman(summary.totalDiscounts)})
              </strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#595452]">هزینه ارسال دریافتی از مشتریان</span>
              <strong className="text-[#171517] font-bold">
                {formatSignedToman(summary.shippingCollected)}
              </strong>
            </div>
            <div className="py-3 flex items-center justify-between bg-white -mx-4 px-4">
              <span className="font-extrabold text-[#171517]">جمع فروش خالص تاییدشده</span>
              <strong className="text-sm font-black text-[#171517]">
                {formatToman(summary.totalRecognizedSales)}
              </strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#595452]">کسر بهای تمام‌شده کالاهای فروش‌رفته (COGS)</span>
              <strong className="text-[#92400E] font-bold">
                ({formatToman(summary.totalCogs)})
              </strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#595452]">کسر کارمزد درگاه‌های بانکی و اسنپ‌پی</span>
              <strong className="text-[#92400E] font-bold">
                ({formatToman(summary.totalGatewayFees)})
              </strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#595452]">هزینه‌های عملیاتی ثبت‌شده + مالیات</span>
              <strong className="text-[#B91C1C] font-bold">
                ({formatToman(summary.manualExpenses + summary.vatCollected)})
              </strong>
            </div>
            {summary.manualIncome > 0 && (
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#595452]">سایر درآمدهای ثبت‌شده در دفتر کل</span>
                <strong className="text-[#08794C] font-bold">
                  {formatSignedToman(summary.manualIncome)}
                </strong>
              </div>
            )}
            <div className="py-3.5 flex items-center justify-between bg-[#FFF0F7] -mx-4 px-4 rounded-b-[11px]">
              <span className="font-black text-[#9E1E5D] text-sm">
                سود خالص عملیاتی نهایی (Net Profit)
              </span>
              <div className="text-left">
                <strong className="block text-base font-black text-[#171517]">
                  {formatToman(summary.netOperatingProfit)}
                </strong>
                <span className="text-[11px] font-bold text-[#08794C]">
                  حاشیه سود خالص: {toFa(summary.netMarginPct)}٪
                </span>
              </div>
            </div>
          </div>

          {/* Right Gateway Settlement Breakdown */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-xs font-extrabold text-[#171517]">
              وضعیت تصفیه و کارمزد به تفکیک درگاه پرداخت
            </h3>
            <div className="space-y-3">
              {summary.byGateway.map((gw) => (
                <div
                  key={gw.gateway}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-white space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-[#171517] font-extrabold">{gw.label}</strong>
                    <StatusBadge
                      tone={gw.pendingSettlement > 0 ? 'warning' : 'success'}
                      label={
                        gw.pendingSettlement > 0
                          ? `در انتظار: ${formatToman(gw.pendingSettlement)}`
                          : 'تسویه کامل'
                      }
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div>
                      <span className="block text-[#6D666A]">تراکنش</span>
                      <strong className="text-[#171517]">{toFa(gw.orderCount)} عدد</strong>
                    </div>
                    <div>
                      <span className="block text-[#6D666A]">فروش ناخالص</span>
                      <strong className="text-[#171517]">{formatToman(gw.grossAmount)}</strong>
                    </div>
                    <div>
                      <span className="block text-[#6D666A]">کسر کارمزد</span>
                      <strong className="text-[#9E1E5D]">{formatToman(gw.feeAmount)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminPanel>

      {/* Interactive Accounting Journal Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <AdminPanel
          className="lg:col-span-5 print:hidden"
          title="ثبت سند جدید در دفتر کل"
          subtitle="هزینه‌های بسته‌بندی، تبلیغات، خرید کالا یا سایر درآمدها را ثبت کنید"
        >
          <form onSubmit={handleAddEntry} aria-busy={saving} className="space-y-3.5">
            <ErrorNotice message={error} onDismiss={() => setError('')} />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEntryType('expense')}
                className={`min-h-[40px] rounded-[8px] border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  entryType === 'expense'
                    ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                    : 'bg-white border-[#E5DDE1] text-[#595452]'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>ثبت هزینه</span>
              </button>
              <button
                type="button"
                onClick={() => setEntryType('income')}
                className={`min-h-[40px] rounded-[8px] border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  entryType === 'income'
                    ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#08794C]'
                    : 'bg-white border-[#E5DDE1] text-[#595452]'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>ثبت درآمد</span>
              </button>
            </div>

            <FieldLabel htmlFor="led-title" label="شرح سند">
              <input
                id="led-title"
                type="text"
                placeholder="مثال: خرید کارتن ارسال پستی"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs"
              />
            </FieldLabel>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldLabel htmlFor="led-amt" label="مبلغ (تومان)">
                <input
                  id="led-amt"
                  type="number"
                  min={1000}
                  dir="ltr"
                  placeholder="1500000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                />
              </FieldLabel>

              <FieldLabel htmlFor="led-cat" label="سرفصل حساب">
                <select
                  id="led-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FieldLabel>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldLabel htmlFor="led-method" label="حساب / روش">
                <select
                  id="led-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as LedgerEntry['method'])}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs"
                >
                  <option value="حساب بانکی">حساب بانکی</option>
                  <option value="درگاه شاپرک">درگاه شاپرک</option>
                  <option value="تسویه اسنپ‌پی">تسویه اسنپ‌پی</option>
                  <option value="صندوق نقد">صندوق نقد</option>
                </select>
              </FieldLabel>

              <FieldLabel htmlFor="led-ref" label="شماره فاکتور / سند">
                <input
                  id="led-ref"
                  type="text"
                  dir="ltr"
                  placeholder="INV-4410"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left"
                />
              </FieldLabel>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت در دفتر کل مالی</span>
            </button>
          </form>
        </AdminPanel>

        <AdminPanel
          className="lg:col-span-7"
          title={`دفتر روزنامه اسناد دستی (${toFa(ledgerEntries.length)} سند)`}
          subtitle="تمامی اسناد ثبت‌شده مستقیماً در محاسبه سود خالص تراز اعمال می‌شوند"
        >
          {ledgerEntries.length === 0 ? (
            <EmptyState
              title="سند دستی ثبت نشده است"
              description="از فرم کنار صفحه برای ثبت هزینه‌های عملیاتی یا درآمدهای جانبی استفاده کنید."
            />
          ) : (
            <div className="space-y-2.5">
              {ledgerEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge
                        tone={entry.type === 'income' ? 'success' : 'danger'}
                        label={entry.type === 'income' ? 'درآمد' : 'هزینه'}
                      />
                      <strong className="text-[#171517] font-extrabold">
                        {entry.title}
                      </strong>
                    </div>
                    <p className="text-[11px] text-[#6D666A]">
                      {entry.date} · {entry.category} · {entry.method}
                      {entry.reference ? ` · سند ${entry.reference}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <strong
                      className={`font-black ${
                        entry.type === 'income' ? 'text-[#08794C]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatSignedToman(
                        entry.type === 'income' ? entry.amount : -entry.amount
                      )}
                    </strong>
                    <button
                      type="button"
                      aria-label={`حذف سند ${entry.title}`}
                      onClick={async () => {
                        if (!window.confirm('این سند از دفتر کل حذف شود؟')) return;
                        try {
                          await deleteLedgerEntry(entry.id);
                          setSummaryRevision((revision) => revision + 1);
                          showToast('سند از دفتر کل حذف شد.', 'info');
                        } catch (cause) {
                          showToast(cause instanceof ApiError ? cause.detail : 'حذف سند انجام نشد.', 'error');
                        }
                      }}
                      className="w-8 h-8 rounded-[8px] border border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center print:hidden"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      </div>
    </div>
  );
};
