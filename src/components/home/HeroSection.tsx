import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { SmartLink } from '@/components/common/SmartLink';
import { isEntityPublished } from '@/services/scheduler';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export const HeroSection: React.FC = () => {
  const { cms } = useStorefrontStore();
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = cms.heroSlides.filter((s) => isEntityPublished(s));
  const autoplayMs = cms.rules.heroAutoplayMs || 6000;

  // Auto-advance repeating slider animation per Designer Comment 42
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, autoplayMs);
    return () => clearInterval(timer);
  }, [slides.length, autoplayMs]);

  if (slides.length === 0) return null;
  const safeIdx = currentSlide % slides.length;
  const activeSlide = slides[safeIdx];

  return (
    <section
      aria-label="کالکشن‌های بیوتی‌لند"
      className="relative w-full overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: activeSlide.bgColor }}
    >
      <div className="relative max-w-[1440px] mx-auto h-[225px] sm:h-[380px] md:h-[430px] lg:h-[578px] flex items-center">
        {/* Background Slides with smooth transition */}
        {cms.heroVideoUrl && (
          <video
            src={cms.heroVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none z-[5]"
          />
        )}
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-all duration-700 ease-out flex items-center ${
              idx === safeIdx
                ? 'opacity-100 scale-100 pointer-events-auto z-10'
                : 'opacity-0 scale-[1.015] pointer-events-none z-0'
            }`}
          >
            <img
              src={slide.image}
              alt={slide.title}
              className="absolute inset-0 w-full h-full object-cover object-[82%_center] sm:object-right"
            />
            {/* Soft gradient blend behind left text block matching empty left side of slides */}
            <div
              className="absolute inset-y-0 left-0 w-[56%] sm:w-[48%] lg:w-[44%] pointer-events-none"
              style={{
                background: `linear-gradient(to right, ${slide.bgColor}F2 48%, ${slide.bgColor}00 100%)`,
              }}
            />

            {/* Text Column pinned to left negative-space zone matching Home - Desktop/Tablet/mobile.png */}
            <div
              dir="ltr"
              className="relative z-10 w-full px-4 sm:px-6 lg:px-[100px] flex items-center"
            >
              <div
                dir="rtl"
                className="w-[172px] sm:w-[320px] md:w-[378px] lg:w-[440px] mr-auto text-right space-y-1 sm:space-y-3 lg:space-y-4"
              >
                <span className="inline-block text-[#C03479] font-medium text-[9px] sm:text-sm md:text-[15px]">
                  {slide.kicker}
                </span>

                <h1 className="text-[13px] sm:text-2xl md:text-[28px] lg:text-[34px] font-black text-[#2B2527] leading-[1.45] sm:leading-[1.55] tracking-tight">
                  {slide.title}
                </h1>

                <p className="text-[8.5px] sm:text-xs md:text-[14px] text-[#5C5457] leading-[1.7] sm:leading-[1.9] line-clamp-2 sm:line-clamp-none">
                  {slide.description}
                </p>

                <div className="pt-0.5 sm:pt-2">
                  <SmartLink
                    to={slide.link}
                    openInNewTab={slide.openInNewTab}
                    className="inline-flex items-center gap-1.5 sm:gap-3 px-2.5 py-1 sm:px-5 sm:py-2.5 md:px-6 md:py-3 rounded-[5px] sm:rounded-[6px] bg-[#E24F97] hover:bg-[#C03479] text-white font-bold text-[9px] sm:text-sm shadow-sm transition-colors group"
                  >
                    <span>{slide.ctaText}</span>
                    <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 group-hover:-translate-x-1 transition-transform" />
                  </SmartLink>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Centered Slider Dots at Bottom (Matching dots.png & 02_hero_slider.jpg: ○ ● ● ●) */}
        <div
          className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 sm:gap-2.5"
          dir="ltr"
          role="group"
          aria-label="انتخاب اسلاید"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === safeIdx;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                aria-label={`اسلاید ${(idx + 1).toLocaleString('fa-IR')}`}
                aria-pressed={isActive}
                className="w-4 h-5 flex items-center justify-center focus:outline-none"
              >
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-3.5 h-3.5 border-[1.5px] border-[#171517] bg-transparent'
                      : 'w-2 h-2 bg-[#171517] hover:bg-[#C03479]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
