import React, { useEffect, useState } from 'react';
import {
  Truck,
  CreditCard,
  Check,
  BadgePercent,
  Plus,
  Minus,
} from 'lucide-react';
import { useCartStore } from '@/stores/useCartStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { CheckoutStepper } from '@/components/common/CheckoutStepper';
import { CustomerInfo, ShippingMethod } from '@/types';
import { formatToman, toFa } from '@/utils/formatters';
import { normalizeMobileNumber } from '@/utils/storefrontHelpers';
import {
  normalizeMobile,
  normalizePostalCode,
  validateCheckoutFields,
} from '@/utils/validation';
import { ApiError, isApiEnabled } from '@/services/apiClient';
import { isCouponActiveAt } from '@/services/scheduler';

export const CheckoutPage: React.FC = () => {
  const { user, logout } = useAuthStore();
  const {
    cms,
    products,
    coupons,
    managedUsers,
    createOrderFromCheckout,
    submitOrderViaApi,
    verifySandboxPayment,
    savedAddresses,
  } = useStorefrontStore();
  const { showToast } = useToastStore();
  const userAddresses = (savedAddresses || []).filter(
    (a) =>
      user?.mobile &&
      normalizeMobileNumber(a.ownerMobile) === normalizeMobileNumber(user.mobile)
  );
  const {
    items,
    isCartUpdating,
    couponCode: storeCouponCode,
    appliedCouponPct,
    applyCoupon,
    reconcileWithStorefront,
    getSubtotal,
    getDiscountTotal,
    getCouponDiscount,
    getItemCount,
    clearCart,
  } = useCartStore();
  const { navigate } = useRouter();

  useEffect(() => {
    reconcileWithStorefront();
  }, [products, coupons, reconcileWithStorefront]);

  const isSuspended = Boolean(
    user?.mobile &&
      (managedUsers || []).some(
        (u) =>
          normalizeMobileNumber(u.mobile) === normalizeMobileNumber(user.mobile) &&
          u.status === 'suspended'
      )
  );

  useEffect(() => {
    if (isSuspended) {
      logout();
      showToast('حساب کاربری شما مسدود شده است و دسترسی ثبت سفارش ندارید.', 'error');
      navigate('/login');
    }
  }, [isSuspended, logout, navigate, showToast]);

  const defaultSaved = userAddresses.find((a) => a.isDefault) || userAddresses[0];

  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    fullName: user?.name || defaultSaved?.fullName || '',
    mobile: user?.mobile || defaultSaved?.mobile || '',
    email: user?.email || '',
    province: defaultSaved?.province || '',
    city: user?.city || defaultSaved?.city || '',
    address: user?.address || defaultSaved?.address || '',
    postalCode: defaultSaved?.postalCode || '',
    notes: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user && !defaultSaved) return;
    setCustomerInfo((prev) => ({
      ...prev,
      fullName: prev.fullName || user?.name || defaultSaved?.fullName || '',
      mobile: prev.mobile || user?.mobile || defaultSaved?.mobile || '',
      email: prev.email || user?.email || '',
      province: prev.province || defaultSaved?.province || '',
      city: prev.city || user?.city || defaultSaved?.city || '',
      address: prev.address || user?.address || defaultSaved?.address || '',
      postalCode: prev.postalCode || defaultSaved?.postalCode || '',
    }));
  }, [user, defaultSaved]);

  const enabledCarriers = (cms.shippingCarriers || []).filter((c) => {
    if (!c.enabled) return false;
    if (c.allowedCities.length > 0 && customerInfo.city.trim()) {
      const cityLower = customerInfo.city.trim();
      return c.allowedCities.some((allowed) => cityLower.includes(allowed));
    }
    return true;
  });
  const activeCarriers =
    enabledCarriers.length > 0
      ? enabledCarriers
      : (cms.shippingCarriers || []).filter((c) => c.enabled);

  const [isDifferentRecipient, setIsDifferentRecipient] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>(
    activeCarriers[0]?.id || 'pishtaz'
  );

  const subtotal = getSubtotal();
  const discountTotal = getDiscountTotal();
  const itemCount = getItemCount();
  const rawItemsPayable = Math.max(0, subtotal - discountTotal);
  const couponAmount = getCouponDiscount();
  const totalSavings = discountTotal + couponAmount;
  const savingsPct = subtotal > 0 ? Math.round((totalSavings / subtotal) * 100) : 0;

  const selectedCarrier =
    activeCarriers.find((c) => c.id === shippingMethod) || activeCarriers[0];

  const baseShipping = selectedCarrier
    ? selectedCarrier.eligibleForFreeShipping &&
      rawItemsPayable >= cms.rules.freeShippingThreshold
      ? 0
      : selectedCarrier.cost
    : rawItemsPayable >= cms.rules.freeShippingThreshold
    ? 0
    : cms.rules.pishtazCost;

  const finalTotal = Math.max(0, rawItemsPayable - couponAmount + baseShipping);

  const enabledGateways = (cms.paymentGateways || []).filter((gw) => {
    if (!gw.enabled) return false;
    if (gw.code === 'snapppay' && !cms.rules.enableSnappPay) return false;
    if (gw.minOrderAmount > 0 && finalTotal < gw.minOrderAmount) return false;
    if (gw.maxOrderAmount > 0 && finalTotal > gw.maxOrderAmount) return false;
    return true;
  });

  const defaultGwCode =
    enabledGateways.find((g) => g.isDefault)?.code || enabledGateways[0]?.code || 'sep';
  const [gateway, setGateway] = useState<string>(defaultGwCode);
  const [couponOpen, setCouponOpen] = useState(Boolean(appliedCouponPct > 0));
  const [couponCode, setCouponCode] = useState(storeCouponCode || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resolvedGatewayCode = enabledGateways.some((g) => g.code === gateway)
    ? gateway
    : defaultGwCode;
  const resolvedGatewayObj = enabledGateways.find((g) => g.code === resolvedGatewayCode);

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] bg-[#FCFAF8] flex flex-col items-center justify-center px-4 py-16 space-y-4">
        <p className="text-base font-extrabold text-[#171517]">
          سبد خرید شما در حال حاضر خالی است.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-2.5 rounded-[8px] bg-[#C03479] text-white text-xs font-bold"
        >
          بازگشت به فروشگاه
        </button>
      </div>
    );
  }

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) return;
    applyCoupon(couponCode);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCartUpdating) return;
    const validationErrors = validateCheckoutFields({
      fullName: customerInfo.fullName,
      mobile: customerInfo.mobile,
      email: customerInfo.email,
      province: customerInfo.province,
      city: customerInfo.city,
      address: customerInfo.address,
      postalCode: customerInfo.postalCode,
      shipToDifferent: isDifferentRecipient,
      receiverName: recipientName,
      receiverMobile: recipientPhone,
      receiverCity: customerInfo.city || 'تهران',
      receiverAddress: customerInfo.address,
      receiverPostalCode: customerInfo.postalCode,
    });
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      const firstError = Object.values(validationErrors)[0];
      showToast(firstError, 'warning', 5000);
      return;
    }
    setFormErrors({});

    const resolvedInfo: CustomerInfo = {
      ...customerInfo,
      fullName:
        isDifferentRecipient && recipientName.trim()
          ? recipientName.trim()
          : customerInfo.fullName.trim(),
      mobile: normalizeMobile(
        isDifferentRecipient && recipientPhone.trim()
          ? recipientPhone.trim()
          : customerInfo.mobile
      ),
      postalCode: normalizePostalCode(customerInfo.postalCode),
      province: customerInfo.province.trim(),
      city: customerInfo.city.trim(),
      address: customerInfo.address.trim(),
    };

    const preCheck = useCartStore.getState().reconcileWithStorefront();
    if (
      preCheck.removedTitles.length > 0 ||
      preCheck.couponInvalidated ||
      useCartStore.getState().items.length === 0
    ) {
      return;
    }

    setIsSubmitting(true);
    if (isApiEnabled()) {
      try {
        const liveCart = useCartStore.getState();
        const checkoutRes = await submitOrderViaApi({
          items: liveCart.items,
          customerInfo: resolvedInfo,
          shippingMethod: selectedCarrier?.id || shippingMethod,
          gatewayCode: resolvedGatewayCode,
          couponCode: liveCart.couponCode || undefined,
        });

        let finalOrder = checkoutRes.order;
        if (checkoutRes.payment.requiresRedirect) {
          if (checkoutRes.payment.isSandbox && checkoutRes.payment.authority) {
            finalOrder = await verifySandboxPayment(
              checkoutRes.payment.gatewayCode,
              checkoutRes.payment.authority
            );
          } else if (checkoutRes.payment.redirectUrl) {
            clearCart();
            window.location.assign(checkoutRes.payment.redirectUrl);
            return;
          }
        }

        const summaryQuery = new URLSearchParams({
          amount: String(finalOrder.total),
          shipping: finalOrder.shippingMethod || shippingMethod,
        }).toString();
        clearCart();
        setIsSubmitting(false);
        navigate(`/order-success/${finalOrder.orderNumber}?${summaryQuery}`);
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.detail
            : 'خطا در ثبت سفارش در سرور. لطفاً فیلدها و موجودی سبد را بررسی کنید.';
        showToast(msg, 'error', 6000);
        setIsSubmitting(false);
      }
      return;
    }

    setTimeout(() => {
      const storeSnap = useStorefrontStore.getState();
      const postCheck = useCartStore.getState().reconcileWithStorefront();
      const liveCart = useCartStore.getState();
      if (
        postCheck.removedTitles.length > 0 ||
        postCheck.couponInvalidated ||
        liveCart.items.length === 0
      ) {
        setIsSubmitting(false);
        return;
      }

      if (liveCart.couponCode) {
        const matchedCoupon = storeSnap.coupons.find(
          (c) => c.code.toUpperCase() === liveCart.couponCode.toUpperCase()
        );
        if (
          !matchedCoupon ||
          !isCouponActiveAt(matchedCoupon) ||
          matchedCoupon.usedCount >= matchedCoupon.maxUses
        ) {
          useCartStore.getState().clearCoupon();
          showToast('کد تخفیف اعمال‌شده منقضی شده یا معتبر نیست و از سفارش حذف شد.', 'warning');
          setIsSubmitting(false);
          return;
        }
      }

      const created = createOrderFromCheckout({
        items: liveCart.items,
        subtotal,
        discount: totalSavings,
        couponCode: liveCart.couponCode || undefined,
        shippingCost: baseShipping,
        total: finalTotal,
        customerInfo: resolvedInfo,
        shippingMethod: selectedCarrier?.id || shippingMethod,
        paymentMethod:
          resolvedGatewayCode === 'snapppay'
            ? 'snapppay'
            : resolvedGatewayCode === 'card_to_card'
            ? 'card_to_card'
            : resolvedGatewayCode === 'cod'
            ? 'cod'
            : 'online',
        gateway: resolvedGatewayCode,
      });
      const summaryQuery = new URLSearchParams({
        amount: String(finalTotal),
        shipping: shippingMethod,
      }).toString();
      clearCart();
      setIsSubmitting(false);
      navigate(`/order-success/${created.orderNumber}?${summaryQuery}`);
    }, 450);
  };

  const renderCarrierLogo = (id: string) => {
    if (id === 'pishtaz') {
      return (
        <img
          src="/dow-assets/carrier-pishtaz.png"
          alt="پست پیشتاز"
          className="w-8 h-8 object-contain flex-shrink-0"
        />
      );
    }
    if (id === 'tipax') {
      return (
        <img
          src="/dow-assets/carrier-tipax.png"
          alt="تیپاکس"
          className="w-10 h-7 object-contain flex-shrink-0"
        />
      );
    }
    return (
      <span className="w-9 h-9 rounded-lg bg-[#FFF0F7] text-[#C03479] flex items-center justify-center flex-shrink-0">
        <Truck className="w-4 h-4" />
      </span>
    );
  };

  const renderGatewayLogo = (code: string) => {
    if (code === 'sep') {
      return (
        <img
          src="/dow-assets/gateway-sep.png"
          alt="درگاه سپ"
          className="w-11 h-8 object-contain flex-shrink-0"
        />
      );
    }
    if (code === 'behpardakht') {
      return (
        <img
          src="/dow-assets/gateway-behpardakht.png"
          alt="به پرداخت ملت"
          className="w-11 h-8 object-contain flex-shrink-0"
        />
      );
    }
    if (code === 'snapppay') {
      return (
        <div
          dir="ltr"
          className="w-9 h-9 rounded-[8px] bg-[#1890FF] text-white font-black text-[10px] flex items-center justify-center flex-shrink-0 font-sans"
        >
          Pay!
        </div>
      );
    }
    return (
      <span className="w-9 h-9 rounded-lg bg-[#E7F8F0] text-[#08794C] flex items-center justify-center flex-shrink-0">
        <CreditCard className="w-4 h-4" />
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#FCFAF8] pb-16 pt-6 sm:pt-8 text-right">
      <div className="figma-container space-y-8 sm:space-y-10">
        {/* 3-Circle Progress Stepper (Step 2 Active) */}
        <CheckoutStepper
          activeStep={2}
          onStepClick={(s) => s === 1 && navigate('/cart')}
        />

        <form
          onSubmit={handleSubmitOrder}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Right Column: Receiver Address Form + Shipping Methods */}
          <div className="lg:col-span-8 space-y-8">
            {/* Address Section */}
            <div className="space-y-4">
              <h1 className="section-title-accent text-base sm:text-lg font-extrabold text-[#171517]">
                <span>آدرس تحویل محصول</span>
              </h1>
              {Object.keys(formErrors).length > 0 && (
                <div className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C] space-y-1 font-bold">
                  {Object.values(formErrors).map((err, idx) => (
                    <p key={idx}>• {err}</p>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-[18px] border border-[#F0ECEE] p-5 sm:p-7 space-y-4">
                {userAddresses.length > 0 && (
                  <div className="p-3.5 rounded-[12px] bg-[#FCFAF8] border border-[#EAE2E6] space-y-2 text-xs">
                    <span className="font-extrabold text-[#171517] block">
                      انتخاب سریع از آدرس‌های ذخیره‌شده:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {userAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() =>
                            setCustomerInfo((prev) => ({
                              ...prev,
                              fullName: addr.fullName,
                              mobile: addr.mobile,
                              province: addr.province,
                              city: addr.city,
                              address: addr.address,
                              postalCode: addr.postalCode,
                            }))
                          }
                          className="px-3 py-1.5 rounded-[8px] border border-[#E5DDE1] bg-white hover:border-[#9E1E5D] text-right transition-colors"
                        >
                          <strong className="text-[#9E1E5D] block">{addr.label}</strong>
                          <span className="text-[11px] text-[#595452]">
                            {addr.city} — {addr.address.slice(0, 38)}...
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">
                      نام و نام خانوادگی
                    </label>
                    <input
                      type="text"
                      required
                      value={customerInfo.fullName}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, fullName: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white outline-none px-3.5 text-[#171517] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">شماره تماس</label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={customerInfo.mobile}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, mobile: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white outline-none px-3.5 text-left font-mono text-[#171517] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">استان</label>
                    <input
                      type="text"
                      required
                      value={customerInfo.province}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, province: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white outline-none px-3.5 text-[#171517] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">شهر</label>
                    <input
                      type="text"
                      required
                      value={customerInfo.city}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, city: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white outline-none px-3.5 text-[#171517] transition-colors"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <label className="block font-bold text-[#171517]">
                      آدرس خود را کامل کنید
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={customerInfo.address}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, address: e.target.value })
                      }
                      className="w-full rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white outline-none p-3.5 text-[#171517] resize-none transition-colors"
                    />
                    <p className="text-[11px] text-[#7A7477] text-left">
                      ارسال سفارش به این آدرس خواهد بود؛ آدرس را با دقت وارد کنید.
                    </p>
                  </div>

                  <div className="space-y-2 sm:col-span-1">
                    <label className="block font-bold text-[#171517]">کد پستی</label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={customerInfo.postalCode}
                      onChange={(e) =>
                        setCustomerInfo({ ...customerInfo, postalCode: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white outline-none px-3.5 text-left font-mono text-[#171517] transition-colors"
                    />
                  </div>
                </div>

                {/* Alternate Recipient Switch (Aligned Left per checkout_d_0 & checkout_m_0) */}
                <div className="pt-1 space-y-3">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsDifferentRecipient((p) => !p)}
                      className="inline-flex items-center gap-2 text-xs font-bold text-[#171517]"
                    >
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                          isDifferentRecipient
                            ? 'bg-[#08794C] border-[#08794C] text-white'
                            : 'border-[#C8C0C4] bg-white'
                        }`}
                      >
                        {isDifferentRecipient && (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        )}
                      </span>
                      <span>گیرنده شخص دیگری است.</span>
                    </button>
                  </div>

                  {isDifferentRecipient && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1 animate-fadeIn">
                      <div className="space-y-2">
                        <label className="block font-bold text-[#171517]">
                          نام گیرنده
                        </label>
                        <input
                          type="text"
                          required
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white px-3.5 text-[#171517] outline-none transition-colors"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block font-bold text-[#171517]">
                          شماره تماس گیرنده
                        </label>
                        <input
                          type="tel"
                          required
                          dir="ltr"
                          value={recipientPhone}
                          onChange={(e) => setRecipientPhone(e.target.value)}
                          className="w-full h-11 rounded-[10px] bg-[#F4F2F3] border border-transparent focus:border-[#C03479] focus:bg-white px-3.5 text-left font-mono text-[#171517] outline-none transition-colors"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Shipping Method Section */}
            <div className="space-y-4">
              <h2 className="section-title-accent text-base sm:text-lg font-extrabold text-[#171517]">
                <span>انتخاب شیوه ارسال</span>
              </h2>

              <div className="bg-white rounded-[18px] border border-[#F0ECEE] p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {activeCarriers.map((opt) => {
                    const computedCost =
                      opt.eligibleForFreeShipping &&
                      rawItemsPayable >= cms.rules.freeShippingThreshold
                        ? 0
                        : opt.cost;
                    const isActive = (selectedCarrier?.id || shippingMethod) === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setShippingMethod(opt.id)}
                        className={`p-3.5 rounded-[12px] border flex items-center justify-between gap-3 text-right transition-all ${
                          isActive
                            ? 'bg-white border-[#189865] shadow-[0_0_0_1px_rgba(24,152,101,0.12)]'
                            : 'bg-white border-[#E5DDE1] hover:border-[#C03479]/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {renderCarrierLogo(opt.id)}
                          <div className="space-y-0.5 min-w-0">
                            <span className="block text-xs font-extrabold text-[#171517]">
                              {opt.name}
                            </span>
                            <span className="block text-[11px] font-bold text-[#46413F]">
                              {computedCost === 0 ? 'رایگان' : formatToman(computedCost)}
                            </span>
                          </div>
                        </div>

                        {/* Radio Check Circle on LEFT */}
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                            isActive
                              ? 'bg-[#08794C] border-[#08794C] text-white'
                              : 'border-[#C8C0C4] bg-white'
                          }`}
                        >
                          {isActive && <Check className="w-3 h-3 stroke-[2.8]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Left Column: Payment Methods + Billing Summary */}
          <div className="lg:col-span-4 space-y-8 lg:sticky lg:top-24">
            {/* Payment Method Section */}
            <div className="space-y-4">
              <h2 className="section-title-accent text-base sm:text-lg font-extrabold text-[#171517]">
                <span>انتخاب شیوه پرداخت</span>
              </h2>

              <div className="bg-white rounded-[18px] border border-[#F0ECEE] p-5 space-y-3">
                {enabledGateways.map((gw) => {
                  const isActive = resolvedGatewayCode === gw.code;
                  const subDesc =
                    gw.code === 'snapppay'
                      ? `۴ قسط، هر قسط ${formatToman(Math.round(finalTotal / 4))}`
                      : gw.description;
                  return (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setGateway(gw.code)}
                      className={`w-full p-3.5 rounded-[12px] border flex items-center justify-between gap-3 text-right transition-all ${
                        isActive
                          ? 'bg-white border-[#189865] shadow-[0_0_0_1px_rgba(24,152,101,0.12)]'
                          : 'bg-white border-[#E5DDE1] hover:border-[#C03479]/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {renderGatewayLogo(gw.code)}
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="block text-xs font-extrabold text-[#171517]">
                              {gw.title}
                            </span>
                            {gw.mode === 'sandbox' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold">
                                تست
                              </span>
                            )}
                          </div>
                          <span className="block text-[10px] sm:text-[11px] text-[#595452]">
                            {subDesc}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                          isActive
                            ? 'bg-[#08794C] border-[#08794C] text-white'
                            : 'border-[#C8C0C4] bg-white'
                        }`}
                      >
                        {isActive && <Check className="w-3 h-3 stroke-[2.8]" />}
                      </span>
                    </button>
                  );
                })}

                {resolvedGatewayObj?.code === 'card_to_card' &&
                  resolvedGatewayObj.cardNumber && (
                    <div className="p-3.5 rounded-[10px] bg-[#FCFAF8] border border-[#EAE2E6] space-y-1.5 text-[11px] text-[#171517]">
                      <p className="font-extrabold text-[#9E1E5D]">
                        مشخصات حساب جهت انتقال کارت‌به‌کارت:
                      </p>
                      <p dir="ltr" className="font-mono font-bold text-left">
                        {resolvedGatewayObj.cardNumber}
                      </p>
                      {resolvedGatewayObj.iban && (
                        <p dir="ltr" className="font-mono text-[10px] text-[#595452] text-left">
                          {resolvedGatewayObj.iban}
                        </p>
                      )}
                      {resolvedGatewayObj.accountHolder && (
                        <p className="text-[#595452]">
                          به نام:{' '}
                          <strong className="text-[#171517]">
                            {resolvedGatewayObj.accountHolder}
                          </strong>
                        </p>
                      )}
                    </div>
                  )}
              </div>
            </div>

            {/* Billing Summary Section */}
            <div className="space-y-4">
              <h2 className="section-title-accent text-base sm:text-lg font-extrabold text-[#171517]">
                <span>خلاصه صورتحساب</span>
              </h2>

              <div className="bg-white rounded-[18px] border border-[#F0ECEE] p-5 space-y-4">
                <div className="space-y-3 text-xs sm:text-[13px]">
                  <div className="flex items-center justify-between text-[#595452]">
                    <span>قیمت کالاها ({toFa(itemCount)}):</span>
                    <strong className="text-[#171517]">{formatToman(subtotal)}</strong>
                  </div>

                  {totalSavings > 0 && (
                    <div className="bg-[#E7F8F0] rounded-[8px] px-3 py-2.5 flex items-center justify-between text-[#08794C] font-bold">
                      <span>سود شما:</span>
                      <span>
                        {formatToman(totalSavings)} ({toFa(savingsPct)}٪)
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[#595452]">
                    <span>هزینه ارسال:</span>
                    <span className="font-bold text-[#171517]">
                      {baseShipping === 0 ? 'رایگان' : formatToman(baseShipping)}
                    </span>
                  </div>

                  <div className="border-t border-dashed border-[#DFD8DC] pt-3 flex items-center justify-between text-sm sm:text-[15px] font-black text-[#171517]">
                    <span>مبلغ قابل پرداخت:</span>
                    <span>{formatToman(finalTotal)}</span>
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
                  type="submit"
                  disabled={isSubmitting || isCartUpdating}
                  className="w-full h-11 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'در حال اتصال به درگاه...'
                    : cms.shopPages.checkoutSubmitLabel || 'پرداخت'}
                </button>

                <p className="text-[11px] text-[#7A7477] text-center leading-relaxed">
                  {cms.shopPages.checkoutTermsNotice ||
                    'پرداخت و تکمیل سفارش، به منزله پذیرفتن قوانین و مقررات فروشگاه بیوتی لند میباشد.'}
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
