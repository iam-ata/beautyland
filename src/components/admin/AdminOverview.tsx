import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Globe,
  MessageSquare,
  Package,
  ShoppingBag,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { computeFinancialSummary } from '@/utils/accounting';
import { auditSeoSite } from '@/utils/seo';
import { formatToman, toFa } from '@/utils/formatters';
import { useRouter } from '@/context/RouterContext';
import { apiRequest, isApiEnabled } from '@/services/apiClient';
import { AdminPanel, EmptyState, StatusBadge } from './AdminPrimitives';
import { CORE_SITE_PAGES } from './sections/AdminPagesPanel';

interface OverviewSummary {
  accounting: (Omit<ReturnType<typeof computeFinancialSummary>, 'byCategory' | 'pendingSettlementSales'> & { pendingSettlement: number }) | null;
  counts: { pending_orders: number | null; low_stock_products: number; pending_reviews: number; unread_inbox: number };
}

export const AdminOverview: React.FC = () => {
  const { navigate } = useRouter();
  const {
    orders,
    ledgerEntries,
    products,
    categories,
    reviews,
    seo,
    blogPosts,
    cms,
    customPages,
    contactSubmissions,
  } = useStorefrontStore();

  const [summary, setSummary] = useState<OverviewSummary>();
  const [summaryFailed, setSummaryFailed] = useState(false);
  const remote = isApiEnabled();
  useEffect(() => {
    if (!remote) return;
    const request = new AbortController();
    apiRequest<OverviewSummary>('/admin/overview', { signal: request.signal })
      .then(setSummary)
      .catch(() => { if (!request.signal.aborted) setSummaryFailed(true); });
    return () => request.abort();
  }, [remote]);

  const localFinance = useMemo(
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
  const finance = summary?.accounting
    ? { ...localFinance, ...summary.accounting, pendingSettlementSales: summary.accounting.pendingSettlement }
    : localFinance;
  const canSeeFinance = !remote || Boolean(summary?.accounting);

  const seoReport = useMemo(
    () => auditSeoSite(seo, products, blogPosts, customPages, categories),
    [seo, products, blogPosts, customPages, categories]
  );

  const visibleSectionsCount = cms.homeSections.filter((s) => s.visible).length;
  const activeCarriersCount = (cms.shippingCarriers || []).filter(
    (c) => c.enabled
  ).length;

  const pendingOrders = orders.filter(
    (o) => o.status === 'pending' || o.status === 'processing'
  );
  const pendingOrderCount = summary?.counts.pending_orders ?? pendingOrders.length;
  const lowStockProducts = products.filter((p) => p.stockCount <= 5);
  const lowStockShadesCount = products.reduce(
    (count, p) => count + (p.shades?.filter((s) => s.stock <= 5).length || 0),
    0
  );
  const pendingReviews = reviews.filter((r) => r.status === 'pending');
  const unreadContacts = (contactSubmissions || []).filter(
    (m) => m.status === 'unread'
  );
  const activeGatewaysCount = (cms.paymentGateways || []).filter(
    (g) => g.enabled
  ).length;

  const maxCatRevenue = Math.max(1, ...finance.byCategory.map((c) => c.revenue));

  const orderStatusBadge = (status: string) => {
    switch (status) {
      case 'delivered':
        return <StatusBadge tone="success" label="تحویل شده" />;
      case 'shipped':
        return <StatusBadge tone="info" label="ارسال شده" />;
      case 'processing':
        return <StatusBadge tone="warning" label="در حال آماده‌سازی" />;
      case 'pending':
        return <StatusBadge tone="brand" label="منتظر تایید" />;
      default:
        return <StatusBadge tone="danger" label="لغو / مرجوعی" />;
    }
  };

  return (
    <div className="space-y-6">
      {remote && !summary && (
        <p role="status" className="rounded-lg border bg-white p-3 text-sm text-[#595452]">
          {summaryFailed ? 'دریافت آمار سرور انجام نشد.' : 'در حال دریافت آمار سرور…'}
        </p>
      )}
      {/* Focal Asymmetric Band: Priority Actions (8 cols) + Live P&L Snapshot (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <AdminPanel
          className="lg:col-span-8"
          title="اقدامات اولویت‌دار امروز"
          subtitle="فقط موارد واقعی که در فروشگاه نیاز به تصمیم یا بررسی مدیر دارند"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => navigate('/admin/orders')}
              className="p-4 rounded-[12px] border border-[#EAE2E6] hover:border-[#9E1E5D] bg-[#FCFAF8] text-right transition-colors flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-center justify-between">
                <ShoppingBag className="w-5 h-5 text-[#9E1E5D]" aria-hidden="true" />
                <StatusBadge
                  tone={pendingOrderCount > 0 ? 'brand' : 'neutral'}
                  label={
                    pendingOrderCount > 0
                      ? `${toFa(pendingOrderCount)} سفارش باز`
                      : !remote || summary?.counts.pending_orders === 0 ? 'صف سفارش‌ها پاک است' : 'شمارش در دسترس نیست'
                  }
                />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-[#171517] group-hover:text-[#9E1E5D]">
                  سفارش‌های منتظر تایید و ارسال
                </p>
                <p className="text-[11px] text-[#595452] mt-1 leading-relaxed">
                  {pendingOrders.length > 0
                    ? `سفارش #${pendingOrders[0].orderNumber} (${pendingOrders[0].customerName}) منتظر ثبت کد رهگیری و ارسال است.`
                    : 'همه سفارش‌های فعال پردازش و ارسال شده‌اند.'}
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#9E1E5D] inline-flex items-center gap-1">
                <span>مدیریت سفارش‌ها</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/products')}
              className="p-4 rounded-[12px] border border-[#EAE2E6] hover:border-[#9E1E5D] bg-[#FCFAF8] text-right transition-colors flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-center justify-between">
                <Package className="w-5 h-5 text-[#92400E]" aria-hidden="true" />
                <StatusBadge
                  tone={
                    lowStockProducts.length > 0 || lowStockShadesCount > 0
                      ? 'warning'
                      : 'success'
                  }
                  label={`${toFa(lowStockProducts.length)} کالا · ${toFa(lowStockShadesCount)} شید`}
                />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-[#171517] group-hover:text-[#9E1E5D]">
                  پایش موجودی انبار و شیدهای بحرانی
                </p>
                <p className="text-[11px] text-[#595452] mt-1 leading-relaxed">
                  {lowStockProducts.length > 0
                    ? `${toFa(lowStockProducts.length)} محصول موجودی ۵ عدد یا کمتر دارند.`
                    : `موجودی کل ${toFa(products.length)} محصول در وضعیت مطلوب است؛ ${toFa(lowStockShadesCount)} شید نیاز به شارژ دارد.`}
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#9E1E5D] inline-flex items-center gap-1">
                <span>ویرایش انبار و شیدها</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/seo/audit')}
              className="p-4 rounded-[12px] border border-[#EAE2E6] hover:border-[#9E1E5D] bg-[#FCFAF8] text-right transition-colors flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-center justify-between">
                <Globe className="w-5 h-5 text-[#08794C]" aria-hidden="true" />
                <StatusBadge
                  tone={
                    seoReport.criticalCount > 0
                      ? 'danger'
                      : seoReport.warningCount > 0
                      ? 'warning'
                      : 'success'
                  }
                  label={`امتیاز سئو: ${toFa(seoReport.overallScore)}٪`}
                />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-[#171517] group-hover:text-[#9E1E5D]">
                  ممیزی زنده سئو و داده‌های ساختاریافته
                </p>
                <p className="text-[11px] text-[#595452] mt-1 leading-relaxed">
                  {toFa(seoReport.passCount)} صفحه استاندارد، {toFa(seoReport.warningCount)} نیازمند بهبود عنوان/متا و{' '}
                  {toFa(seoReport.criticalCount)} مورد بحرانی.
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#9E1E5D] inline-flex items-center gap-1">
                <span>بررسی و اصلاح سئو</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/comments')}
              className="p-4 rounded-[12px] border border-[#EAE2E6] hover:border-[#9E1E5D] bg-[#FCFAF8] text-right transition-colors flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-center justify-between">
                <MessageSquare className="w-5 h-5 text-[#0C4A8A]" aria-hidden="true" />
                <StatusBadge
                  tone={pendingReviews.length > 0 ? 'info' : 'neutral'}
                  label={
                    pendingReviews.length > 0
                      ? `${toFa(pendingReviews.length)} دیدگاه منتظر تایید`
                      : 'همه دیدگاه‌ها بررسی شدند'
                  }
                />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-[#171517] group-hover:text-[#9E1E5D]">
                  نظرات ثبت‌شده و پاسخ مدیریت
                </p>
                <p className="text-[11px] text-[#595452] mt-1 leading-relaxed">
                  در مجموع {toFa(reviews.length)} دیدگاه در کاتالوگ ثبت شده است. تایید و پاسخ در صفحه محصول نمایش می‌یابد.
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#9E1E5D] inline-flex items-center gap-1">
                <span>مدیریت دیدگاه‌ها</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </AdminPanel>

        {/* Financial Focus Card */}
        {canSeeFinance && <AdminPanel
          className="lg:col-span-4 flex flex-col justify-between"
          title="تراز لحظه‌ای حسابداری"
          subtitle="محاسبه‌شده مستقیم از سفارش‌ها و دفتر کل"
          actions={
            <button
              type="button"
              onClick={() => navigate('/admin/accounting')}
              className="text-xs font-extrabold text-[#9E1E5D] hover:underline"
            >
              دفتر مالی ←
            </button>
          }
        >
          <div className="space-y-3.5">
            <div className="p-3.5 rounded-[12px] bg-[#FFF0F7] border border-[#F7B9D8] space-y-1">
              <div className="flex items-center justify-between text-xs text-[#9E1E5D] font-bold">
                <span>سود خالص عملیاتی</span>
                <Calculator className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="text-xl font-black text-[#171517]">
                {formatToman(finance.netOperatingProfit)}
              </p>
              <p className="text-[11px] text-[#595452]">
                حاشیه سود خالص واقعی: {toFa(finance.netMarginPct)}٪ از فروش کل
              </p>
            </div>

            <dl className="space-y-2.5 text-xs border-t border-[#F2ECEF] pt-3">
              <div className="flex items-center justify-between">
                <dt className="text-[#595452]">جمع فروش سفارش‌های فعال ({toFa(finance.activeOrderCount)})</dt>
                <dd className="font-extrabold text-[#171517]">
                  {formatToman(finance.totalRecognizedSales)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#595452]">بهای تمام‌شده کالا (COGS)</dt>
                <dd className="font-bold text-[#171517]">
                  {formatToman(finance.totalCogs)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#595452]">کارمزد درگاه + هزینه‌های ثبت‌شده</dt>
                <dd className="font-bold text-[#171517]">
                  {formatToman(finance.totalGatewayFees + finance.manualExpenses)}
                </dd>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#EAE2E6]">
                <dt className="text-[#595452]">مانده در انتظار تسویه درگاه</dt>
                <dd className="font-extrabold text-[#08794C]">
                  {formatToman(finance.pendingSettlementSales)}
                </dd>
              </div>
            </dl>
          </div>
        </AdminPanel>}
      </div>

      {/* Row 2: Category Sales Breakdown + Recent Live Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {canSeeFinance && <AdminPanel
          className="lg:col-span-5"
          title="سهم فروش دسته‌بندی‌ها"
          subtitle={remote ? 'بر مبنای سفارش‌های بارگذاری‌شده در این نشست' : 'بر مبنای سفارش‌های غیرلغوشده فروشگاه'}
        >
          {finance.byCategory.length === 0 ? (
            <EmptyState
              title="فروشی ثبت نشده است"
              description="پس از ثبت اولین سفارش در ویترین، تفکیک فروش هر دسته‌بندی در این بخش نمایش داده می‌شود."
            />
          ) : (
            <div className="space-y-4">
              {finance.byCategory.map((cat) => {
                const widthPct = Math.max(8, Math.round((cat.revenue / maxCatRevenue) * 100));
                return (
                  <div key={cat.categorySlug} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-extrabold text-[#171517]">{cat.categoryTitle}</span>
                      <span className="font-bold text-[#595452]">
                        {formatToman(cat.revenue)} ({toFa(cat.unitsSold)} عدد)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#F5F0F2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#9E1E5D] transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AdminPanel>}

        <AdminPanel
          className="lg:col-span-7"
          title="آخرین سفارش‌های فروشگاه"
          subtitle="سفارش‌های ثبت‌شده از چک‌اوت سایت بلافاصله در اینجا ظاهر می‌شوند"
          actions={
            <button
              type="button"
              onClick={() => navigate('/admin/orders')}
              className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] hover:border-[#9E1E5D] text-xs font-bold text-[#171517]"
            >
              مدیریت کامل فروش ←
            </button>
          }
        >
          {orders.length === 0 ? (
            <EmptyState
              title="سفارشی وجود ندارد"
              description="هنوز سفارشی ثبت نشده است."
            />
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 5).map((ord) => (
                <div
                  key={ord.id}
                  className="p-3.5 rounded-[12px] border border-[#F0EAEF] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {ord.items[0]?.thumbnail && (
                      <img
                        src={ord.items[0].thumbnail}
                        alt={ord.items[0].title}
                        className="w-11 h-11 rounded-[8px] bg-white border border-[#EAE2E6] object-contain p-1 flex-shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-[#171517]">
                          #{ord.orderNumber}
                        </span>
                        <span className="text-xs font-bold text-[#595452]">
                          {ord.customerName}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6D666A] truncate">
                        {ord.city} · {ord.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black text-[#171517]">
                      {formatToman(ord.total)}
                    </span>
                    {orderStatusBadge(ord.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      </div>

      {/* Storefront-to-CMS Sync Health Widget */}
      <AdminPanel
        title="سلامت همگام‌سازی ویترین و CMS (Storefront Sync Health)"
        subtitle="تمام بخش‌های صفحه اصلی، صفحات فروشگاه و برگه‌های اختصاصی به‌صورت ۱:۱ به وضعیت مرکزی فروشگاه متصل‌اند"
        actions={
          <button
            type="button"
            onClick={() => navigate('/admin/pages')}
            className="min-h-[36px] px-3.5 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold"
          >
            مدیریت یکپارچه همه برگه‌ها
          </button>
        }
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <button
            type="button"
            onClick={() => navigate('/admin/appearance/home-sections')}
            className="p-3 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] hover:border-[#9E1E5D] text-right space-y-1 transition-colors"
          >
            <span className="text-[#595452] font-bold block">بخش‌های صفحه اصلی</span>
            <strong className="text-sm font-black text-[#171517]">
              {toFa(visibleSectionsCount)} از {toFa(cms.homeSections.length)} فعال
            </strong>
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/pages')}
            className="p-3 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] hover:border-[#9E1E5D] text-right space-y-1 transition-colors"
          >
            <span className="text-[#595452] font-bold block">پوشش برگه‌های سایت</span>
            <strong className="text-sm font-black text-[#08794C]">
              {toFa(CORE_SITE_PAGES.length)} صفحه اصلی + {toFa((customPages || []).length)} سفارشی
            </strong>
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/attributes')}
            className="p-3 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] hover:border-[#9E1E5D] text-right space-y-1 transition-colors"
          >
            <span className="text-[#595452] font-bold block">وضعیت واریانت و انبار</span>
            <strong className="text-sm font-black text-[#171517]">
              {toFa(lowStockProducts.length)} کالا · {toFa(lowStockShadesCount)} شید کم‌موجود
            </strong>
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/gateways')}
            className="p-3 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] hover:border-[#9E1E5D] text-right space-y-1 transition-colors"
          >
            <span className="text-[#595452] font-bold block">درگاه و حمل‌ونقل زنده</span>
            <strong className="text-sm font-black text-[#171517]">
              {toFa(activeGatewaysCount)} درگاه · {toFa(activeCarriersCount)} روش ارسال
            </strong>
          </button>
        </div>

        <div className="pt-3 mt-3 border-t border-[#F2ECEF] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#035A30] font-bold">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>همه برگه‌ها، هدر، مگامنو، جستجو، صفحه محصول، سبد و چک‌اوت همگام هستند.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin/shop-pages')}
              className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] hover:border-[#9E1E5D] text-[#171517] font-bold"
            >
              صفحات فروشگاه و خرید ←
            </button>
            {unreadContacts.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/admin/inbox')}
                className="min-h-[34px] px-3 rounded-[8px] bg-[#FFF0F7] border border-[#F7B9D8] text-[#9E1E5D] font-extrabold"
              >
                {toFa(unreadContacts.length)} پیام تماس خوانده‌نشده
              </button>
            )}
            {lowStockProducts.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/admin/products')}
                className="inline-flex items-center gap-1.5 text-[#92400E] font-extrabold hover:underline px-2"
              >
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                <span>شارژ کالاهای کم‌موجودی ({toFa(lowStockProducts.length)})</span>
              </button>
            )}
          </div>
        </div>
      </AdminPanel>
    </div>
  );
};
