import React from 'react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

const TRUST_ICON_MAP: Record<string, string> = {
  shield: '/dow-assets/trust-shield.png',
  truck: '/dow-assets/trust-truck.png',
  phone: '/dow-assets/trust-support.png',
  package: '/dow-assets/trust-package.png',
};

export const TrustBadgesStrip: React.FC = () => {
  const { cms } = useStorefrontStore();

  return (
    <section className="bg-[#F3F2F3] rounded-[18px] py-6 px-4 sm:px-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-6 lg:gap-y-0 lg:divide-x lg:divide-x-reverse lg:divide-dashed lg:divide-[#D9D2D6]">
        {cms.pdpTrustBadges.map((item) => {
          const iconSrc = TRUST_ICON_MAP[item.icon] || TRUST_ICON_MAP.shield;
          return (
            <div
              key={item.id}
              className="flex flex-col items-center justify-center gap-3 px-3 text-center"
            >
              <img
                src={iconSrc}
                alt={item.text}
                loading="lazy"
                decoding="async"
                className="w-12 h-12 object-contain"
              />
              <span className="text-xs sm:text-[13px] font-bold text-[#171517] leading-snug">
                {item.text}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
