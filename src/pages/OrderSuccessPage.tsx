import React from 'react';
import { Check } from 'lucide-react';
import { useRouter } from '@/context/RouterContext';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { formatToman } from '@/utils/formatters';
import { isApiEnabled } from '@/services/apiClient';

export const OrderSuccessPage: React.FC = () => {
  const { path, queryParams, navigate } = useRouter();
  const { cms, orders, lastPlacedOrder } = useStorefrontStore();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const orderId = path.replace('/order-success/', '').split('?')[0] || '';
  const matchedOrder =
    (lastPlacedOrder &&
    (lastPlacedOrder.orderNumber === orderId || lastPlacedOrder.id === orderId)
      ? lastPlacedOrder
      : undefined) ||
    orders.find((o) => o.orderNumber === orderId || o.id === orderId);
  const trackingAvailable = cms.siteSettings?.enableGuestTracking !== false;
  const useGuestTracking = trackingAvailable && (matchedOrder?.userId === null || (!matchedOrder && !isAuthenticated));
  const orderQuery = encodeURIComponent(matchedOrder?.orderNumber || orderId);
  const detailsPath = useGuestTracking ? '/track-order?order=' + orderQuery : '/profile?tab=orders&order=' + orderQuery;
  const amount = matchedOrder?.total;
  const paid = matchedOrder?.settlementStatus === 'settled' || Boolean(matchedOrder && !isApiEnabled());
  const shipping =
    matchedOrder?.shippingTitle ||
    (queryParams.get('shipping') === 'tipax' ? 'تیپاکس' : 'پست پیشتاز');
  const orderDate = matchedOrder?.createdAt || 'ثبت سیستمی';
  const paymentTitle =
    matchedOrder?.gatewayTitle ||
    cms.commercePages?.defaultPaymentLabel ||
    'پرداخت آنلاین';

  return (
    /* Centered Order Confirmation Card matching FILE SAMPLES/figma/High fidelity - order summery */
    <div className="min-h-[82vh] bg-[#FCFAF8] flex items-center justify-center px-4 py-12 text-right">
      <div className="w-full max-w-[440px] bg-white rounded-[24px] p-7 sm:p-9 shadow-[0_14px_40px_rgba(23,21,23,0.05)] border border-[#F2EEF0] text-center space-y-6">
        <div className="w-11 h-11 rounded-full border-[1.8px] border-[#0C915B] text-[#0C915B] flex items-center justify-center mx-auto">
          <Check className="w-5 h-5 stroke-[2.3]" />
        </div>

        <div className="space-y-2">
          <h1 className="text-base sm:text-lg font-black text-[#171517]">
            {paid ? cms.commercePages?.orderSuccessHeading || 'پرداخت سفارش تایید شد.' : matchedOrder ? 'سفارش ثبت شد.' : 'پیگیری وضعیت سفارش'}
          </h1>
          <p className="text-xs text-[#7A7477] leading-[1.9]">
            {paid ? cms.commercePages?.orderSuccessMessage || 'سفارش شما ثبت شد.' : 'وضعیت پرداخت و ارسال را در جزئیات سفارش بررسی کنید.'}
          </p>
        </div>

        {/* Solid Flat Gray Summary Table */}
        <div className="bg-[#F4F2F3] rounded-[14px] p-5 space-y-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#7A7477]">شماره سفارش:</span>
            <strong className="font-mono text-[#171517]">
              {orderId}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#7A7477]">تاریخ سفارش:</span>
            <strong className="text-[#171517] font-bold">{orderDate}</strong>
          </div>
          {amount !== undefined && <div className="flex items-center justify-between">
            <span className="text-[#7A7477]">{paid ? 'مبلغ پرداخت‌شده:' : 'مبلغ سفارش:'}</span>
            <strong className="text-[#171517] font-bold">
              {formatToman(amount)}
            </strong>
          </div>}
          <div className="flex items-center justify-between">
            <span className="text-[#7A7477]">شیوه ارسال:</span>
            <strong className="text-[#171517] font-bold">{shipping}</strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#7A7477]">شیوه پرداخت:</span>
            <strong className="text-[#171517] font-bold">{paymentTitle}</strong>
          </div>
        </div>

        {/* Stacked CTA Buttons */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => navigate(detailsPath)}
            className="w-full h-12 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold transition-colors"
          >
            {useGuestTracking ? 'پیگیری سفارش' : cms.shopPages.orderSuccessDetailsCta || 'مشاهده جزئیات سفارش و دریافت فاکتور'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="w-full h-12 rounded-[10px] bg-white border border-[#C03479] text-[#C03479] hover:bg-[#FFF0F7] text-xs sm:text-sm font-bold transition-colors"
          >
            {cms.shopPages.orderSuccessBackCta || 'بازگشت به فروشگاه'}
          </button>
        </div>
      </div>
    </div>
  );
};
