import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  MessageSquare,
  Plus,
  Printer,
  Search,
  TicketPercent,
  Trash2,
  X,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { AdminOrder, AdminOrderStatus, ContactSubmission } from '@/types';
import { formatToman, toFa } from '@/utils/formatters';
import { applyCouponBulkPatch } from '@/services/bulkEdit';
import { resolveUserPermissions } from '@/services/rbac';
import {
  AdminPanel,
  EmptyState,
  FieldLabel,
  SemanticTone,
  StatusBadge,
} from './AdminPrimitives';
import { BulkActionToolbar } from './BulkActionToolbar';
import { AdminImportExportModal } from './AdminImportExportModal';

export type SalesTab = 'orders' | 'coupons' | 'reviews' | 'inbox';

const STATUS_META: Record<
  AdminOrderStatus,
  { label: string; tone: SemanticTone }
> = {
  pending: { label: 'منتظر تایید', tone: 'brand' },
  processing: { label: 'در حال بسته‌بندی', tone: 'warning' },
  shipped: { label: 'ارسال شده', tone: 'info' },
  delivered: { label: 'تحویل شده', tone: 'success' },
  cancelled: { label: 'لغو شده', tone: 'danger' },
  returned: { label: 'مرجوع شده', tone: 'danger' },
};

const GATEWAY_NAME: Record<string, string> = {
  sep: 'درگاه سامان (SEP)',
  behpardakht: 'به پرداخت ملت',
  snapppay: 'اسنپ پی (۴ قسط)',
  zarinpal: 'زرین‌پال',
  card_to_card: 'کارت به کارت',
  cod: 'پرداخت در محل',
};

interface AdminSalesPanelProps {
  view?: SalesTab;
}

