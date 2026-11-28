import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Package,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { findOrderByTrackingLookup } from '@/utils/storefrontHelpers';
import { formatToman, toFa } from '@/utils/formatters';
import { isValidIranianMobile, normalizeMobile } from '@/utils/validation';
import { ApiError, isApiEnabled } from '@/services/apiClient';
import { AdminOrder } from '@/types';

export const TrackOrderPage: React.FC = () => {
  const { orders, cms, trackOrderViaApi } = useStorefrontStore();
  const { showToast } = useToastStore();
  const { navigate, queryParams } = useRouter();

  const [orderNumber, setOrderNumber] = useState(queryParams.get('order') || '');
  const [mobile, setMobile] = useState(queryParams.get('mobile') || '');
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [remoteOrder, setRemoteOrder] = useState<AdminOrder | null>(null);

  if (cms.siteSettings?.enableGuestTracking === false) {
    return (
      <div className="min-h-[65vh] bg-[#FCFAF8] flex items-center justify-center px-4 py-12 text-center">
        <div className="max-w-md bg-white rounded-[20px] border border-[#EFEAEF] p-8 space-y-4">
          <Package className="w-10 h-10 text-[#9E1E5D] mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-black text-[#171517]">
            پیگیری مهمان در حال حاضر غیرفعال است
          </h1>
          <p className="text-xs text-[#595452] leading-relaxed">
            برای مشاهده وضعیت سفارش‌های خود وارد حساب کاربری شوید.
          </p>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="min-h-[42px] px-6 rounded-[10px] bg-[#9E1E5D] text-white text-xs font-bold"
          >
            ورود به حساب کاربری
          </button>
        </div>
      </div>
    );
  }

  const matchedOrder = isApiEnabled()
    ? remoteOrder
    : findOrderByTrackingLookup(orders, orderNumber, mobile);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedMobile = normalizeMobile(mobile);
    if (!orderNumber.trim()) {
      setLookupError('شماره سفارش را وارد کنید.');
      return;
    }
    if (!isValidIranianMobile(cleanedMobile)) {
      setLookupError('شماره موبایل خریدار باید ۱۱ رقم و با ۰۹ شروع شود.');
      return;
    }

    setLookupError('');
    if (!isApiEnabled()) {
      setSearched(true);
      return;
    }

    setLoading(true);
    setRemoteOrder(null);
    try {
      const found = await trackOrderViaApi(orderNumber.trim(), cleanedMobile);
      setRemoteOrder(found);
      setSearched(true);
    } catch (err) {
      setRemoteOrder(null);
      setSearched(true);
      if (err instanceof ApiError && err.status !== 404) {
        setLookupError(err.detail);
      }
    } finally {
      setLoading(false);
    }
  };

  const copyTrackingCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('کد رهگیری پستی کپی شد.', 'success');
    } catch {
      showToast('کد رهگیری آماده کپی است.', 'info');
    }
  };

  const steps = matchedOrder
    ? [
        { key: 'pending', label: 'ثبت و تایید سفارش', done: true },
        {
          key: 'processing',
          label: 'بسته‌بندی در انبار',
          done: ['processing', 'shipped', 'delivered'].includes(matchedOrder.status),
        },
        {
          key: 'shipped',
          label: 'تحویل به ناوگان ارسال',
          done: ['shipped', 'delivered'].includes(matchedOrder.status),
        },
        {
          key: 'delivered',
          label: 'تحویل نهایی به مشتری',
          done: matchedOrder.status === 'delivered',
        },
      ]
    : [];

  return (
    <div className="min-h-[72vh] bg-[#FCFAF8] py-10 px-4 text-right">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-[20px] border border-[#EFEAEF] p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FFF0F7] text-[#9E1E5D] text-[11px] font-extrabold">
              پیگیری آنی وضعیت مرسوله
            </span>
            <h1 className="text-lg sm:text-2xl font-black text-[#171517]">
              رهگیری سفارش بدون نیاز به ورود
            </h1>
            <p className="text-xs sm:text-sm text-[#595452]">
              شماره سفارش و شماره موبایل ثبت‌شده هنگام خرید را وارد کنید تا وضعیت ارسال و کد رهگیری پستی نمایش داده شود.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            <div className="sm:col-span-5 space-y-1.5">
              <label htmlFor="trk-order" className="block font-bold text-[#171517]">
                شماره سفارش
              </label>
              <input
                id="trk-order"
                type="text"
                dir="ltr"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="113313"
                className="w-full h-11 rounded-[10px] bg-[#FAF7F8] border border-[#E5DDE1] focus:border-[#9E1E5D] focus:bg-white px-3.5 text-left outline-none"
              />
            </div>

            <div className="sm:col-span-4 space-y-1.5">
              <label htmlFor="trk-mobile" className="block font-bold text-[#171517]">
                شماره موبایل خریدار
              </label>
              <input
                id="trk-mobile"
                type="tel"
                dir="ltr"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="09123456789"
                className="w-full h-11 rounded-[10px] bg-[#FAF7F8] border border-[#E5DDE1] focus:border-[#9E1E5D] focus:bg-white px-3.5 text-left outline-none"
              />
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] disabled:opacity-65 text-white font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>{loading ? 'در حال جستجو...' : 'استعلام وضعیت'}</span>
              </button>
            </div>
          </form>
          {lookupError && (
            <p className="text-xs font-bold text-[#DC2626]">{lookupError}</p>
          )}
        </div>

        {searched && !loading && !matchedOrder && (
          <div className="bg-white rounded-[18px] border border-[#FCA5A5] p-6 text-center space-y-2.5">
            <XCircle className="w-8 h-8 text-[#DC2626] mx-auto" aria-hidden="true" />
            <h2 className="text-sm font-black text-[#171517]">
              سفارشی با این مشخصات یافت نشد
            </h2>
            <p className="text-xs text-[#595452]">
              لطفاً شماره سفارش (مانند BL-1042) و شماره موبایل واردشده هنگام ثبت سفارش را با دقت بررسی کنید.
            </p>
          </div>
        )}

        {matchedOrder && (
          <div className="bg-white rounded-[20px] border border-[#EFEAEF] p-6 sm:p-8 space-y-6 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAEF] pb-4">
              <div className="space-y-1">
                <h2 className="text-base font-black text-[#171517]">
                  سفارش {matchedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#6D666A]">
                  ثبت‌شده در {matchedOrder.createdAt} • ارسال به {matchedOrder.city}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#EEFDF5] text-[#08794C] text-xs font-extrabold">
                مبلغ کل: {formatToman(matchedOrder.total)}
              </span>
            </div>

            {matchedOrder.status === 'cancelled' || matchedOrder.status === 'returned' ? (
              <div className="p-4 rounded-[12px] bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold flex items-center gap-2">
                <XCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>
                  این سفارش در وضعیت «
                  {matchedOrder.status === 'cancelled' ? 'لغو شده' : 'مرجوع شده'}» قرار دارد.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {steps.map((st, idx) => (
                  <div
                    key={st.key}
                    className={`p-3.5 rounded-[12px] border text-center space-y-1.5 ${
                      st.done
                        ? 'bg-[#EEFDF5] border-[#B6E9CE] text-[#08794C]'
                        : 'bg-[#FAF7F8] border-[#EAE2E6] text-[#7A7477]'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-xs font-black">
                      {st.done ? (
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Package className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>مرحله {toFa(idx + 1)}</span>
                    </div>
                    <p className="text-xs font-bold text-[#171517]">{st.label}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-[12px] bg-[#FAF7F8] border border-[#EAE2E6] space-y-1.5">
                <span className="text-[#6D666A] flex items-center gap-1.5 font-bold">
                  <Truck className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
                  <span>روش ارسال و کد رهگیری مرسوله</span>
                </span>
                <p className="font-bold text-[#171517]">
                  {matchedOrder.shippingTitle || matchedOrder.shippingMethod}
                </p>
                {matchedOrder.trackingCode ? (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span dir="ltr" className="font-bold text-[#08794C]">
                      {matchedOrder.trackingCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyTrackingCode(matchedOrder.trackingCode!)}
                      className="px-2.5 py-1 rounded bg-white border border-[#E5DDE1] text-[11px] font-bold inline-flex items-center gap-1 hover:border-[#9E1E5D]"
                    >
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>کپی</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#6D666A]">
                    کد رهگیری پس از تحویل به پست در همین بخش ثبت می‌شود.
                  </p>
                )}
              </div>

              <div className="p-4 rounded-[12px] bg-[#FAF7F8] border border-[#EAE2E6] space-y-2">
                <strong className="text-[#171517] block">اقلام سفارش</strong>
                {matchedOrder.items.map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate text-[#171517]">
                      {it.title} × {toFa(it.qty)}
                    </span>
                    <span className="font-bold whitespace-nowrap">
                      {formatToman(it.unitPrice * it.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="min-h-[38px] px-4 rounded-[8px] border border-[#E5DDE1] hover:border-[#9E1E5D] text-xs font-bold text-[#171517]"
              >
                بازگشت به فروشگاه
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
