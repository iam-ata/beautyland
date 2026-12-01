import React, { useEffect } from 'react';
import { X, Trash2, Plus, Minus } from 'lucide-react';
import { useCartStore } from '@/stores/useCartStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { formatToman, toFa } from '@/utils/formatters';
import { getEffectiveStockCount } from '@/utils/storefrontHelpers';

export const CartDrawer: React.FC = () => {
  const {
    items,
    isCartUpdating,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeItem,
    getSubtotal,
    getDiscountTotal,
    getCouponDiscount,
    getItemCount,
  } = useCartStore();
  const { cms } = useStorefrontStore();
  const sp = cms.shopPages;

  const { navigate } = useRouter();
  const { shouldRender, isExiting } = useAnimatedPresence(isCartOpen, 300);

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, closeCart]);

  // Body scroll lock while cart drawer is visible or animating out
  useBodyScrollLock(shouldRender);

  if (!shouldRender) return null;

  const subtotal = getSubtotal();
  const discountTotal = getDiscountTotal() + getCouponDiscount();
  const itemsPayable = Math.max(0, subtotal - discountTotal);
  const itemCount = getItemCount();
  const discountPct =
    subtotal > 0 ? Math.round((discountTotal / subtotal) * 100) : 0;

  const handleCheckoutClick = () => {
    closeCart();
    navigate('/checkout');
  };

  const handleViewCartPage = () => {
    closeCart();
    navigate('/cart');
  };

  return (
    <div className={`fixed inset-0 z-50 ${isExiting ? 'pointer-events-none' : ''}`}>
      {/* Dark Blur Backdrop */}
      <div
        className={`fixed inset-0 figma-backdrop ${
          isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
        }`}
        onClick={closeCart}
      />

      {/* Side Cart Panel on Visual LEFT (RTL end — Matching Side cart - Desktop/Tablet/Mobile.png) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="سبد خرید"
        data-cart-drawer
        className={`fixed inset-y-0 left-0 w-[calc(100%-20px)] max-w-[450px] bg-white shadow-2xl flex flex-col justify-between overflow-hidden ${
          isExiting ? 'figma-slide-left-out' : 'figma-slide-left-in'
        }`}
      >
        {/* Header (Clean borderless header matching Figma Side cart) */}
        <div className="px-6 pt-6 pb-3 flex items-center justify-between bg-white">
          <div className="flex items-center gap-1.5">
            <h3 className="font-extrabold text-sm sm:text-base text-[#171517]">
              {sp.cartPageTitle}
            </h3>
            {itemCount > 0 && (
              <span className="text-xs font-bold text-[#08794C]">
                ({toFa(itemCount)} مورد)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={closeCart}
            className="flex items-center h-[50px] w-[106px] justify-center gap-2 rounded-lg bg-[#f2f2f2] text-sm font-semibold text-[#171517] transition-colors duration-300 hover:bg-[#EAE5E8]"
            title="بستن سبد"
          >
            <span>بستن</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Cart Items List or Empty State */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-2 divide-y divide-[#F2ECEF]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3.5">
              <img
                src={sp.cartEmptyImage || '/dow-assets/empty-cart.png'}
                alt={sp.cartEmptyTitle}
                className="w-[150px] h-auto object-contain mb-1"
              />
              <h4 className="font-extrabold text-sm sm:text-base text-[#171517]">
                {sp.cartEmptyTitle}
              </h4>
              <p className="text-xs text-[#7A7477] max-w-[230px] leading-relaxed">
                {sp.cartEmptySubtitle}
              </p>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate('/shop');
                }}
                className="mt-1 py-2.5 px-6 rounded-[8px] border border-[#C03479] text-[#C03479] hover:bg-[#FFF0F7] text-xs font-bold transition-colors"
              >
                {sp.cartEmptyButtonText}
              </button>
            </div>
          ) : (
            items.map((item) => {
              const origUnit = item.selectedVolume
                ? item.selectedVolume.price
                : item.product.originalPrice;
              const hasItemDiscount = origUnit > item.unitPrice;
              const pct = hasItemDiscount
                ? Math.round(((origUnit - item.unitPrice) / origUnit) * 100)
                : item.product.discountPercent || 0;
              const effectiveStock = getEffectiveStockCount(
                item.product,
                item.selectedShade,
                item.selectedVolume
              );

              return (
                <div key={item.id} className="py-4 space-y-3 text-right">
                  {/* Top Row: Thumbnail (Right) + Title (Left) */}
                  <div className="flex gap-3 items-start">
                    <div
                      onClick={() => {
                        closeCart();
                        navigate(`/product/${item.product.slug}`);
                      }}
                      className="w-16 h-16 rounded-[10px] bg-[#F6F5F6] overflow-hidden flex items-center justify-center flex-shrink-0 cursor-pointer"
                    >
                      <img
                        src={item.product.thumbnail}
                        alt={item.product.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5 pt-0.5">
                      <h4
                        onClick={() => {
                          closeCart();
                          navigate(`/product/${item.product.slug}`);
                        }}
                        className="text-xs sm:text-[13px] font-bold text-[#171517] hover:text-[#C03479] leading-[1.7] line-clamp-2 cursor-pointer transition-colors"
                      >
                        {item.product.title}
                      </h4>

                      {(item.selectedShade || item.selectedVolume) && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.selectedShade && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FAF7F8] border border-[#EAE2E6] text-[10px] font-medium text-[#595452]">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: item.selectedShade.hex }}
                              />
                              {item.selectedShade.name.split('(')[0].trim()}
                            </span>
                          )}
                          {item.selectedVolume && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FFF0F7] text-[#A02362] text-[10px] font-bold">
                              {item.selectedVolume.size}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Row: Price Stack (Right) + Trash Square & Pill Stepper (Left) */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {/* Price Stack */}
                    <div className="space-y-0.5">
                      {(hasItemDiscount || pct > 0) && (
                        <div className="flex items-center gap-1.5">
                          {pct > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#0C915B] text-white text-[10px] font-bold">
                              {toFa(pct)}٪
                            </span>
                          )}
                          {hasItemDiscount && (
                            <del className="text-[11px] text-[#8E878A] leading-tight">
                              {formatToman(origUnit * item.quantity).replace(' تومان', '')}
                            </del>
                          )}
                        </div>
                      )}
                      <strong className="block text-xs sm:text-[13px] font-black text-[#171517]">
                        {formatToman(item.unitPrice * item.quantity)}
                      </strong>
                    </div>

                    {/* Controls: Separate Pink Trash Square + Rounded Pill Stepper */}
                    <div className="flex items-center gap-2 flex-shrink-0">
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
            })
          )}
        </div>

        {/* Summary Card + Action Buttons (Matches Side cart - Desktop/Tablet/Mobile.png) */}
        {items.length > 0 && (
          <div className="space-y-6 bg-white p-6">
            <div className="bg-[#f2f2f2] rounded-lg p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between text-[#595452]">
                <span>قیمت کالاها ({toFa(itemCount)}):</span>
                <span className="font-bold text-[#171517]">
                  {formatToman(subtotal)}
                </span>
              </div>

              {discountTotal > 0 && (
                <div className="bg-[#E7F8F0] rounded-[8px] px-3 py-2 flex items-center justify-between text-[#08794C] font-bold">
                  <span>سود شما:</span>
                  <span>
                    {formatToman(discountTotal)} ({toFa(discountPct)}٪)
                  </span>
                </div>
              )}

              <div className="border-t border-dashed border-[#DDD6DA] pt-2.5 flex items-center justify-between text-xs sm:text-sm font-black text-[#171517]">
                <span>مبلغ قابل پرداخت:</span>
                <span>{formatToman(itemsPayable)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleViewCartPage}
                className="h-12 px-3 rounded-[10px] border border-[#C03479] text-[#C03479] hover:bg-[#FFF0F7] text-xs font-bold transition-colors"
              >
                مشاهده سبد خرید
              </button>
              <button
                type="button"
                disabled={isCartUpdating}
                onClick={handleCheckoutClick}
                className="h-12 px-3 rounded-[10px] bg-[#0B8754] hover:bg-[#08794C] text-white text-xs font-bold transition-colors"
              >
                تکمیل سفارش
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
