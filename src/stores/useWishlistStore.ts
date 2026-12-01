import { create } from 'zustand';
import { apiRequest, isApiEnabled } from '@/services/apiClient';
import { useToastStore } from './useToastStore';

interface WishlistState {
  wishlistIds: string[];
  hydrateWishlist: () => Promise<void>;
  toggleWishlist: (productId: string, productTitle?: string) => void;
  isInWishlist: (productId: string) => boolean;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  wishlistIds: [],

  hydrateWishlist: async () => {
    if (!isApiEnabled()) return;
    try {
      const rows = await apiRequest<Array<{ product_id?: number | string }>>('/wishlist');
      if (Array.isArray(rows)) {
        set({
          wishlistIds: rows
            .map((r) => String(r.product_id ?? ''))
            .filter((id) => id.length > 0),
        });
      }
    } catch {
      // Offline / server unavailable: preserve current list
    }
  },

  toggleWishlist: (productId, productTitle) => {
    const isSaved = get().wishlistIds.includes(productId);

    if (isSaved) {
      set((state) => ({
        wishlistIds: state.wishlistIds.filter((id) => id !== productId),
      }));
      useToastStore.getState().showToast(
        'محصول از لیست علاقه‌مندی‌های شما حذف شد.',
        'warning',
        4000,
        productTitle
      );
      if (isApiEnabled() && /^\d+$/.test(productId)) {
        apiRequest(`/wishlist/${productId}`, { method: 'DELETE' }).catch(() => {});
      }
    } else {
      set((state) => ({
        wishlistIds: [...state.wishlistIds, productId],
      }));
      useToastStore.getState().showToast(
        'محصول به لیست علاقه‌مندی‌های شما اضافه شد.',
        'info',
        4000,
        undefined,
        'wishlist'
      );
      if (isApiEnabled() && /^\d+$/.test(productId)) {
        apiRequest(`/wishlist/${productId}`, { method: 'POST' }).catch(() => {});
      }
    }
  },

  isInWishlist: (productId) => {
    return get().wishlistIds.includes(productId);
  },
}));
