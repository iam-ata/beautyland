import React from 'react';
import { Award, Droplets, PhoneCall, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

const ICON_MAP = {
  shield: ShieldCheck,
  phone: PhoneCall,
  truck: Truck,
  droplets: Droplets,
  award: Award,
  sparkles: Sparkles,
};

export const WhyChooseUsSection: React.FC = () => {
  const { cms } = useStorefrontStore();
  const cfg = cms.whyChooseUs;

  return (
    <section
      id="about"
      style={{ backgroundColor: cfg.bgColor || '#9E1E5D' }}
      className="w-full text-white mt-16 md:mt-24 overflow-clip"
    >
      <div className="figma-container pt-12 md:pt-14 pb-12 lg:pb-0 relative isolate min-h-[720px] md:min-h-[790px] flex flex-col justify-between text-center">
        {/* Top Headings matching 07_offers_magenta.jpg & home.css */}
        <div className="relative z-10">
          <p
            lang="en"
            className="text-[#F5B4D3]/25 font-semibold text-lg sm:text-2xl md:text-[29px] tracking-wide mb-1.5"
          >
            {cfg.kickerEn}
          </p>
          <h2 className="text-lg sm:text-2xl md:text-[28px] font-extrabold text-white leading-relaxed">
            {cfg.title}
          </h2>
        </div>

        {/* 2-Column Features Flanking the Center Perfume Cutout */}
        <div className="relative z-10 grid grid-cols-2 lg:px-[7%] justify-between gap-x-6 gap-y-10 sm:gap-y-16 mt-10 md:mt-16 pb-64 sm:pb-72 lg:pb-40 text-center lg:text-right">
          {cfg.features.map((feat, idx) => {
            const Icon = ICON_MAP[feat.icon] || ShieldCheck;
            const isLeftCol = idx % 2 === 1;
            return (
              <article
                key={feat.id}
                className={`max-w-[270px] mx-auto lg:mx-0 ${
                  isLeftCol ? 'lg:mr-auto' : 'lg:ml-auto'
                }`}
              >
                <Icon className="w-8 h-8 md:w-10 md:h-10 text-white stroke-[1.5] mx-auto lg:mx-0 mb-2.5" />
                <h3 className="text-sm sm:text-xl md:text-[22px] font-extrabold text-white mb-2">
                  {feat.title}
                </h3>
                <p className="text-xs sm:text-sm md:text-[15px] text-[#FFF0F7]/90 leading-[1.95]">
                  {feat.desc}
                </p>
              </article>
            );
          })}
        </div>

        {/* Transparent Cutout Image Rising Flush from Bottom Center */}
        <img
          src={cfg.heroImage || '/dow-assets/benefits-perfume.webp'}
          alt={cfg.title}
          loading="lazy"
          decoding="async"
          className="pointer-events-none select-none absolute -z-10 bottom-0 left-1/2 -translate-x-1/2 w-[60%] sm:w-[38%] md:w-[34%] lg:w-[410px] max-h-[530px] object-contain object-bottom"
        />
      </div>
    </section>
  );
};
