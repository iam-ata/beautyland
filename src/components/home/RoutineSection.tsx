import React, { useState } from 'react';
import { ArrowLeft, Droplets, Heart, Plus, Minus, ShieldCheck, ShoppingBag, Sparkles } from 'lucide-react';
import { useRouter } from '@/context/RouterContext';
import { useCartStore } from '@/stores/useCartStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { isEntityPublished } from '@/services/scheduler';
import { formatToman } from '@/utils/formatters';

export const RoutineSection: React.FC = () => {
  const { navigate } = useRouter();
  const { addItem } = useCartStore();
  const { products, cms } = useStorefrontStore();

  const [activeRoutine, setActiveRoutine] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const offsets = ['md:mb-10 lg:mb-16', 'md:mt-10 lg:mt-16', 'md:mt-10 lg:mt-16', 'md:mb-10 lg:mb-16'];
  const routineCards = cms.routinesSection.cards.map((card, i) => ({
    ...card,
    offsetClass: offsets[i % offsets.length],
  }));

  const faqs = cms.routinesSection.faqs.map((f) => ({ q: f.question, a: f.answer }));

  const publishedProducts = products.filter((p) => isEntityPublished(p));
  const currentRoutine =
    routineCards.find((r) => r.id === activeRoutine) || routineCards[0];
  const stepInfo = currentRoutine?.steps[activeStep] || currentRoutine?.steps[0];
  const activeProduct =
    (stepInfo && publishedProducts.find((p) => p.slug === stepInfo.productSlug)) ||
    publishedProducts[0];

  return (
    <section
      id="routines"
      className="figma-container pt-14 md:pt-20 pb-4 text-right"
    >
      {/* Centered Intro with Authentic Figma Leaf & Blurred Clover Images */}
      <div className="relative w-fit max-w-full mx-auto text-center px-6 sm:px-10 mb-10 md:mb-14">
        <img
          src="/dow-assets/leaf.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="pointer-events-none select-none w-11 sm:w-16 h-auto absolute -top-5 -right-2 sm:-top-6 sm:-right-12"
        />

        <h2 className="text-xl sm:text-[27px] font-black text-[#171517] tracking-tight">
          {cms.routinesSection.titleMain}{' '}
          <span className="text-[#C03479]">{cms.routinesSection.titleAccent}</span>
        </h2>
        <p className="text-xs sm:text-[15px] text-[#595452] mt-2.5 leading-relaxed">
          {cms.routinesSection.subtitle}
        </p>

        <img
          src="/dow-assets/clover.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="pointer-events-none select-none w-9 sm:w-[51px] h-auto absolute -bottom-6 -left-2 sm:-bottom-9 sm:-left-12 blur-[1px]"
        />
      </div>

      {/* 4 Staggered Asymmetric Teardrop Cards (Mobile 2x2, Tablet & Desktop 4-col Staggered — Home - Tablet.png / Home - Desktop.png) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4 lg:gap-6 items-center">
        {routineCards.map((rc) => {
          const isSelected = activeRoutine === rc.id;
          const isHighlighted = isSelected || (!activeRoutine && rc.highlightDefault);

          return (
            <button
              key={rc.id}
              type="button"
              onClick={() => {
                setActiveRoutine(isSelected ? null : rc.id);
                setActiveStep(0);
              }}
              className={`group relative isolate overflow-hidden bg-[#E8E3DB] min-h-[220px] sm:min-h-[300px] lg:min-h-[410px] rounded-tl-[32px] rounded-br-[32px] lg:rounded-tl-[58px] lg:rounded-br-[58px] flex items-end justify-center pb-3 sm:pb-4 px-3 transition-all duration-300 ${
                rc.offsetClass
              } ${isSelected ? 'ring-2 ring-[#C03479] shadow-xl' : 'hover:shadow-lg'}`}
            >
              {/* Clean Photo without Baked Screenshot Text */}
              <img
                src={rc.image}
                alt={rc.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 -z-20"
              />

              {/* Soft Bottom Gradient */}
              <div
                className="absolute inset-x-0 bottom-0 top-[45%] -z-10"
                style={{
                  background: 'linear-gradient(transparent, rgba(236,234,232,0.92))',
                }}
              />

              {/* Single Crisp Bottom White Pill Tag */}
              <span className="w-[88%] sm:w-[80%] bg-white rounded-tl-none rounded-tr-none rounded-bl-none rounded-br-[16px] sm:rounded-br-[19px] px-2.5 sm:px-3.5 py-2 sm:py-2.5 flex items-center justify-between gap-2 text-right shadow-xs">
                <span
                  className={`text-[10px] sm:text-[13px] lg:text-[14px] font-bold transition-colors truncate ${
                    isHighlighted
                      ? 'text-[#A02362]'
                      : 'text-[#171517] group-hover:text-[#A02362]'
                  }`}
                >
                  {rc.title}
                </span>
                <span
                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[6px] flex items-center justify-center flex-shrink-0 text-white transition-colors ${
                    isHighlighted
                      ? 'bg-[#A02362]'
                      : 'bg-[#171517] group-hover:bg-[#A02362]'
                  }`}
                >
                  <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable 4-Step Routine Breakdown (Matching routine click steps.png & routine.png) */}
      {activeRoutine && (
        <div className="mt-8 bg-white rounded-3xl p-5 sm:p-8 border border-[#EDE5EA] shadow-sm animate-fadeIn space-y-6">
          <div className="flex items-center justify-between border-b border-[#F2ECEF] pb-4 gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#C03479]" />
              <h3 className="text-base sm:text-lg font-extrabold text-[#171517]">
                مراحل پیشنهادی {currentRoutine.title}
              </h3>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate(`/routine/${currentRoutine.id}`)}
                className="text-xs font-bold text-[#C03479] hover:text-[#9E1E5D] flex items-center gap-1"
              >
                <span>مشاهده صفحه روتین</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveRoutine(null)}
                className="text-xs font-bold text-[#7A7477] hover:text-[#171517]"
              >
                بستن ✕
              </button>
            </div>
          </div>

          {/* 4 Step Cards Row matching routine click steps.png (icon + title + step number + dashed connector line) */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-1/2 inset-x-10 -translate-y-1/2 border-t border-dashed border-[#E2D8DD] pointer-events-none"
            />
            <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {currentRoutine.steps.map((step, idx) => {
                const isStepActive = activeStep === idx;
                const StepIcon =
                  idx === 0
                    ? Sparkles
                    : idx === 1
                    ? Heart
                    : idx === 2
                    ? Droplets
                    : ShieldCheck;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`p-4 sm:p-5 rounded-2xl border text-center transition-all flex flex-col items-center justify-between gap-2.5 ${
                      isStepActive
                        ? 'bg-white border-[#C03479] shadow-xs'
                        : 'bg-[#FAF8F9] border-transparent hover:border-[#E8DCE2]'
                    }`}
                  >
                    <StepIcon
                      className={`w-7 h-7 stroke-[1.4] ${
                        isStepActive ? 'text-[#C03479]' : 'text-[#595452]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs sm:text-sm font-bold text-[#171517]">
                      {step.title}
                    </span>
                    <span
                      className={`text-sm font-black font-mono ${
                        isStepActive ? 'text-[#C03479]' : 'text-[#A8A0A4]'
                      }`}
                    >
                      {step.num}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Recommended Step Product + FAQ Accordion */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2">
            {/* Recommended Step Product */}
            {activeProduct && stepInfo ? (
              <div className="lg:col-span-6 p-4 sm:p-5 rounded-2xl bg-[#FCFAF8] border border-[#EDE5EA] flex items-center gap-4">
                <div className="w-24 h-24 rounded-xl bg-white p-2 flex items-center justify-center flex-shrink-0 border border-[#F0EAEF]">
                  <img
                    src={activeProduct.thumbnail}
                    alt={activeProduct.title}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <span className="text-[11px] font-bold text-[#C03479]">
                    محصول پیشنهادی مرحله {stepInfo.num}
                  </span>
                  <h4 className="text-sm font-extrabold text-[#171517] line-clamp-2">
                    {activeProduct.title}
                  </h4>
                  <div className="text-sm font-extrabold text-[#171517]">
                    {formatToman(activeProduct.salePrice)}
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => addItem(activeProduct, 1)}
                      className="bg-[#C03479] hover:bg-[#9E1E5D] text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>افزودن به سبد</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${activeProduct.slug}`)}
                      className="text-xs font-bold text-[#595452] hover:text-[#C03479]"
                    >
                      مشاهده محصول ←
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="lg:col-span-6 p-5 rounded-2xl bg-[#FCFAF8] border border-[#EDE5EA] text-xs text-[#6E676A]">
                محصول منتشـرشده‌ای برای این مرحله یافت نشد.
              </div>
            )}

            {/* FAQ Accordion matching routine.png (Green highlighted when open) */}
            <div className="lg:col-span-6 space-y-2.5">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className={`rounded-xl border transition-colors ${
                      isOpen
                        ? 'bg-[#EEFDF5] border-[#08794C]'
                        : 'bg-white border-[#E5DDE1]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right text-xs sm:text-sm font-bold text-[#171517]"
                    >
                      <span>{faq.q}</span>
                      {isOpen ? (
                        <Minus className="w-4 h-4 text-[#08794C] flex-shrink-0" />
                      ) : (
                        <Plus className="w-4 h-4 text-[#595452] flex-shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3.5 pt-2 border-t border-dashed border-[#08794C]/30 text-xs text-[#3C3836] leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
