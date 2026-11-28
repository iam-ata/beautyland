import { isApiEnabled } from './apiClient';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useCartStore } from '@/stores/useCartStore';
import { useWishlistStore } from '@/stores/useWishlistStore';

if (isApiEnabled()) {
  void useStorefrontStore
    .getState()
    .hydrateFromApi()
    .then(() =>
      Promise.allSettled([
        useCartStore.getState().hydrateCart(),
        useWishlistStore.getState().hydrateWishlist(),
        useAuthStore.getState().refreshSession(),
      ])
    );
}
