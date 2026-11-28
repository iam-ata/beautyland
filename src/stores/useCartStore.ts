import { create } from 'zustand';
import { CartItem, Product, Shade, VolumeOption } from '@/types';
import { ApiError, apiRequest, isApiEnabled } from '@/services/apiClient';
import { mapApiCartSummaryToCartItems } from '@/services/apiMappers';
import { useStorefrontStore } from './useStorefrontStore';
import { useToastStore } from './useToastStore';
import { formatToman, toFa } from '@/utils/formatters';
import { isCouponActiveAt, isEntityPublished } from '@/services/scheduler';
import { capCartQuantity, getEffectiveStockCount } from '@/utils/storefrontHelpers';

interface CartState {
  items: CartItem[];
  isCartOpen: boolean;
  couponCode: string;
  appliedCouponPct: number;
  appliedCouponFixed: number;
  serverCouponDiscount: number | null;
  hydrateCart: () => Promise<void>;
  applyCoupon: (code: string) => boolean;
  applyCouponFromApi: (code: string) => Promise<boolean>;
  clearCoupon: () => void;
  reconcileWithStorefront: () => { removedTitles: string[]; couponInvalidated: boolean };
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (
    product: Product,
    quantity?: number,
    selectedShade?: Shade,
    selectedVolume?: VolumeOption,
    openDrawer?: boolean
  ) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;

  getSubtotal: () => number;
  getDiscountTotal: () => number;
  getCouponDiscount: () => number;
  getShippingCost: () => number;
  getTotal: () => number;
  getMonthlyInstallment: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  isCartOpen: false,
  couponCode: '',
  appliedCouponPct: 0,
  appliedCouponFixed: 0,
  serverCouponDiscount: null,

  hydrateCart: async () => {
    if (!isApiEnabled()) return;
    try {
      const summary = await apiRequest<Record<string, unknown>>('/cart');
      const catalog = useStorefrontStore.getState().products;
      const mapped = mapApiCartSummaryToCartItems(summary, catalog);
      set({
        items: mapped.items,
        couponCode: mapped.couponCode || '',
        serverCouponDiscount: mapped.couponCode ? mapped.couponDiscount : null,
      });
    } catch {
      // Preserve in-memory items when API cannot be reached
    }
  },

  applyCouponFromApi: async (code) => {
    const cleaned = code.trim().toUpperCase();
    if (!isApiEnabled()) {
      return get().applyCoupon(cleaned);
    }
    try {
      const summary = await apiRequest<Record<string, unknown>>('/cart/coupon', {
        method: 'POST',
        body: { code: cleaned || null },
      });
      const catalog = useStorefrontStore.getState().products;
      const mapped = mapApiCartSummaryToCartItems(summary, catalog);
      set({
        items: mapped.items,
        couponCode: mapped.couponCode || '',
        appliedCouponPct: 0,
        appliedCouponFixed: 0,
        serverCouponDiscount: mapped.couponDiscount,
      });
      if (mapped.couponCode) {
        useToastStore
          .getState()
          .showToast(`کد تخفیف ${mapped.couponCode} روی سبد خرید اعمال شد.`, 'success');
      }
      return Boolean(mapped.couponCode);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.detail : 'کد تخفیف وارد شده معتبر نیست یا قابل استفاده نیست.';
      useToastStore.getState().showToast(msg, 'warning');
      return false;
    }
  },

  applyCoupon: (code) => {
    const cleaned = code.trim().toUpperCase();
    if (isApiEnabled()) {
      void get().applyCouponFromApi(cleaned);
      return true;
    }

    const coupons = useStorefrontStore.getState().coupons;
    const match = coupons.find((c) => c.code.toUpperCase() === cleaned && c.active);

    if (!match) {
      useToastStore.getState().showToast('کد تخفیف وارد شده معتبر نیست یا غیرفعال شده است.', 'warning');
      return false;
    }

    if (!isCouponActiveAt(match)) {
      useToastStore.getState().showToast('مهلت استفاده از این کد تخفیف به پایان رسیده است.', 'warning');
      return false;
    }

    if (match.usedCount >= match.maxUses) {
      useToastStore.getState().showToast('سقف تعداد استفاده از این کد تخفیف تکمیل شده است.', 'warning');
      return false;
    }

    const rawPayable = get().items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
    if (match.minOrderAmount > 0 && rawPayable < match.minOrderAmount) {
      useToastStore.getState().showToast(
        `حداقل مبلغ سبد برای این کد ${formatToman(match.minOrderAmount)} است.`,
        'warning'
      );
      return false;
    }

    if (match.type === 'percent') {
      set({
        couponCode: cleaned,
        appliedCouponPct: match.value,
        appliedCouponFixed: 0,
        serverCouponDiscount: null,
      });
      useToastStore
        .getState()
        .showToast(`کد تخفیف ${toFa(match.value)}٪ با موفقیت اعمال شد.`, 'success');
    } else {
      set({
        couponCode: cleaned,
        appliedCouponPct: 0,
        appliedCouponFixed: match.value,
        serverCouponDiscount: null,
      });
      useToastStore
        .getState()
        .showToast(`کد تخفیف ${toFa(match.value)} تومانی با موفقیت اعمال شد.`, 'success');
    }
    return true;
  },

