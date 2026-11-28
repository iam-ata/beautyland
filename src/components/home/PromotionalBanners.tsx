import React from 'react';
import { useRouter } from '@/context/RouterContext';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { SmartLink } from '@/components/common/SmartLink';
import { isEntityPublished } from '@/services/scheduler';
import { isNonSpaProtocolUrl, resolveLinkProps } from '@/utils/links';

export const PromotionalBanners: React.FC = () => {
  const { navigate } = useRouter();
  const { cms } = useStorefrontStore();
  const secCfg = cms.homeSections.find((s) => s.id === 'promos');
  const banners = cms.promoBanners
    .filter((b) => isEntityPublished(b))
    .slice(0, secCfg?.itemLimit || 3);
  if (banners.length === 0) return null;

  return (
    <section
      aria-label="مجموعه‌های منتخب"
      className="figma-container pt-12 md:pt-20 pb-4"
    >
      {/* Mobile: 2 top + 1 bottom center; Tablet/Desktop: 3 columns */}
      <div className="grid grid-cols-4 md:grid-cols-3 gap-3.5 md:gap-6">
        {banners.map((b, idx) => (
          <div
            key={b.id}
            onClick={() => {
              const link = resolveLinkProps(b.link, b.openInNewTab);
              if (link.href === '#') return;
              if (link.opensNewTab || isNonSpaProtocolUrl(link.href)) {
                window.open(link.href, '_blank', 'noopener,noreferrer');
              } else {
                navigate(link.href);
              }
            }}
            style={{ backgroundColor: b.bg }}
            className={`group relative isolate overflow-hidden rounded-[12px] md:rounded-[15px] p-5 sm:p-7 md:p-10 cursor-pointer min-h-[200px] sm:min-h-[320px] md:min-h-[420px] flex flex-col justify-start text-right transition-shadow duration-300 hover:shadow-[0_14px_34px_rgba(23,21,23,0.08)] ${
              idx === 2 ? 'col-start-2 col-span-2 md:col-auto' : 'col-span-2 md:col-auto'
            }`}
          >
            {/* Rotated soft pastel glow circle on bottom-left (exact home.css .promo::after geometry) */}
            <div
              className="pointer-events-none absolute -z-10 w-[72%] h-[78%] rounded-[50%_50%_4%_0] -bottom-[40%] -left-[18%] -rotate-[25deg]"
              style={{
                background: `linear-gradient(140deg, ${b.accentFrom}, ${b.bg} 70%)`,
              }}
            />

            {/* Top Copy + Action */}
            <div className="relative z-10 max-w-[270px] space-y-3 sm:space-y-4">
              <h2 className="text-[12px] sm:text-lg md:text-[22px] font-extrabold text-[#171517] leading-[1.65]">
                {b.title}
              </h2>
              <div>
                <SmartLink
                  to={b.link}
                  openInNewTab={b.openInNewTab}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-block px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-[5px] bg-white text-[#171517] hover:text-[#C03479] text-[10px] sm:text-[13px] font-bold shadow-xs transition-colors"
                >
                  {b.ctaText || 'خرید کن!'}
                </SmartLink>
              </div>
            </div>

            {/* Clean Transparent Cutout Asset (Zero background box artifact!) */}
            <img
              src={b.image}
              alt={b.title}
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute -z-0 bottom-3 md:bottom-8 left-4 md:left-7 w-[64%] md:w-[58%] h-[48%] object-contain object-left-bottom group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        ))}
      </div>
    </section>
  );
};
