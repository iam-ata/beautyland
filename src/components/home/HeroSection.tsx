import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { prefersReducedMotion } from '@/utils/storefrontMotion';
import { SmartLink } from '@/components/common/SmartLink';
import { isEntityPublished } from '@/services/scheduler';
import { useStorefrontStore } from '@/stores/useStorefrontStore';

export const HeroSection: React.FC = () => {
  const { cms } = useStorefrontStore();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [focused, setFocused] = useState(false);

  const slides = cms.heroSlides.filter((s) => isEntityPublished(s));
  const autoplayMs = cms.rules.heroAutoplayMs || 5000;

  useEffect(() => {
    if (slides.length <= 1 || focused || prefersReducedMotion()) return;
    const timer = window.setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, autoplayMs);
    return () => window.clearTimeout(timer);
  }, [currentSlide, slides.length, autoplayMs, focused]);

  if (slides.length === 0) return null;
  const safeIdx = currentSlide % slides.length;
  const activeSlide = slides[safeIdx];

  return (
    <section
      aria-label="کالکشن‌های بیوتی‌لند"
      className="relative w-full overflow-hidden transition-colors duration-300 ease-[var(--figma-ease-out)] motion-reduce:transition-none"
      onFocus={() => setFocused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      style={{ backgroundColor: activeSlide.bgColor }}
    >
      <div className="relative max-w-[1440px] mx-auto h-[232px] sm:h-[380px] md:h-[500px] min-[1100px]:h-[578px] flex items-center">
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
            aria-hidden={idx !== safeIdx}
            style={{ backgroundColor: slide.bgColor }}
            {...(idx === safeIdx ? {} : { inert: '' })}
            className={`absolute inset-0 transition-opacity duration-300 ease-[var(--figma-ease-out)] motion-reduce:transition-none flex items-center ${
              idx === safeIdx
                ? 'opacity-100 pointer-events-auto z-10'
                : 'opacity-0 pointer-events-none z-[9]'
            }`}
          >
            <img
              src={slide.image}
              alt=""
              className={slide.image.startsWith('/dow-assets/figma-hero-') ? 'hero-artwork' : 'absolute inset-0 h-full w-full object-cover'}
            />

            {/* Text Column pinned to left negative-space zone matching Home - Desktop/Tablet/mobile.png */}
            <div
              dir="ltr"
              className="hero-copy-position"
            >
              <div
                dir="rtl"
                className="hero-copy"
              >
                <span className="hero-kicker">
                  {slide.kicker}
                </span>

                <h1 className="hero-title">
                  {slide.title}
                </h1>

                <p className="hero-description">
                  {slide.description}
                </p>

                <div className="hero-action">
                  <SmartLink
                    to={slide.link}
                    openInNewTab={slide.openInNewTab}
                    className="hero-button group"
                  >
                    <span>{slide.ctaText}</span>
                    <ArrowLeft className="h-2 w-2 sm:h-4 sm:w-4 group-hover:-translate-x-1 transition-transform duration-300" />
                  </SmartLink>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Centered Slider Dots at Bottom (Matching dots.png & 02_hero_slider.jpg: ○ ● ● ●) */}
        <div
          className="absolute bottom-[2px] sm:bottom-[13px] min-[1100px]:bottom-[15px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-0 sm:gap-1.5"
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
                className="w-[13px] h-5 sm:w-5 flex items-center justify-center"
              >
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-[7px] h-[7px] sm:w-[15px] sm:h-[15px] border sm:border-[1.5px] border-[#171517] bg-transparent'
                      : 'w-[5px] h-[5px] sm:w-[10px] sm:h-[10px] bg-[#171517] hover:bg-[#C03479]'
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
