import React, { useEffect, useRef, useState } from 'react';
import { X, ArrowLeft, ArrowRight } from 'lucide-react';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { FIGMA_TRANSITION_MS } from '@/utils/storefrontMotion';
import { toFa } from '@/utils/formatters';

interface ProductGalleryProps {
  images: string[];
  title: string;
  subtitleEn?: string;
}

const fallbackImage = '/dow-assets/product-cream.webp';
const thumbnailClass = 'aspect-square overflow-hidden rounded-[8px] bg-[#f2f2f2] border';

export const ProductGallery: React.FC<ProductGalleryProps> = ({ images, title, subtitleEn }) => {
  const uniqueImages = [...new Set(images.filter(Boolean))];
  const slides = uniqueImages.length ? uniqueImages : [fallbackImage];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);
  const { isExiting, shouldRender } = useAnimatedPresence(isOpen, FIGMA_TRANSITION_MS);
  useBodyScrollLock(shouldRender);

  const current = selectedIdx % slides.length;
  const overflow = Math.max(0, slides.length - 4);
  const mainThumbs = slides.slice(0, 5);
  const move = (by: number) => setSelectedIdx((index) => (index + by + slides.length) % slides.length);

  const open = (index: number, target: HTMLElement) => {
    setSelectedIdx(index);
    trigger.current = target;
    setIsOpen(true);
  };

  useEffect(() => {
    setSelectedIdx(0);
    setIsOpen(false);
  }, [title]);

  useEffect(() => {
    if (!isOpen) return;
    dialog.current?.focus({ preventScroll: true });
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
      if (event.key === 'Tab') {
        const controls = [...(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || [])];
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && first && last && (document.activeElement === first || document.activeElement === dialog.current)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && first && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? 1 : -1;
        setSelectedIdx((index) => (index + direction + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [isOpen, slides.length]);

  useEffect(() => {
    if (!shouldRender && trigger.current) {
      trigger.current.focus({ preventScroll: true });
      trigger.current = null;
    }
  }, [shouldRender]);

  return (
    <>
      <div className="space-y-3">
        <button
          type="button"
          aria-label="باز کردن گالری تصاویر"
          onClick={(event) => open(current, event.currentTarget)}
          className="relative block aspect-[4/4.45] w-full cursor-zoom-in overflow-hidden rounded-[8px] border border-[#dedede] bg-[#f2f2f2]"
        >
          <img src={slides[current]} alt={title} className="product-hero-image h-full w-full object-cover" />
        </button>
        {slides.length > 1 && (
          <div dir="ltr" className="flex justify-between gap-2">
            {mainThumbs.map((src, index) => (
              <button
                key={src}
                type="button"
                aria-label={'مشاهده تصویر ' + toFa(index + 1) + ' در گالری'}
                aria-pressed={current === index}
                onClick={(event) => open(index, event.currentTarget)}
                className={thumbnailClass + ' relative w-[18%] max-w-[88px] ' + (current === index ? 'border-[#171517]' : 'border-transparent')}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
                {index === 4 && overflow > 1 && (
                  <span className="absolute inset-0 grid place-items-center bg-black/35 text-base font-bold text-white">
                    {'+' + toFa(overflow)}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {shouldRender && (
        <div
          className={'fixed inset-0 z-[70] grid place-items-center ' + (isExiting ? 'pointer-events-none figma-gallery-close' : '')}
          aria-hidden={isExiting || undefined}
        >
          <div className="figma-backdrop absolute inset-0" onClick={() => setIsOpen(false)} aria-hidden="true" />
          <div
            ref={dialog}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="گالری تصاویر محصول"
            data-product-gallery
            className="figma-gallery-dialog relative grid overflow-auto rounded-2xl bg-white text-center"
          >
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-[#f2f2f2] text-[#394956] transition-colors hover:bg-[#eae5e8] md:right-6 md:top-[45px] md:h-16 md:w-16 min-[1100px]:right-[45px]"
              aria-label="بستن گالری"
            >
              <X className="h-5 w-5 min-[1100px]:h-7 min-[1100px]:w-7" />
            </button>
            <div className="space-y-2 px-3 md:mx-12 md:px-0">
              <h2 className="font-bold text-[#0f0f0f] sm:text-lg min-[1100px]:text-xl">{title}</h2>
              {subtitleEn && <p dir="ltr" className="text-xs text-[#797979]">{subtitleEn}</p>}
            </div>
            <div dir="ltr" className="figma-gallery-stage relative mx-auto flex h-full w-full max-w-[1004px] items-center justify-center">
              <button
                type="button"
                disabled={slides.length < 2}
                onClick={() => move(1)}
                className="absolute left-0 z-10 grid h-12 w-12 place-items-center rounded-full bg-[#f2f2f2] text-[#394956] hover:bg-[#eae5e8] disabled:invisible md:h-16 md:w-16"
                aria-label="بعدی"
              >
                <ArrowLeft className="h-5 w-5 min-[1100px]:h-7 min-[1100px]:w-7" />
              </button>
              <div
                className="figma-gallery-image h-full touch-pan-y overflow-hidden rounded-[6px] border border-[#dedede] bg-[#f2f2f2]"
                onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
                onTouchEnd={(event) => {
                  const start = touchStart.current;
                  touchStart.current = null;
                  const end = event.changedTouches[0]?.clientX;
                  if (start != null && end != null && Math.abs(end - start) > 40) move(end < start ? 1 : -1);
                }}
              >
                <img src={slides[current]} alt={title} className="h-full max-h-[455px] w-full object-cover" />
              </div>
              <button
                type="button"
                disabled={slides.length < 2}
                onClick={() => move(-1)}
                className="absolute right-0 z-10 grid h-12 w-12 place-items-center rounded-full bg-[#f2f2f2] text-[#394956] hover:bg-[#eae5e8] disabled:invisible md:h-16 md:w-16"
                aria-label="قبلی"
              >
                <ArrowRight className="h-5 w-5 min-[1100px]:h-7 min-[1100px]:w-7" />
              </button>
            </div>
            {slides.length > 1 && (
              <div dir="ltr" className="figma-gallery-thumbnails mx-auto max-w-full">
                {slides.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    aria-label={'تصویر شماره ' + toFa(index + 1)}
                    aria-pressed={current === index}
                    onClick={() => setSelectedIdx(index)}
                    className={thumbnailClass + ' w-16 shrink-0 md:w-[88px] ' + (current === index ? 'border-[#171517]' : 'border-transparent')}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
