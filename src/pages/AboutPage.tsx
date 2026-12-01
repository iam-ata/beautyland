import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Truck,
  PhoneCall,
  Droplets,
  Sparkles,
  Sun,
  Award,
  ArrowLeft,
} from 'lucide-react';
import { ContactSection } from '@/components/common/ContactSection';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { prefersReducedMotion, scrollToFigmaTarget } from '@/utils/storefrontMotion';
import { useRouter } from '@/context/RouterContext';

interface CounterProps {
  target: number;
  prefix?: string;
  suffix?: string;
}

const ScrollCounter: React.FC<CounterProps> = ({
  target,
  prefix = '+',
  suffix = '',
}) => {
  const [val, setVal] = useState(0);
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setStarted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started) {
          setStarted(true);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    if (prefersReducedMotion()) {
      setVal(target);
      return;
    }
    let frame = 0;
    const totalFrames = 40;
    const timer = setInterval(() => {
      frame += 1;
      const progress = Math.min(1, frame / totalFrames);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (frame >= totalFrames) clearInterval(timer);
    }, 28);
    return () => clearInterval(timer);
  }, [started, target]);

  return (
    <span ref={ref} dir="ltr" className="text-2xl sm:text-[34px] font-black text-white inline-block">
      {prefix}
      {String(val)}
      {suffix}
    </span>
  );
};

