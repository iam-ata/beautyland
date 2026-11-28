import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from '@/context/RouterContext';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export const PerfumePromosSection: React.FC = () => {
  const { navigate } = useRouter();
  const { cms } = useStorefrontStore();
  const renderPromoTitle = (title: string, highlight: string) => {
    if (!title.includes(highlight)) {
      return <span className="font-black">{title}</span>;
    }
    const prefix = title.replace(highlight, '').trim();
    return (
      <>
        {prefix && <span className="block font-medium">{prefix}</span>}
        <span className="block font-black text-2xl sm:text-[26px]">{highlight}</span>
      </>
    );
  };
  const {
    womenTitle,
    womenCountLabel,
    womenLink,
    womenKickerEn,
    womenImage,
    menTitle,
    menCountLabel,
    menLink,
    menKickerEn,
    menImage,
  } = cms.perfumePromos;

  return (
    <section
      aria-label="دسته‌بندی عطر و ادکلن"
      className="figma-container-narrow pt-20 sm:pt-28 md:pt-44 pb-4"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-20 md:gap-6">
        {/* Right Card: Women's Perfume (عطر و ادکلن زنانه) */}
        <div
          onClick={() => navigate(womenLink)}
          className="group relative isolate rounded-[23px] bg-[#FFD0E7] lg:bg-[#FAECDB] text-[#470D28] min-h-[245px] md:min-h-[260px] p-7 sm:p-9 flex flex-col justify-center cursor-pointer text-right transition-shadow hover:shadow-xl"
        >
          <span
            lang="en"
            className="inline-flex items-center gap-2.5 text-xs sm:text-[13px] opacity-80 font-medium"
          >
            <span className="inline-block w-8 h-[1px] bg-current" />
            <span>{womenKickerEn || 'Women’s Perfume'}</span>
          </span>

          <h2 className="text-lg sm:text-[21px] leading-[1.65] my-4">
            {renderPromoTitle(womenTitle, 'زنانه')}
          </h2>

          <span className="text-xs sm:text-[13px] font-medium opacity-85">
            {womenCountLabel}
          </span>

          {/* Bottom-Left Circular Arrow Button (Exact Home - Desktop.png position) */}
          <span className="absolute left-5 bottom-5 w-11 h-11 md:w-12 md:h-12 rounded-full bg-white text-[#171517] group-hover:bg-[#FFF0F7] group-hover:text-[#A02362] flex items-center justify-center shadow-sm transition-colors">
            <ArrowLeft className="w-5 h-5 stroke-[1.9]" />
          </span>

          {/* Transparent Crystal Bottle Overflowing Top-Left */}
          <img
            src={womenImage || '/dow-assets/perfume-women.webp'}
            alt={womenTitle}
            loading="lazy"
            decoding="async"
            className="pointer-events-none select-none absolute -z-10 -left-1 -top-12 sm:-top-16 md:-top-[84px] w-[46%] md:w-[44%] h-auto group-hover:scale-105 transition-transform duration-500"
          />
        </div>

        {/* Left Card: Men's Perfume (عطر و ادکلن مردانه) */}
        <div
          onClick={() => navigate(menLink)}
          className="group relative isolate rounded-[23px] bg-[#33061C] text-white min-h-[245px] md:min-h-[260px] p-7 sm:p-9 flex flex-col justify-center cursor-pointer text-right transition-shadow hover:shadow-xl"
        >
          <span
            lang="en"
            className="inline-flex items-center gap-2.5 text-xs sm:text-[13px] opacity-80 font-medium"
          >
            <span className="inline-block w-8 h-[1px] bg-current" />
            <span>{menKickerEn || 'Men’s Perfume'}</span>
          </span>

          <h2 className="text-lg sm:text-[21px] leading-[1.65] my-4">
            {renderPromoTitle(menTitle, 'مردانه')}
          </h2>

          <span className="text-xs sm:text-[13px] font-medium opacity-85">
            {menCountLabel}
          </span>

          {/* Bottom-Left Circular Arrow Button */}
          <span className="absolute left-5 bottom-5 w-11 h-11 md:w-12 md:h-12 rounded-full bg-white text-[#171517] group-hover:bg-[#FFF0F7] group-hover:text-[#A02362] flex items-center justify-center shadow-sm transition-colors">
            <ArrowLeft className="w-5 h-5 stroke-[1.9]" />
          </span>

          {/* Transparent Amber Bottle Overflowing Top-Left */}
          <img
            src={menImage || '/dow-assets/perfume-men.webp'}
            alt={menTitle}
            loading="lazy"
            decoding="async"
            className="pointer-events-none select-none absolute -z-10 -left-1 -top-14 sm:-top-20 md:-top-[110px] w-[46%] md:w-[44%] h-auto group-hover:scale-105 transition-transform duration-500"
          />
        </div>
      </div>
    </section>
  );
};
