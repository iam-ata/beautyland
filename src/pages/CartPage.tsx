import React, { useEffect, useState } from 'react';
import { Trash2, Plus, Minus, BadgePercent } from 'lucide-react';
import { useCartStore } from '@/stores/useCartStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { CheckoutStepper } from '@/components/common/CheckoutStepper';
import { TrustBadgesStrip } from '@/components/common/TrustBadgesStrip';
import { formatToman, toFa } from '@/utils/formatters';
import { getEffectiveStockCount } from '@/utils/storefrontHelpers';

export const CartPage: React.FC = () => {
  const {
    items,
    isCartUpdating,
    couponCode: storeCouponCode,
    appliedCouponPct,
    applyCoupon,
    reconcileWithStorefront,
    updateQuantity,
    removeItem,
    getSubtotal,
    getDiscountTotal,
    getCouponDiscount,
    getItemCount,
  } = useCartStore();

  const { cms, products, coupons } = useStorefrontStore();
  const sp = cms.shopPages;
  const { navigate } = useRouter();

  useEffect(() => {
    reconcileWithStorefront();
  }, [products, coupons, reconcileWithStorefront]);

  const [couponOpen, setCouponOpen] = useState(Boolean(appliedCouponPct > 0));
  const [couponCode, setCouponCode] = useState(storeCouponCode || '');

  const subtotal = getSubtotal();
  const itemDiscount = getDiscountTotal();
  const couponAmount = getCouponDiscount();
  const totalSavings = itemDiscount + couponAmount;
  const savingsPct = subtotal > 0 ? Math.round((totalSavings / subtotal) * 100) : 0;
  const rawPayable = Math.max(0, subtotal - itemDiscount);
  const finalPayable = Math.max(0, rawPayable - couponAmount);
  const itemCount = getItemCount();

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) return;
    applyCoupon(couponCode);
  };

  if (items.length === 0) {
    return (
      /* Empty State matching FILE SAMPLES/figma/High fidelity - empty cart - Desktop.png */
      <div className="min-h-[64vh] bg-[#FCFAF8] flex items-center justify-center px-4 py-16 text-right">
        <div className="text-center space-y-3.5 max-w-sm">
          <img
            src={sp.cartEmptyImage || '/dow-assets/empty-cart.png'}
            alt={sp.cartEmptyTitle}
            className="w-[165px] h-auto object-contain mx-auto"
          />
          <h1 className="text-base sm:text-lg font-extrabold text-[#171517]">
            {sp.cartEmptyTitle}
          </h1>
          <p className="text-xs text-[#7A7477] leading-relaxed">
            {sp.cartEmptySubtitle}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-2.5 rounded-[8px] border border-[#C03479] text-[#C03479] hover:bg-[#FFF0F7] text-xs sm:text-sm font-bold transition-colors"
            >
              {sp.cartEmptyButtonText}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCFAF8] pb-16 pt-6 sm:pt-8 text-right">
      <div className="figma-container space-y-8 sm:space-y-10">
        {/* 3-Circle Progress Stepper */}
        <CheckoutStepper activeStep={1} />

        {/* Two-Column Cart Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Right Column: Section Header + Individual Product Cards */}
          <div className="lg:col-span-8 space-y-4">
            <h1 className="section-title-accent text-base sm:text-lg font-extrabold text-[#171517]">
              <span>{sp.cartPageTitle} ({toFa(itemCount)})</span>
            </h1>

            <div className="space-y-3.5">
              {items.map((item) => {
                const origUnit = item.selectedVolume
                  ? item.selectedVolume.price
                  : item.product.originalPrice;
                const hasDiscount = origUnit > item.unitPrice;
                const pct = hasDiscount
                  ? Math.round(((origUnit - item.unitPrice) / origUnit) * 100)
                  : item.product.discountPercent || 0;
                const effectiveStock = getEffectiveStockCount(
                  item.product,
                  item.selectedShade,
                  item.selectedVolume
                );

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-[18px] border border-[#F0ECEE] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    {/* Thumbnail + Details */}
                    <div className="flex items-start gap-3.5 sm:gap-4 flex-1 min-w-0">
                      <div
                        onClick={() => navigate(`/product/${item.product.slug}`)}
                        className="w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-[12px] bg-[#F6F5F6] overflow-hidden flex items-center justify-center flex-shrink-0 cursor-pointer"
                      >
                        <img
                          src={item.product.thumbnail}
                          alt={item.product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <h3
                          onClick={() => navigate(`/product/${item.product.slug}`)}
                          className="text-xs sm:text-sm font-extrabold text-[#171517] hover:text-[#C03479] cursor-pointer leading-relaxed"
                        >
                          {item.product.title}
                        </h3>

                        <div className="text-[11px] sm:text-xs text-[#6D666A] space-y-1">
                          {item.selectedVolume && (
                            <p>حجم: {item.selectedVolume.size}</p>
                          )}
                          <p>برند: {item.product.brand}</p>
                          {item.selectedShade && (
                            <p className="inline-flex items-center gap-1.5">
                              <span>رنگ:</span>
                              <span
                                className="inline-block w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: item.selectedShade.hex }}
                              />
                              <span>{item.selectedShade.name.split('(')[0].trim()}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Price + Urgency + Pink Trash & Pill Stepper */}
                    <div className="flex flex-col sm:items-end justify-between gap-2.5 flex-shrink-0">
                      <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2">
                        <div className="space-y-0.5 sm:text-left">
                          {(hasDiscount || pct > 0) && (
                            <div className="flex items-center sm:justify-end gap-1.5">
                              {pct > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#0C915B] text-white text-[10px] font-bold">
                                  {toFa(pct)}٪
                                </span>
                              )}
                              {hasDiscount && (
                                <del className="text-[11px] text-[#8E878A]">
                                  {formatToman(origUnit * item.quantity).replace(' تومان', '')}
                                </del>
                              )}
                            </div>
                          )}
                          <strong className="block text-sm font-black text-[#171517]">
                            {formatToman(item.unitPrice * item.quantity)}
                          </strong>
                        </div>

                        {effectiveStock <= 10 && (
                          <p className="text-[10px] sm:text-[11px] font-medium text-[#DC2626]">
                            {toFa(effectiveStock)} عدد در انبار باقی مانده
                          </p>
                        )}
                      </div>

                      {/* Controls Row (Trash square + Pill stepper) */}
                      <div className="flex items-center justify-end gap-2 pt-0.5">
                        <button
                          type="button"
                          disabled={isCartUpdating}
                          onClick={() => removeItem(item.id)}
                          className="w-8 h-8 rounded-[8px] bg-[#FCEEF3] border border-[#F5CBD9] text-[#E04372] hover:bg-[#FADCE6] flex items-center justify-center transition-colors"
                          aria-label="حذف کالا"
                        >
                          <Trash2 className="w-3.5 h-3.5 stroke-[1.8]" />
                        </button>

                        <div className="inline-flex items-center border border-[#E5DDE1] rounded-full h-8 px-2.5 gap-3 bg-white">
                          <button
                            type="button"
                            disabled={isCartUpdating || item.quantity >= effectiveStock}
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="text-[#171517] hover:text-[#C03479] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center"
                            aria-label="افزایش تعداد"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold text-[#C03479] min-w-[14px] text-center">
                            {toFa(item.quantity)}
                          </span>
                          <button
                            type="button"
                            disabled={isCartUpdating}
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="text-[#171517] hover:text-[#C03479] flex items-center justify-center"
                            aria-label="کاهش تعداد"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Left Column: Invoice Header + Summary Card */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <h2 className="section-title-accent text-base sm:text-lg font-extrabold text-[#171517]">
              <span>خلاصه صورتحساب</span>
            </h2>

            <div className="bg-white rounded-[18px] border border-[#F0ECEE] p-5 space-y-4">
              <div className="space-y-3 text-xs sm:text-[13px]">
                <div className="flex items-center justify-between text-[#595452]">
                  <span>قیمت کالاها ({toFa(itemCount)}):</span>
                  <strong className="text-[#171517]">
                    {formatToman(subtotal)}
                  </strong>
                </div>

                {totalSavings > 0 && (
                  <div className="bg-[#E7F8F0] rounded-[8px] px-3 py-2.5 flex items-center justify-between text-[#08794C] font-bold">
                    <span>سود شما:</span>
                    <span>
                      {formatToman(totalSavings)} ({toFa(savingsPct)}٪)
                    </span>
                  </div>
                )}

                <div className="border-t border-dashed border-[#DFD8DC] pt-3 flex items-center justify-between text-sm sm:text-[15px] font-black text-[#171517]">
                  <span>مبلغ قابل پرداخت:</span>
                  <span>{formatToman(finalPayable)}</span>
                </div>
              </div>

              {/* Collapsible Gray Coupon Box */}
              <div className="bg-[#F4F2F3] rounded-[12px] p-3.5 space-y-3">
                <button
                  type="button"
                  onClick={() => setCouponOpen((p) => !p)}
                  className="w-full flex items-center justify-between text-xs font-bold text-[#171517] hover:text-[#C03479]"
                >
                  <span className="inline-flex items-center gap-2">
                    <BadgePercent className="w-4 h-4 text-[#595452] stroke-[1.75]" />
                    <span>کد تخفیف دارید؟</span>
                  </span>
                  {couponOpen ? (
                    <Minus className="w-4 h-4 text-[#595452]" />
                  ) : (
                    <Plus className="w-4 h-4 text-[#595452]" />
                  )}
                </button>

                {couponOpen && (
                  <div className="flex gap-2 animate-fadeIn">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="کد را اینجا وارد کنید"
                      className="flex-1 h-9 rounded-[8px] bg-white border border-transparent focus:border-[#C03479] px-3 text-xs text-[#171517] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="h-9 px-3.5 rounded-[8px] bg-white border border-[#C03479] text-[#C03479] hover:bg-[#FFF0F7] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      بررسی کد
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={isCartUpdating}
                onClick={() => navigate('/checkout')}
                className="w-full h-11 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                {sp.cartCheckoutCta || 'ادامه تکمیل سفارش'}
              </button>
            </div>
          </div>
        </div>

        {/* Unified 4-Icon Guarantee Strip */}
        <TrustBadgesStrip />
      </div>
    </div>
  );
};
