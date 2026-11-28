import React from 'react';
import { GitCompareArrows, X } from 'lucide-react';
import { useCompareStore } from '@/stores/useCompareStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { isEntityPublished } from '@/services/scheduler';
import { toFa } from '@/utils/formatters';

export const ProductCompareTray: React.FC = () => {
  const { compareIds, removeCompare, clearCompare } = useCompareStore();
  const { products, cms } = useStorefrontStore();
  const { path, navigate } = useRouter();

  if (
    cms.siteSettings?.enableProductCompare === false ||
    path.startsWith('/admin') ||
    path === '/compare' ||
    compareIds.length === 0
  ) {
    return null;
  }

  const items = compareIds
    .map((id) => products.find((p) => p.id === id && isEntityPublished(p)))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (items.length === 0) return null;

  return (
    <aside
      aria-label="سینی مقایسه محصولات"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 z-40 max-w-md bg-white/95 backdrop-blur-md border border-[#9E1E5D]/35 shadow-[0_14px_34px_rgba(23,21,23,0.14)] rounded-[16px] p-3.5 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2 min-w-0">
        {items.map((item) => (
          <div
            key={item.id}
            className="relative w-11 h-11 rounded-[10px] bg-[#FAF7F8] border border-[#EAE2E6] p-1 flex-shrink-0"
          >
            <img
              src={item.thumbnail}
              alt={item.title}
              className="w-full h-full object-contain"
            />
            <button
              type="button"
              aria-label={`حذف ${item.title} از مقایسه`}
              onClick={() => removeCompare(item.id)}
              className="w-4 h-4 rounded-full bg-[#171517] text-white flex items-center justify-center absolute -top-1.5 -right-1.5"
            >
              <X className="w-2.5 h-2.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={clearCompare}
          className="text-[11px] font-bold text-[#6D666A] hover:text-[#B91C1C]"
        >
          پاکسازی
        </button>
        <button
          type="button"
          onClick={() => navigate('/compare')}
          className="min-h-[38px] px-3.5 rounded-[10px] bg-[#9E1E5D] hover:bg-[#83194F] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
          <span>مقایسه ({toFa(items.length)}/۴)</span>
        </button>
      </div>
    </aside>
  );
};