  clearCoupon: () => {
    set({
      couponCode: '',
      appliedCouponPct: 0,
      appliedCouponFixed: 0,
      serverCouponDiscount: null,
    });
    if (isApiEnabled()) {
      apiRequest('/cart/coupon', { method: 'POST', body: { code: null } }).catch(() => {});
    }
  },

  reconcileWithStorefront: () => {
    const store = useStorefrontStore.getState();
    const state = get();
    const removedTitles: string[] = [];
    const liveItems = state.items.filter((ci) => {
      const liveProd = store.products.find((p) => p.id === ci.product.id);
      const valid = Boolean(liveProd && isEntityPublished(liveProd));
      if (!valid) removedTitles.push(ci.product.title);
      return valid;
    });

    let couponInvalidated = false;
    if (state.couponCode && !isApiEnabled()) {
      const matched = store.coupons.find(
        (c) => c.code.toUpperCase() === state.couponCode.toUpperCase()
      );
      if (!matched || !isCouponActiveAt(matched) || matched.usedCount >= matched.maxUses) {
        couponInvalidated = true;
      }
    }

    if (removedTitles.length > 0 || couponInvalidated) {
      set({
        items: liveItems,
        ...(couponInvalidated
          ? {
              couponCode: '',
              appliedCouponPct: 0,
              appliedCouponFixed: 0,
              serverCouponDiscount: null,
            }
          : {}),
      });
    }
    return { removedTitles, couponInvalidated };
  },

  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((state) => ({ isCartOpen: !state.isCartOpen })),

  addItem: (
    product,
    quantity = 1,
    selectedShade,
    selectedVolume,
    openDrawer = false
  ) => {
    const liveProd = useStorefrontStore.getState().products.find((p) => p.id === product.id);
    if (!isEntityPublished(liveProd || product)) {
      useToastStore
        .getState()
        .showToast('این محصول در حال حاضر فعال یا منتشرشده نیست.', 'warning');
      return;
    }
    const shadeKey = selectedShade ? selectedShade.id : 'none';
    const volumeKey = selectedVolume ? selectedVolume.id : 'none';
    const itemId = `${product.id}-${shadeKey}-${volumeKey}`;
    const effectivePrice = selectedVolume ? selectedVolume.price : product.salePrice;
    const effectiveStock = getEffectiveStockCount(product, selectedShade, selectedVolume);

    const existingItem = get().items.find(
      (item) =>
        item.id === itemId ||
        (item.product.id === product.id &&
          (item.selectedShade?.id ?? 'none') === shadeKey &&
          (item.selectedVolume?.id ?? 'none') === volumeKey)
    );
    const existingQty = existingItem?.quantity || 0;
    const check = capCartQuantity(existingQty + quantity, effectiveStock);

    if (check.outOfStock) {
      useToastStore
        .getState()
        .showToast('این محصول یا تنوع انتخابی در حال حاضر ناموجود است.', 'warning');
      return;
    }

    const addedDelta = Math.max(0, check.allowedQty - existingQty);
    if (addedDelta <= 0) {
      useToastStore
        .getState()
        .showToast(
          `حداکثر موجودی قابل سفارش (${toFa(effectiveStock)} عدد) در سبد شما قرار دارد.`,
          'warning'
        );
      return;
    }

    set((state) => {
      const existingIndex = state.items.findIndex(
        (item) =>
          item.id === itemId ||
          (item.product.id === product.id &&
            (item.selectedShade?.id ?? 'none') === shadeKey &&
            (item.selectedVolume?.id ?? 'none') === volumeKey)
      );
      let newItems: CartItem[];

      if (existingIndex > -1) {
        newItems = [...state.items];
        newItems[existingIndex] = {
          ...newItems[existingIndex],
          quantity: check.allowedQty,
        };
      } else {
        newItems = [
          ...state.items,
          {
            id: itemId,
            product,
            quantity: check.allowedQty,
            selectedShade,
            selectedVolume,
            unitPrice: effectivePrice,
          },
        ];
      }

      return {
        items: newItems,
        isCartOpen: openDrawer ? true : state.isCartOpen,
      };
    });

    if (isApiEnabled() && /^\d+$/.test(product.id)) {
      apiRequest<Record<string, unknown>>('/cart/items', {
        method: 'POST',
        body: {
          product_id: Number(product.id),
          shade_id: selectedShade && /^\d+$/.test(selectedShade.id) ? Number(selectedShade.id) : null,
          volume_id: selectedVolume && /^\d+$/.test(selectedVolume.id) ? Number(selectedVolume.id) : null,
          qty: addedDelta,
        },
      })
        .then((summary) => {
          const catalog = useStorefrontStore.getState().products;
          const mapped = mapApiCartSummaryToCartItems(summary, catalog);
          set({
            items: mapped.items,
            couponCode: mapped.couponCode || '',
            serverCouponDiscount: mapped.couponCode ? mapped.couponDiscount : null,
          });
        })
        .catch(() => {});
    }

    const variantDesc = selectedShade
      ? ` (${selectedShade.name})`
      : selectedVolume
      ? ` (${selectedVolume.size})`
      : '';
    if (check.clamped) {
      useToastStore
        .getState()
        .showToast(
          `موجودی انبار محدود بود و تعداد سبد به ${toFa(check.allowedQty)} عدد تنظیم شد.`,
          'warning',
          undefined,
          `${product.title}${variantDesc}`
        );
      return;
    }
    useToastStore.getState().showToast(
      'محصول به سبد خرید اضافه شد.',
      'success',
      undefined,
      `${toFa(addedDelta)} × ${product.title}${variantDesc}`
    );
  },