export const AdminSalesPanel: React.FC<AdminSalesPanelProps> = ({
  view = 'orders',
}) => {
  const {
    orders,
    coupons,
    reviews,
    productQuestions,
    stockAlerts,
    products,
    cms,
    roles,
    managedUsers,
    contactSubmissions,
    updateOrderStatus,
    updateOrderTracking,
    resolveOrderCancelReturnRequest,
    setCouponsBatch,
    upsertCoupon,
    duplicateCoupon,
    deleteCoupon,
    updateReviewStatus,
    bulkUpdateReviews,
    bulkDeleteReviews,
    deleteReview,
    updateProductQuestion,
    deleteProductQuestion,
    updateStockAlertStatus,
    deleteStockAlert,
    updateContactStatus,
    bulkUpdateContacts,
    bulkDeleteContacts,
    deleteContactSubmission,
  } = useStorefrontStore();
  const { user } = useAuthStore();
  const { showToast } = useToastStore();
  const { navigate } = useRouter();

  const staffRecord = managedUsers.find(
    (u) => u.id === user?.id || (user?.mobile && u.mobile === user.mobile)
  );
  const perms = resolveUserPermissions(staffRecord, roles);
  const canOrdersWrite = perms.has('orders.write');
  const canBulk = perms.has('catalog.bulk');
  const canCouponsManage = perms.has('coupons.manage');

  const subTab = view;
  const [statusFilter, setStatusFilter] = useState<AdminOrderStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');
  const [printMode, setPrintMode] = useState<'invoice' | 'label' | null>(null);
  const [cancelReplyDraft, setCancelReplyDraft] = useState('');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [bulkOrderStatus, setBulkOrderStatus] = useState<AdminOrderStatus>('processing');
  const [selectedCouponIds, setSelectedCouponIds] = useState<string[]>([]);
  const [ieModalKind, setIeModalKind] = useState<'orders' | 'coupons' | null>(null);

  const [feedbackMode, setFeedbackMode] = useState<'reviews' | 'qa' | 'stockAlerts'>('reviews');
  const [qaDrafts, setQaDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [reviewSearch, setReviewSearch] = useState('');
  const [selectedReviewIds, setSelectedReviewIds] = useState<string[]>([]);

  const [inboxFilter, setInboxFilter] = useState<'all' | ContactSubmission['status']>('all');
  const [inboxSearch, setInboxSearch] = useState('');
  const [selectedInboxIds, setSelectedInboxIds] = useState<string[]>([]);
  const [contactNoteDrafts, setContactNoteDrafts] = useState<Record<string, string>>({});

  const getCarrierLabel = (method: string) =>
    cms.shippingCarriers.find((c) => c.id === method)?.name ||
    (method === 'tipax' ? 'تیپاکس' : method === 'courier' ? 'پیک اختصاصی' : 'پست پیشتاز');

  const getGatewayLabel = (gw: string) =>
    cms.paymentGateways.find((g) => g.code === gw)?.title || GATEWAY_NAME[gw] || gw;

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (
        q &&
        !`${o.orderNumber} ${o.customerName} ${o.mobile} ${o.city} ${o.trackingCode}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  const activeOrder =
    orders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || null;

  const triggerPrint = (mode: 'invoice' | 'label') => {
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  return (
    <div className="space-y-5">
      {/* Print-Only Formal Invoice / Thermal Shipping Label (10x15cm) */}
      {activeOrder && printMode && (
        <div className="hidden print:block p-6 bg-white text-[#171517] text-right space-y-4">
          <div className="flex items-center justify-between border-b-2 border-[#171517] pb-3">
            <div>
              <h2 className="text-lg font-black">{cms.siteName}</h2>
              <p className="text-xs">{cms.footer.address}</p>
              <p className="text-xs" dir="ltr">
                {cms.footer.phone}
              </p>
            </div>
            <div className="text-left text-xs space-y-1">
              <p className="font-black">
                {printMode === 'label' ? 'برچسب پستی مرسوله (۱۰×۱۵)' : 'صورتحساب فروش کالا'}
              </p>
              <p className="">سفارش: #{activeOrder.orderNumber}</p>
              <p>{activeOrder.createdAt}</p>
            </div>
          </div>

          <div className="p-3 border border-[#171517] rounded-md text-xs space-y-1.5">
            <p>
              <strong>گیرنده:</strong> {activeOrder.customerName} |{' '}
              <span className="" dir="ltr">
                {activeOrder.mobile}
              </span>
            </p>
            <p>
              <strong>نشانی:</strong> {activeOrder.province}، {activeOrder.city}،{' '}
              {activeOrder.address}
            </p>
            <p>
              <strong>کد پستی:</strong>{' '}
              <span className="" dir="ltr">
                {activeOrder.postalCode}
              </span>{' '}
              | <strong>روش ارسال:</strong>{' '}
              {getCarrierLabel(activeOrder.shippingMethod)}
              {activeOrder.trackingCode && ` | رهگیری: ${activeOrder.trackingCode}`}
            </p>
          </div>

          {printMode === 'invoice' && (
            <table className="w-full text-xs border-collapse border border-[#171517]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-[#171517] p-2">شرح کالا</th>
                  <th className="border border-[#171517] p-2">تعداد</th>
                  <th className="border border-[#171517] p-2">فی (تومان)</th>
                  <th className="border border-[#171517] p-2">جمع</th>
                </tr>
              </thead>
              <tbody>
                {activeOrder.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="border border-[#171517] p-2">
                      {item.title}
                      {item.shadeName ? ` (${item.shadeName})` : ''}
                      {item.volumeSize ? ` (${item.volumeSize})` : ''}
                    </td>
                    <td className="border border-[#171517] p-2 text-center">
                      {toFa(item.qty)}
                    </td>
                    <td className="border border-[#171517] p-2">
                      {formatToman(item.unitPrice)}
                    </td>
                    <td className="border border-[#171517] p-2 font-bold">
                      {formatToman(item.qty * item.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="flex justify-between text-xs font-bold pt-2 border-t border-[#171517]">
            <span>
              وضعیت پرداخت:{' '}
              {activeOrder.gatewayTitle ||
                GATEWAY_NAME[activeOrder.gateway] ||
                activeOrder.gateway}
            </span>
            <span>مبلغ کل: {formatToman(activeOrder.total)}</span>
          </div>
        </div>
      )}

      {/* 1. Orders Pipeline */}
      {subTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start print:hidden">
          <AdminPanel
            className="lg:col-span-7"
            title="فهرست سفارش‌ها"
            subtitle="تغییر وضعیت سفارش مستقیماً در پنل مشتری (/profile) همگام می‌شود"
            actions={
              canBulk ? (
                <button
                  type="button"
                  onClick={() => setIeModalKind('orders')}
                  className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#9E1E5D]" aria-hidden="true" />
                  <span>ورودی / خروجی اکسل</span>
                </button>
              ) : undefined
            }
          >
            <div className="space-y-4">
              {(canOrdersWrite || canBulk) && (
                <BulkActionToolbar
                  selectedCount={selectedOrderIds.length}
                  totalCount={filteredOrders.length}
                  allSelected={
                    filteredOrders.length > 0 &&
                    filteredOrders.every((o) => selectedOrderIds.includes(o.id))
                  }
                  onToggleSelectAll={() =>
                    setSelectedOrderIds(
                      filteredOrders.length > 0 &&
                        filteredOrders.every((o) => selectedOrderIds.includes(o.id))
                        ? []
                        : filteredOrders.map((o) => o.id)
                    )
                  }
                  onClear={() => setSelectedOrderIds([])}
                >
                  {canOrdersWrite && (
                    <>
                      <select
                        aria-label="وضعیت گروهی سفارش‌ها"
                        value={bulkOrderStatus}
                        onChange={(e) => setBulkOrderStatus(e.target.value as AdminOrderStatus)}
                        className="h-8 rounded-[8px] border border-[#E5DDE1] bg-white px-2 text-xs font-bold"
                      >
                        {(Object.keys(STATUS_META) as AdminOrderStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          selectedOrderIds.forEach((oid) =>
                            updateOrderStatus(oid, bulkOrderStatus)
                          );
                          showToast(
                            `وضعیت ${toFa(selectedOrderIds.length)} سفارش تغییر یافت.`,
                            'success'
                          );
                          setSelectedOrderIds([]);
                        }}
                        className="min-h-[32px] px-3 rounded-[8px] bg-[#9E1E5D] text-white font-bold"
                      >
                        اعمال وضعیت
                      </button>
                    </>
                  )}
                  {canBulk && (
                    <button
                      type="button"
                      onClick={() => setIeModalKind('orders')}
                      className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                    >
                      خروجی انتخابی‌ها
                    </button>
                  )}
                </BulkActionToolbar>
              )}
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="جستجوی سفارش با شماره، نام مشتری یا کد رهگیری"
                  placeholder="جستجوی شماره سفارش، نام خریدار، موبایل یا کد رهگیری..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border whitespace-nowrap ${
                    statusFilter === 'all'
                      ? 'bg-[#171517] text-white border-[#171517]'
                      : 'bg-white text-[#595452] border-[#E5DDE1]'
                  }`}
                >
                  همه ({toFa(orders.length)})
                </button>
                {(Object.keys(STATUS_META) as AdminOrderStatus[]).map((st) => {
                  const cnt = orders.filter((o) => o.status === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border whitespace-nowrap ${
                        statusFilter === st
                          ? 'bg-[#9E1E5D] text-white border-[#9E1E5D]'
                          : 'bg-white text-[#595452] border-[#E5DDE1]'
                      }`}
                    >
                      {STATUS_META[st].label} ({toFa(cnt)})
                    </button>
                  );
                })}
              </div>

              {filteredOrders.length === 0 ? (
                <EmptyState
                  title="سفارشی یافت نشد"
                  description="فیلتر وضعیت یا عبارت جستجو را تغییر دهید."
                  actionLabel="نمایش همه سفارش‌ها"
                  onAction={() => {
                    setStatusFilter('all');
                    setSearch('');
                  }}
                />
              ) : (
                <div className="space-y-2.5">
                  {filteredOrders.map((ord) => {
                    const isSelected = activeOrder?.id === ord.id;
                    const isBulkChecked = selectedOrderIds.includes(ord.id);
                    const meta = STATUS_META[ord.status];
                    return (
                      <div
                        key={ord.id}
                        className={`p-3.5 rounded-[12px] border text-right transition-all flex items-center gap-3 ${
                          isSelected
                            ? 'bg-[#FFF0F7]/70 border-[#9E1E5D]'
                            : 'bg-[#FCFAF8] border-[#EAE2E6] hover:border-[#9E1E5D]/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          aria-label={`انتخاب سفارش ${ord.orderNumber}`}
                          checked={isBulkChecked}
                          onChange={(e) =>
                            setSelectedOrderIds((prev) =>
                              e.target.checked
                                ? [...prev, ord.id]
                                : prev.filter((id) => id !== ord.id)
                            )
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(ord.id)}
                          className="flex-1 text-right flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-black text-[#171517]">
                                #{ord.orderNumber}
                              </span>
                              <span className="text-xs font-extrabold text-[#171517]">
                                {ord.customerName}
                              </span>
                              <StatusBadge tone={meta.tone} label={meta.label} />
                              {ord.customerRequest?.status === 'pending' && (
                                <StatusBadge tone="warning" label="درخواست لغو/مرجوعی" />
                              )}
                            </div>
                            <p className="text-[11px] text-[#595452]">
                              {ord.city} · {toFa(ord.items.reduce((s, i) => s + i.qty, 0))} قلم ·{' '}
                              {getCarrierLabel(ord.shippingMethod)}
                            </p>
                          </div>

                          <div className="text-left space-y-1">
                            <strong className="block text-xs sm:text-sm font-black text-[#171517]">
                              {formatToman(ord.total)}
                            </strong>
                            <span className="block text-[10px] font-bold text-[#6D666A]">
                              {getGatewayLabel(ord.gateway)}
                            </span>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </AdminPanel>

          {/* Left Inspector: Full Order Details, Status Transition & Thermal Print */}
          <AdminPanel
            className="lg:col-span-5 lg:sticky lg:top-20"
            title={
              activeOrder
                ? `پرونده سفارش #${activeOrder.orderNumber}`
                : 'جزئیات سفارش'
            }
            subtitle={activeOrder ? activeOrder.createdAt : 'یک سفارش را انتخاب کنید'}
          >
            {!activeOrder ? (
              <EmptyState
                title="سفارشی انتخاب نشده است"
                description="برای مدیریت وضعیت، ثبت کد رهگیری و چاپ فاکتور روی یکی از سفارش‌ها کلیک کنید."
              />
            ) : (
              <div className="space-y-4">
                {/* Customer Box */}
                <div className="p-3.5 rounded-[12px] bg-[#FCFAF8] border border-[#EAE2E6] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-[#171517]">{activeOrder.customerName}</strong>
                    <span dir="ltr" className="text-[#595452]">
                      {activeOrder.mobile}
                    </span>
                  </div>
                  <p className="text-[#595452] leading-relaxed">
                    {activeOrder.province}، {activeOrder.city}، {activeOrder.address}
                  </p>
                  <p className="text-[11px] text-[#6D666A]" dir="ltr">
                    کد پستی: {activeOrder.postalCode}
                  </p>
                  {activeOrder.notes && (
                    <p className="text-[11px] font-bold text-[#9E1E5D] pt-1">
                      یادداشت خریدار: {activeOrder.notes}
                    </p>
                  )}
                </div>

                {/* Items */}
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-[#171517]">اقلام سبد:</h4>
                  <div className="divide-y divide-[#F2ECEF] border border-[#EAE2E6] rounded-[12px] bg-white px-3">
                    {activeOrder.items.map((item, idx) => (
                      <div
                        key={`${item.productId}-${idx}`}
                        className="py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            className="w-9 h-9 rounded border border-[#EAE2E6] object-contain p-0.5 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#171517] line-clamp-1">
                              {item.title}
                            </p>
                            <p className="text-[10px] text-[#6D666A]">
                              {toFa(item.qty)} × {formatToman(item.unitPrice)}
                              {item.shadeName ? ` · ${item.shadeName}` : ''}
                              {item.volumeSize ? ` · ${item.volumeSize}` : ''}
                            </p>
                          </div>
                        </div>
                        <strong className="font-extrabold whitespace-nowrap">
                          {formatToman(item.qty * item.unitPrice)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status + Tracking Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <FieldLabel htmlFor="ord-status-sel" label="تغییر وضعیت سفارش">
                    <select
                      id="ord-status-sel"
                      disabled={!canOrdersWrite}
                      value={activeOrder.status}
                      onChange={(e) => {
                        if (!canOrdersWrite) return;
                        updateOrderStatus(
                          activeOrder.id,
                          e.target.value as AdminOrderStatus
                        );
                        showToast('وضعیت سفارش به‌روزرسانی شد.', 'success');
                      }}
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs font-bold disabled:opacity-60"
                    >
                      {(Object.keys(STATUS_META) as AdminOrderStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </FieldLabel>

                  <FieldLabel htmlFor="ord-settle-sel" label="تسویه درگاه">
                    <select
                      id="ord-settle-sel"
                      disabled={!canOrdersWrite}
                      value={activeOrder.settlementStatus}
                      onChange={(e) => {
                        if (!canOrdersWrite) return;
                        updateOrderTracking(
                          activeOrder.id,
                          activeOrder.trackingCode,
                          e.target.value as 'settled' | 'pending'
                        );
                        showToast('وضعیت تسویه حسابداری تغییر یافت.', 'info');
                      }}
                      className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-2.5 text-xs font-bold disabled:opacity-60"
                    >
                      <option value="settled">تسویه‌شده با حساب فروشگاه</option>
                      <option value="pending">در انتظار تسویه</option>
                    </select>
                  </FieldLabel>
                </div>

                <FieldLabel htmlFor="ord-track" label="کد رهگیری مرسوله پستی / تیپاکس">
                  <input
                    id="ord-track"
                    type="text"
                    dir="ltr"
                    disabled={!canOrdersWrite}
                    placeholder="مثلاً 698451234001"
                    value={activeOrder.trackingCode}
                    onChange={(e) =>
                      canOrdersWrite && updateOrderTracking(activeOrder.id, e.target.value)
                    }
                    className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] px-3 text-xs text-left disabled:opacity-60"
                  />
                </FieldLabel>

                <FieldLabel htmlFor="ord-notes" label="یادداشت پیگیری / توضیح روی فاکتور">
                  <textarea
                    id="ord-notes"
                    rows={2}
                    disabled={!canOrdersWrite}
                    placeholder="یادداشت داخلی یا پیگیری برای این سفارش..."
                    value={activeOrder.notes || ''}
                    onChange={(e) =>
                      canOrdersWrite &&
                      updateOrderTracking(
                        activeOrder.id,
                        activeOrder.trackingCode,
                        activeOrder.settlementStatus,
                        e.target.value
                      )
                    }
                    className="w-full rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] p-2.5 text-xs disabled:opacity-60"
                  />
                </FieldLabel>

                {activeOrder.customerRequest && (
                  <div className="p-3.5 rounded-[12px] border border-[#F7B9D8] bg-[#FFF8FB] space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#9E1E5D]">
                        درخواست مشتری:{' '}
                        {activeOrder.customerRequest.type === 'cancel'
                          ? 'لغو سفارش'
                          : 'مرجوعی کالا'}
                      </strong>
                      <StatusBadge
                        tone={
                          activeOrder.customerRequest.status === 'approved'
                            ? 'success'
                            : activeOrder.customerRequest.status === 'rejected'
                            ? 'danger'
                            : 'warning'
                        }
                        label={
                          activeOrder.customerRequest.status === 'approved'
                            ? 'تاییدشده'
                            : activeOrder.customerRequest.status === 'rejected'
                            ? 'ردشده'
                            : 'منتظر بررسی'
                        }
                      />
                    </div>
                    <p className="text-[#171517] bg-white p-2.5 rounded-[8px] border border-[#EFEAEF]">
                      {activeOrder.customerRequest.reason}
                    </p>
                    {activeOrder.customerRequest.status === 'pending' && canOrdersWrite && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={cancelReplyDraft}
                          onChange={(e) => setCancelReplyDraft(e.target.value)}
                          placeholder="توضیح نتیجه بررسی برای مشتری (اختیاری)..."
                          className="w-full h-8 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              resolveOrderCancelReturnRequest(
                                activeOrder.id,
                                'approved',
                                cancelReplyDraft || 'درخواست تایید و موجودی انبار بازیابی شد.'
                              );
                              setCancelReplyDraft('');
                              showToast('درخواست تایید و موجودی کالا/کوپن بازگردانده شد.', 'success');
                            }}
                            className="flex-1 min-h-[34px] rounded-[8px] bg-[#08794C] text-white font-bold"
                          >
                            تایید درخواست و بازگشت موجودی
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resolveOrderCancelReturnRequest(
                                activeOrder.id,
                                'rejected',
                                cancelReplyDraft || 'درخواست پس از بررسی تایید نشد.'
                              );
                              setCancelReplyDraft('');
                              showToast('درخواست لغو/مرجوعی رد شد.', 'info');
                            }}
                            className="min-h-[34px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
                          >
                            رد درخواست
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {canOrdersWrite &&
                  (['pending', 'processing', 'shipped'] as AdminOrderStatus[]).includes(
                    activeOrder.status
                  ) && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextMap: Record<string, AdminOrderStatus> = {
                        pending: 'processing',
                        processing: 'shipped',
                        shipped: 'delivered',
                      };
                      const nextStatus = nextMap[activeOrder.status];
                      if (nextStatus) {
                        updateOrderStatus(activeOrder.id, nextStatus);
                        showToast(
                          `وضعیت به «${STATUS_META[nextStatus].label}» منتقل شد.`,
                          'success'
                        );
                      }
                    }}
                    className="w-full min-h-[38px] rounded-[8px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#08794C] text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      انتقال سریع به مرحله بعد (
                      {activeOrder.status === 'pending'
                        ? 'در حال بسته‌بندی'
                        : activeOrder.status === 'processing'
                        ? 'ارسال شده'
                        : 'تحویل شده'}
                      )
                    </span>
                  </button>
                )}

                {/* Print Actions */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => triggerPrint('label')}
                    className="min-h-[42px] rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    <span>چاپ برچسب ۱۰×۱۵</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerPrint('invoice')}
                    className="min-h-[42px] rounded-[8px] border border-[#E5DDE1] hover:border-[#9E1E5D] bg-white text-[#171517] text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-4 h-4 text-[#9E1E5D]" />
                    <span>چاپ فاکتور رسمی</span>
                  </button>
                </div>
              </div>
            )}
          </AdminPanel>
        </div>
      )}

      {/* 2. Coupons Management */}
      {subTab === 'coupons' && (
        <AdminPanel
          className="print:hidden"
          title="کمپین‌ها و کدهای تخفیف زنده فروشگاه"
          subtitle="کدهای فعال در این بخش بلافاصله در سبد خرید و صفحه تسویه مشتریان کار می‌کنند"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {canBulk && (
                <button
                  type="button"
                  onClick={() => setIeModalKind('coupons')}
                  className="min-h-[40px] px-3.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-[#171517] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
                  <span>ورودی / خروجی اکسل</span>
                </button>
              )}
              {canCouponsManage && (
                <button
                  type="button"
                  onClick={() => navigate('/admin/sales/coupon/new')}
                  className="min-h-[40px] px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>ساخت کد تخفیف</span>
                </button>
              )}
            </div>
          }
        >
          {(canCouponsManage || canBulk) && (
            <div className="pb-4">
              <BulkActionToolbar
                selectedCount={selectedCouponIds.length}
                totalCount={coupons.length}
                allSelected={
                  coupons.length > 0 && coupons.every((c) => selectedCouponIds.includes(c.id))
                }
                onToggleSelectAll={() =>
                  setSelectedCouponIds(
                    coupons.length > 0 && coupons.every((c) => selectedCouponIds.includes(c.id))
                      ? []
                      : coupons.map((c) => c.id)
                  )
                }
                onClear={() => setSelectedCouponIds([])}
              >
                {canCouponsManage && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponsBatch(
                          applyCouponBulkPatch(coupons, selectedCouponIds, { active: true })
                        );
                        showToast('کدهای انتخاب‌شده فعال شدند.', 'success');
                        setSelectedCouponIds([]);
                      }}
                      className="min-h-[32px] px-3 rounded-[8px] bg-[#08794C] text-white font-bold"
                    >
                      فعال‌سازی گروهی
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponsBatch(
                          applyCouponBulkPatch(coupons, selectedCouponIds, { active: false })
                        );
                        showToast('کدهای انتخاب‌شده متوقف شدند.', 'info');
                        setSelectedCouponIds([]);
                      }}
                      className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                    >
                      توقف گروهی
                    </button>
                  </>
                )}
                {canBulk && (
                  <button
                    type="button"
                    onClick={() => setIeModalKind('coupons')}
                    className="min-h-[32px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white font-bold"
                  >
                    خروجی انتخابی‌ها
                  </button>
                )}
              </BulkActionToolbar>
            </div>
          )}

          {coupons.length === 0 ? (
            <EmptyState
              title="کد تخفیفی تعریف نشده است"
              description="برای کمپین‌های فروش یک کد تخفیف درصدی یا مبلغی بسازید."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {coupons.map((c) => {
                const isChecked = selectedCouponIds.includes(c.id);
                return (
                <div
                  key={c.id}
                  className={`p-4 rounded-[14px] border flex flex-col justify-between gap-3 ${
                    isChecked ? 'border-[#9E1E5D] bg-[#FFF0F7]/50' : 'border-[#EAE2E6] bg-[#FCFAF8]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={`انتخاب کد ${c.code}`}
                          checked={isChecked}
                          onChange={(e) =>
                            setSelectedCouponIds((prev) =>
                              e.target.checked
                                ? [...prev, c.id]
                                : prev.filter((id) => id !== c.id)
                            )
                          }
                        />
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-white border border-[#EAE2E6] text-xs font-black text-[#9E1E5D]">
                          <TicketPercent className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{c.code}</span>
                        </span>
                      </label>
                      <StatusBadge
                        tone={c.active ? 'success' : 'neutral'}
                        label={c.active ? 'فعال' : 'غیرفعال'}
                      />
                    </div>

                    <p className="text-sm font-black text-[#171517]">
                      {c.type === 'percent'
                        ? `${toFa(c.value)}٪ تخفیف روی کل سبد`
                        : `${formatToman(c.value)} تخفیف مستقیم`}
                    </p>
                    <p className="text-[11px] text-[#595452] leading-relaxed">
                      {c.description || 'بدون توضیح'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EAE2E6] space-y-2 text-[11px]">
                    <div className="flex items-center justify-between text-[#595452]">
                      <span>مصرف‌شده / سقف مجاز:</span>
                      <strong className="text-[#171517]">
                        {toFa(c.usedCount)} از {toFa(c.maxUses)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-[#595452]">
                      <span>حداقل خرید:</span>
                      <strong className="text-[#171517]">
                        {c.minOrderAmount > 0 ? formatToman(c.minOrderAmount) : 'ندارد'}
                      </strong>
                    </div>

                    {canCouponsManage && (
                      <div className="flex items-center justify-between gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => upsertCoupon({ ...c, active: !c.active })}
                          className="min-h-[36px] flex-1 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold"
                        >
                          {c.active ? 'توقف کد' : 'فعال‌سازی'}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/sales/coupon/${c.id}`)}
                          className="min-h-[36px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const cloned = duplicateCoupon(c.id);
                            if (cloned) showToast(`نسخه کپی کد ${cloned.code} ساخته شد.`, 'success');
                          }}
                          className="min-h-[36px] px-2.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-xs font-bold"
                        >
                          کپی
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف کد ${c.code}`}
                          onClick={() => {
                            deleteCoupon(c.id);
                            showToast(`کد ${c.code} به زباله‌دان منتقل شد.`, 'warning');
                          }}
                          className="w-9 h-9 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </AdminPanel>
      )}

      {/* 3. Customer Reviews Moderation */}
      {subTab === 'reviews' && (() => {
        const q = reviewSearch.trim().toLowerCase();
        const filteredReviews = reviews.filter((rev) => {
          if (reviewFilter !== 'all' && (rev.status || 'approved') !== reviewFilter) {
            return false;
          }
          const prod = products.find((p) => p.id === rev.productId);
          if (
            q &&
            !`${rev.author} ${rev.comment} ${prod?.title || ''}`
              .toLowerCase()
              .includes(q)
          ) {
            return false;
          }
          return true;
        });

        const toggleAllReviews = () => {
          if (selectedReviewIds.length === filteredReviews.length) {
            setSelectedReviewIds([]);
          } else {
            setSelectedReviewIds(filteredReviews.map((r) => r.id));
          }
        };

        return (
          <AdminPanel
            className="print:hidden"
            title={
              feedbackMode === 'reviews'
                ? `مدیریت دیدگاه‌های محصولات (${toFa(reviews.length)})`
                : feedbackMode === 'qa'
                ? `مدیریت پرسش و پاسخ محصولات (${toFa((productQuestions || []).length)})`
                : `درخواست‌های موجود شد خبرم کن (${toFa((stockAlerts || []).length)})`
            }
            subtitle="تایید دیدگاه‌ها، پاسخ تخصصی به سوالات مشتریان و پیگیری درخواست‌های شارژ مجدد انبار"
            actions={
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'reviews', label: `دیدگاه‌ها (${toFa(reviews.length)})` },
                    { id: 'qa', label: `پرسش و پاسخ (${toFa((productQuestions || []).length)})` },
                    { id: 'stockAlerts', label: `خبرم کن (${toFa((stockAlerts || []).length)})` },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setFeedbackMode(mode.id)}
                    className={`min-h-[34px] px-3 rounded-[8px] border text-xs font-bold ${
                      feedbackMode === mode.id
                        ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                        : 'bg-white border-[#E5DDE1] text-[#595452]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            }
          >
            {feedbackMode === 'qa' ? (
              <div className="space-y-3 text-xs">
                {(productQuestions || []).length === 0 ? (
                  <EmptyState
                    title="پرسشی ثبت نشده"
                    description="پرسش‌های مشتریان در تب پرسش و پاسخ صفحه محصول اینجا نمایش داده می‌شوند."
                  />
                ) : (
                  (productQuestions || []).map((qa) => {
                    const prod = products.find((p) => p.id === qa.productId);
                    const draft = qaDrafts[qa.id] !== undefined ? qaDrafts[qa.id] : qa.answer || '';
                    return (
                      <div
                        key={qa.id}
                        className="p-4 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <StatusBadge
                              tone={
                                qa.status === 'approved'
                                  ? 'success'
                                  : qa.status === 'rejected'
                                  ? 'danger'
                                  : 'warning'
                              }
                              label={
                                qa.status === 'approved'
                                  ? 'منتشرشده'
                                  : qa.status === 'rejected'
                                  ? 'ردشده'
                                  : 'منتظر پاسخ'
                              }
                            />
                            <strong className="text-[#171517]">{qa.author}</strong>
                            {prod && (
                              <span className="text-[11px] text-[#9E1E5D] font-bold">
                                ({prod.title})
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#6D666A]">{qa.createdAt}</span>
                        </div>
                        <p className="font-bold text-[#171517] bg-white p-3 rounded-[8px] border border-[#EFEAEF]">
                          {qa.question}
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            aria-label={`پاسخ به پرسش ${qa.author}`}
                            value={draft}
                            onChange={(e) => setQaDrafts({ ...qaDrafts, [qa.id]: e.target.value })}
                            placeholder="پاسخ تخصصی تیم پشتیبانی..."
                            className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateProductQuestion(qa.id, { answer: draft, status: 'approved' });
                              showToast('پاسخ ثبت و در صفحه محصول منتشر شد.', 'success');
                            }}
                            className="min-h-[34px] px-3.5 rounded-[8px] bg-[#08794C] text-white font-bold"
                          >
                            ثبت پاسخ و انتشار
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteProductQuestion(qa.id);
                              showToast('پرسش به زباله‌دان منتقل شد.', 'info');
                            }}
                            className="min-h-[34px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : feedbackMode === 'stockAlerts' ? (
              <div className="space-y-3 text-xs">
                {(stockAlerts || []).length === 0 ? (
                  <EmptyState
                    title="درخواست اطلاع‌رسانی ثبت نشده"
                    description="کاربران در صفحات محصولات ناموجود شماره یا ایمیل خود را ثبت می‌کنند."
                  />
                ) : (
                  (stockAlerts || []).map((al) => (
                    <div
                      key={al.id}
                      className="p-3.5 rounded-[12px] border border-[#EAE2E6] bg-[#FCFAF8] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <strong className="text-[#171517] block">{al.productTitle}</strong>
                        <p className="text-[11px] text-[#595452]">
                          تماس:{' '}
                          <span dir="ltr" className="font-bold text-[#171517]">
                            {al.contact}
                          </span>
                          {al.shadeName ? ` · رنگ: ${al.shadeName}` : ''}
                          {al.volumeSize ? ` · حجم: ${al.volumeSize}` : ''}
                          {' · '}
                          {al.createdAt}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          tone={
                            al.status === 'notified'
                              ? 'neutral'
                              : al.status === 'ready'
                              ? 'success'
                              : 'warning'
                          }
                          label={
                            al.status === 'notified'
                              ? 'اطلاع‌رسانی شده'
                              : al.status === 'ready'
                              ? 'موجود شده — آماده ارسال'
                              : 'در انتظار موجودی'
                          }
                        />
                        {al.status !== 'notified' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateStockAlertStatus(al.id, 'notified');
                              showToast('وضعیت به اطلاع‌رسانی‌شده تغییر یافت.', 'success');
                            }}
                            className="min-h-[32px] px-3 rounded-[8px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#08794C] font-bold"
                          >
                            ثبت ارسال اطلاعیه
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteStockAlert(al.id)}
                          className="min-h-[32px] px-2.5 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : reviews.length === 0 ? (
              <EmptyState
                title="دیدگاهی وجود ندارد"
                description="پس از ثبت دیدگاه در صفحات محصول، لیست برای تایید و پاسخ اینجا ظاهر می‌شود."
              />
            ) : (
              <div className="space-y-4">
                {/* Filter Bar & Search */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'همه' },
                        { id: 'pending', label: 'در انتظار تایید' },
                        { id: 'approved', label: 'منتشرشده' },
                        { id: 'rejected', label: 'ردشده' },
                      ] as const
                    ).map((st) => {
                      const cnt =
                        st.id === 'all'
                          ? reviews.length
                          : reviews.filter((r) => (r.status || 'approved') === st.id).length;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setReviewFilter(st.id)}
                          className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border ${
                            reviewFilter === st.id
                              ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                              : 'bg-white border-[#E5DDE1] text-[#595452]'
                          }`}
                        >
                          {st.label} ({toFa(cnt)})
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative min-w-[210px]">
                    <Search
                      className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={reviewSearch}
                      onChange={(e) => setReviewSearch(e.target.value)}
                      placeholder="جستجو نام کاربر یا متن نظر..."
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs"
                    />
                  </div>
                </div>

                {/* Bulk Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-[10px] bg-[#FCFAF8] border border-[#EAE2E6] text-xs">
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={
                        filteredReviews.length > 0 &&
                        selectedReviewIds.length === filteredReviews.length
                      }
                      onChange={toggleAllReviews}
                    />
                    <span>انتخاب همه ({toFa(selectedReviewIds.length)})</span>
                  </label>

                  {selectedReviewIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          bulkUpdateReviews(selectedReviewIds, 'approved');
                          setSelectedReviewIds([]);
                          showToast('دیدگاه‌های انتخاب‌شده تایید شدند.', 'success');
                        }}
                        className="min-h-[30px] px-2.5 rounded bg-[#EEFDF5] border border-[#B6E9CE] text-[#08794C] text-[11px] font-bold"
                      >
                        تایید گروهی
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          bulkUpdateReviews(selectedReviewIds, 'rejected');
                          setSelectedReviewIds([]);
                          showToast('دیدگاه‌های انتخاب‌شده رد شدند.', 'info');
                        }}
                        className="min-h-[30px] px-2.5 rounded border border-[#E5DDE1] bg-white text-[#595452] text-[11px] font-bold"
                      >
                        رد گروهی
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          bulkDeleteReviews(selectedReviewIds);
                          setSelectedReviewIds([]);
                          showToast('دیدگاه‌های انتخاب‌شده حذف شدند.', 'warning');
                        }}
                        className="min-h-[30px] px-2.5 rounded bg-[#FEE2E2] text-[#B91C1C] text-[11px] font-bold"
                      >
                        حذف گروهی
                      </button>
                    </div>
                  )}
                </div>

                {filteredReviews.length === 0 ? (
                  <EmptyState
                    title="دیدگاهی با این فیلتر یافت نشد"
                    description="فیلتر یا عبارت جستجو را تغییر دهید."
                  />
                ) : (
                  filteredReviews.map((rev) => {
                    const product = products.find((p) => p.id === rev.productId);
                    const replyVal =
                      replyDrafts[rev.id] !== undefined
                        ? replyDrafts[rev.id]
                        : rev.adminReply || '';
                    const isChecked = selectedReviewIds.includes(rev.id);
                    return (
                      <div
                        key={rev.id}
                        className={`p-4 rounded-[14px] border space-y-3 ${
                          isChecked
                            ? 'border-[#9E1E5D] bg-[#FFF0F7]/50'
                            : 'border-[#EAE2E6] bg-[#FCFAF8]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              aria-label={`انتخاب دیدگاه ${rev.author}`}
                              checked={isChecked}
                              onChange={(e) =>
                                setSelectedReviewIds((prev) =>
                                  e.target.checked
                                    ? [...prev, rev.id]
                                    : prev.filter((x) => x !== rev.id)
                                )
                              }
                              className="mt-1"
                            />
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <strong className="text-xs font-extrabold text-[#171517]">
                                  {rev.author}
                                </strong>
                                <span className="text-[11px] text-[#6D666A]">{rev.date}</span>
                                {rev.status === 'approved' ? (
                                  <StatusBadge tone="success" label="منتشر شده" />
                                ) : rev.status === 'rejected' ? (
                                  <StatusBadge tone="danger" label="رد شده" />
                                ) : (
                                  <StatusBadge tone="warning" label="در انتظار تایید" />
                                )}
                              </div>
                              <p className="text-[11px] text-[#9E1E5D] font-bold">
                                محصول: {product?.title || rev.productId}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                updateReviewStatus(rev.id, 'approved', replyVal);
                                showToast('دیدگاه تایید و منتشر شد.', 'success');
                              }}
                              className="min-h-[34px] px-3 rounded-[8px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#08794C] text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>تایید</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateReviewStatus(rev.id, 'rejected');
                                showToast('دیدگاه مخفی شد.', 'info');
                              }}
                              className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-[#595452] text-xs font-bold inline-flex items-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>رد</span>
                            </button>
                            <button
                              type="button"
                              aria-label="حذف دیدگاه"
                              onClick={() => deleteReview(rev.id)}
                              className="w-9 h-9 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-[#171517] leading-relaxed bg-white p-3 rounded-[8px] border border-[#EFEAEF]">
                          {rev.comment}
                        </p>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <MessageSquare
                              className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
                              aria-hidden="true"
                            />
                            <input
                              type="text"
                              aria-label={`پاسخ مدیریت به ${rev.author}`}
                              placeholder="پاسخ رسمی مدیریت فروشگاه بیوتی لند..."
                              value={replyVal}
                              onChange={(e) =>
                                setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })
                              }
                              className="w-full h-10 rounded-[8px] border border-[#E5DDE1] bg-white pr-9 pl-3 text-xs"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              updateReviewStatus(rev.id, 'approved', replyVal);
                              showToast('پاسخ مدیریت ثبت و در صفحه محصول نمایش یافت.', 'success');
                            }}
                            className="min-h-[40px] px-4 rounded-[8px] bg-[#9E1E5D] text-white text-xs font-bold whitespace-nowrap"
                          >
                            ثبت پاسخ و انتشار
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </AdminPanel>
        );
      })()}

      {/* 4. Contact Submissions Inbox */}
      {subTab === 'inbox' && (() => {
        const list = contactSubmissions || [];
        const q = inboxSearch.trim().toLowerCase();
        const filteredInbox = list.filter((msg) => {
          if (inboxFilter !== 'all' && msg.status !== inboxFilter) return false;
          if (
            q &&
            !`${msg.name} ${msg.phone} ${msg.note} ${msg.adminNote || ''}`
              .toLowerCase()
              .includes(q)
          ) {
            return false;
          }
          return true;
        });

        const toggleAllInbox = () => {
          if (selectedInboxIds.length === filteredInbox.length) {
            setSelectedInboxIds([]);
          } else {
            setSelectedInboxIds(filteredInbox.map((m) => m.id));
          }
        };

        return (
          <AdminPanel
            title={`صندوق پیام‌های فرم تماس با ما (${toFa(list.length)} پیام)`}
            subtitle="فیلتر، یادداشت پیگیری مدیر و مدیریت گروهی پیام‌های دریافت‌شده از صفحه تماس با ما و درباره ما"
          >
            {list.length === 0 ? (
              <EmptyState
                title="پیامی دریافت نشده است"
                description="هنوز فرمی از بخش تماس با ما ثبت نشده است."
              />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'همه' },
                        { id: 'unread', label: 'پیام جدید' },
                        { id: 'read', label: 'خوانده‌شده' },
                        { id: 'replied', label: 'پاسخ‌داده‌شده' },
                      ] as const
                    ).map((st) => {
                      const cnt =
                        st.id === 'all'
                          ? list.length
                          : list.filter((m) => m.status === st.id).length;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setInboxFilter(st.id)}
                          className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border ${
                            inboxFilter === st.id
                              ? 'bg-[#9E1E5D] border-[#9E1E5D] text-white'
                              : 'bg-white border-[#E5DDE1] text-[#595452]'
                          }`}
                        >
                          {st.label} ({toFa(cnt)})
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative min-w-[210px]">
                    <Search
                      className="w-4 h-4 text-[#6D666A] absolute right-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={inboxSearch}
                      onChange={(e) => setInboxSearch(e.target.value)}
                      placeholder="جستجو نام، تلفن یا متن پیام..."
                      className="w-full h-9 rounded-[8px] border border-[#E5DDE1] bg-[#FCFAF8] pr-9 pl-3 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-[10px] bg-[#FCFAF8] border border-[#EAE2E6] text-xs">
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={
                        filteredInbox.length > 0 &&
                        selectedInboxIds.length === filteredInbox.length
                      }
                      onChange={toggleAllInbox}
                    />
                    <span>انتخاب همه ({toFa(selectedInboxIds.length)})</span>
                  </label>

                  {selectedInboxIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          bulkUpdateContacts(selectedInboxIds, 'read');
                          setSelectedInboxIds([]);
                          showToast('پیام‌ها خوانده‌شده علامت خوردند.', 'info');
                        }}
                        className="min-h-[30px] px-2.5 rounded border border-[#E5DDE1] bg-white text-[#595452] text-[11px] font-bold"
                      >
                        علامت خوانده‌شده
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          bulkUpdateContacts(selectedInboxIds, 'replied');
                          setSelectedInboxIds([]);
                          showToast('پیام‌ها پاسخ‌داده‌شده ثبت شدند.', 'success');
                        }}
                        className="min-h-[30px] px-2.5 rounded bg-[#EEFDF5] border border-[#B6E9CE] text-[#08794C] text-[11px] font-bold"
                      >
                        ثبت پاسخ‌داده‌شده
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          bulkDeleteContacts(selectedInboxIds);
                          setSelectedInboxIds([]);
                          showToast('پیام‌های انتخاب‌شده حذف شدند.', 'warning');
                        }}
                        className="min-h-[30px] px-2.5 rounded bg-[#FEE2E2] text-[#B91C1C] text-[11px] font-bold"
                      >
                        حذف گروهی
                      </button>
                    </div>
                  )}
                </div>

                {filteredInbox.length === 0 ? (
                  <EmptyState
                    title="پیامی با این فیلتر پیدا نشد"
                    description="فیلتر یا عبارت جستجو را تغییر دهید."
                  />
                ) : (
                  <div className="space-y-3">
                    {filteredInbox.map((msg) => {
                      const noteDraft =
                        contactNoteDrafts[msg.id] !== undefined
                          ? contactNoteDrafts[msg.id]
                          : msg.adminNote || '';
                      const isChecked = selectedInboxIds.includes(msg.id);
                      return (
                        <div
                          key={msg.id}
                          className={`p-4 rounded-[12px] border space-y-2.5 text-xs ${
                            isChecked
                              ? 'border-[#9E1E5D] bg-[#FFF0F7]/50'
                              : 'border-[#EAE2E6] bg-[#FCFAF8]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                type="checkbox"
                                aria-label={`انتخاب پیام ${msg.name}`}
                                checked={isChecked}
                                onChange={(e) =>
                                  setSelectedInboxIds((prev) =>
                                    e.target.checked
                                      ? [...prev, msg.id]
                                      : prev.filter((x) => x !== msg.id)
                                  )
                                }
                              />
                              <StatusBadge
                                tone={
                                  msg.status === 'replied'
                                    ? 'success'
                                    : msg.status === 'read'
                                    ? 'neutral'
                                    : 'brand'
                                }
                                label={
                                  msg.status === 'replied'
                                    ? 'پاسخ‌داده‌شده'
                                    : msg.status === 'read'
                                    ? 'مشاهده‌شده'
                                    : 'پیام جدید'
                                }
                              />
                              <strong className="text-[#171517] font-extrabold">{msg.name}</strong>
                              <span dir="ltr" className="text-[#595452]">
                                {msg.phone}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#6D666A]">{msg.createdAt}</span>
                          </div>
                          <p className="text-[#171517] leading-relaxed bg-white p-3 rounded-[8px] border border-[#EFEAEF]">
                            {msg.note}
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              aria-label={`یادداشت داخلی برای پیام ${msg.name}`}
                              placeholder="یادداشت پیگیری / خلاصه تماس مدیر..."
                              value={noteDraft}
                              onChange={(e) =>
                                setContactNoteDrafts({
                                  ...contactNoteDrafts,
                                  [msg.id]: e.target.value,
                                })
                              }
                              className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                updateContactStatus(msg.id, 'replied', noteDraft);
                                showToast('پاسخ و یادداشت پیام ذخیره شد.', 'success');
                              }}
                              className="min-h-[34px] px-3 rounded-[8px] bg-[#EEFDF5] border border-[#B6E9CE] text-[#035A30] font-bold inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>ثبت پاسخ و یادداشت</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => updateContactStatus(msg.id, 'read', noteDraft)}
                              className="min-h-[34px] px-3 rounded-[8px] border border-[#E5DDE1] bg-white text-[#595452] font-bold"
                            >
                              خوانده‌شده
                            </button>
                            <button
                              type="button"
                              aria-label={`حذف پیام ${msg.name}`}
                              onClick={() => deleteContactSubmission(msg.id)}
                              className="min-h-[34px] px-3 rounded-[8px] bg-[#FEE2E2] text-[#B91C1C] font-bold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>حذف</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </AdminPanel>
        );
      })()}

      {ieModalKind && canBulk && (
        <AdminImportExportModal
          isOpen
          onClose={() => setIeModalKind(null)}
          initialEntity={ieModalKind}
          selectedRecords={
            ieModalKind === 'orders' && selectedOrderIds.length > 0
              ? orders.filter((o) => selectedOrderIds.includes(o.id))
              : ieModalKind === 'coupons' && selectedCouponIds.length > 0
              ? coupons.filter((c) => selectedCouponIds.includes(c.id))
              : undefined
          }
        />
      )}
    </div>
  );
};
