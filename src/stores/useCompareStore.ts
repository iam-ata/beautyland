import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const MAX_COMPARE_ITEMS = 4;

interface CompareState {
  compareIds: string[];
  toggleCompare: (productId: string) => { added: boolean; limitReached?: boolean };
  removeCompare: (productId: string) => void;
  clearCompare: () => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      compareIds: [],

      toggleCompare: (productId) => {
        const current = get().compareIds;
        if (current.includes(productId)) {
          set({ compareIds: current.filter((id) => id !== productId) });
          return { added: false };
        }
        if (current.length >= MAX_COMPARE_ITEMS) {
          return { added: false, limitReached: true };
        }
        set({ compareIds: [...current, productId] });
        return { added: true };
      },

      removeCompare: (productId) =>
        set((state) => ({
          compareIds: state.compareIds.filter((id) => id !== productId),
        })),

      clearCompare: () => set({ compareIds: [] }),
    }),
    {
      name: 'beauty-land-compare-v1',
    }
  )
);
