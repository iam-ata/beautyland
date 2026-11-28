import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const MAX_RECENT_ITEMS = 10;

interface RecentlyViewedState {
  recentIds: string[];
  recordViewedProduct: (productId: string) => void;
  clearRecentlyViewed: () => void;
}

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      recentIds: [],

      recordViewedProduct: (productId) =>
        set((state) => ({
          recentIds: [
            productId,
            ...state.recentIds.filter((id) => id !== productId),
          ].slice(0, MAX_RECENT_ITEMS),
        })),

      clearRecentlyViewed: () => set({ recentIds: [] }),
    }),
    {
      name: 'beauty-land-recent-v1',
    }
  )
);
