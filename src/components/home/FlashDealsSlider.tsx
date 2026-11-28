import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { isEntityPublished } from '@/services/scheduler';
import { ProductCard } from '@/components/shop/ProductCard';
import { toFa } from '@/utils/formatters';

export const FlashDealsSlider: React.FC = () => {
  const { products, cms } = useStorefrontStore();
  const sliderRef = useRef<HTMLDivElement>(null);
  const [activeControl, setActiveControl] = useState<'prev' | 'next' | null>(null);
  const secCfg = cms.homeSections.find((s) => s.id === 'flashDeals');
  const fdCfg = cms.flashDeals;
  const [secondsLeft, setSecondsLeft] = useState(
    Math.max(3600, (fdCfg?.countdownHours || 24) * 3600)
  );

  useEffect(() => {
    setSecondsLeft(Math.max(3600, (fdCfg?.countdownHours || 24) * 3600));
  }, [fdCfg?.countdownHours]);

  useEffect(() => {
    if (!fdCfg?.showTimer) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 1 ? s - 1 : 3600));
    }, 1000);
    return () => clearInterval(t);
  }, [fdCfg?.showTimer]);

  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const flashProducts = products
    .filter(
      (p) =>
        isEntityPublished(p) &&
        (p.isFlashDeal || (p.discountPercent && p.discountPercent > 0))
    )
    .slice(0, secCfg?.itemLimit || 8);

  // Designer Comment 39: "با زدن دکمه ها، یک کارت جابجا شود"
  const slideOneCard = (dir: 'prev' | 'next') => {
    setActiveControl(dir);
    if (!sliderRef.current) return;
    const cardEl = sliderRef.current.querySelector('[data-offer-card]') as HTMLElement | null;
    const step = cardEl ? cardEl.offsetWidth + 24 : 300;
    sliderRef.current.scrollBy({
      left: dir === 'next' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-labelledby="offers-title"
      className="w-full max-w-[1440px] mx-auto px-0 md:px-6 lg:px-[60px] pt-14 md:pt-24 pb-4"
    >
      {/* Desktop / Tablet Layout: Concave Berry Arch on Right + Overlapping 3 Cards on Left (Matching section5 - offers.png) */}
      <div className="relative md:grid md:grid-cols-12 md:items-center md:min-h-[540px]">
        {/* Mobile Full-Width Pink Background Layer */}
        <div className="md:hidden relative offers-mobile-bg pt-10 pb-8 px-4">
          <div className="flex items-center gap-3.5 text-white mb-6 pr-2">
            <span
              className="w-10 h-10 -rotate-[28deg] border-2 border-white rounded-[10px] flex items-center justify-center text-xl font-black flex-shrink-0"
              aria-hidden="true"
            >
              ٪
            </span>
            <h2 className="text-lg font-extrabold leading-snug">
              {secCfg?.titleOverride || 'پیشنهادات شگفت‌انگیز'}
            </h2>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2">
            {flashProducts.map((product) => (
              <div
                key={`mob-${product.id}`}
                className="min-w-[48%] sm:min-w-[44%] snap-start"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>

        {/* Desktop & Tablet Right Column: Magenta Twin-Arch Silhouette matching section5 - offers.png */}
        <div className="hidden md:flex md:col-span-5 lg:col-span-4 relative isolate self-stretch flex-col items-center justify-center text-center text-white px-6 py-12 min-h-[490px] lg:min-h-[540px]">
          <svg
            aria-hidden="true"
            viewBox="0 0 424 544"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full -z-10"
          >
            <path
              d="M0,18 Q0,0 18,0 L96,0 C159,0 202,28 212,80 C222,28 265,0 328,0 L406,0 Q424,0 424,18 L424,526 Q424,544 406,544 L328,544 C265,544 222,516 212,464 C202,516 159,544 96,544 L18,544 Q0,544 0,526 Z"
              fill="#C03479"
            />
          </svg>

          {/* Tilted Bordered Percent Badge matching section5 - offers.png */}
          <span
            className="w-[68px] h-[68px] -rotate-[28deg] border-4 border-white rounded-[19px] flex items-center justify-center text-[42px] font-bold leading-none mb-7"
            aria-hidden="true"
          >
            ٪
          </span>

          <h2
            id="offers-title"
            className="text-[26px] lg:text-[28px] font-black leading-[1.85] text-white mb-5"
          >
            {secCfg?.titleOverride ? (
              secCfg.titleOverride
            ) : (
              <>
                پیشنهادات
                <br />
                شگفت انگیز
              </>
            )}
          </h2>

          {fdCfg?.showTimer && (
            <div className="mb-5 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-extrabold tracking-wide text-white inline-flex items-center gap-2">
              <span>{fdCfg.tagLine || 'فرصت محدود'}:</span>
              <span dir="ltr" className="font-mono">
                {hrs < 10 ? `۰${toFa(hrs)}` : toFa(hrs)}:
                {mins < 10 ? `۰${toFa(mins)}` : toFa(mins)}:
                {secs < 10 ? `۰${toFa(secs)}` : toFa(secs)}
              </span>
            </div>
          )}

          {/* Single-Card Shift Navigation Arrows (Matching section5 - offers.png: crisp white square buttons) */}
          <div className="flex items-center gap-2.5" aria-label="پیمایش پیشنهادات">
            <button
              type="button"
              onClick={() => slideOneCard('prev')}
              className={`w-[46px] h-[46px] lg:w-[50px] lg:h-[50px] rounded-[8px] flex items-center justify-center transition-all shadow-xs ${
                activeControl === 'prev'
                  ? 'bg-[#FFF0F7] text-[#9E1E5D] ring-2 ring-white/40'
                  : 'bg-white text-[#C03479] hover:bg-[#FFF0F7]'
              }`}
              aria-label="محصول قبلی"
            >
              <ArrowRight className="w-5 h-5 stroke-[1.9]" />
            </button>
            <button
              type="button"
              onClick={() => slideOneCard('next')}
              className={`w-[46px] h-[46px] lg:w-[50px] lg:h-[50px] rounded-[8px] flex items-center justify-center transition-all shadow-xs ${
                activeControl === 'next'
                  ? 'bg-[#FFF0F7] text-[#9E1E5D] ring-2 ring-white/40'
                  : 'bg-white text-[#C03479] hover:bg-[#FFF0F7]'
              }`}
              aria-label="محصول بعدی"
            >
              <ArrowLeft className="w-5 h-5 stroke-[1.9]" />
            </button>
          </div>
        </div>

        {/* Desktop & Tablet Left Column: Overlapping Cards Row */}
        <div className="hidden md:block md:col-span-7 lg:col-span-8 md:-mr-9 lg:-mr-[72px] relative z-10 min-w-0">
          <div
            ref={sliderRef}
            className="flex gap-5 lg:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2"
          >
            {flashProducts.map((product) => (
              <div
                key={product.id}
                data-offer-card
                className="flex-none w-[calc((100%-20px)/2)] lg:w-[calc((100%-48px)/3)] snap-start"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
