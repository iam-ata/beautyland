import React from 'react';
import { History } from 'lucide-react';
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { isEntityPublished } from '@/services/scheduler';
import { ProductCard } from '@/components/shop/ProductCard';

export const RecentlyViewedStrip: React.FC<{
  excludeProductId?: string;
  limit?: number;
}> = ({ excludeProductId, limit = 4 }) => {
  const { recentIds } = useRecentlyViewedStore();
  const { products, cms } = useStorefrontStore();

  if (cms.siteSettings?.enableRecentlyViewed === false) {
    return null;
  }

  const items = recentIds
    .filter((id) => id !== excludeProductId)
    .map((id) => products.find((p) => p.id === id && isEntityPublished(p)))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, limit);

  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <History className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
        <h2 className="text-base sm:text-lg font-black text-[#171517]">
          بازدیدهای اخیر شما
        </h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} compact />
        ))}
      </div>
    </section>
  );
};
