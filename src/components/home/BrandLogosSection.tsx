import React from 'react';
import { Sparkles } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { SmartLink } from '@/components/common/SmartLink';

export const BrandLogosSection: React.FC = () => {
  const { brands, cms } = useStorefrontStore();
  const { navigate } = useRouter();
  const secCfg = cms.homeSections.find((s) => s.id === 'brands');
  const displayBrands = brands.slice(0, secCfg?.itemLimit || brands.length);

  return (
    <section
      id="brands"
      aria-label={secCfg?.titleOverride || 'برندهای بیوتی‌لند'}
      className="figma-container pt-12 md:pt-20 pb-4"
    >
      {/* Matching FILE SAMPLES/DOW/Home - Desktop.png (sec06_part_3.jpg) & home.css */}
      <div className="bg-[#F4F4F4] rounded-[20px] px-4 py-7 sm:px-7 sm:py-8 flex flex-col lg:flex-row items-center gap-6 lg:gap-7">
        {/* Right Label Card */}
        <SmartLink
          to={secCfg?.ctaLink || '/brands'}
          openInNewTab={secCfg?.ctaNewTab}
          className="flex flex-col items-center justify-center gap-3 flex-shrink-0 group cursor-pointer"
        >
          <Sparkles className="w-8 h-8 text-[#A02362] stroke-[1.5]" />
          <span className="px-3.5 py-2 border border-dashed border-[#C03479] bg-[#FFF9FC] group-hover:bg-[#FFF0F7] text-[#171517] text-[14px] font-bold rounded-md whitespace-nowrap transition-colors">
            {secCfg?.ctaText || secCfg?.titleOverride || 'برندهای بیوتی‌لند'}
          </span>
        </SmartLink>

        {/* Genuine 9 Brand Logos (Mobile 4x2 = 8 logos matching Home - mobile.png, Tablet centered 5+4, Desktop 1 row w/ dividers) */}
        <ul className="w-full flex flex-wrap justify-center lg:flex-nowrap lg:flex-1 lg:items-center lg:justify-between gap-y-5 max-w-[620px] lg:max-w-none list-none p-0 m-0">
          {displayBrands.map((brand, idx) => (
            <li
              key={brand.name}
              onClick={() => navigate(`/shop?brand=${encodeURIComponent(brand.name)}`)}
              className={`group flex-col items-center justify-center gap-2 px-1.5 sm:px-2 cursor-pointer w-1/4 sm:w-1/5 lg:w-auto lg:flex-1 ${
                idx === 4 ? 'border-l-0 lg:border-l' : idx === displayBrands.length - 1 ? 'border-l-0' : 'border-l'
              } border-[#E6E1E3] ${
                idx === 0 ? 'hidden sm:flex' : 'flex'
              }`}
            >
              <div className="w-12 h-12 sm:w-16 sm:h-16 lg:w-[68px] lg:h-[68px] rounded-full bg-white border border-transparent group-hover:border-[#C9C2C6] p-2 flex items-center justify-center overflow-hidden transition-all">
                {brand.logo ? (
                  <img
                    src={brand.logo}
                    alt={brand.name}
                    loading="lazy"
                    decoding="async"
                    className="max-h-full max-w-[85%] object-contain group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#A02362]" aria-hidden="true" />
                )}
              </div>
              <span className="text-xs font-medium text-[#595452] group-hover:text-[#171517] group-hover:font-bold transition-colors whitespace-nowrap">
                {brand.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
