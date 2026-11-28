import React, { useState, useEffect } from 'react';
import { X, ArrowLeft, ArrowRight } from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { toFa } from '@/utils/formatters';

interface ProductGalleryProps {
  images: string[];
  title: string;
  subtitleEn?: string;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  images,
  title,
  subtitleEn,
}) => {
  const safeImages =
    images.length > 0 ? images : ['/dow-assets/product-cream.webp'];
  // Ensure 5 thumbnail slots matching Figma's 5-thumb layout (with +4 overlay on slot 5)
  const displayThumbs = Array.from({ length: 5 }, (_, idx) => {
    return safeImages[idx % safeImages.length];
  });
  const lightboxSlides =
    safeImages.length >= 4
      ? safeImages
      : Array.from({ length: 4 }, (_, idx) => safeImages[idx % safeImages.length]);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const lightboxPresence = useAnimatedPresence(isLightboxOpen, 210);

  const activeImage = lightboxSlides[selectedIdx % lightboxSlides.length] || safeImages[0];
  const extraCount = Math.max(4, safeImages.length > 5 ? safeImages.length - 4 : 4);

  const handleNext = () => {
    setSelectedIdx((prev) => (prev + 1) % lightboxSlides.length);
  };

  const handlePrev = () => {
    setSelectedIdx((prev) => (prev - 1 + lightboxSlides.length) % lightboxSlides.length);
  };

  useEffect(() => {
    setSelectedIdx(0);
  }, [title]);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [isLightboxOpen]);

  useEffect(() => {
    if (!lightboxPresence.shouldRender) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [lightboxPresence.shouldRender]);

  return (
    <>
      <div className="space-y-2.5 sm:space-y-3">
      {/* Main Clean Image Stage (Matches Figma PDP Desktop/Tablet/Mobile — no overlay arrows) */}
      <div
        onClick={() => setIsLightboxOpen(true)}
        className="relative aspect-[4/4.2] sm:aspect-square w-full rounded-[14px] bg-[#F3F2F3] overflow-hidden flex items-center justify-center cursor-zoom-in group"
      >
        <img
          src={activeImage}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {/* 5-Thumbnail Strip (Matches Figma PDP 5-slot thumb row with +4 overlay on 5th) */}
      <div className="grid grid-cols-5 gap-2 sm:gap-2.5">
        {displayThumbs.map((img, idx) => {
          const isActive = idx === selectedIdx % 5;
          const isFifth = idx === 4;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setSelectedIdx(idx % lightboxSlides.length);
                setIsLightboxOpen(true);
              }}
              className={`relative aspect-square rounded-[10px] bg-[#F3F2F3] flex items-center justify-center transition-all overflow-hidden ${
                isActive
                  ? 'border-[1.5px] border-[#171517]'
                  : 'border border-transparent hover:border-[#C03479]/50'
              }`}
              aria-label={`مشاهده تصویر ${(idx + 1).toLocaleString('fa-IR')} در گالری`}
            >
              <img
                src={img}
                alt={`${title} - تصویر ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              {isFifth && (
                <span
                  dir="ltr"
                  className="absolute inset-0 bg-black/45 flex items-center justify-center text-white text-xs sm:text-sm font-extrabold"
                >
                  +{toFa(extraCount)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      </div>

      {/* Gallery Lightbox Modal (Exact Match to product page - show gallery - desktop/tablet/mobile.png) */}
      {lightboxPresence.shouldRender && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 ${
            lightboxPresence.isExiting ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className={`fixed inset-0 !mt-0 bg-black/55 backdrop-blur-[2px] ${
              lightboxPresence.isExiting ? 'animate-fadeOut' : 'animate-fadeIn'
            }`}
            onClick={() => setIsLightboxOpen(false)}
          />

          <div
            className={`relative z-10 w-full max-w-[660px] bg-white rounded-[20px] shadow-2xl p-5 sm:p-8 space-y-5 text-center ${
              lightboxPresence.isExiting ? 'animate-modalOut' : 'animate-modalIn'
            }`}
          >
            {/* Floating Circular Close Button (top-left in RTL) */}
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              className="w-10 h-10 rounded-full bg-[#F4F2F3] hover:bg-[#EAE5E8] text-[#171517] flex items-center justify-center transition-colors mr-auto"
              aria-label="بستن گالری"
            >
              <X className="w-4 h-4 stroke-[1.8]" />
            </button>

            {/* Centered Title + English Subtitle */}
            <div className="space-y-1.5 -mt-2 px-4">
              <h3 className="text-sm sm:text-lg font-extrabold text-[#171517] leading-relaxed">
                {title}
              </h3>
              {subtitleEn && (
                <p dir="ltr" className="text-[11px] sm:text-xs text-[#7A7477]">
                  {subtitleEn}
                </p>
              )}
            </div>

            {/* Active Slide Stage + Flanked Outer Arrows */}
            <div className="flex items-center justify-center gap-3 sm:gap-6 pt-1">
              <button
                type="button"
                onClick={handlePrev}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F4F2F3] hover:bg-[#EAE5E8] text-[#171517] flex items-center justify-center flex-shrink-0 transition-colors"
                aria-label="قبلی"
              >
                <ArrowRight className="w-4 h-4 stroke-[1.75]" />
              </button>

              <div className="w-full max-w-[320px] sm:max-w-[360px] aspect-square bg-[#F3F2F3] rounded-[14px] overflow-hidden flex items-center justify-center">
                <img
                  src={activeImage}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F4F2F3] hover:bg-[#EAE5E8] text-[#171517] flex items-center justify-center flex-shrink-0 transition-colors"
                aria-label="بعدی"
              >
                <ArrowLeft className="w-4 h-4 stroke-[1.75]" />
              </button>
            </div>

            {/* Lightbox Thumbnails */}
            <div className="grid grid-cols-4 sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-2.5 sm:gap-3 pt-1 max-w-[290px] sm:max-w-none mx-auto">
              {lightboxSlides.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`aspect-square sm:w-16 sm:h-16 rounded-[10px] bg-[#F3F2F3] flex-shrink-0 transition-all overflow-hidden ${
                    idx === selectedIdx % lightboxSlides.length
                      ? 'border-[1.5px] border-[#171517]'
                      : 'border border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
