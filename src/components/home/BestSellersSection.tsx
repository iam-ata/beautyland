import React, { useRef } from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { ProductCard } from '@/components/shop/ProductCard';
import { isEntityPublished } from '@/services/scheduler';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export const BestSellersSection: React.FC = () => {
  const { products, cms } = useStorefrontStore();
  const sliderRef = useRef<HTMLDivElement>(null);
  const secCfg = cms.homeSections.find((s) => s.id === 'bestSellers');

  // Best selling items matching Home - Desktop.png & sec06_part_2.jpg
  const bestSellers = products
    .filter((p) => isEntityPublished(p))
    .slice(8, 8 + (secCfg?.itemLimit || 8));

  // Designer Comment 39: Shift 1 card cleanly on click
  const slideOne = (dir: 'prev' | 'next') => {
    if (!sliderRef.current) return;
    const cardEl = sliderRef.current.querySelector('[data-best-card]') as HTMLElement | null;
    const step = cardEl ? cardEl.offsetWidth + 24 : 300;
    sliderRef.current.scrollBy({
      left: dir === 'next' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="bestsellers"
      className="figma-container pt-12 md:pt-16 pb-4 text-right"
    >
      {/* Header matching main-titles.png & sec06_part_2.jpg */}
      <div className="flex items-center justify-between gap-4 pb-5">
        <h2 className="section-title-accent text-lg sm:text-[22px] font-extrabold text-[#171517]">
          {secCfg?.titleOverride ? (
            <span>{secCfg.titleOverride}</span>
          ) : (
            <>
              <span>پرفروش‌ترین‌های</span>
              <span className="text-[#C03479]">بیوتی‌لند</span>
            </>
          )}
        </h2>

        <div className="hidden sm:flex items-center gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => slideOne('prev')}
            className="w-11 h-11 md:w-[50px] md:h-[50px] rounded-[8px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#A02362] hover:text-white flex items-center justify-center transition-colors"
            aria-label="قبلی"
          >
            <ArrowRight className="w-5 h-5 stroke-[1.9]" />
          </button>
          <button
            type="button"
            onClick={() => slideOne('next')}
            className="w-11 h-11 md:w-[50px] md:h-[50px] rounded-[8px] bg-[#FFF0F7] text-[#C03479] hover:bg-[#A02362] hover:text-white flex items-center justify-center transition-colors"
            aria-label="بعدی"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.9]" />
          </button>
        </div>
      </div>

      {/* Smooth Snap-Scroll 4-Card Carousel */}
      <div
        ref={sliderRef}
        className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-3 sm:gap-5 md:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory pb-2"
      >
        {bestSellers.map((product) => (
          <div
            key={product.id}
            data-best-card
            className="flex-none w-[48%] sm:w-[calc((100%-34px)/3)] lg:w-[calc((100%-72px)/4)] snap-start"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
};