  removeItem: (itemId) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== itemId),
    }));
    useToastStore.getState().showToast('محصول از سبد خرید حذف شد.', 'warning');

    if (isApiEnabled() && /^\d+$/.test(itemId)) {
      apiRequest<Record<string, unknown>>(`/cart/items/${itemId}`, { method: 'DELETE' })
        .then((summary) => {
          const catalog = useStorefrontStore.getState().products;
          const mapped = mapApiCartSummaryToCartItems(summary, catalog);
          set({ items: mapped.items });
        })
        .catch(() => {});
    }
  },

  updateQuantity: (itemId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(itemId);
      return;
    }
    const target = get().items.find((item) => item.id === itemId);
    if (!target) return;
    const effectiveStock = getEffectiveStockCount(
      target.product,
      target.selectedShade,
      target.selectedVolume
    );
    const check = capCartQuantity(quantity, effectiveStock);
    if (check.outOfStock) {
      get().removeItem(itemId);
      return;
    }
    if (check.clamped && quantity > target.quantity) {
      useToastStore
        .getState()
        .showToast(`حداکثر موجودی فعلی انبار ${toFa(effectiveStock)} عدد است.`, 'warning');
    }
    set((state) => ({
      items: state.items.map((item) =>
        item.id === itemId ? { ...item, quantity: check.allowedQty } : item
      ),
    }));

    if (isApiEnabled() && /^\d+$/.test(itemId)) {
      apiRequest<Record<string, unknown>>(`/cart/items/${itemId}`, {
        method: 'PATCH',
        body: { qty: check.allowedQty },
      }).catch(() => {});
    }
  },

  clearCart: () =>
    set({
      items: [],
      couponCode: '',
      appliedCouponPct: 0,
      appliedCouponFixed: 0,
      serverCouponDiscount: null,
    }),

  getSubtotal: () => {
    return get().items.reduce((acc, item) => {
      const origPrice = item.selectedVolume ? item.selectedVolume.price : item.product.originalPrice;
      return acc + origPrice * item.quantity;
    }, 0);
  },

  getDiscountTotal: () => {
    return get().items.reduce((acc, item) => {
      const origPrice = item.selectedVolume ? item.selectedVolume.price : item.product.originalPrice;
      const salePrice = item.unitPrice;
      const discountPerUnit = Math.max(0, origPrice - salePrice);
      return acc + discountPerUnit * item.quantity;
    }, 0);
  },

  getCouponDiscount: () => {
    const rawItemsPayable = get().items.reduce(
      (acc, item) => acc + item.unitPrice * item.quantity,
      0
    );
    if (get().serverCouponDiscount !== null) {
      return Math.min(rawItemsPayable, get().serverCouponDiscount ?? 0);
    }
    const pctDiscount = Math.round((rawItemsPayable * get().appliedCouponPct) / 100);
    return Math.min(rawItemsPayable, pctDiscount + get().appliedCouponFixed);
  },

  getShippingCost: () => {
    const rawTotal = get().items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
    if (rawTotal === 0) return 0;
    const cms = useStorefrontStore.getState().cms;
    const activeCarrier = cms.shippingCarriers?.find((c) => c.enabled) || undefined;
    const baseCost = activeCarrier ? activeCarrier.cost : cms.rules.pishtazCost;
    const canBeFree = activeCarrier ? activeCarrier.eligibleForFreeShipping : true;
    if (canBeFree && rawTotal >= cms.rules.freeShippingThreshold) {
      return 0;
    }
    return baseCost;
  },

  getTotal: () => {
    const itemsTotal = get().items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
    if (itemsTotal === 0) return 0;
    return Math.max(0, itemsTotal - get().getCouponDiscount() + get().getShippingCost());
  },

  getMonthlyInstallment: () => {
    const total = get().getTotal();
    if (total === 0) return 0;
    return Math.round(total / 4);
  },

  getItemCount: () => {
    return get().items.reduce((acc, item) => acc + item.quantity, 0);
  },
}));