export const AboutPage: React.FC = () => {
  const { queryParams, navigate } = useRouter();
  const { cms } = useStorefrontStore();
  const cfg = cms.aboutPage;

  useEffect(() => {
    if (queryParams.get('section') === 'contact') {
      setTimeout(() => scrollToSection('about-contact'), 120);
    }
  }, [queryParams]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      scrollToFigmaTarget(el, 64);
    }
  };

  // Highlight "محصولات اورجینال" inside About hero title cleanly
  const renderAboutHeadline = (titleText: string) => {
    const keyword = 'محصولات اورجینال';
    if (!titleText.includes(keyword)) return titleText;
    const [before, after] = titleText.split(keyword);
    return (
      <>
        {before}
        <span className="text-[#C03479]">{keyword}</span>
        {after}
      </>
    );
  };

  return (
    <div className="min-h-screen bg-white text-right">
      {/* Section 1: About Hero on clean white band (Exact Match to High fidelity - about us.png) */}
      <section className="bg-white pt-6 md:pt-12 pb-14 md:pb-20">
        <div className="figma-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Right Text Block */}
          <div className="lg:col-span-6 space-y-4">
            <nav className="flex items-center gap-1.5 text-xs text-[#8E878A]">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="hover:text-[#C03479]"
              >
                خانه
              </button>
              <span>‹</span>
              <span className="text-[#171517] font-bold">درباره ما</span>
            </nav>

            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#171517]">
              <span className="w-7 h-7 rounded-full bg-[#FFEAF4] text-[#C03479] flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span>{cfg.kicker}</span>
            </div>

            <h1 className="max-w-[440px] text-2xl sm:text-[32px] font-black text-[#171517] leading-[1.6]">
              {renderAboutHeadline(cfg.title || 'زیبایی بیشتر با محصولات اورجینال بیوتی‌لند')}
            </h1>

            <p className="text-xs sm:text-sm text-[#595452] leading-[2]">
              {cfg.lead}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => scrollToSection('about-trust')}
                className="px-6 h-11 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <span>{cfg.servicesCtaText || 'خدمات ما'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('about-contact')}
                className="px-6 h-11 rounded-[10px] border border-[#C03479] bg-white hover:bg-[#FFF5FA] text-[#C03479] text-xs sm:text-sm font-bold transition-colors"
              >
                {cfg.contactCtaText || 'تماس با ما'}
              </button>
            </div>
          </div>

          {/* Left Visual Portrait with Arched Magenta Accent Frame + 5-Petal Lotus Flower Badge */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center relative">
            <div className="relative w-64 sm:w-80">
              {/* Tilted magenta offset frame visibly framing top-right, left & bottom edge matching about_d_0.png */}
              <div
                aria-hidden="true"
                className="absolute -inset-x-1 -top-0.5 -bottom-1.5 -rotate-2 rounded-t-[170px] rounded-b-[14px] border-l-[5px] border-b-[5px] border-r-[2px] border-[#A71D61] pointer-events-none"
              />
              <div className="relative z-10 w-full aspect-[4/4.2] rounded-t-[170px] rounded-b-[12px] overflow-hidden bg-[#EFE6DF] -rotate-2">
                <img
                  src={cfg.portraitImage || '/dow-assets/about-portrait.webp'}
                  alt={cfg.title}
                  className="w-full h-full object-cover rotate-2 scale-[1.03]"
                />
              </div>

              {/* Crisp 5-Petal #BC3179 Flower + Pink Lotus Blossom overlapping bottom-right */}
              <div className="absolute -bottom-6 -right-4 sm:-right-6 z-20 w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center pointer-events-none select-none">
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
                  <path
                    d="M50 6 C61 6 66 20 75 23 C86 27 95 36 91 49 C88 60 80 65 82 77 C84 89 72 95 60 89 C52 85 48 85 40 89 C28 95 16 89 18 77 C20 65 12 60 9 49 C5 36 14 27 25 23 C34 20 39 6 50 6 Z"
                    fill="#BC3179"
                  />
                </svg>
                <img
                  src="/dow-assets/blog-lotus.png"
                  alt=""
                  className="absolute w-14 h-auto object-contain"
                />
              </div>
            </div>

            {/* Subtle looped arrow below portrait pointing down-left */}
            <svg
              aria-hidden="true"
              className="hidden sm:block mt-4 mr-16 w-12 h-12 text-[#8E878A]/70"
              viewBox="0 0 48 48"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            >
              <path d="M12 6c2 8 10 14 14 10 3-3-1-9-5-6-5 4 2 18 16 28" strokeLinecap="round" />
              <path d="M32 39l6 0-1-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </section>

      {/* Section 2: Centered Story Copy ("داستان ما") on Full-Bleed #F5F5F6 Band */}
      <section className="relative overflow-hidden bg-[#F5F5F6] py-14 sm:py-16">
        <svg
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute left-16 top-1/2 -translate-y-1/2 w-14 h-14 text-[#8E878A]/45"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        >
          <path d="M8 18c8 0 14-4 18-10" strokeLinecap="round" />
          <path d="M6 26c14 1 26 2 34-6" strokeLinecap="round" />
          <path d="M12 34c9-2 17 0 24 6" strokeLinecap="round" />
        </svg>

        <div className="max-w-[920px] mx-auto px-4 text-center space-y-4">
          <span className="inline-flex items-center gap-2 bg-white px-4 py-1.5 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.03)] text-xs font-bold text-[#171517]">
            <span className="w-5 h-5 rounded-full bg-[#FFEAF4] text-[#C03479] flex items-center justify-center">
              <Sun className="w-3 h-3" />
            </span>
            <span>{cfg.storyKicker}</span>
          </span>
          <h2 className="text-lg sm:text-2xl font-black text-[#171517]">
            {cfg.storyTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#595452] leading-[2.1]">
            {cfg.storyBody}
          </p>
        </div>
      </section>

      {/* Section 3: Mission & Image Split on Full-Bleed #FAF6F1 Band (Image RIGHT, Text LEFT) */}
      <section className="bg-[#FAF6F1] py-16 sm:py-20">
        <div className="figma-container grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Image RIGHT in RTL (order-1) with translucent echo backdrop & burgundy bar */}
          <div className="md:col-span-5 md:order-1 flex justify-center relative py-4">
            <div className="relative w-64 sm:w-80">
              {/* Washed translucent echo image offset up-right behind frame */}
              <img
                src={cfg.missionImage || '/dow-assets/about-perfume.webp'}
                alt=""
                aria-hidden="true"
                className="absolute -top-8 -right-6 w-56 sm:w-72 h-52 object-cover rounded-sm opacity-20 pointer-events-none select-none"
              />
              {/* Main crisp framed perfume card */}
              <div className="relative z-10 bg-white p-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.08)]">
                <div className="aspect-[4/4.3] overflow-hidden">
                  <img
                    src={cfg.missionImage || '/dow-assets/about-perfume.webp'}
                    alt={cfg.missionTitle}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              {/* Signature burgundy rectangle bar across top-left corner */}
              <div
                aria-hidden="true"
                className="absolute top-3 -left-3 z-20 w-24 h-6 bg-[#6B0F3B]"
              />
              {/* Fine magenta accent strokes top-left */}
              <svg
                aria-hidden="true"
                className="hidden sm:block absolute -top-7 -left-8 z-20 w-8 h-8 text-[#C03479]"
                viewBox="0 0 32 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              >
                <path d="M6 20c5-2 9-6 11-12" strokeLinecap="round" />
                <path d="M12 24c6 0 11 2 15 6" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Text LEFT in RTL (order-2) */}
          <div className="md:col-span-7 md:order-2 space-y-4 text-right">
            <span className="inline-flex items-center gap-2 bg-white px-4 py-1.5 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.03)] text-xs font-bold text-[#171517]">
              <span className="w-5 h-5 rounded-full bg-[#FDF2DF] text-[#A66D24] flex items-center justify-center">
                <Award className="w-3 h-3" />
              </span>
              <span>{cfg.missionKicker}</span>
            </span>
            <h2 className="text-lg sm:text-2xl font-black text-[#171517] leading-[1.6]">
              {cfg.missionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#595452] leading-[2.1]">
              {cfg.missionBody}
            </p>
          </div>
        </div>
      </section>

      {/* Section 4: 4 Trust Commitments on Full-Bleed #F2F7FA Band */}
      <section
        id="about-trust"
        className="relative overflow-hidden bg-[#F2F7FA] py-14 sm:py-20 text-center"
      >
        <div className="figma-container space-y-12">
          <div className="max-w-[780px] mx-auto space-y-3">
            <span className="inline-flex items-center gap-2 bg-white px-4 py-1.5 rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.03)] text-xs font-bold text-[#171517]">
              <span className="w-5 h-5 rounded-full bg-[#E3F2FB] text-[#1D70B8] flex items-center justify-center">
                <ShieldCheck className="w-3 h-3" />
              </span>
              <span>{cfg.trustKicker || 'تعهد ما به مشتریان'}</span>
            </span>
            <h2 className="text-lg sm:text-2xl font-black text-[#171517]">
              {cfg.trustTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#595452] leading-[2]">
              {cfg.trustSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {cms.whyChooseUs.features.map((item) => {
              const Icon =
                item.icon === 'truck'
                  ? Truck
                  : item.icon === 'phone'
                  ? PhoneCall
                  : item.icon === 'droplets'
                  ? Droplets
                  : ShieldCheck;
              return (
                <div key={item.id} className="space-y-3 px-2">
                  <Icon className="w-9 h-9 text-[#183153] stroke-[1.6] mx-auto" />
                  <h3 className="text-sm font-extrabold text-[#171517]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#7A7477] leading-[1.9]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Animated Counter Stats Strip */}
      {cfg.showStatsBanner && (
        <section className="relative w-full overflow-hidden bg-[#1D241E]">
          <img
            src={cfg.statsBgImage || '/dow-assets/article-skin.webp'}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
          <div className="relative z-10 figma-container py-12 sm:py-16 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {cfg.stats.map((st, idx) => (
              <div key={idx} className="space-y-1.5">
                <ScrollCounter
                  target={st.value}
                  prefix={st.prefix ?? ''}
                  suffix={st.suffix ?? ''}
                />
                <p className="text-xs sm:text-sm font-bold text-[#E5ECE6]">
                  {st.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 6: Contact Us Form + Channels (Single White Card over Pastel Mesh Gradient) */}
      <ContactSection id="about-contact" />
    </div>
  );
};
